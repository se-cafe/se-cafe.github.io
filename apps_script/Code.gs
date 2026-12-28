/**
 * Sé Café · pedidos del carrito
 *
 * Google Apps Script web app that receives the orders sent from the cart page of https://se-cafe.github.io
 * (block sc-cart) and, for each order:
 *   1. emails it, with the order PDF attached, to CONFIG.EMAIL (sent from the Google account that deploys it);
 *   2. adds a row to the "Pedidos Sé Café" spreadsheet (created in that account's Drive on the first order).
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
};

function doPost(e) {
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (d.website) return reply_(true, 'ignored');                 // honeypot filled: a bot
    const err = check_(d);
    if (err) return reply_(false, err);
    if (!underDailyLimit_()) return reply_(false, 'daily limit');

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
      subject: 'Nuevo pedido ' + d.ref + ' · ' + d.name,
      body: d.message,
      htmlBody: html_(d),
      attachments: pdf ? [pdf] : [],
      replyTo: validEmail_(d.email) ? d.email : undefined,   // "Reply" answers the customer when they gave an email
    });
    logRow_(d);
    return reply_(true, 'sent');
  } catch (ex) {
    console.error(ex);
    return reply_(false, 'error');
  }
}

/** Opening the web address in a browser shows this: a quick way to check the deployment works. */
function doGet() {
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

function logRow_(d) {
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
  const items = d.items.map(function (i) {
    return i.qty + ' × ' + i.name + (i.option ? ' (' + i.option + ')' : '') + ' — ' + i.subtotal + (i.notes ? ' · Nota: ' + i.notes : '');
  }).join('\n');
  ss.getSheets()[0].appendRow([new Date(), d.ref, d.name, d.date || '', d.delivery || '', d.total || '', items,
    d.notes || '', d.lang || 'es', d.phone || '', d.email || '', d.factura ? 'Sí' : 'No', d.factura ? d.cedula || '' : '', d.factura ? d.fe_email || '' : '']);
}

function html_(d) {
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

function reply_(ok, msg) {
  return ContentService.createTextOutput(JSON.stringify({ ok: ok, msg: msg })).setMimeType(ContentService.MimeType.JSON);
}
