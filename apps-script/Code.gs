const TIMEZONE = 'Asia/Bangkok';
const SLOTS = ['08:00', '09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00'];
const SLOT_DURATION_MINUTES = 60;
const MIN_ADVANCE_HOURS = 4;
const MAX_DAYS_AHEAD = 60;
const PENDING_PREFIX = '[รอยืนยัน LINE]';
const CONFIRMED_PREFIX = '[ยืนยันแล้ว]';
const PENDING_EXPIRE_MINUTES = 30;
const LINE_OA_ID = '@scg11';

const TH_DAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
const TH_SHORT_DAYS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
const TH_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

function ensureOwnerToken_() {
  const props = PropertiesService.getScriptProperties();
  let token = props.getProperty('OWNER_TOKEN');
  if (!token) {
    token = Utilities.getUuid();
    props.setProperty('OWNER_TOKEN', token);
  }
  return token;
}

function setupTrigger() {
  ensureOwnerToken_();
  const triggers = ScriptApp.getProjectTriggers();
  for (let i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'cleanupExpiredPendingBookings') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  ScriptApp.newTrigger('cleanupExpiredPendingBookings')
    .timeBased()
    .everyMinutes(5)
    .create();
}

function extractCreatedAtMs_(ev) {
  const desc = ev.getDescription() || '';
  const match = desc.match(/\[CREATED_AT:(\d+)\]/);
  if (match && match[1]) {
    const parsed = Number(match[1]);
    if (!isNaN(parsed) && parsed > 0) return parsed;
  }
  return ev.getDateCreated().getTime();
}

function cleanupDayPending_(calendar, dayStart, dayEnd) {
  const events = calendar.getEvents(dayStart, dayEnd);
  const nowMs = Date.now();
  const expireMs = PENDING_EXPIRE_MINUTES * 60 * 1000;
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const title = ev.getTitle() || '';
    if (title.indexOf(PENDING_PREFIX) === 0) {
      const createdAtMs = extractCreatedAtMs_(ev);
      if (nowMs - createdAtMs >= expireMs) {
        ev.deleteEvent();
      }
    }
  }
}

function cleanupExpiredPendingBookings() {
  const calendar = CalendarApp.getDefaultCalendar();
  const now = new Date();
  const start = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const end = new Date(now.getTime() + (MAX_DAYS_AHEAD + 5) * 24 * 60 * 60 * 1000);
  cleanupDayPending_(calendar, start, end);
}

function isSlotBlocked_(events, slotStart, slotEnd) {
  const sMs = slotStart.getTime();
  const eMs = slotEnd.getTime();
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    if (ev.isAllDayEvent()) {
      const title = ev.getTitle() || '';
      if (title.indexOf('ปิดร้าน') !== -1 || title.indexOf('หยุดร้าน') !== -1) {
        return true;
      }
      continue;
    }
    const evStart = ev.getStartTime().getTime();
    const evEnd = ev.getEndTime().getTime();
    if (evStart < eMs && evEnd > sMs) {
      return true;
    }
  }
  return false;
}

function getBangkokDateIso_(dateObj) {
  return Utilities.formatDate(dateObj, TIMEZONE, 'yyyy-MM-dd');
}

function isBangkokSunday_(dateIso) {
  const noon = new Date(dateIso + 'T12:00:00+07:00');
  return Utilities.formatDate(noon, TIMEZONE, 'u') === '7';
}

function formatThaiDateText_(dateIso) {
  const parts = dateIso.split('-');
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  const noon = new Date(dateIso + 'T12:00:00+07:00');
  const isoDay = Number(Utilities.formatDate(noon, TIMEZONE, 'u')); // 1=Mon..7=Sun
  const idx = isoDay === 7 ? 0 : isoDay;
  return TH_SHORT_DAYS[idx] + ' ' + d + ' ' + TH_MONTHS[m - 1] + ' ' + (y + 543);
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function escapeHtml_(str) {
  return String(str || '').replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function htmlPage_(title, heading, bodyText, isSuccess) {
  const accent = isSuccess ? '#05993f' : '#c8102e';
  const html = '<!DOCTYPE html><html lang="th"><head><meta charset="UTF-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>' + escapeHtml_(title) + '</title>'
    + '<style>body{font-family:system-ui,sans-serif;background:#f5f6f7;color:#0f1115;margin:0;padding:24px;display:grid;place-items:center;min-height:100vh}'
    + '.card{max-width:480px;width:100%;background:#fff;border:1px solid #e5e7eb;border-top:4px solid ' + accent + ';border-radius:8px;padding:24px;box-shadow:0 8px 24px rgba(0,0,0,.06)}'
    + 'h1{font-size:20px;margin:0 0 10px;color:' + accent + '}p{font-size:15px;line-height:1.6;margin:0 0 12px;color:#374151}'
    + '.sub{font-size:13px;color:#6b7280}</style></head><body>'
    + '<div class="card"><h1>' + escapeHtml_(heading) + '</h1><p>' + escapeHtml_(bodyText) + '</p>'
    + '<p class="sub">อู่ศักดิ์คาร์แก๊ส ออโต้เซอร์วิส · ระบบจัดการคิวอัตโนมัติ</p></div></body></html>';
  return HtmlService.createHtmlOutput(html).setTitle(title);
}

function handleAvailability_(daysCount) {
  const count = Math.min(Math.max(Number(daysCount) || 14, 1), MAX_DAYS_AHEAD);
  const calendar = CalendarApp.getDefaultCalendar();
  const now = new Date();
  const nowMs = now.getTime();
  const minBookingMs = nowMs + MIN_ADVANCE_HOURS * 60 * 60 * 1000;

  const todayIso = getBangkokDateIso_(now);
  const rangeStart = new Date(todayIso + 'T00:00:00+07:00');
  const rangeEnd = new Date(rangeStart.getTime() + (count + 1) * 24 * 60 * 60 * 1000);

  cleanupDayPending_(calendar, rangeStart, rangeEnd);
  const events = calendar.getEvents(rangeStart, rangeEnd);

  const days = [];
  for (let i = 0; i < count; i++) {
    const dayRef = new Date(rangeStart.getTime() + i * 24 * 60 * 60 * 1000 + 12 * 60 * 60 * 1000);
    const iso = getBangkokDateIso_(dayRef);
    const sunday = isBangkokSunday_(iso);
    const daySlots = [];

    for (let s = 0; s < SLOTS.length; s++) {
      const timeStr = SLOTS[s];
      if (sunday) {
        daySlots.push({ time: timeStr, available: false, reason: 'closed' });
        continue;
      }
      const slotStart = new Date(iso + 'T' + timeStr + ':00+07:00');
      const slotEnd = new Date(slotStart.getTime() + SLOT_DURATION_MINUTES * 60 * 1000);

      if (slotStart.getTime() < minBookingMs) {
        daySlots.push({ time: timeStr, available: false, reason: 'too_soon' });
        continue;
      }
      if (isSlotBlocked_(events, slotStart, slotEnd)) {
        daySlots.push({ time: timeStr, available: false, reason: 'booked' });
        continue;
      }
      daySlots.push({ time: timeStr, available: true, reason: 'ok' });
    }

    days.push({
      iso: iso,
      label: formatThaiDateText_(iso),
      isSunday: sunday,
      slots: daySlots
    });
  }

  return jsonResponse_({
    ok: true,
    timezone: TIMEZONE,
    slotDurationMinutes: SLOT_DURATION_MINUTES,
    minAdvanceHours: MIN_ADVANCE_HOURS,
    expireMinutes: PENDING_EXPIRE_MINUTES,
    lunchBreak: '12:00-13:00',
    days: days
  });
}

function findEventById_(calendar, eventId) {
  try {
    const ev = calendar.getEventById(eventId);
    if (ev) return ev;
  } catch (err) {}
  return null;
}

function handleOwnerConfirm_(eventId, token) {
  if (!token || token !== ensureOwnerToken_()) {
    return htmlPage_('ไม่มีสิทธิ์เข้าถึง', 'ลิงก์ไม่ถูกต้องหรือไม่มีสิทธิ์', 'กรุณาเปิดลิงก์จากรายการนัดหมายใน Google Calendar ของร้านเท่านั้น', false);
  }
  const calendar = CalendarApp.getDefaultCalendar();
  const ev = findEventById_(calendar, eventId);
  if (!ev) {
    return htmlPage_('ไม่พบคิวนัด', 'ไม่พบรายการนัดหมายนี้', 'คิวนี้อาจถูกยกเลิกหรือครบกำหนด 30 นาทีแล้วระบบลบออกไปแล้วครับ', false);
  }
  const oldTitle = ev.getTitle() || '';
  const newTitle = oldTitle.indexOf(PENDING_PREFIX) === 0
    ? oldTitle.replace(PENDING_PREFIX, CONFIRMED_PREFIX)
    : (oldTitle.indexOf(CONFIRMED_PREFIX) === 0 ? oldTitle : CONFIRMED_PREFIX + ' ' + oldTitle);
  ev.setTitle(newTitle);
  ev.setColor(CalendarApp.EventColor.GREEN);
  return htmlPage_('ยืนยันคิวสำเร็จ', 'ยืนยันคิวลูกค้าเรียบร้อยแล้ว', 'เปลี่ยนสถานะเป็น ' + newTitle + ' แล้ว ระบบจะไม่ลบคิวนี้โดยอัตโนมัติครับ', true);
}

function handleOwnerCancel_(eventId, token) {
  if (!token || token !== ensureOwnerToken_()) {
    return htmlPage_('ไม่มีสิทธิ์เข้าถึง', 'ลิงก์ไม่ถูกต้องหรือไม่มีสิทธิ์', 'กรุณาเปิดลิงก์จากรายการนัดหมายใน Google Calendar ของร้านเท่านั้น', false);
  }
  const calendar = CalendarApp.getDefaultCalendar();
  const ev = findEventById_(calendar, eventId);
  if (!ev) {
    return htmlPage_('ไม่พบคิวนัด', 'คิวนัดนี้ถูกลบไปแล้ว', 'ช่องเวลานี้เปิดว่างบนหน้าเว็บไซต์แล้วครับ', true);
  }
  const title = ev.getTitle() || '';
  ev.deleteEvent();
  return htmlPage_('ยกเลิกคิวสำเร็จ', 'ยกเลิกคิวและคืนเวลาว่างแล้ว', 'ลบรายการ "' + title + '" ออกจาก Google Calendar แล้ว ช่องเวลานี้กลับมาว่างบนเว็บไซต์ทันทีครับ', true);
}

function doGet(e) {
  const params = (e && e.parameter) ? e.parameter : {};
  const action = params.action || '';
  if (action === 'availability') {
    return handleAvailability_(params.days);
  }
  if (action === 'confirm') {
    return handleOwnerConfirm_(params.id || '', params.token || '');
  }
  if (action === 'cancel') {
    return handleOwnerCancel_(params.id || '', params.token || '');
  }
  return jsonResponse_({
    ok: true,
    service: 'sakcargas-booking-api',
    expireMinutes: PENDING_EXPIRE_MINUTES,
    lunchBreak: '12:00-13:00',
    slots: SLOTS
  });
}

function doPost(e) {
  let payload;
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    payload = JSON.parse(raw);
  } catch (err) {
    return jsonResponse_({ ok: false, code: 'BAD_JSON', message: 'รูปแบบข้อมูลไม่ถูกต้อง' });
  }

  const dateIso = String(payload.date || '').trim();
  const timeStr = String(payload.time || '').trim();
  const name = String(payload.name || '').trim();
  const phone = String(payload.phone || '').trim();
  const car = String(payload.car || '').trim();
  const plate = String(payload.plate || '').trim();
  const carSuffix = plate ? ' (ทะเบียน ' + plate + ')' : '';
  const carModel = (plate && car.endsWith(carSuffix))
    ? car.slice(0, car.length - carSuffix.length).trim()
    : car;
  const service = String(payload.service || '').trim();
  const note = String(payload.note || '').trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso) || SLOTS.indexOf(timeStr) === -1) {
    return jsonResponse_({ ok: false, code: 'INVALID_SLOT', message: 'วันหรือเวลาที่เลือกไม่ถูกต้อง' });
  }
  if (!name || !phone || !car || !service) {
    return jsonResponse_({ ok: false, code: 'MISSING_FIELDS', message: 'กรุณากรอกชื่อ เบอร์โทร รุ่นรถ และบริการที่ต้องการให้ครบถ้วน' });
  }
  if (isBangkokSunday_(dateIso)) {
    return jsonResponse_({ ok: false, code: 'SUNDAY_CLOSED', message: 'วันอาทิตย์ร้านหยุดให้บริการ กรุณาเลือกวันจันทร์–เสาร์' });
  }

  const slotStart = new Date(dateIso + 'T' + timeStr + ':00+07:00');
  const slotEnd = new Date(slotStart.getTime() + SLOT_DURATION_MINUTES * 60 * 1000);
  const nowMs = Date.now();
  const minMs = nowMs + MIN_ADVANCE_HOURS * 60 * 60 * 1000;
  const maxMs = nowMs + MAX_DAYS_AHEAD * 24 * 60 * 60 * 1000;

  if (slotStart.getTime() < minMs) {
    return jsonResponse_({ ok: false, code: 'TOO_SOON', message: 'ต้องจองล่วงหน้าอย่างน้อย ' + MIN_ADVANCE_HOURS + ' ชั่วโมง' });
  }
  if (slotStart.getTime() > maxMs) {
    return jsonResponse_({ ok: false, code: 'TOO_FAR', message: 'จองล่วงหน้าได้สูงสุด ' + MAX_DAYS_AHEAD + ' วัน' });
  }

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (lockErr) {
    return jsonResponse_({ ok: false, code: 'BUSY', message: 'ระบบกำลังบันทึกคิวอื่นอยู่ กรุณากดลองใหม่อีกครั้ง' });
  }

  try {
    const calendar = CalendarApp.getDefaultCalendar();
    const dayStart = new Date(dateIso + 'T00:00:00+07:00');
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
    cleanupDayPending_(calendar, dayStart, dayEnd);

    const events = calendar.getEvents(dayStart, dayEnd);
    if (isSlotBlocked_(events, slotStart, slotEnd)) {
      return jsonResponse_({ ok: false, code: 'SLOT_TAKEN', message: 'ช่วงเวลานี้ถูกจองไปแล้ว กรุณาเลือกเวลาอื่น' });
    }

    const mmdd = dateIso.slice(5, 7) + dateIso.slice(8, 10);
    const rand4 = String(Math.floor(1000 + Math.random() * 9000));
    const bookingId = 'SCG-' + mmdd + '-' + rand4;

    const expireDate = new Date(nowMs + PENDING_EXPIRE_MINUTES * 60 * 1000);
    const expireAtText = Utilities.formatDate(expireDate, TIMEZONE, 'HH:mm') + ' น.';

    const title = PENDING_PREFIX + ' ' + name + ' - ' + carModel + (plate ? ' (' + plate + ')' : '') + ' (' + service + ')';
    const ev = calendar.createEvent(title, slotStart, slotEnd, {
      location: 'อู่ศักดิ์คาร์แก๊ส ออโต้เซอร์วิส (6 ซอยเทศบาล 2 ต.สามโคก จ.ปทุมธานี)'
    });
    ev.setColor(CalendarApp.EventColor.YELLOW);

    const eventId = ev.getId();
    const token = ensureOwnerToken_();
    const serviceUrl = ScriptApp.getService().getUrl() || '';
    const confirmUrl = serviceUrl
      ? serviceUrl + '?action=confirm&id=' + encodeURIComponent(eventId) + '&token=' + encodeURIComponent(token)
      : '';
    const cancelUrl = serviceUrl
      ? serviceUrl + '?action=cancel&id=' + encodeURIComponent(eventId) + '&token=' + encodeURIComponent(token)
      : '';

    const descLines = [
      'รหัสจอง: ' + bookingId,
      'ชื่อลูกค้า: ' + name,
      'เบอร์โทร: ' + phone,
      'รถ: ' + carModel
    ];
    if (plate) {
      descLines.push('ป้ายทะเบียน: ' + plate);
    }
    descLines.push(
      'บริการ: ' + service,
      'อาการ/หมายเหตุ: ' + (note || '-'),
      'กำหนดรอยืนยัน LINE OA: ถึงเวลา ' + expireAtText + ' (ครบ ' + PENDING_EXPIRE_MINUTES + ' นาทีระบบลบอัตโนมัติ)',
      ''
    );
    if (confirmUrl) {
      descLines.push('✅ กดเพื่อยืนยันคิว (เปลี่ยนเป็น [ยืนยันแล้ว]):');
      descLines.push(confirmUrl);
      descLines.push('');
      descLines.push('❌ กดเพื่อยกเลิกคิวทันที:');
      descLines.push(cancelUrl);
      descLines.push('');
    }
    descLines.push('[CREATED_AT:' + nowMs + ']');
    ev.setDescription(descLines.join('\n'));

    const thaiDate = formatThaiDateText_(dateIso);
    const msgLines = [
      'ยืนยันนัดคิวอู่ศักดิ์คาร์แก๊ส (' + bookingId + ')',
      'วันนัด: ' + thaiDate,
      'เวลา: ' + timeStr + ' น.',
      'ชื่อ: ' + name,
      'โทร: ' + phone,
      'รถ: ' + carModel
    ];
    if (plate) {
      msgLines.push('ทะเบียน: ' + plate);
    }
    msgLines.push('บริการ: ' + service);
    if (note) {
      msgLines.push('อาการ: ' + note);
    }
    msgLines.push('หมายเหตุ: ทักแชตยืนยันคิวภายใน ' + PENDING_EXPIRE_MINUTES + ' นาที');

    const lineMessage = msgLines.join('\n');
    const lineUrl = 'https://line.me/R/oaMessage/' + encodeURIComponent(LINE_OA_ID) + '/?' + encodeURIComponent(lineMessage);

    return jsonResponse_({
      ok: true,
      bookingId: bookingId,
      date: dateIso,
      thaiDate: thaiDate,
      time: timeStr,
      expireMinutes: PENDING_EXPIRE_MINUTES,
      expireAtText: expireAtText,
      lineMessage: lineMessage,
      lineUrl: lineUrl
    });
  } finally {
    lock.releaseLock();
  }
}
