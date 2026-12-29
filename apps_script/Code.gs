/**
 * Sé Café · pedidos del carrito
 *
 * Google Apps Script web app in the shop's Google account. For each order sent from the cart page of
 * https://se-cafe.github.io (block sc-cart) it:
 *   1. emails it, with the order PDF attached, to CONFIG.EMAIL (sent from the account that deploys it);
 *   2. adds a row to the "Pedidos Sé Café" spreadsheet (created in that account's Drive the first time);
 *   3. if the customer gave an email, sends them a copy (customerMail_): summary, PDF, deposit, change/cancel links.
 *
 * The spreadsheet is also where the shop runs things, without touching code:
 *   - "Configuración" tab: maximum per delivery date, pause switch, days of notice, days without deliveries,
 *     delivery times, deposit (percentage and from which total), SINPE Móvil details, cancellation policy, daily
 *     summary, reminders and review requests. Read by label (column A), so rows may be moved.
 *   - "Fechas especiales": dates with another maximum (0 closes the day). "Zonas de envío": courier fee by zone.
 *   - "Clientes de confianza": phone numbers that are not asked for a deposit. The list never leaves the sheet:
 *     the site asks about one number (?accion=cliente&tel=...) and gets only yes or no.
 *   - "Estado" column (dropdown): Nuevo › Adelanto pagado › Pagado completo › Entregado, or Cancelado, which frees
 *     the place. "Próximos" tab: the orders from today on, by date (a formula).
 * The site reads all of this from doGet (?accion=fechas) and refuses dates that are too soon, closed or full.
 * An order that still arrives against the rules (two customers at once, an old page) is kept, emailed and logged,
 * with the problem in the subject and in the "Aviso" column.
 *
 * Each order counts as many "points" as the site sends (1, more for custom cakes and dessert tables: `points:` in
 * data/products.yaml), and the maximum per date is in points.
 *
 * cadaHora() runs every hour once instalar() has been run from the editor: daily summary email to the shop,
 * reminder to customers (with an email) the day before, and a review request some days after "Entregado".
 *
 * The website posts JSON as text/plain (no-cors), so it cannot read the reply to a POST: it is only for testing.
 * Setup: apps_script/README.md. After changing this file, publish a new version of the deployment
 * (Deploy › Manage deployments › edit › Version: New version) so the web address stays the same.
 */

const CONFIG = {
  EMAIL: 'leida.marin.urena@gmail.com',  // where orders and the daily summary are emailed
  SENDER_NAME: 'Pedidos Sé Café',
  SHOP_NAME: 'Sé Café',
  SHOP_WHATSAPP: '8404 5619',
  MAX_PER_DAY: 45,                       // protects the daily Gmail quota if someone abuses the public address
  MAX_CUSTOMER_PER_DAY: 30,              // copies of the order to customers per day (one per address per day)
  SITE: 'https://se-cafe.github.io',     // for the "change or cancel" links in the customer's copy
  MAX_PDF_BYTES: 4 * 1024 * 1024,
  SHEET_NAME: 'Pedidos Sé Café',
  TZ: 'America/Costa_Rica',
  TAB_CONFIG: 'Configuración',
  TAB_DATES: 'Fechas especiales',
  TAB_ZONES: 'Zonas de envío',
  TAB_NEXT: 'Próximos',
  TAB_TRUSTED: 'Clientes de confianza',
  STATES: ['Nuevo', 'Adelanto pagado', 'Pagado completo', 'Entregado', 'Cancelado'],
  SETUP_VERSION: '4',                     // raise it to apply setup_ and style_ again on the next request
};

// Columns of the orders sheet (first tab), in order. COL.x is the 0-based index.
const HEADERS = ['Recibido', 'Referencia', 'Nombre', 'Fecha de entrega', 'Entrega', 'Total', 'Productos', 'Notas',
  'Idioma de la página', 'Teléfono', 'Correo', 'Factura electrónica', 'Cédula', 'Correo para la factura',
  'Fecha (AAAA-MM-DD)', 'Estado', 'Puntos', 'Aviso', 'Hora de entrega', 'Zona de envío', 'Adelanto',
  'Recordatorio enviado', 'Reseña pedida'];
const COL = { recibido: 0, ref: 1, nombre: 2, fechaTxt: 3, entrega: 4, total: 5, productos: 6, notas: 7, idioma: 8,
  tel: 9, correo: 10, factura: 11, cedula: 12, feCorreo: 13, fecha: 14, estado: 15, puntos: 16, aviso: 17, hora: 18,
  zona: 19, adelanto: 20, recordatorio: 21, resena: 22 };

// Configuración tab: [key, label in column A, default, explanation in column C].
const SETTINGS = [
  ['max', 'Máximo de pedidos por fecha', 7, 'Un pedido común cuenta 1; un pastel personalizado 2 y una mesa de dulces 3. 0 = no recibir pedidos.'],
  ['pause', 'Pausar pedidos (Sí/No)', 'No', 'Sí: el sitio no deja enviar pedidos y muestra el mensaje de abajo (vacaciones, enfermedad).'],
  ['pauseMsg', 'Mensaje cuando los pedidos están en pausa', 'Por ahora no estamos recibiendo pedidos en línea. Escribinos por WhatsApp.', ''],
  ['lead', 'Días de anticipación', 2, 'Días mínimos entre hoy y la fecha de entrega.'],
  ['leadCustom', 'Días de anticipación para pedidos personalizados', 5, 'Pasteles y regalos personalizados, mesas de dulces y el formulario de pedidos personalizados.'],
  ['closedDays', 'Días sin entregas', '', 'Días de la semana separados por coma, por ejemplo: lunes, domingo.'],
  ['slots', 'Horarios de entrega', 'Mañana, Tarde', 'Opciones separadas por coma. Vacío = no se pregunta la hora.'],
  ['deposit', 'Adelanto para confirmar (%)', 50, '0 = no se pide adelanto. Los teléfonos de la pestaña "Clientes de confianza" no pagan adelanto.'],
  ['depositMin', 'Adelanto solo para pedidos de más de (₡)', 0, '0 = todos los pedidos. Si se pone un monto, los pedidos de ese monto o menos no piden adelanto.'],
  ['sinpe', 'SINPE Móvil: número', '', 'Vacío: al cliente se le dice que le envían los datos por WhatsApp.'],
  ['sinpeName', 'SINPE Móvil: a nombre de', '', ''],
  ['hold', 'Horas para pagar el adelanto', '', 'Si se llena, un pedido con adelanto que sigue "Nuevo" después de estas horas deja libre su campo. Vacío = nunca.'],
  ['policy', 'Política de cancelación', '', 'Se muestra en el carrito, la confirmación y el PDF. Ej.: Si cancelás con menos de 3 días de anticipación, el adelanto no se devuelve.'],
  ['summaryHour', 'Resumen diario por correo: hora (0-23)', 18, 'Correo con los pedidos de mañana y los adelantos pendientes. Vacío = sin resumen.'],
  ['reminder', 'Recordatorio al cliente el día antes (Sí/No)', 'Sí', 'Solo a los clientes que dieron su correo.'],
  ['reviewUrl', 'Enlace para reseñas de Google', '', 'Vacío = no se pide reseña.'],
  ['reviewDays', 'Días después de la entrega para pedir la reseña', 2, 'Solo pedidos en estado "Entregado" con correo.'],
];

// ---------- web app ----------

function doPost(e) {
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (d.website) return reply_(true, 'ignored');                 // honeypot filled: a bot
    const err = check_(d);
    if (err) return reply_(false, err);
    if (!underDailyLimit_()) return reply_(false, 'daily limit');
    d.fecha = isoOk_(d.fecha) ? d.fecha : '';
    d.puntos = Math.max(1, Math.min(50, Math.round(Number(d.puntos) || 1)));
    d.adelanto = String(d.adelanto || '').slice(0, 80);

    let pdf = null;
    if (d.pdf) {
      const bytes = Utilities.base64Decode(d.pdf);
      if (bytes.length <= CONFIG.MAX_PDF_BYTES) pdf = Utilities.newBlob(bytes, 'application/pdf', safeFileName_(d.file, d.ref));
    }

    // Check and log under a lock, so two orders at the same moment cannot both take the last place unnoticed.
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    let avisos;
    try {
      const ss = book_();
      if (trusted_(ss, d.phone)) d.adelanto = 'No: cliente de confianza';
      avisos = d.fecha ? problems_(availability_(ss), d.fecha, d.puntos, !!d.personalizado) : [];
      logRow_(ss, d, avisos);
      CacheService.getScriptCache().remove('avail');
    } finally {
      lock.releaseLock();
    }

    MailApp.sendEmail({
      to: CONFIG.EMAIL,
      name: CONFIG.SENDER_NAME,
      subject: (avisos.length ? 'REVISAR (' + avisos.join(', ') + ') · ' : '') + 'Nuevo pedido ' + d.ref + ' · ' + d.name,
      body: (avisos.length ? 'Atención: ' + avisos.join(', ') + '.\n\n' : '') + d.message,
      htmlBody: html_(d, avisos),
      attachments: pdf ? [pdf] : [],
      replyTo: validEmail_(d.email) ? d.email : undefined,   // "Reply" answers the customer when they gave an email
    });
    // Copy to the customer, when they gave an email (its own failure does not touch the order).
    try { customerMail_(d, pdf); } catch (ex) { console.error(ex); }
    return reply_(true, avisos.length ? 'sent, ' + avisos.join(', ') : 'sent');
  } catch (ex) {
    console.error(ex);
    return reply_(false, 'error');
  }
}

/**
 * ?accion=fechas: everything the site needs to accept a date and show the deposit (cached for one minute):
 * {ok, today, max, left: {date: places left}, paused, pauseMsg, lead, leadCustom, closed: [weekday 0-6],
 *  slots, deposit, depositMin, sinpe, sinpeName, policy, zones: [{name, fee}]}.
 * Without it, opening the web address in a browser shows a line of text: a quick way to check it works.
 */
function doGet(e) {
  // ?accion=cliente&tel=...: whether this phone is in "Clientes de confianza" (no deposit). Only yes or no.
  if (e && e.parameter && e.parameter.accion === 'cliente') {
    try {
      return reply_(true, '', { trusted: trusted_(book_(), e.parameter.tel) });
    } catch (ex) {
      console.error(ex);
      return reply_(false, 'error', { trusted: false });
    }
  }
  if (e && e.parameter && e.parameter.accion === 'fechas') {
    try {
      const cache = CacheService.getScriptCache();
      let json = cache.get('avail');
      if (!json) {
        json = JSON.stringify(Object.assign({ ok: true }, availability_(book_())));
        cache.put('avail', json, 60);
      }
      return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
    } catch (ex) {
      console.error(ex);
      return reply_(false, 'error');
    }
  }
  return ContentService.createTextOutput('Sé Café: recepción de pedidos activa.');
}

// ---------- run from the editor ----------

/** Run once (select "probar" › Run): asks for the permissions and sends a test email. Its row has no date, so it never counts. */
function probar() {
  const r = doPost({ postData: { contents: JSON.stringify({
    ref: 'SC-000000-0000', name: 'Prueba', phone: '8888 8888', email: '', date: 'lunes, 1 de enero', delivery: 'Retiro personal',
    notes: 'Pedido de prueba desde el editor de Apps Script.', total: '₡5.000',
    items: [{ qty: 1, name: 'Alfajores', option: 'Caja de 3', subtotal: '₡5.000', notes: '' }],
    message: 'Pedido de prueba desde el editor de Apps Script. No preparar.',
  }) } });
  console.log(r.getContent());
}

/** Run once (select "instalar" › Run): sets up the spreadsheet's tabs and the hourly job (summary, reminders, reviews). */
function instalar() {
  PropertiesService.getScriptProperties().deleteProperty('setup');
  book_();
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'cadaHora') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('cadaHora').timeBased().everyHours(1).create();
  console.log('Listo: el resumen, los recordatorios y las reseñas quedan activos.');
}

/** Sends the daily summary now, whatever the hour (to see what it looks like). */
function probarResumen() {
  const ss = book_();
  console.log(resumen_(ss, settings_(ss), true));
}

// ---------- hourly job ----------

function cadaHora() {
  const ss = book_(), s = settings_(ss), props = PropertiesService.getScriptProperties();
  const hour = Number(Utilities.formatDate(new Date(), CONFIG.TZ, 'H')), today = todayIso_();
  if (s.summaryHour !== '' && hour === Number(s.summaryHour) && props.getProperty('summaryDay') !== today) {
    resumen_(ss, s, false);
    props.setProperty('summaryDay', today);
  }
  if (hour >= 8 && hour < 20) {   // customer emails only in the daytime
    if (yes_(s.reminder)) reminders_(ss);
    if (s.reviewUrl) reviews_(ss, s);
  }
}

function orders_(ss) {
  const sh = ss.getSheets()[0], tz = ss.getSpreadsheetTimeZone();
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, HEADERS.length).getValues().map(function (r, i) {
    return { row: i + 2, r: r, fecha: iso_(r[COL.fecha], tz), estado: String(r[COL.estado] || '').trim() };
  });
}

function resumen_(ss, s, always) {
  const tomorrow = addDays_(todayIso_(), 1), week = addDays_(todayIso_(), 7);
  const all = orders_(ss).filter(function (o) { return o.fecha && !/^cancel/i.test(o.estado); });
  const next = all.filter(function (o) { return o.fecha === tomorrow; });
  const owing = all.filter(function (o) { return o.fecha >= todayIso_() && o.fecha <= week && due_(o.r[COL.adelanto]) && (o.estado === '' || o.estado === 'Nuevo'); });
  if (!next.length && !owing.length && !always) return 'nada que enviar';
  const e = esc_;
  const row = function (o) {
    const r = o.r;
    return '<tr><td style="padding:8px;border-bottom:1px solid #eee;vertical-align:top"><b>' + e(r[COL.nombre]) + '</b><br>' + e(r[COL.tel]) +
      '<br><span style="color:#777">' + e(r[COL.ref]) + ' · ' + e(o.estado || 'Nuevo') + '</span></td>' +
      '<td style="padding:8px;border-bottom:1px solid #eee;vertical-align:top">' + e(r[COL.productos]).replace(/\n/g, '<br>') + '</td>' +
      '<td style="padding:8px;border-bottom:1px solid #eee;vertical-align:top">' + e(r[COL.entrega]) + (r[COL.hora] ? '<br>' + e(r[COL.hora]) : '') +
      (r[COL.zona] ? '<br>' + e(r[COL.zona]) : '') + (r[COL.notas] ? '<br><i>' + e(r[COL.notas]) + '</i>' : '') + '</td>' +
      '<td style="padding:8px;border-bottom:1px solid #eee;vertical-align:top;white-space:nowrap">' + e(r[COL.total]) +
      (r[COL.adelanto] ? '<br><span style="color:#777">Adelanto ' + e(r[COL.adelanto]) + '</span>' : '') + '</td></tr>';
  };
  const table = function (list) {
    return '<table style="border-collapse:collapse;width:100%;font-size:14px"><tr style="background:#fbecec;color:#a8102a">' +
      '<th style="padding:8px;text-align:left">Cliente</th><th style="padding:8px;text-align:left">Productos</th>' +
      '<th style="padding:8px;text-align:left">Entrega</th><th style="padding:8px;text-align:left">Total</th></tr>' + list.map(row).join('') + '</table>';
  };
  const day = longDate_(tomorrow);
  const html = '<div style="font-family:Arial,sans-serif;color:#1b1b1b;max-width:720px">' +
    '<h2 style="color:#a8102a;margin:0 0 12px">Pedidos para mañana, ' + e(day) + '</h2>' +
    (next.length ? table(next) : '<p>Mañana no hay pedidos.</p>') +
    (owing.length ? '<h3 style="color:#a8102a;margin:24px 0 8px">Adelantos pendientes (próximos 7 días)</h3>' + table(owing) : '') +
    '<p style="color:#777;font-size:13px">Cuando llegue un adelanto, cambiá el Estado del pedido en la hoja a "Adelanto pagado".</p></div>';
  MailApp.sendEmail({ to: CONFIG.EMAIL, name: CONFIG.SENDER_NAME, subject: 'Pedidos de mañana (' + next.length + ') · ' + day,
    body: 'Pedidos para mañana: ' + next.length + '. Adelantos pendientes: ' + owing.length + '.', htmlBody: html });
  return 'enviado';
}

function reminders_(ss) {
  const sh = ss.getSheets()[0], tomorrow = addDays_(todayIso_(), 1);
  orders_(ss).forEach(function (o) {
    const r = o.r;
    if (o.fecha !== tomorrow || /^cancel/i.test(o.estado) || r[COL.recordatorio] || !validEmail_(r[COL.correo])) return;
    const first = String(r[COL.nombre]).split(' ')[0];
    const body = 'Hola ' + first + ':\n\nTe recordamos que tu pedido ' + r[COL.ref] + ' es para mañana, ' + longDate_(tomorrow) + '.\n' +
      'Entrega: ' + r[COL.entrega] + (r[COL.hora] ? ', ' + r[COL.hora] : '') + '\n\n' + r[COL.productos] + '\n\n' +
      'Si necesitás cambiar algo, escribinos por WhatsApp al ' + CONFIG.SHOP_WHATSAPP + '.\n\n¡Gracias por tu pedido!\n' + CONFIG.SHOP_NAME;
    MailApp.sendEmail({ to: r[COL.correo], name: CONFIG.SHOP_NAME, subject: 'Tu pedido de ' + CONFIG.SHOP_NAME + ' es mañana', body: body, replyTo: CONFIG.EMAIL });
    sh.getRange(o.row, COL.recordatorio + 1).setValue(new Date());
  });
}

function reviews_(ss, s) {
  const sh = ss.getSheets()[0], day = addDays_(todayIso_(), -Math.max(0, Number(s.reviewDays) || 0));
  orders_(ss).forEach(function (o) {
    const r = o.r;
    if (o.estado !== 'Entregado' || !o.fecha || o.fecha > day || r[COL.resena] || !validEmail_(r[COL.correo])) return;
    if (o.fecha < addDays_(day, -7)) return;   // old orders marked late: do not ask weeks afterwards
    const first = String(r[COL.nombre]).split(' ')[0];
    const body = 'Hola ' + first + ':\n\n¡Gracias por tu pedido! Esperamos que lo hayan disfrutado.\n\n' +
      'Si te gustó, nos ayudaría muchísimo una reseña en Google (toma un minuto):\n' + s.reviewUrl + '\n\n' +
      'Somos un emprendimiento pequeño y cada reseña hace que más personas nos encuentren.\n\n' + CONFIG.SHOP_NAME;
    MailApp.sendEmail({ to: r[COL.correo], name: CONFIG.SHOP_NAME, subject: '¿Qué tal estuvo tu pedido de ' + CONFIG.SHOP_NAME + '?', body: body, replyTo: CONFIG.EMAIL });
    sh.getRange(o.row, COL.resena + 1).setValue(new Date());
  });
}

// ---------- availability ----------

function availability_(ss) {
  const s = settings_(ss), special = specialDates_(ss), n = counts_(ss, s), today = todayIso_();
  const left = {};
  Object.keys(n).concat(Object.keys(special)).forEach(function (k) {
    if (k >= today) left[k] = Math.max(0, (k in special ? special[k] : s.max) - (n[k] || 0));
  });
  const zones = [];
  const z = ss.getSheetByName(CONFIG.TAB_ZONES);
  if (z && z.getLastRow() >= 2) {
    z.getRange(2, 1, z.getLastRow() - 1, 2).getValues().forEach(function (r) {
      const fee = Number(String(r[1]).replace(/[^\d]/g, ''));
      if (String(r[0]).trim() && String(r[1]).trim() !== '' && !isNaN(fee)) zones.push({ name: String(r[0]).trim(), fee: fee });
    });
  }
  return {
    today: today, max: s.max, left: left,
    paused: yes_(s.pause) || s.max <= 0, pauseMsg: String(s.pauseMsg || ''),
    lead: num_(s.lead, 0), leadCustom: num_(s.leadCustom, num_(s.lead, 0)),
    closed: weekdays_(s.closedDays), slots: list_(s.slots),
    deposit: num_(s.deposit, 0), depositMin: num_(s.depositMin, 0),
    sinpe: String(s.sinpe || '').trim(), sinpeName: String(s.sinpeName || '').trim(), policy: String(s.policy || '').trim(),
    zones: zones,
  };
}

/** What is wrong with an order for this date, if anything (same rules as the site). */
function problems_(a, fecha, pts, custom) {
  const out = [];
  if (a.paused) out.push('pedidos en pausa');
  if (fecha < addDays_(a.today, custom ? a.leadCustom : a.lead)) out.push('menos anticipación de la pedida');
  if (a.closed.indexOf(weekday_(fecha)) >= 0) out.push('día sin entregas');
  if ((fecha in a.left ? a.left[fecha] : a.max) < pts) out.push('fecha llena');
  return out;
}

/** Points per delivery date, leaving out cancelled orders and, if set, unpaid ones past the deposit deadline. */
function counts_(ss, s) {
  const n = {}, hold = num_(s.hold, 0), now = Date.now();
  orders_(ss).forEach(function (o) {
    if (!o.fecha || /^cancel/i.test(o.estado)) return;
    const r = o.r;
    if (hold > 0 && due_(r[COL.adelanto]) && (o.estado === '' || o.estado === 'Nuevo') &&
        r[COL.recibido] instanceof Date && now - r[COL.recibido].getTime() > hold * 3600 * 1000) return;
    n[o.fecha] = (n[o.fecha] || 0) + (Number(r[COL.puntos]) || 1);
  });
  return n;
}

function specialDates_(ss) {
  const out = {}, c = ss.getSheetByName(CONFIG.TAB_DATES);
  if (!c || c.getLastRow() < 2) return out;
  const tz = ss.getSpreadsheetTimeZone();
  c.getRange(2, 1, c.getLastRow() - 1, 2).getValues().forEach(function (r) {
    const k = iso_(r[0], tz);
    if (k && r[1] !== '' && !isNaN(Number(r[1]))) out[k] = Number(r[1]);
  });
  return out;
}

/** {key: value} from the Configuración tab, by label (a missing row takes its default; a blank cell stays blank). */
function settings_(ss) {
  const c = ss.getSheetByName(CONFIG.TAB_CONFIG), byLabel = {};
  if (c && c.getLastRow() >= 1) {
    c.getRange(1, 1, c.getLastRow(), 2).getValues().forEach(function (r) { byLabel[String(r[0]).trim()] = r[1]; });
  }
  const s = {};
  SETTINGS.forEach(function (x) { s[x[0]] = x[1] in byLabel ? byLabel[x[1]] : x[2]; });
  s.max = num_(s.max, 7);
  return s;
}

// ---------- spreadsheet ----------

/** The orders spreadsheet, with its columns and tabs set up (once per SETUP_VERSION). */
function book_() {
  const props = PropertiesService.getScriptProperties();
  let ss = null;
  // sheetId may be the spreadsheet's ID or its whole address (…/spreadsheets/d/<ID>/edit…): take the ID.
  const raw = String(props.getProperty('sheetId') || '').trim();
  const m = raw.match(/\/d\/([A-Za-z0-9_-]{20,})/) || raw.match(/^([A-Za-z0-9_-]{20,})$/);
  if (raw) {
    // A sheetId that is set but cannot be opened is an error, not a reason to start an empty spreadsheet.
    try { ss = SpreadsheetApp.openById(m ? m[1] : raw); ss.getSheets(); }
    catch (ex) {
      throw new Error('No se pudo abrir la hoja de "sheetId" (' + raw + '). En Configuración del proyecto › Propiedades del ' +
        'script, poné solo el ID de la hoja (la parte entre /d/ y /edit de su dirección), sin espacios, de una hoja de esta cuenta. ' + ex.message);
    }
    if (m && m[1] !== raw) props.setProperty('sheetId', m[1]);   // store the clean ID
  }
  if (!ss) {
    ss = SpreadsheetApp.create(CONFIG.SHEET_NAME);
    ss.getSheets()[0].setFrozenRows(1);
    props.setProperty('sheetId', ss.getId());
    props.deleteProperty('setup');
  }
  if (props.getProperty('setup') !== CONFIG.SETUP_VERSION || !ss.getSheetByName(CONFIG.TAB_CONFIG)) {
    setup_(ss);
    props.setProperty('setup', CONFIG.SETUP_VERSION);
  }
  return ss;
}

function setup_(ss) {
  const sh = ss.getSheets()[0];
  // header row: fill in the missing column names (older sheets have fewer)
  const head = sh.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  if (head.some(function (h, i) { return h !== HEADERS[i]; })) sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  sh.setFrozenRows(1);

  // Estado: dropdown and colours
  const states = sh.getRange(2, COL.estado + 1, sh.getMaxRows() - 1, 1);
  states.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(CONFIG.STATES, true).setAllowInvalid(true).build());
  const colours = { 'Nuevo': '#fff3cd', 'Adelanto pagado': '#d9ead3', 'Pagado completo': '#b6d7a8', 'Entregado': '#cfe2f3', 'Cancelado': '#eeeeee' };
  const rules = sh.getConditionalFormatRules().filter(function (r) {
    return !r.getRanges().some(function (g) { return g.getColumn() === COL.estado + 1; });
  });
  Object.keys(colours).forEach(function (k) {
    rules.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(k).setBackground(colours[k]).setRanges([states]).build());
  });
  sh.setConditionalFormatRules(rules);

  // Configuración: older versions had the special dates under the maximum (row 3 header, rows 4+)
  let c = ss.getSheetByName(CONFIG.TAB_CONFIG);
  let d = ss.getSheetByName(CONFIG.TAB_DATES);
  if (!d) {
    d = ss.insertSheet(CONFIG.TAB_DATES, ss.getNumSheets());
    d.getRange('A1:C1').setValues([['Fecha (AAAA-MM-DD)', 'Máximo (0 = no recibir pedidos)', 'Nota']]).setFontWeight('bold');
    d.getRange('A2:A').setNumberFormat('yyyy-mm-dd');
    d.setFrozenRows(1); d.setColumnWidth(1, 180); d.setColumnWidth(2, 240); d.setColumnWidth(3, 260);
    if (c && /^Fechas con otro/.test(String(c.getRange('A3').getValue())) && c.getLastRow() >= 4) {
      const old = c.getRange(4, 1, c.getLastRow() - 3, 3).getValues().filter(function (r) { return r[0] !== ''; });
      if (old.length) d.getRange(2, 1, old.length, 3).setValues(old);
    }
  }
  if (c && /^Fechas con otro/.test(String(c.getRange('A3').getValue()))) c.getRange(2, 1, Math.max(1, c.getLastRow() - 1), 3).clearContent().setFontWeight('normal');
  if (!c) c = ss.insertSheet(CONFIG.TAB_CONFIG, ss.getNumSheets());
  const labels = c.getLastRow() ? c.getRange(1, 1, c.getLastRow(), 1).getValues().map(function (r) { return String(r[0]).trim(); }) : [];
  const add = SETTINGS.filter(function (x) { return labels.indexOf(x[1]) < 0; }).map(function (x) { return [x[1], x[2], x[3]]; });
  if (add.length) {
    const start = labels.filter(String).length ? c.getLastRow() + 1 : 1;
    c.getRange(start, 1, add.length, 3).setValues(add);
  }
  c.getRange(1, 1, c.getLastRow(), 1).setFontWeight('bold');
  c.getRange(1, 3, c.getLastRow(), 1).setFontColor('#777777').setWrap(true);
  c.setColumnWidth(1, 330); c.setColumnWidth(2, 220); c.setColumnWidth(3, 420);

  if (!ss.getSheetByName(CONFIG.TAB_TRUSTED)) {
    const t = ss.insertSheet(CONFIG.TAB_TRUSTED, ss.getNumSheets());
    t.getRange('A1:C1').setValues([['Teléfono', 'Nombre', 'Nota: estos clientes no pagan adelanto. El teléfono como lo escriben en el carrito (8888 8888 o +506 8888 8888).']]).setFontWeight('bold');
    t.getRange('A:A').setNumberFormat('@');
    t.setFrozenRows(1); t.setColumnWidth(1, 180); t.setColumnWidth(2, 240);
  }
  if (!ss.getSheetByName(CONFIG.TAB_ZONES)) {
    const z = ss.insertSheet(CONFIG.TAB_ZONES, ss.getNumSheets());
    z.getRange('A1:C1').setValues([['Zona', 'Costo del envío (₡)', 'Nota: los clientes de zonas que no están aquí escogen "Otra zona" y el costo se confirma por WhatsApp.']]).setFontWeight('bold');
    z.setFrozenRows(1); z.setColumnWidth(1, 260); z.setColumnWidth(2, 180);
  }
  let p = ss.getSheetByName(CONFIG.TAB_NEXT);
  if (!p) p = ss.insertSheet(CONFIG.TAB_NEXT, 1);
  const src = "'" + sh.getName().replace(/'/g, "''") + "'!A:W";
  p.getRange('A1').setFormula('=QUERY(' + src + ', "select O, S, C, J, E, T, G, F, U, P, H where O >= date \'"&TEXT(TODAY(),"yyyy-mm-dd")&"\' and (P is null or P <> \'Cancelado\') order by O, S", 1)');
  p.setFrozenRows(1);
  p.getRange('A:A').setNumberFormat('ddd d mmm');
  style_(ss);
}

// ---------- look of the spreadsheet (the site's colours: Sé Café red and soft pink) ----------

const LOOK = { red: '#a8102a', pink: '#fbecec', band: '#fdf6f6', ink: '#1b1b1b', muted: '#777777', cream: '#fff7e0', line: '#e8cfd3' };

/** A tab's header row: red, white bold text, taller, frozen. */
function styleHead_(sh, cols) {
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, cols).setBackground(LOOK.red).setFontColor('#ffffff').setFontWeight('bold')
    .setVerticalAlignment('middle').setWrap(true);
  sh.setRowHeight(1, 40);
}

/** Alternate row colours on a tab (replaces any earlier banding). */
function band_(sh, cols) {
  sh.getBandings().forEach(function (b) { b.remove(); });
  sh.getRange(1, 1, sh.getMaxRows(), cols).applyRowBanding()
    .setHeaderRowColor(LOOK.red).setFirstRowColor('#ffffff').setSecondRowColor(LOOK.band);
}

function widths_(sh, list) { list.forEach(function (w, i) { if (w) sh.setColumnWidth(i + 1, w); }); }

function style_(ss) {
  const n = HEADERS.length;
  // Orders
  const sh = ss.getSheets()[0];
  sh.setTabColor(LOOK.red);
  band_(sh, n); styleHead_(sh, n);
  const body = sh.getRange(2, 1, sh.getMaxRows() - 1, n);
  body.setVerticalAlignment('top').setFontColor(LOOK.ink);
  widths_(sh, [130, 135, 170, 190, 150, 110, 340, 220, 80, 110, 200, 80, 110, 200, 110, 140, 70, 200, 110, 150, 150, 130, 130]);
  [COL.productos, COL.notas, COL.fechaTxt, COL.aviso, COL.entrega].forEach(function (c) { sh.getRange(2, c + 1, sh.getMaxRows() - 1, 1).setWrap(true); });
  sh.getRange(2, COL.recibido + 1, sh.getMaxRows() - 1, 1).setNumberFormat('d mmm yyyy, h:mm');
  sh.getRange(2, COL.fecha + 1, sh.getMaxRows() - 1, 1).setNumberFormat('ddd d mmm yyyy');
  [COL.recordatorio, COL.resena].forEach(function (c) { sh.getRange(2, c + 1, sh.getMaxRows() - 1, 1).setNumberFormat('d mmm, h:mm').setFontColor(LOOK.muted); });
  sh.getRange(2, COL.ref + 1, sh.getMaxRows() - 1, 1).setFontColor(LOOK.muted);
  [COL.nombre, COL.total].forEach(function (c) { sh.getRange(2, c + 1, sh.getMaxRows() - 1, 1).setFontWeight('bold'); });
  [COL.puntos, COL.factura, COL.idioma].forEach(function (c) { sh.getRange(2, c + 1, sh.getMaxRows() - 1, 1).setHorizontalAlignment('center'); });
  sh.getRange(2, COL.estado + 1, sh.getMaxRows() - 1, 1).setFontWeight('bold').setHorizontalAlignment('center');
  // "Aviso" filled in: orange, so orders to check stand out (this rule and the Estado colours are replaced, not stacked)
  const aviso = sh.getRange(2, COL.aviso + 1, sh.getMaxRows() - 1, 1);
  const rules = sh.getConditionalFormatRules().filter(function (r) {
    return !r.getRanges().some(function (g) { return g.getColumn() === COL.aviso + 1; });
  });
  rules.push(SpreadsheetApp.newConditionalFormatRule().whenCellNotEmpty().setBackground('#fde2c0').setFontColor('#8a4b00').setBold(true).setRanges([aviso]).build());
  sh.setConditionalFormatRules(rules);

  // Próximos (the orders to come)
  const p = ss.getSheetByName(CONFIG.TAB_NEXT);
  if (p) {
    p.setTabColor('#2e7d32');
    band_(p, 11); styleHead_(p, 11);
    p.getRange(2, 1, p.getMaxRows() - 1, 11).setVerticalAlignment('top').setWrap(true);
    p.getRange(2, 1, p.getMaxRows() - 1, 1).setFontWeight('bold').setFontColor(LOOK.red);
    widths_(p, [120, 100, 170, 110, 150, 150, 340, 110, 150, 140, 220]);
  }

  // Configuración: labels bold, the values to change on a cream background, explanations grey
  const c = ss.getSheetByName(CONFIG.TAB_CONFIG);
  if (c && c.getLastRow()) {
    const rows = c.getLastRow();
    c.setTabColor('#555555');
    c.getRange(1, 1, rows, 3).setVerticalAlignment('middle');
    c.getRange(1, 1, rows, 1).setFontWeight('bold').setFontColor(LOOK.ink).setWrap(true);
    c.getRange(1, 2, rows, 1).setBackground(LOOK.cream).setFontWeight('bold').setFontColor(LOOK.red).setHorizontalAlignment('center').setWrap(true)
      .setBorder(true, true, true, true, true, false, LOOK.line, SpreadsheetApp.BorderStyle.SOLID);
    c.getRange(1, 3, rows, 1).setFontColor(LOOK.muted).setFontStyle('italic').setWrap(true);
    for (let r = 1; r <= rows; r++) c.setRowHeight(r, 34);
    widths_(c, [330, 220, 420]);
  }

  // Small tabs: Fechas especiales, Zonas de envío, Clientes de confianza
  [[CONFIG.TAB_DATES, '#e0a100'], [CONFIG.TAB_ZONES, '#1565c0'], [CONFIG.TAB_TRUSTED, '#6a1b9a']].forEach(function (x) {
    const t = ss.getSheetByName(x[0]);
    if (!t) return;
    t.setTabColor(x[1]);
    band_(t, 3); styleHead_(t, 3);
    t.getRange(1, 3, t.getMaxRows(), 1).setWrap(true);
    t.getRange(2, 2, t.getMaxRows() - 1, 1).setFontWeight('bold').setHorizontalAlignment('center');
    if (x[0] === CONFIG.TAB_ZONES) t.getRange(2, 2, t.getMaxRows() - 1, 1).setNumberFormat('"₡"#,##0');
    widths_(t, [220, 200, 420]);
  });
}

function logRow_(ss, d, avisos) {
  const items = d.items.map(function (i) {
    return i.qty + ' × ' + i.name + (i.option ? ' (' + i.option + ')' : '') + ' — ' + i.subtotal + (i.notes ? ' · Nota: ' + i.notes : '');
  }).join('\n');
  const row = [];
  row[COL.recibido] = new Date(); row[COL.ref] = d.ref; row[COL.nombre] = d.name; row[COL.fechaTxt] = d.date || '';
  row[COL.entrega] = d.delivery || ''; row[COL.total] = d.total || ''; row[COL.productos] = items; row[COL.notas] = d.notes || '';
  row[COL.idioma] = d.lang || 'es'; row[COL.tel] = d.phone || ''; row[COL.correo] = d.email || '';
  row[COL.factura] = d.factura ? 'Sí' : 'No'; row[COL.cedula] = d.factura ? d.cedula || '' : ''; row[COL.feCorreo] = d.factura ? d.fe_email || '' : '';
  row[COL.fecha] = d.fecha; row[COL.estado] = d.fecha ? 'Nuevo' : ''; row[COL.puntos] = d.puntos;
  row[COL.aviso] = avisos.join(', '); row[COL.hora] = d.hora || ''; row[COL.zona] = d.zona || ''; row[COL.adelanto] = d.adelanto || '';
  row[COL.recordatorio] = ''; row[COL.resena] = '';
  ss.getSheets()[0].appendRow(row);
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
    const today = todayIso_();
    const n = props.getProperty('day') === today ? Number(props.getProperty('count') || 0) : 0;
    if (n >= CONFIG.MAX_PER_DAY) return false;
    props.setProperties({ day: today, count: String(n + 1) });
    return true;
  } finally {
    lock.releaseLock();
  }
}

/** The last 8 digits of a phone number (Costa Rican numbers with or without +506). */
function phoneKey_(s) { const d = String(s || '').replace(/\D/g, ''); return d.length >= 8 ? d.slice(-8) : ''; }

function trusted_(ss, phone) {
  const k = phoneKey_(phone), t = ss.getSheetByName(CONFIG.TAB_TRUSTED);
  if (!k || !t || t.getLastRow() < 2) return false;
  return t.getRange(2, 1, t.getLastRow() - 1, 1).getValues().some(function (r) { return phoneKey_(r[0]) === k; });
}

/** Whether the Adelanto cell asks for a deposit (empty or "No: ..." does not). */
function due_(v) { return !!v && !/^no\b/i.test(String(v).trim()); }

function validEmail_(s) { return typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s); }
function isoOk_(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')); }
function yes_(v) { return /^(s[ií]|yes|true|1)$/i.test(String(v).trim()); }
function num_(v, def) { return v === '' || v == null || isNaN(Number(v)) ? def : Number(v); }
function list_(v) { return String(v || '').split(',').map(function (x) { return x.trim(); }).filter(String); }
function todayIso_() { return Utilities.formatDate(new Date(), CONFIG.TZ, 'yyyy-MM-dd'); }

/** A cell holding a date (Sheets turns '2027-01-05' into one) or text, as 'yyyy-MM-dd'. */
function iso_(v, tz) {
  if (v instanceof Date) return Utilities.formatDate(v, tz, 'yyyy-MM-dd');
  const m = String(v || '').trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  return m ? m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2) : '';
}
function utc_(iso) { const p = iso.split('-'); return new Date(Date.UTC(+p[0], p[1] - 1, +p[2])); }
function addDays_(iso, n) { const d = utc_(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function weekday_(iso) { return utc_(iso).getUTCDay(); }
function longDate_(iso) {
  const days = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
  const d = utc_(iso);
  return days[d.getUTCDay()] + ' ' + d.getUTCDate() + ' de ' + months[d.getUTCMonth()];
}
/** "lunes, domingo" (with or without accents, or in English) as [1, 0]. */
function weekdays_(v) {
  const names = { domingo: 0, sunday: 0, lunes: 1, monday: 1, martes: 2, tuesday: 2, miercoles: 3, wednesday: 3,
    jueves: 4, thursday: 4, viernes: 5, friday: 5, sabado: 6, saturday: 6 };
  return list_(v).map(function (x) {
    return names[x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')];
  }).filter(function (x) { return x !== undefined; });
}

function html_(d, avisos) {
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
    (avisos.length ? '<p style="background:#fff3cd;padding:10px;margin:0 0 12px"><b>Revisar:</b> ' + e(avisos.join(', ')) +
      '. El pedido llegó igual (por ejemplo, dos clientes al mismo tiempo); decidí si lo aceptás.</p>' : '') +
    '<h2 style="color:#a8102a;margin:0 0 4px">Nuevo pedido ' + e(d.ref) + '</h2>' +
    '<p style="margin:0 0 16px;color:#777">Desde el carrito de se-cafe.github.io' + (d.lang && d.lang !== 'es' ? ' (página en inglés)' : '') + '. El PDF va adjunto.</p>' +
    '<table style="border-collapse:collapse;margin-bottom:16px">' + field('Nombre', d.name) + field('Teléfono', d.phone) + field('Correo', d.email) + field('Fecha de entrega', d.date) +
    field('Hora', d.hora) + field('Entrega', d.delivery) + field('Zona de envío', d.zona) + field('Adelanto', d.adelanto) +
    (d.factura ? field('Factura electrónica', 'Sí') + field('Cédula', d.cedula) + field('Correo para la factura', d.fe_email) : '') +
    field('Notas', d.notes) + '</table>' +
    '<table style="border-collapse:collapse;width:100%"><tr style="background:#fbecec;color:#a8102a">' +
    '<th style="padding:8px;text-align:left">Producto</th><th style="padding:8px">Cant.</th><th style="padding:8px;text-align:right">Subtotal</th></tr>' +
    rows + '</table>' +
    '<p style="font-size:18px;text-align:right;margin:16px 0"><b>Total: ' + e(d.total) + '</b></p>' +
    '<p style="color:#777;font-size:13px">El cliente también recibió el PDF y se le abrió WhatsApp con este pedido.</p></div>';
}

/**
 * The customer's copy of the order, in the page's language, with the PDF: summary, deposit and SINPE details, the
 * cancellation policy, and links to change or cancel. Free text the customer typed (notes) is left out, so the
 * public address cannot be used to send arbitrary messages; at most one copy per address per day, and
 * MAX_CUSTOMER_PER_DAY in all, always leaving some of the Gmail quota for the shop.
 */
function customerMail_(d, pdf) {
  const to = String(d.email || '').trim().toLowerCase();
  if (!validEmail_(to) || to === CONFIG.EMAIL.toLowerCase() || MailApp.getRemainingDailyQuota() < 10) return;
  const props = PropertiesService.getScriptProperties(), today = todayIso_();
  let log = {};
  try { log = JSON.parse(props.getProperty('custMail') || '{}'); } catch (ex) { log = {}; }
  if (log.day !== today) log = { day: today, n: 0, to: [] };
  if (log.n >= CONFIG.MAX_CUSTOMER_PER_DAY || log.to.indexOf(to) >= 0) return;
  log.n += 1; log.to.push(to);
  props.setProperty('custMail', JSON.stringify(log));

  const en = d.lang === 'en', e = esc_, ss = book_(), s = settings_(ss);
  const L = en ? {
    subject: 'We received your order ' + d.ref + ' · ' + CONFIG.SHOP_NAME, hi: 'Hi', thanks: 'We received your order. ' + CONFIG.SHOP_NAME + ' will confirm the order through WhatsApp.',
    wa: 'If you have not sent us the WhatsApp message yet, write to us at ' + CONFIG.SHOP_WHATSAPP + ' with your order number.',
    product: 'Product', qty: 'Qty', total: 'Total', date: 'Delivery date', time: 'Time', delivery: 'Delivery', zone: 'Zone',
    dep: 'Deposit', depAsk: function (a) { return 'To confirm the order, please pay a deposit of ' + a + ' by SINPE Móvil'; },
    to: ' to ', name: ' (', nameEnd: ')', withRef: ', with reference ', later: '. We will send you the payment details on WhatsApp',
    policy: 'Cancellation policy', change: 'Change the order', cancel: 'Cancel the order', pdf: 'Your order is attached as a PDF.',
    path: '/en/change-order/' } : {
    subject: 'Recibimos tu pedido ' + d.ref + ' · ' + CONFIG.SHOP_NAME, hi: 'Hola', thanks: 'Recibimos tu pedido. ' + CONFIG.SHOP_NAME + ' te confirmará el pedido por WhatsApp.',
    wa: 'Si todavía no nos enviaste el mensaje por WhatsApp, escribinos al ' + CONFIG.SHOP_WHATSAPP + ' con tu número de pedido.',
    product: 'Producto', qty: 'Cant.', total: 'Total', date: 'Fecha de entrega', time: 'Hora', delivery: 'Entrega', zone: 'Zona de envío',
    dep: 'Adelanto', depAsk: function (a) { return 'Para confirmar el pedido, pagá un adelanto de ' + a + ' por SINPE Móvil'; },
    to: ' al ', name: ' (a nombre de ', nameEnd: ')', withRef: ', con la referencia ', later: '. Te enviamos los datos para el pago por WhatsApp',
    policy: 'Política de cancelación', change: 'Modificar el pedido', cancel: 'Cancelar el pedido', pdf: 'Tu pedido va adjunto en PDF.',
    path: '/modificar-pedido/' };

  let dep = '';
  if (due_(d.adelanto)) {
    const amount = String(d.adelanto).replace(/\s*\(\d+%\)$/, '');
    dep = L.depAsk(/^₡/.test(amount) ? amount : '(' + amount + ')');
    dep += s.sinpe ? L.to + String(s.sinpe).trim() + (s.sinpeName ? L.name + String(s.sinpeName).trim() + L.nameEnd : '') + L.withRef + d.ref : L.later;
    dep += '.';
  }
  const policy = String(s.policy || '').trim();
  const first = String(d.name).trim().split(/\s+/)[0].slice(0, 30);
  const link = function (action) {
    return CONFIG.SITE + L.path + '?pedido=' + encodeURIComponent(d.ref) + '&nombre=' + encodeURIComponent(String(d.name).slice(0, 120)) + '&accion=' + action;
  };
  const rows = d.items.map(function (i) {
    return '<tr><td style="padding:8px;border-bottom:1px solid #eee"><b>' + e(i.name) + '</b>' +
      (i.option ? '<br><span style="color:#777">' + e(i.option) + '</span>' : '') + '</td>' +
      '<td style="padding:8px;border-bottom:1px solid #eee;text-align:center">' + e(i.qty) + '</td>' +
      '<td style="padding:8px;border-bottom:1px solid #eee;text-align:right;white-space:nowrap">' + e(i.subtotal) + '</td></tr>';
  }).join('');
  const field = function (k, v) { return v ? '<tr><td style="padding:4px 12px 4px 0;color:#777">' + k + '</td><td style="padding:4px 0">' + e(v) + '</td></tr>' : ''; };
  const html = '<div style="font-family:Arial,sans-serif;font-size:15px;color:#1b1b1b;max-width:620px">' +
    '<h2 style="color:#a8102a;margin:0 0 4px">' + e(L.hi + ' ' + first) + '</h2>' +
    '<p style="margin:0 0 4px">' + e(L.thanks) + '</p>' +
    '<p style="margin:0 0 16px;color:#777">' + e(d.ref) + ' · ' + e(L.pdf) + '</p>' +
    '<table style="border-collapse:collapse;margin-bottom:16px">' + field(L.date, d.date) + field(L.time, d.hora) + field(L.delivery, d.delivery) + field(L.zone, d.zona) + '</table>' +
    '<table style="border-collapse:collapse;width:100%"><tr style="background:#fbecec;color:#a8102a">' +
    '<th style="padding:8px;text-align:left">' + L.product + '</th><th style="padding:8px">' + L.qty + '</th><th style="padding:8px;text-align:right">Subtotal</th></tr>' +
    rows + '</table>' +
    '<p style="font-size:18px;text-align:right;margin:16px 0"><b>' + L.total + ': ' + e(d.total) + '</b></p>' +
    (dep ? '<p style="background:#fbecec;padding:12px;margin:0 0 12px"><b>' + L.dep + '.</b> ' + e(dep) + '</p>' : '') +
    (policy ? '<p style="color:#777;font-size:13px;margin:0 0 12px"><b>' + L.policy + ':</b> ' + e(policy) + '</p>' : '') +
    '<p style="margin:0 0 12px">' + e(L.wa) + '</p>' +
    '<p style="margin:0 0 12px"><a href="' + e(link('modificar')) + '" style="color:#a8102a">' + L.change + '</a> · ' +
    '<a href="' + e(link('cancelar')) + '" style="color:#a8102a">' + L.cancel + '</a></p>' +
    '<p style="color:#777;font-size:13px;margin:16px 0 0">' + e(CONFIG.SHOP_NAME) + ' · WhatsApp ' + e(CONFIG.SHOP_WHATSAPP) + ' · ' + e(CONFIG.SITE.replace(/^https:\/\//, '')) + '</p></div>';
  const text = L.hi + ' ' + first + ':\n\n' + L.thanks + '\n\n' + d.ref + '\n' +
    d.items.map(function (i) { return '• ' + i.qty + ' × ' + i.name + (i.option ? ' (' + i.option + ')' : '') + ' — ' + i.subtotal; }).join('\n') +
    '\n' + L.total + ': ' + d.total + (d.date ? '\n' + L.date + ': ' + d.date : '') + (d.delivery ? '\n' + L.delivery + ': ' + d.delivery : '') +
    (dep ? '\n\n' + dep : '') + (policy ? '\n\n' + L.policy + ': ' + policy : '') + '\n\n' + L.wa + '\n\n' +
    L.change + ': ' + link('modificar') + '\n' + L.cancel + ': ' + link('cancelar') + '\n\n' + CONFIG.SHOP_NAME;
  MailApp.sendEmail({ to: to, name: CONFIG.SHOP_NAME, subject: L.subject, body: text, htmlBody: html,
    attachments: pdf ? [pdf.copyBlob()] : [], replyTo: CONFIG.EMAIL });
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
