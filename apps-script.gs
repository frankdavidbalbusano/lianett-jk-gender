// ============================================================
// Gender Reveal RSVP — Google Apps Script
// Guarda las confirmaciones en la hoja "RSVPs" y mantiene una
// hoja "Summary" con totales en vivo. Sirve también el panel
// admin.html (usuario + contraseña, verificados por hash).
// ============================================================

const SHEET_NAME = "RSVPs";
const SUMMARY_NAME = "Summary";

// Credenciales del panel admin — guardadas como hash SHA-256 de "usuario:contraseña",
// así la contraseña NO queda en texto plano en este archivo.
// Para cambiarlas: genera el hash de "nuevoUsuario:nuevaClave" (sha256) y pégalo aquí.
const ADMIN_HASH = "078f347a1fda237648e9e79a85a3fc8a4665c2628c4d2b80f4476d5909de59f7";

const MAX_GUESTS = 1; // máximo de acompañantes por confirmación

function checkAuth(user, pass) {
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    user + ":" + pass,
    Utilities.Charset.UTF_8
  );
  const hex = digest.map(function (b) {
    b = (b + 256) % 256;
    return ("0" + b.toString(16)).slice(-2);
  }).join("");
  return hex === ADMIN_HASH;
}

// GET:
//  - sin parámetros → mensaje de prueba
//  - ?action=list&user=...&pass=... → RSVPs en JSON (para admin.html)
//  - ?action=delete&fecha=<ISO>&user=...&pass=... → elimina esa confirmación
function doGet(e) {
  const p = (e && e.parameter) || {};

  if (p.action === "delete") {
    if (!checkAuth(String(p.user || ""), String(p.pass || ""))) {
      Utilities.sleep(500);
      return jsonOut({ ok: false, error: "auth" });
    }
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const sheet = ss.getSheetByName(SHEET_NAME);
      const target = String(p.fecha || "");
      if (sheet && target && sheet.getLastRow() > 1) {
        const vals = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
        for (let i = 0; i < vals.length; i++) {
          const v = vals[i][0];
          const iso = v instanceof Date ? v.toISOString() : String(v);
          if (iso === target) {
            sheet.deleteRow(i + 2);
            return jsonOut({ ok: true, deleted: true });
          }
        }
      }
      return jsonOut({ ok: false, error: "notfound" });
    } finally {
      lock.releaseLock();
    }
  }

  if (p.action === "list") {
    if (!checkAuth(String(p.user || ""), String(p.pass || ""))) {
      Utilities.sleep(500); // frena intentos de fuerza bruta
      return jsonOut({ ok: false, error: "auth" });
    }
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME);
    let rows = [];
    if (sheet && sheet.getLastRow() > 1) {
      rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 6).getValues()
        .map(function (r) {
          return {
            fecha: r[0] instanceof Date ? r[0].toISOString() : String(r[0]),
            nombre: String(r[1]),
            apellido: String(r[2]),
            team: String(r[3]),
            acompanantes: String(r[4]),
            total: Number(r[5]) || 1,
          };
        });
    }
    return jsonOut({ ok: true, rows: rows });
  }

  return ContentService.createTextOutput(
    "OK ✔ Gender Reveal endpoint is working. RSVPs will land in the 'RSVPs' sheet."
  );
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000); // evita filas mezcladas si llegan 2 confirmaciones a la vez
  try {
    let data = {};
    try {
      data = JSON.parse(e.postData.contents);
    } catch (err) {
      data = (e && e.parameter) || {};
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getOrCreateSheets(ss);

    const acomp = (Array.isArray(data.acompanantes) ? data.acompanantes : [])
      .map(function (s) { return String(s).trim(); })
      .filter(Boolean)
      .slice(0, MAX_GUESTS); // límite también en el servidor

    sheet.appendRow([
      new Date(),
      String(data.nombre || "").trim(),
      String(data.apellido || "").trim(),
      String(data.team || "").trim(),
      acomp.join(", "),
      1 + acomp.length,
    ]);

    return jsonOut({ ok: true });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// ---------- helpers ----------

function getOrCreateSheets(ss) {
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(["Timestamp", "First name", "Last name", "Team", "Guest", "Party size"]);
    sheet.getRange("A1:F1")
      .setFontWeight("bold")
      .setBackground("#e9ecdf");
    sheet.setFrozenRows(1);
    sheet.setColumnWidths(1, 6, 150);
    sheet.getRange("E:E").setWrap(true);
  }
  ensureSummary(ss);
  return sheet;
}

function ensureSummary(ss) {
  if (ss.getSheetByName(SUMMARY_NAME)) return;
  const s = ss.insertSheet(SUMMARY_NAME);
  s.getRange("A1:B6").setValues([
    ["🤍 Gender Reveal — Summary", ""],
    ["RSVPs received", "=COUNTA(RSVPs!B2:B)"],
    ["Total guests (incl. plus-ones)", "=SUM(RSVPs!F2:F)"],
    ["🩵 Team Boy", '=COUNTIF(RSVPs!D2:D,"Team Boy")'],
    ["🩷 Team Girl", '=COUNTIF(RSVPs!D2:D,"Team Girl")'],
    ["Last RSVP", '=IF(COUNTA(RSVPs!A2:A)=0,"—",TEXT(MAX(RSVPs!A2:A),"mm/dd hh:mm"))'],
  ]);
  s.getRange("A1").setFontWeight("bold").setFontSize(13);
  s.getRange("A2:A6").setFontWeight("bold");
  s.setColumnWidth(1, 280);
  s.setColumnWidth(2, 140);
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ---------- prueba manual ----------
// Ejecuta esta función desde el editor (▶) UNA VEZ para autorizar permisos
// y verificar que guarda. Borra la fila de prueba después.
function testPost() {
  const e = {
    postData: {
      contents: JSON.stringify({
        nombre: "Test",
        apellido: "Guest",
        team: "Team Boy",
        acompanantes: ["Plus One"],
      }),
    },
  };
  const res = doPost(e);
  Logger.log(res.getContent());
}
