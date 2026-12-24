/**
 * Pratichine: archivio delle pratiche nel foglio Google.
 * Da incollare in Estensioni > Apps Script del foglio. Istruzioni nel README.
 * @OnlyCurrentDoc
 */

// Lo stesso ID client scritto in config.js
const CLIENT_ID = '200230532958-79hn0ncbog798i0uft8iccnbjde7g6lr.apps.googleusercontent.com';

const TECNICHE = ['ID', 'Versione', 'Ricevuta', 'Eliminata', 'Dati']; // colonne nascoste
const VISIBILI = ['Account', 'Ultima modifica'];

/** Da eseguire una volta a mano: crea le schede e chiede le autorizzazioni. */
function prepara() {
  const f = SpreadsheetApp.getActiveSpreadsheet();
  if (!f.getSheetByName('Utenti')) {
    const u = f.insertSheet('Utenti');
    u.getRange(1, 1, 2, 1).setValues([['Email abilitate (una per riga)'], [Session.getEffectiveUser().getEmail()]]);
    u.setFrozenRows(1);
    u.setColumnWidth(1, 320);
  }
  foglioPratiche_();
  UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=prova', { muteHttpExceptions: true });
}

function doGet() {
  return ContentService.createTextOutput('Pratichine: archivio attivo.');
}

function doPost(e) {
  let r;
  try { r = gestisci_(JSON.parse(e.postData.contents)); }
  catch (x) { r = { errore: String(x && x.message || x) }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

function gestisci_(c) {
  const email = email_(String(c.gettone || ''));
  if (!email) return { errore: 'accesso' };
  if (!abilitato_(email)) return { errore: 'permesso' };

  const arrivo = Array.isArray(c.pratiche) ? c.pratiche : [];
  if (arrivo.length > 50) throw new Error('Troppe pratiche in un solo invio.');
  arrivo.forEach(p => {
    if (!p || !/^[\w-]{8,64}$/.test(p.id) || !Number.isFinite(p.agg)) throw new Error('Pratica non valida.');
  });

  const lucchetto = LockService.getScriptLock();
  lucchetto.waitLock(20000);
  try {
    const s = foglioPratiche_();
    const tab = s.getDataRange().getValues();
    const testa = tab[0].map(String);
    const col = n => testa.indexOf(n);
    const righe = new Map(); // id -> numero di riga, solo per le pratiche di questo account
    let ultimo = 0;
    for (let i = 1; i < tab.length; i++) {
      ultimo = Math.max(ultimo, Number(tab[i][col('Ricevuta')]) || 0);
      if (tab[i][col('ID')] && String(tab[i][col('Account')]).toLowerCase() === email) righe.set(String(tab[i][col('ID')]), i);
    }
    const ora = Math.max(Date.now(), ultimo + 1);
    const accettate = [], daMandare = new Set();

    arrivo.forEach(p => {
      const i = righe.get(p.id);
      if (i !== undefined && Number(tab[i][col('Versione')]) > p.agg) { daMandare.add(p.id); return; }
      if (i !== undefined && Number(tab[i][col('Versione')]) === p.agg) { accettate.push(p.id); return; }
      const dati = JSON.stringify({ id: p.id, creata: p.creata, agg: p.agg, eliminata: !!p.eliminata, d: p.eliminata ? {} : p.d });
      if (dati.length > 49000) throw new Error('Una pratica contiene troppo testo.');
      const mostra = p.eliminata ? {} : (p.mostra || {});
      Object.keys(mostra).slice(0, 200).forEach(t => {
        if (testa.indexOf(t) >= 0) return;
        testa.push(t);
        if (s.getMaxColumns() < testa.length) s.insertColumnAfter(s.getMaxColumns());
        s.getRange(1, testa.length).setValue(testo_(t)).setFontWeight('bold');
      });
      const fisse = { ID: testo_(p.id), Versione: p.agg, Ricevuta: ora, Eliminata: p.eliminata ? 'sì' : '', Dati: testo_(dati),
        Account: testo_(email), 'Ultima modifica': new Date(p.agg) };
      const riga = testa.map(t => t in fisse ? fisse[t] : testo_(mostra[t]));
      const n = i !== undefined ? i : tab.length;
      if (s.getMaxRows() < n + 1) s.insertRowAfter(s.getMaxRows());
      s.getRange(n + 1, 1, 1, riga.length).setValues([riga]);
      if (p.eliminata) s.hideRows(n + 1); else if (i !== undefined && tab[i][col('Eliminata')]) s.showRows(n + 1);
      const copia = riga.slice();
      copia[col('Dati')] = dati;
      tab[n] = copia;
      righe.set(p.id, n);
      accettate.push(p.id);
    });

    const dal = Number(c.dal) || 0, uscita = [];
    righe.forEach((i, id) => {
      const ric = Number(tab[i][col('Ricevuta')]);
      if (daMandare.has(id) || (ric > dal && accettate.indexOf(id) < 0)) uscita.push(JSON.parse(tab[i][col('Dati')]));
    });
    SpreadsheetApp.flush();
    return { formato: 'pratichine', accettate: accettate, pratiche: uscita, visto: Math.max(ultimo, accettate.length ? ora : 0) };
  } finally { lucchetto.releaseLock(); }
}

// Con l'apostrofo il foglio tiene il valore come testo: niente formule, niente zeri persi.
function testo_(v) {
  return v === undefined || v === null || v === '' ? '' : "'" + String(v);
}

function foglioPratiche_() {
  const f = SpreadsheetApp.getActiveSpreadsheet();
  let s = f.getSheetByName('Pratiche');
  if (!s) {
    s = f.insertSheet('Pratiche');
    const t = TECNICHE.concat(VISIBILI);
    s.getRange(1, 1, 1, t.length).setValues([t]).setFontWeight('bold');
    s.setFrozenRows(1);
    s.hideColumns(1, TECNICHE.length);
  }
  return s;
}

function abilitato_(email) {
  const u = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Utenti');
  return !!u && u.getDataRange().getValues().slice(1).some(r => String(r[0]).trim().toLowerCase() === email);
}

// Chiede a Google se il gettone è autentico e se è stato emesso per questo sito.
function email_(gettone) {
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(gettone)) return '';
  const chiave = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, gettone));
  const memoria = CacheService.getScriptCache(), nota = memoria.get(chiave);
  if (nota) return nota;
  const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + gettone, { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return '';
  const t = JSON.parse(r.getContentText());
  const resta = Number(t.exp) - Date.now() / 1000;
  if (t.aud !== CLIENT_ID || !/^(https:\/\/)?accounts\.google\.com$/.test(t.iss) || String(t.email_verified) !== 'true' || !(resta > 0)) return '';
  const email = String(t.email).toLowerCase();
  if (resta > 60) memoria.put(chiave, email, Math.min(1800, Math.floor(resta)));
  return email;
}
