/**
 * Pratichine: archivio delle pratiche nel foglio Google.
 * Da incollare in Estensioni > Apps Script del foglio. Istruzioni nel README.
 * @OnlyCurrentDoc
 */

// La stessa chiave Firebase scritta in config.js
const FIREBASE_API_KEY = 'INCOLLA_QUI_LA_CHIAVE_FIREBASE';
// true: chi si registra aspetta l'approvazione. false: entra subito.
const APPROVAZIONE = true;
// true: chi non riceve l'email di conferma entra lo stesso, se il proprietario lo approva.
const SENZA_CONFERMA = true;

const TECNICHE = ['ID', 'Versione', 'Ricevuta', 'Eliminata', 'Dati']; // colonne nascoste
const TIPI = ['impegno', 'profilo']; // il resto sono pratiche
const VISIBILI = ['Account', 'Ultima modifica'];

/** Da eseguire una volta a mano: crea le schede e chiede le autorizzazioni. */
function prepara() {
  const f = SpreadsheetApp.getActiveSpreadsheet();
  const io = Session.getEffectiveUser().getEmail().toLowerCase();
  let u = f.getSheetByName('Utenti');
  if (!u) {
    u = f.insertSheet('Utenti');
    u.setFrozenRows(1);
    u.setColumnWidth(1, 320);
  }
  u.getRange(1, 1, 1, 3).setValues([['Email', 'Stato (proprietario, abilitato, in attesa, bloccato)', 'ID accesso (email non confermata)']]);
  // Anche dopo un cambio di proprietario
  const riga = utenti_().findIndex(r => r.email === io);
  if (riga < 0) aggiungiUtente_(io, 'proprietario'); else u.getRange(riga + 2, 2).setValue('proprietario');
  foglio_('Pratiche');
  foglio_('Impegni');
  foglio_('Turni');
  cerca_('prova'); // fa chiedere a Google il permesso di contattare Firebase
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
  const chi = chi_(String(c.gettone || ''));
  if (!chi) return { errore: 'accesso' };
  const email = chi.email, stato = chi.verificata ? stato_(email) : senzaConferma_(chi);
  if (!stato) return { errore: 'verifica' };
  if (stato === 'in attesa') return { errore: 'attesa' };
  if (stato !== 'abilitato' && stato !== 'proprietario') return { errore: 'bloccato' };

  const arrivo = Array.isArray(c.pratiche) ? c.pratiche : [];
  if (arrivo.length > 50) throw new Error('Troppe pratiche in un solo invio.');
  arrivo.forEach(p => {
    if (!p || !/^[\w-]{8,64}$/.test(p.id) || !Number.isFinite(p.agg)) throw new Error('Pratica non valida.');
  });

  const mio = stato === 'proprietario'; // approva gli iscritti
  if (mio && c.approva) approva_(String(c.approva.email).toLowerCase(), c.approva.si === true);
  const lucchetto = LockService.getScriptLock();
  lucchetto.waitLock(20000);
  try {
    const schede = [apri_('Pratiche', email), apri_('Impegni', email), apri_('Turni', email)];
    const ultimo = Math.max(...schede.map(f => f.ultimo)), ora = Math.max(Date.now(), ultimo + 1);
    const accettate = [], daMandare = new Set();
    arrivo.forEach(p => scrivi_(schede[TIPI.indexOf(p.tipo) + 1], p, email, ora, accettate, daMandare));

    const dal = Number(c.dal) || 0, uscita = [], prese = new Set(accettate);
    schede.forEach(f => f.righe.forEach((i, id) => {
      if (daMandare.has(id) || (Number(f.tab[i][f.col('Ricevuta')]) > dal && !prese.has(id))) uscita.push(JSON.parse(f.tab[i][f.col('Dati')]));
    }));
    SpreadsheetApp.flush();
    const attesa = mio ? utenti_().filter(u => u.stato === 'in attesa') : [];
    return { inAttesa: attesa.map(u => u.email), daConfermare: attesa.filter(u => u.id).map(u => u.email), formato: 'pratichine', accettate: accettate, pratiche: uscita,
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

function scrivi_(f, p, email, ora, accettate, daMandare) {
  const { s, tab, testa, col, righe } = f, i = righe.get(p.id), prima = i !== undefined ? tab[i] : null;
  if (prima && Number(prima[col('Versione')]) > p.agg) { daMandare.add(p.id); return; }
  if (prima && Number(prima[col('Versione')]) === p.agg) { accettate.push(p.id); return; }
  const dati = JSON.stringify({ id: p.id, tipo: TIPI.indexOf(p.tipo) >= 0 ? p.tipo : undefined, creata: p.creata, agg: p.agg, eliminata: !!p.eliminata, d: p.eliminata ? {} : p.d });
  if (dati.length > 49000) throw new Error('Una pratica contiene troppo testo.');
  const mostra = p.eliminata ? {} : (p.mostra || {});
  Object.keys(mostra).slice(0, 200).forEach(t => {
    if (testa.indexOf(t) >= 0) return;
    testa.push(t);
    if (s.getMaxColumns() < testa.length) s.insertColumnAfter(s.getMaxColumns());
    s.getRange(1, testa.length).setValue(testo_(t)).setFontWeight('bold');
  });
  const fisse = { ID: p.id, Dati: dati, Account: email, Eliminata: p.eliminata ? 'sì' : '' };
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

// Scheda Utenti: email, stato e, per chi non ha confermato l'email, l'ID del suo accesso.
// Un'email scritta a mano senza stato vale come abilitata.
function utenti_() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Utenti').getDataRange().getValues().slice(1)
    .map(r => ({ email: String(r[0]).trim().toLowerCase(), stato: String(r[1] || '').trim().toLowerCase() || 'abilitato', id: String(r[2] || '').trim() }));
}

// Senza conferma l'email potrebbe essere di un altro: vale solo l'accesso che il proprietario ha approvato,
// mai un'email scritta a mano, già confermata o del proprietario.
function senzaConferma_(chi) {
  if (!SENZA_CONFERMA || !APPROVAZIONE) return '';
  if (!utenti_().some(u => u.email === chi.email)) stato_(chi.email, chi.id);
  const noto = utenti_().find(u => u.email === chi.email);
  return noto.id && noto.id === chi.id && noto.stato !== 'proprietario' ? noto.stato : '';
}

function stato_(email, id) {
  const noto = utenti_().find(u => u.email === email);
  if (noto) return noto.stato;
  const lucchetto = LockService.getScriptLock();
  lucchetto.waitLock(20000);
  try {
    const tutti = utenti_(), ora = tutti.find(u => u.email === email);
    if (ora) return ora.stato;
    if (tutti.filter(u => u.stato === 'in attesa').length >= 100) throw new Error('Troppe iscrizioni in attesa. Riprova più avanti.');
    const stato = APPROVAZIONE ? 'in attesa' : 'abilitato';
    aggiungiUtente_(email, stato, id);
    SpreadsheetApp.flush();
    return stato;
  } finally { lucchetto.releaseLock(); }
}

function aggiungiUtente_(email, stato, id) {
  const u = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Utenti'), n = u.getLastRow() + 1;
  if (u.getMaxRows() < n) u.insertRowAfter(u.getMaxRows());
  u.getRange(n, 1, 1, 3).setValues([[testo_(email), stato, testo_(id)]]);
}

function approva_(email, si) {
  const i = utenti_().findIndex(u => u.email === email && u.stato === 'in attesa');
  if (i >= 0) SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Utenti').getRange(i + 2, 2).setValue(si ? 'abilitato' : 'bloccato');
}

// Chiede a Firebase di chi è il gettone. Risponde solo per gli iscritti di questo progetto.
function chi_(gettone) {
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(gettone)) return null;
  const chiave = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, gettone));
  const memoria = CacheService.getScriptCache(), nota = memoria.get(chiave);
  if (nota) return { email: nota, verificata: true };
  const r = cerca_(gettone);
  if (r.getResponseCode() !== 200) return null;
  const u = (JSON.parse(r.getContentText()).users || [])[0];
  if (!u || !u.email || u.disabled) return null;
  const email = String(u.email).toLowerCase(), verificata = u.emailVerified === true;
  if (verificata) memoria.put(chiave, email, 300);
  return { email: email, verificata: verificata, id: String(u.localId || '') };
}

function cerca_(gettone) {
  return UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + FIREBASE_API_KEY,
    { method: 'post', contentType: 'application/json', payload: JSON.stringify({ idToken: gettone }), muteHttpExceptions: true });
}
