/**
 * Sé Café · pedidos del carrito
 *
 * Google Apps Script web app that receives the orders sent from the cart page of https://se-cafe.github.io
 * (block sc-cart) and, for each order:
 *   1. emails it, with the order PDF attached, to CONFIG.EMAIL (sent from the Google account that deploys it);
 *   2. adds a row to the "Pedidos Sé Café" spreadsheet (created in that account's Drive on the first order).
 * It also limits the orders per delivery date: the site asks doGet (?accion=fechas) for the dates already full and
 * does not let the customer choose them. The maximum is in the spreadsheet's "Configuración" tab (cell B1; dates
 * with another maximum, 0 to close a day, from row 4), so it changes without touching this code. Orders whose
 * "Estado" column says "Cancelado" do not count. An order that still arrives for a full date (two customers at
 * the same moment) is kept, emailed and logged, but marked "Fecha llena".
 *
 * The website posts JSON as text/plain (no-cors), so it cannot read this reply: the reply is only for testing.
 * Setup: apps_script/README.md. After changing this file, publish a new version of the deployment
 * (Deploy › Manage deployments › edit › Version: New version) so the web address stays the same.
 */

const CONFIG = {
  EMAIL: 'leida.marin.urena@gmail.com',  // where orders are emailed
  SENDER_NAME: 'Pedidos Sé Café',
  MAX_PER_DAY: 60,                       // protects the daily Gmail quota if someone abuses the public address
  MAX_PDF_BYTES: 4 * 1024 * 1024,
  SHEET_NAME: 'Pedidos Sé Café',
  MAX_PER_DATE: 7,                       // orders per delivery date, used only while the Configuración tab has no number
  CONFIG_TAB: 'Configuración',
  ISO_COL: 15,                           // "Fecha (AAAA-MM-DD)" column of the orders sheet
  STATE_COL: 16,                         // "Estado" column: "Cancelado" frees the place
};

function doPost(e) {
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (d.website) return reply_(true, 'ignored');                 // honeypot filled: a bot
    const err = check_(d);
    if (err) return reply_(false, err);
    if (!underDailyLimit_()) return reply_(false, 'daily limit');
    const full = /^\d{4}-\d{2}-\d{2}$/.test(String(d.fecha || '')) && isFull_(d.fecha);

    let pdf = null;
    if (d.pdf) {
      const bytes = Utilities.base64Decode(d.pdf);
      if (bytes.length <= CONFIG.MAX_PDF_BYTES) {
        pdf = Utilities.newBlob(bytes, 'application/pdf', safeFileName_(d.file, d.ref));
      }
    }

    MailApp.sendEmail({
      to: CONFIG.EMAIL,
      name: CONFIG.SENDER_NAME,
      subject: (full ? 'FECHA LLENA · ' : '') + 'Nuevo pedido ' + d.ref + ' · ' + d.name,
      body: (full ? 'Atención: esta fecha ya tenía el máximo de pedidos.\n\n' : '') + d.message,
      htmlBody: html_(d, full),
      attachments: pdf ? [pdf] : [],
      replyTo: validEmail_(d.email) ? d.email : undefined,   // "Reply" answers the customer when they gave an email
    });
    logRow_(d, full);
    return reply_(true, full ? 'sent, date full' : 'sent');
  } catch (ex) {
    console.error(ex);
    return reply_(false, 'error');
  }
}

/**
 * ?accion=fechas: the delivery dates from today on that are full, as JSON {ok, full: ['2027-01-05', ...]}
 * (read by the site's cart and custom-order form). Without it, opening the web address in a browser shows a
 * line of text: a quick way to check the deployment works.
 */
function doGet(e) {
  if (e && e.parameter && e.parameter.accion === 'fechas') {
    try {
      return reply_(true, '', { full: fullDates_() });
    } catch (ex) {
      console.error(ex);
      return reply_(false, 'error', { full: [] });
    }
  }
  return ContentService.createTextOutput('Sé Café: recepción de pedidos activa.');
}

/** Run this once from the editor (select "probar" › Run): it asks for the permissions and sends a test email. */
function probar() {
  const r = doPost({ postData: { contents: JSON.stringify({
    ref: 'SC-000000-0000', name: 'Prueba', phone: '8888 8888', email: '', date: 'lunes, 1 de enero', delivery: 'Retiro personal',
    notes: 'Pedido de prueba desde el editor de Apps Script.', total: '₡5.000',
    items: [{ qty: 1, name: 'Alfajores', option: 'Caja de 3', subtotal: '₡5.000', notes: '' }],
    message: 'Pedido de prueba desde el editor de Apps Script. No preparar.',
  }) } });
  console.log(r.getContent());
}

// ---------- helpers ----------

function check_(d) {
  if (!/^SC-\d{6}-\d{4}$/.test(String(d.ref || ''))) return 'bad ref';
  if (!d.name || String(d.name).length > 120) return 'bad name';
  if (!d.message || String(d.message).length > 8000) return 'bad message';
  if (!Array.isArray(d.items) || d.items.length === 0 || d.items.length > 60) return 'bad items';
  return '';
}

function underDailyLimit_() {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const props = PropertiesService.getScriptProperties();
    const today = Utilities.formatDate(new Date(), 'America/Costa_Rica', 'yyyy-MM-dd');
    const n = props.getProperty('day') === today ? Number(props.getProperty('count') || 0) : 0;
    if (n >= CONFIG.MAX_PER_DAY) return false;
    props.setProperties({ day: today, count: String(n + 1) });
    return true;
  } finally {
    lock.releaseLock();
  }
}

function validEmail_(s) { return typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s); }

/** The orders spreadsheet, created with its header row (and the Configuración tab) the first time. */
function book_() {
  const props = PropertiesService.getScriptProperties();
  let ss = null;
  const id = props.getProperty('sheetId');
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (ex) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create(CONFIG.SHEET_NAME);
    ss.getSheets()[0].appendRow(['Recibido', 'Referencia', 'Nombre', 'Fecha de entrega', 'Entrega', 'Total',
      'Productos', 'Notas', 'Idioma de la página', 'Teléfono', 'Correo', 'Factura electrónica', 'Cédula', 'Correo para la factura']);
    ss.getSheets()[0].setFrozenRows(1);
    props.setProperty('sheetId', ss.getId());
  }
  const sh = ss.getSheets()[0];
  if (!sh.getRange(1, 12).getValue()) {   // sheets made before these columns
    sh.getRange(1, 10, 1, 5).setValues([['Teléfono', 'Correo', 'Factura electrónica', 'Cédula', 'Correo para la factura']]);
  }
  if (!sh.getRange(1, CONFIG.ISO_COL).getValue()) {
    sh.getRange(1, CONFIG.ISO_COL, 1, 2).setValues([['Fecha (AAAA-MM-DD)', 'Estado']]);
  }
  if (!ss.getSheetByName(CONFIG.CONFIG_TAB)) {
    const c = ss.insertSheet(CONFIG.CONFIG_TAB, ss.getNumSheets());   // last tab: the orders stay first
    c.getRange('A1:B1').setValues([['Máximo de pedidos por fecha', CONFIG.MAX_PER_DATE]]);
    c.getRange('A3:C3').setValues([['Fechas con otro máximo (AAAA-MM-DD)', 'Máximo (0 = no recibir pedidos)', 'Nota']]);
    c.getRange('A1:C3').setFontWeight('bold');
    c.getRange('A4:A').setNumberFormat('yyyy-mm-dd');
    c.setColumnWidth(1, 260); c.setColumnWidth(2, 220);
  }
  return ss;
}

/** A cell holding a date (Sheets turns '2027-01-05' into one) or text, as 'yyyy-MM-dd'. */
function iso_(v, tz) {
  if (v instanceof Date) return Utilities.formatDate(v, tz, 'yyyy-MM-dd');
  const m = String(v || '').trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  return m ? m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2) : '';
}

/** Maximum per date: {base, by: {'yyyy-MM-dd': n}} from the Configuración tab. */
function limits_(ss) {
  const tz = ss.getSpreadsheetTimeZone();
  const c = ss.getSheetByName(CONFIG.CONFIG_TAB);
  const out = { base: CONFIG.MAX_PER_DATE, by: {} };
  if (!c) return out;
  const b = c.getRange('B1').getValue();
  if (b !== '' && !isNaN(Number(b))) out.base = Number(b);
  if (c.getLastRow() >= 4) {
    c.getRange(4, 1, c.getLastRow() - 3, 2).getValues().forEach(function (r) {
      const k = iso_(r[0], tz);
      if (k && r[1] !== '' && !isNaN(Number(r[1]))) out.by[k] = Number(r[1]);
    });
  }
  return out;
}

/** Orders per delivery date, leaving out the cancelled ones. */
function counts_(ss) {
  const tz = ss.getSpreadsheetTimeZone();
  const sh = ss.getSheets()[0];
  const n = {};
  if (sh.getLastRow() < 2 || sh.getLastColumn() < CONFIG.ISO_COL) return n;
  sh.getRange(2, CONFIG.ISO_COL, sh.getLastRow() - 1, 2).getValues().forEach(function (r) {
    const k = iso_(r[0], tz);
    if (k && !/^cancel/i.test(String(r[1]).trim())) n[k] = (n[k] || 0) + 1;
  });
  return n;
}

function fullDates_() {
  const ss = book_(), lim = limits_(ss), n = counts_(ss);
  const today = Utilities.formatDate(new Date(), 'America/Costa_Rica', 'yyyy-MM-dd');
  const keys = Object.keys(n).concat(Object.keys(lim.by)).filter(function (k, i, a) { return a.indexOf(k) === i && k >= today; });
  return keys.filter(function (k) { return (n[k] || 0) >= (k in lim.by ? lim.by[k] : lim.base); }).sort();
}

function isFull_(date) { return fullDates_().indexOf(date) >= 0; }

function logRow_(d, full) {
  const ss = book_();
  const items = d.items.map(function (i) {
    return i.qty + ' × ' + i.name + (i.option ? ' (' + i.option + ')' : '') + ' — ' + i.subtotal + (i.notes ? ' · Nota: ' + i.notes : '');
  }).join('\n');
  ss.getSheets()[0].appendRow([new Date(), d.ref, d.name, d.date || '', d.delivery || '', d.total || '', items,
    d.notes || '', d.lang || 'es', d.phone || '', d.email || '', d.factura ? 'Sí' : 'No', d.factura ? d.cedula || '' : '', d.factura ? d.fe_email || '' : '',
    /^\d{4}-\d{2}-\d{2}$/.test(String(d.fecha || '')) ? d.fecha : '', full ? 'Fecha llena' : '']);
}

function html_(d, full) {
  const e = esc_;
  const rows = d.items.map(function (i) {
    return '<tr><td style="padding:8px;border-bottom:1px solid #eee"><b>' + e(i.name) + '</b>' +
      (i.option ? '<br><span style="color:#777">' + e(i.option) + '</span>' : '') +
      (i.notes ? '<br><i style="color:#777">Nota: ' + e(i.notes) + '</i>' : '') + '</td>' +
      '<td style="padding:8px;border-bottom:1px solid #eee;text-align:center">' + e(i.qty) + '</td>' +
      '<td style="padding:8px;border-bottom:1px solid #eee;text-align:right;white-space:nowrap">' + e(i.subtotal) + '</td></tr>';
  }).join('');
  const field = function (k, v) { return v ? '<tr><td style="padding:4px 12px 4px 0;color:#777">' + k + '</td><td style="padding:4px 0">' + e(v) + '</td></tr>' : ''; };
  return '<div style="font-family:Arial,sans-serif;font-size:15px;color:#1b1b1b;max-width:620px">' +
    (full ? '<p style="background:#fff3cd;padding:10px;margin:0 0 12px"><b>Atención:</b> esta fecha ya tenía el máximo de pedidos (otro cliente pidió al mismo tiempo).</p>' : '') +
    '<h2 style="color:#a8102a;margin:0 0 4px">Nuevo pedido ' + e(d.ref) + '</h2>' +
    '<p style="margin:0 0 16px;color:#777">Desde el carrito de se-cafe.github.io' + (d.lang && d.lang !== 'es' ? ' (página en inglés)' : '') + '. El PDF va adjunto.</p>' +
    '<table style="border-collapse:collapse;margin-bottom:16px">' + field('Nombre', d.name) + field('Teléfono', d.phone) + field('Correo', d.email) + field('Fecha de entrega', d.date) +
    field('Entrega', d.delivery) +
    (d.factura ? field('Factura electrónica', 'Sí') + field('Cédula', d.cedula) + field('Correo para la factura', d.fe_email) : '') +
    field('Notas', d.notes) + '</table>' +
    '<table style="border-collapse:collapse;width:100%"><tr style="background:#fbecec;color:#a8102a">' +
    '<th style="padding:8px;text-align:left">Producto</th><th style="padding:8px">Cant.</th><th style="padding:8px;text-align:right">Subtotal</th></tr>' +
    rows + '</table>' +
    '<p style="font-size:18px;text-align:right;margin:16px 0"><b>Total: ' + e(d.total) + '</b></p>' +
    '<p style="color:#777;font-size:13px">El cliente también recibió el PDF y se le abrió WhatsApp con este pedido.</p></div>';
}

function esc_(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function safeFileName_(name, ref) {
  const n = String(name || '');
  return /^pedido-se-cafe-[\d-]+\.pdf$/.test(n) ? n : 'pedido-se-cafe-' + String(ref).slice(3) + '.pdf';
}

function reply_(ok, msg, extra) {
  const o = Object.assign({ ok: ok, msg: msg }, extra || {});
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
