export const GOOGLE_APPS_SCRIPT_CODE = `/**
 * BACKEND GOOGLE APPS SCRIPT — WHITE-LABEL UNDANGAN DIGITAL & BUKU TAMU QR
 * 1. Buat Google Spreadsheet baru.
 * 2. Buka Extensions > Apps Script, hapus isi default, tempel kode ini.
 * 3. Jalankan fungsi setupSheets() sekali untuk membuat tab & header otomatis.
 * 4. Klik Deploy > New Deployment > Web App > Execute as: Me > Who has access: Anyone.
 * 5. Salin URL Web App ke menu Admin "Setup URL API".
 */

function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheet(ss, 'Config_Brand', ['key', 'value'], [
    ['brandName', 'Niskala Invite'],
    ['tagline', 'Platform Undangan Digital White-Label & Buku Tamu QR Code'],
    ['logoUrl', ''],
    ['whatsappAdmin', '6281234567890'],
    ['pinAdmin', '123456']
  ]);
  ensureSheet(ss, 'Events', [
    'eventId', 'slug', 'judulAcara', 'mempelai1', 'mempelai2',
    'tanggal', 'waktu', 'namaLokasi', 'alamatLengkap', 'linkMaps',
    'fotoSampulUrl', 'musikLatarUrl', 'warnaTema', 'templateTeksWa'
  ]);
  ensureSheet(ss, 'Guests', [
    'guestId', 'eventId', 'namaTamu', 'kategori', 'nomorWa',
    'statusRsvp', 'jumlahOrang', 'statusCheckIn', 'waktuCheckIn'
  ]);
  ensureSheet(ss, 'RSVP_Wishes', [
    'wishId', 'eventId', 'guestId', 'namaTamu', 'statusRsvp',
    'jumlahOrang', 'ucapan', 'createdAt'
  ]);
}

function ensureSheet(ss, name, headers, seedRows) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    if (seedRows && seedRows.length) {
      seedRows.forEach(function(r) { sheet.appendRow(r); });
    }
  }
  return sheet;
}

function jsonOutput(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'getAllData';
    if (action === 'ping') {
      return jsonOutput({ status: 'ok', timestamp: new Date().toISOString() });
    }
    if (action === 'getAllData') {
      return jsonOutput(getAllData());
    }
    return jsonOutput({ error: 'Unknown GET action' });
  } catch (err) {
    return jsonOutput({ error: err.message });
  }
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const action = body.action;
    const payload = body.payload || {};

    if (action === 'saveBrandConfig') return jsonOutput({ brand: saveBrandConfig(payload) });
    if (action === 'saveEvent') return jsonOutput({ event: saveEvent(payload) });
    if (action === 'deleteEvent') { deleteEvent(payload.eventId); return jsonOutput({ ok: true }); }
    if (action === 'bulkAddGuests') return jsonOutput({ guests: bulkAddGuests(payload.eventId, payload.entries || []) });
    if (action === 'deleteGuest') { deleteGuest(payload.guestId); return jsonOutput({ ok: true }); }
    if (action === 'resetCheckIn') { resetCheckIn(payload.guestId); return jsonOutput({ ok: true }); }
    if (action === 'submitRsvp') return jsonOutput(submitRsvp(payload));
    if (action === 'checkInGuest') return jsonOutput(checkInGuest(payload.eventId, payload.guestId));

    return jsonOutput({ error: 'Unknown POST action' });
  } catch (err) {
    return jsonOutput({ error: err.message });
  }
}

function sheetToObjects(sheet) {
  if (!sheet) return [];
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];
  const headers = data[0];
  return data.slice(1).map(function(row) {
    const obj = {};
    headers.forEach(function(h, idx) { obj[h] = row[idx]; });
    return obj;
  });
}

function getAllData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const brandRows = sheetToObjects(ss.getSheetByName('Config_Brand'));
  const brand = { brandName: 'Niskala Invite', tagline: '', logoUrl: '', whatsappAdmin: '', pinAdmin: '123456' };
  brandRows.forEach(function(r) { if (r.key) brand[r.key] = String(r.value || ''); });

  const events = sheetToObjects(ss.getSheetByName('Events'));
  const guests = sheetToObjects(ss.getSheetByName('Guests')).map(function(g) {
    g.jumlahOrang = Number(g.jumlahOrang || 1);
    g.statusCheckIn = g.statusCheckIn === true || g.statusCheckIn === 'TRUE' || g.statusCheckIn === 'true';
    return g;
  });
  const wishes = sheetToObjects(ss.getSheetByName('RSVP_Wishes')).reverse();

  return { brand: brand, events: events, guests: guests, wishes: wishes };
}

function saveBrandConfig(brand) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ensureSheet(ss, 'Config_Brand', ['key', 'value']);
  sheet.clear();
  sheet.appendRow(['key', 'value']);
  Object.keys(brand).forEach(function(k) { sheet.appendRow([k, brand[k]]); });
  return brand;
}

function saveEvent(ev) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Events');
  const rows = sheet.getDataRange().getValues();
  const headers = rows[0];
  const rowData = headers.map(function(h) { return ev[h] || ''; });
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === ev.eventId) {
      sheet.getRange(i + 1, 1, 1, headers.length).setValues([rowData]);
      return ev;
    }
  }
  sheet.appendRow(rowData);
  return ev;
}

function deleteEvent(eventId) {
  deleteRowsByCol('Events', 0, eventId);
  deleteRowsByCol('Guests', 1, eventId);
  deleteRowsByCol('RSVP_Wishes', 1, eventId);
}

function bulkAddGuests(eventId, entries) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Guests');
  const existing = sheetToObjects(sheet);
  var maxNum = 0;
  existing.forEach(function(g) {
    var m = String(g.guestId).match(/GST-(\\d+)/);
    if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
  });
  const created = entries.map(function(item) {
    maxNum++;
    var id = 'GST-' + ('000' + maxNum).slice(-3);
    var g = {
      guestId: id, eventId: eventId, namaTamu: item.namaTamu,
      kategori: item.kategori || 'Reguler', nomorWa: item.nomorWa || '',
      statusRsvp: 'Belum Konfirmasi', jumlahOrang: 1, statusCheckIn: false, waktuCheckIn: ''
    };
    sheet.appendRow([g.guestId, g.eventId, g.namaTamu, g.kategori, g.nomorWa, g.statusRsvp, g.jumlahOrang, false, '']);
    return g;
  });
  return created;
}

function deleteGuest(guestId) {
  deleteRowsByCol('Guests', 0, guestId);
}

function resetCheckIn(guestId) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Guests');
  const rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === guestId) {
      sheet.getRange(i + 1, 8, 1, 2).setValues([[false, '']]);
      break;
    }
  }
}

function submitRsvp(input) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const wishSheet = ss.getSheetByName('RSVP_Wishes');
  const wish = {
    wishId: 'WSH-' + Date.now().toString().slice(-5),
    eventId: input.eventId,
    guestId: input.guestId,
    namaTamu: input.namaTamu,
    statusRsvp: input.statusRsvp,
    jumlahOrang: Number(input.jumlahOrang || 1),
    ucapan: input.ucapan,
    createdAt: new Date().toISOString()
  };
  wishSheet.appendRow([wish.wishId, wish.eventId, wish.guestId, wish.namaTamu, wish.statusRsvp, wish.jumlahOrang, wish.ucapan, wish.createdAt]);

  const gSheet = ss.getSheetByName('Guests');
  const rows = gSheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === input.guestId && rows[i][1] === input.eventId) {
      gSheet.getRange(i + 1, 6, 1, 2).setValues([[input.statusRsvp, wish.jumlahOrang]]);
      break;
    }
  }
  return { wish: wish };
}

function checkInGuest(eventId, guestIdOrQuery) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const gSheet = ss.getSheetByName('Guests');
  const rows = gSheet.getDataRange().getValues();
  const needle = String(guestIdOrQuery || '').trim().toLowerCase();

  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][1]) === eventId && (String(rows[i][0]).toLowerCase() === needle || String(rows[i][2]).toLowerCase() === needle)) {
      const checked = rows[i][7] === true || rows[i][7] === 'TRUE';
      const guestObj = {
        guestId: rows[i][0], eventId: rows[i][1], namaTamu: rows[i][2],
        kategori: rows[i][3], nomorWa: rows[i][4], statusRsvp: rows[i][5],
        jumlahOrang: Number(rows[i][6] || 1), statusCheckIn: checked, waktuCheckIn: String(rows[i][8] || '')
      };
      if (checked) {
        return { status: 'already_checked_in', guest: guestObj, message: 'PERHATIAN: Tamu ini sudah Check-In pada jam ' + guestObj.waktuCheckIn };
      }
      var timeStr = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'HH:mm') + ' WIB';
      gSheet.getRange(i + 1, 8, 1, 2).setValues([[true, timeStr]]);
      guestObj.statusCheckIn = true;
      guestObj.waktuCheckIn = timeStr;
      return { status: 'success', guest: guestObj, message: 'SELAMAT DATANG, ' + guestObj.namaTamu.toUpperCase() + ' (' + guestObj.jumlahOrang + ' ORANG)' };
    }
  }
  return { status: 'not_found', message: 'Data tamu "' + guestIdOrQuery + '" tidak ditemukan pada acara ini.' };
}

function deleteRowsByCol(sheetName, colIdx, matchVal) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return;
  const rows = sheet.getDataRange().getValues();
  for (var i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][colIdx]) === String(matchVal)) {
      sheet.deleteRow(i + 1);
    }
  }
}
`;
