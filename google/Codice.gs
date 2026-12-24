/**
 * Pratichine: archivio delle pratiche nel foglio Google.
 * Da incollare in Estensioni > Apps Script del foglio. Istruzioni nel README.
 * @OnlyCurrentDoc
 */

// Lo stesso ID client scritto in config.js
const CLIENT_ID = '200230532958-79hn0ncbog798i0uft8iccnbjde7g6lr.apps.googleusercontent.com';

const TECNICHE = ['ID', 'Versione', 'Ricevuta', 'Eliminata', 'Dati', 'Evento']; // colonne nascoste
const VISIBILI = ['Account', 'Ultima modifica'];

/** Da eseguire una volta a mano: crea le schede, il calendario e chiede le autorizzazioni. */
function prepara() {
  const f = SpreadsheetApp.getActiveSpreadsheet();
  const io = Session.getEffectiveUser().getEmail().toLowerCase();
  let u = f.getSheetByName('Utenti');
  if (!u) {
    u = f.insertSheet('Utenti');
    u.getRange(1, 1).setValue('Email abilitate (una per riga)');
    u.setFrozenRows(1);
    u.setColumnWidth(1, 320);
  }
  if (!abilitato_(io)) u.appendRow([io]); // anche dopo un cambio di proprietario
  foglio_('Pratiche');
  foglio_('Impegni');
  calendario_();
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

  const mio = email === Session.getEffectiveUser().getEmail().toLowerCase(); // solo il proprietario ha il calendario
  const lucchetto = LockService.getScriptLock();
  lucchetto.waitLock(20000);
  try {
    const schede = [apri_('Pratiche', email), apri_('Impegni', email)];
    const ultimo = Math.max(schede[0].ultimo, schede[1].ultimo), ora = Math.max(Date.now(), ultimo + 1);
    const accettate = [], daMandare = new Set();
    arrivo.forEach(p => scrivi_(schede[p.tipo === 'impegno' ? 1 : 0], p, email, mio, ora, accettate, daMandare));

    const dal = Number(c.dal) || 0, uscita = [], prese = new Set(accettate);
    schede.forEach(f => f.righe.forEach((i, id) => {
      if (daMandare.has(id) || (Number(f.tab[i][f.col('Ricevuta')]) > dal && !prese.has(id))) uscita.push(JSON.parse(f.tab[i][f.col('Dati')]));
    }));
    SpreadsheetApp.flush();
    const cal = mio ? aggiornaCalendario_(schede[1]) : { stato: 'no', rimasti: 0 };
    return { calendario: cal.stato, eventiRimasti: cal.rimasti, formato: 'pratichine', accettate: accettate, pratiche: uscita,
      visto: Math.max(ultimo, accettate.length ? ora : 0) };
  } finally { lucchetto.releaseLock(); }
}

// Legge una scheda intera e trova le righe di questo account.
function apri_(nome, email) {
  const s = foglio_(nome), tab = s.getDataRange().getValues(), testa = tab[0].map(String);
  const col = n => testa.indexOf(n), righe = new Map(); // id -> numero di riga
  let ultimo = 0;
  for (let i = 1; i < tab.length; i++) {
    ultimo = Math.max(ultimo, Number(tab[i][col('Ricevuta')]) || 0);
    if (tab[i][col('ID')] && String(tab[i][col('Account')]).toLowerCase() === email) righe.set(String(tab[i][col('ID')]), i);
  }
  return { s, tab, testa, col, righe, ultimo };
}

function scrivi_(f, p, email, mio, ora, accettate, daMandare) {
  const { s, tab, testa, col, righe } = f, i = righe.get(p.id), prima = i !== undefined ? tab[i] : null;
  if (prima && Number(prima[col('Versione')]) > p.agg) { daMandare.add(p.id); return; }
  if (prima && Number(prima[col('Versione')]) === p.agg) { accettate.push(p.id); return; }
  const dati = JSON.stringify({ id: p.id, tipo: p.tipo === 'impegno' ? 'impegno' : undefined, creata: p.creata, agg: p.agg, eliminata: !!p.eliminata, d: p.eliminata ? {} : p.d });
  if (dati.length > 49000) throw new Error('Una pratica contiene troppo testo.');
  const mostra = p.eliminata ? {} : (p.mostra || {});
  Object.keys(mostra).slice(0, 200).forEach(t => {
    if (testa.indexOf(t) >= 0) return;
    testa.push(t);
    if (s.getMaxColumns() < testa.length) s.insertColumnAfter(s.getMaxColumns());
    s.getRange(1, testa.length).setValue(testo_(t)).setFontWeight('bold');
  });
  const evento = p.tipo === 'impegno' ? atteso_(p, prima ? prima[col('Evento')] : '', mio) : '';
  const fisse = { ID: p.id, Dati: dati, Evento: evento, Account: email, Eliminata: p.eliminata ? 'sì' : '' };
  const numeri = { Versione: p.agg, Ricevuta: ora, 'Ultima modifica': new Date(p.agg) };
  const valori = testa.map(t => t in numeri ? numeri[t] : t in fisse ? fisse[t] : mostra[t]);
  const n = prima ? i : tab.length;
  if (s.getMaxRows() < n + 1) s.insertRowAfter(s.getMaxRows());
  s.getRange(n + 1, 1, 1, valori.length).setValues([valori.map(v => typeof v === 'number' || v instanceof Date ? v : testo_(v))]);
  if (p.eliminata) s.hideRows(n + 1); else if (prima && prima[col('Eliminata')]) s.showRows(n + 1);
  tab[n] = valori;
  righe.set(p.id, n);
  accettate.push(p.id);
}

// Colonna Evento: { voglio: evento richiesto, fatto: { id, impronta }, daFare }
function atteso_(p, prima, mio) {
  const e = prima ? JSON.parse(prima) : { fatto: null }, x = p.evento;
  e.voglio = x && /^\d{4}-\d\d-\d\d$/.test(x.data) ? {
    data: x.data, ora: /^\d\d:\d\d$/.test(x.ora) ? x.ora : '', titolo: String(x.titolo).slice(0, 300),
    luogo: String(x.luogo || '').slice(0, 300), note: String(x.note || '').slice(0, 1500),
    avvisi: (Array.isArray(x.avvisi) ? x.avvisi : []).filter(m => m >= 5 && m <= 40320).slice(0, 5) } : null;
  e.daFare = mio && !!(e.voglio || e.fatto);
  return JSON.stringify(e);
}

// Porta in Google Calendar gli impegni segnati "daFare", pochi per volta. Se qualcosa va storto i dati
// sono già salvi nel foglio, e il calendario si riprova alla sincronizzazione successiva.
function aggiornaCalendario_(f) {
  const k = f.col('Evento'), coda = [];
  f.righe.forEach(i => {
    const e = f.tab[i][k] ? JSON.parse(f.tab[i][k]) : null;
    if (e && e.daFare) coda.push([i, e]);
  });
  const ora = coda.splice(0, 15);
  try {
    const cal = ora.length ? calendario_() : null;
    ora.forEach(([i, e]) => {
      try {
        const impronta = e.voglio && JSON.stringify(e.voglio);
        if (e.fatto && e.fatto.impronta !== impronta) { togli_(cal, e.fatto.id); e.fatto = null; }
        if (e.voglio && !e.fatto) e.fatto = { id: crea_(cal, e.voglio), impronta: impronta };
        e.daFare = false;
      } finally { f.s.getRange(i + 1, k + 1).setValue(testo_(JSON.stringify(e))); }
    });
    return { stato: 'si', rimasti: coda.length };
  } catch (x) { return { stato: String(x && x.message || x), rimasti: 0 }; }
}

function crea_(cal, v) {
  const inizio = Utilities.parseDate(v.data + ' ' + (v.ora || '09:00'), 'Europe/Rome', 'yyyy-MM-dd HH:mm');
  const ev = cal.createEvent(v.titolo, inizio, new Date(inizio.getTime() + (v.ora ? 60 : 30) * 60000), { location: v.luogo, description: v.note });
  ev.removeAllReminders();
  v.avvisi.forEach(m => ev.addPopupReminder(m));
  return ev.getId();
}

function togli_(cal, id) {
  const ev = cal.getEventById(id);
  if (!ev) return;
  try { ev.deleteEvent(); } catch (x) { /* già cancellato a mano dal calendario */ }
}

// Un calendario separato, "Pratichine": lo script tocca solo quello.
function calendario_() {
  const p = PropertiesService.getScriptProperties(), id = p.getProperty('calendario');
  const c = id && CalendarApp.getCalendarById(id);
  if (c) return c;
  const n = CalendarApp.createCalendar('Pratichine', { timeZone: 'Europe/Rome' });
  p.setProperty('calendario', n.getId());
  return n;
}

// Con l'apostrofo il foglio tiene il valore come testo: niente formule, niente zeri persi.
function testo_(v) {
  return v === undefined || v === null || v === '' ? '' : "'" + String(v);
}

function foglio_(nome) {
  const f = SpreadsheetApp.getActiveSpreadsheet();
  let s = f.getSheetByName(nome);
  if (!s) {
    s = f.insertSheet(nome);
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
