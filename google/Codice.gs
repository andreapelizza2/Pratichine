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

// Integrazioni: giorni di tempo dalla richiesta e giorno dell'email di avviso. Gli stessi di schema.js.
const LIMITE = 45, PREAVVISO = 40;

const TECNICHE = ['ID', 'Versione', 'Ricevuta', 'Eliminata', 'Dati']; // colonne nascoste
const TIPI = ['impegno', 'profilo', 'contatto']; // il resto sono pratiche
const VISIBILI = ['Account', 'Ultima modifica'];

/** Da eseguire una volta a mano: crea le schede e chiede le autorizzazioni. */
function prepara() {
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL); // chiede subito tutti i permessi, anche quello di inviare email
  const f = SpreadsheetApp.getActiveSpreadsheet();
  const io = Session.getEffectiveUser().getEmail().toLowerCase();
  let u = f.getSheetByName('Utenti');
  if (!u) {
    u = f.insertSheet('Utenti');
    u.setFrozenRows(1);
    u.setColumnWidth(1, 320);
  }
  u.getRange(1, 1, 1, 5).setValues([['Email', 'Stato (proprietario, abilitato, in attesa, bloccato)', 'ID accesso (email non confermata)', 'Cambio mail richiesto', 'ID del nuovo accesso']]);
  // Anche dopo un cambio di proprietario
  const riga = utenti_().findIndex(r => r.email === io);
  if (riga < 0) aggiungiUtente_(io, 'proprietario'); else u.getRange(riga + 2, 2).setValue('proprietario');
  foglio_('Pratiche');
  foglio_('Impegni');
  foglio_('Turni');
  foglio_('Contatti');
  cerca_('prova'); // fa chiedere a Google il permesso di contattare Firebase
  // Ogni mattina controlla le integrazioni in scadenza.
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'avvisi')) {
    ScriptApp.newTrigger('avvisi').timeBased().everyDays(1).atHour(8).inTimezone('Europe/Rome').create();
  }
  avvisi();
}

/**
 * Email al 40° giorno dalla richiesta di integrazioni: a chi segue la pratica e, se non l'ha escluso, al tecnico delegato.
 * Parte da sola ogni mattina. Ogni email si manda una volta sola per richiesta.
 */
function avvisi() {
  const s = foglio_('Pratiche'), tab = s.getDataRange().getValues(), testa = tab[0].map(String), col = n => testa.indexOf(n);
  const attivi = new Set(utenti_().filter(u => u.stato === 'abilitato' || u.stato === 'proprietario').map(u => u.email));
  const memoria = PropertiesService.getScriptProperties(), noti = memoria.getProperties();
  const oggi = Utilities.formatDate(new Date(), 'Europe/Rome', 'yyyy-MM-dd'), vive = new Set();
  tab.slice(1).forEach(r => {
    const email = String(r[col('Account')]).toLowerCase();
    if (!attivi.has(email) || r[col('Eliminata')] || !r[col('Dati')]) return;
    try {
      const p = JSON.parse(r[col('Dati')]), d = p.d || {};
      if (!attesaIntegrazioni_(d)) return;
      const chiave = 'avviso-' + p.id, giorni = Math.round((Date.parse(oggi) - Date.parse(d.n_dal)) / 864e5);
      vive.add(chiave);
      if (giorni < PREAVVISO || giorni > LIMITE) return;
      const fatte = String(noti[chiave] || '').split('|'), gia = fatte[0] === d.n_dal ? fatte.slice(1) : [];
      const tecnico = !d.n_arrivate && d.n_tecnico !== 'no' && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(d.tec_mail || '') ? d.tec_mail : '';
      [['io', email], ['tecnico', tecnico]].forEach(([chi, a]) => {
        if (!a || gia.indexOf(chi) >= 0 || MailApp.getRemainingDailyQuota() < 1) return;
        MailApp.sendEmail({ to: a, name: 'Pratichine', subject: riga_('Integrazioni in scadenza, ' + nomePratica_(d)), body: lettera_(d, LIMITE - giorni, chi === 'tecnico' ? referente_(email, d) : null) });
        gia.push(chi);
        memoria.setProperty(chiave, [d.n_dal].concat(gia).join('|'));
      });
    } catch (x) { console.error(x); } // una pratica con un problema non ferma le altre
  });
  Object.keys(noti).forEach(k => { if (k.indexOf('avviso-') === 0 && !vive.has(k)) memoria.deleteProperty(k); });
}

// Le stesse regole del semaforo giallo in schema.js.
function attesaIntegrazioni_(d) {
  return /^\d{4}-\d\d-\d\d$/.test(d.n_dal || '') && !d.conclusa && !d.cestino && !d.n_esito && d.v_esito !== 'Idoneo' && d.v_esito !== 'Non idoneo';
}
const riga_ = t => String(t).replace(/\s+/g, ' ').slice(0, 200);
const nomePratica_ = d => riga_('pratica' + (d.numero ? ' n. ' + d.numero : ' di prevenzione incendi'));
// `referente` c'è solo nell'email al tecnico.
function lettera_(d, restano, referente) {
  const limite = new Date(Date.parse(d.n_dal) + LIMITE * 864e5).toISOString().slice(0, 10).split('-').reverse().join('/');
  const ditta = riga_([d.prop_cognome, d.prop_nome].filter(Boolean).join(' ')), dove = riga_([d.via, d.civico, d.contrada, d.comune].filter(Boolean).join(' '));
  return ['Buongiorno,', '', `il ${limite} scade il termine di ${LIMITE} giorni per le integrazioni della ${nomePratica_(d)}${ditta ? ', ditta ' + ditta : ''}${dove ? ', ' + dove : ''}.`,
    restano > 1 ? `Mancano ${restano} giorni.` : restano === 1 ? 'Manca 1 giorno.' : 'Il termine scade oggi.', '']
    .concat(d.n_chieste ? ['Integrazioni richieste:', String(d.n_chieste).slice(0, 5000), ''] : [])
    .concat(referente !== null ? ['Se le hai già inviate, non tenere conto di questo messaggio.'] : [d.n_arrivate ? 'Risultano ricevute: resta da indicare l’esito finale.' : 'Non risultano ancora ricevute.'])
    .concat(['', referente !== null ? automatica_(referente) : 'Messaggio automatico di Pratichine']).join('\n');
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
  const cambio = utenti_().find(u => u.nuova && (u.email === chi.email || u.nuova.replace('>', '') === chi.email));
  if (cambio) {
    const nuovo = cambio.nuova === chi.email && cambio.idNuovo === chi.id;
    if (nuovo && !chi.verificata) return { errore: 'cambio' };
    if (nuovo || cambio.nuova[0] === '>') sposta_(cambio.email, true, nuovo);
  }
  const email = chi.email, stato = chi.verificata ? stato_(email) : senzaConferma_(chi);
  if (!stato) return { errore: 'verifica' };
  if (stato === 'spostato') return { errore: 'spostata' };
  if (stato === 'in attesa') return { errore: 'attesa' };
  if (stato !== 'abilitato' && stato !== 'proprietario') return { errore: 'bloccato' };

  if (c.cambio) return cambio_(c, email);
  if (c.verbale) return inviaVerbale_(c.verbale, email);
  if (c.allegato) return allegato_(c.allegato, email);
  if (c.colleghi) return colleghi_(c.colleghi, email);
  if (c.piva) return impresa_(String(c.piva));
  if (c.sito) return sito_(c.sito);
  if (c.ditta) return correggiDitta_(c.ditta, email, stato === 'proprietario');

  const arrivo = Array.isArray(c.pratiche) ? c.pratiche : [];
  if (arrivo.length > 50) throw new Error('Troppe pratiche in un solo invio.');
  arrivo.forEach(p => {
    if (!p || !/^[\w-]{8,64}$/.test(p.id) || !Number.isFinite(p.agg)) throw new Error('Pratica non valida.');
  });

  const mio = stato === 'proprietario'; // approva gli iscritti
  if (mio && c.approva && c.approva.cambio) approvaCambio_(String(c.approva.email).toLowerCase(), c.approva.si === true);
  else if (mio && c.approva) approva_(String(c.approva.email).toLowerCase(), c.approva.si === true);
  const lucchetto = LockService.getScriptLock();
  lucchetto.waitLock(20000);
  try {
    const schede = [apri_('Pratiche', email), apri_('Impegni', email), apri_('Turni', email), apri_('Contatti', email)];
    const ultimo = Math.max(...schede.map(f => f.ultimo)), ora = Math.max(Date.now(), ultimo + 1);
    const accettate = [], daMandare = new Set();
    const quote = condivise_();
    arrivo.filter(p => p.altrui).forEach(p => eliminaDitta_(schede[3], p, email, mio, ora, accettate));
    arrivo.filter(p => p.condivisa && !p.altrui).forEach(p => scriviCollega_(schede[0], quote, p, email, ora, accettate));
    const fissate = arrivo.filter(p => !p.altrui && fissaComune_(schede[3], p)).map(p => p.id);
    arrivo.filter(p => !p.condivisa && !p.altrui).forEach(p => scrivi_(schede[TIPI.indexOf(p.tipo) + 1], p, email, ora, accettate, daMandare));
    // Chi non aveva ancora i dati comuni giusti riceve la ditta com'è adesso.
    fissate.forEach(id => { const n = accettate.indexOf(id); if (n >= 0) { accettate.splice(n, 1); daMandare.add(id); } });
    // Con un contatto se ne vanno anche i suoi documenti.
    arrivo.filter(p => p.tipo === 'contatto' && p.eliminata && !p.altrui && accettate.indexOf(p.id) >= 0).forEach(p => togliAllegati_(email, r => r.contatto === p.id));

    togliCondivise_(q => q.email === email && arrivo.some(p => p.id === q.pratica && p.eliminata && !p.condivisa && accettate.indexOf(p.id) >= 0));

    const dal = Number(c.dal) || 0, uscita = [], prese = new Set(accettate);
    // Le versioni vecchie del sito non conoscono i contatti: non si mandano.
    schede.slice(0, c.contatti ? 4 : 3).forEach(f => f.righe.forEach((i, id) => {
      if (daMandare.has(id) || (Number(f.tab[i][f.col('Ricevuta')]) > dal && !prese.has(id))) uscita.push(JSON.parse(f.tab[i][f.col('Dati')]));
    }));
    SpreadsheetApp.flush();
    const attesa = mio ? utenti_().filter(u => u.stato === 'in attesa') : [];
    const tutti = mio ? utenti_() : [];
    return { cambio: (utenti_().find(u => u.email === email) || {}).nuova || '', cambi: tutti.filter(u => u.nuova && u.nuova[0] !== '>' && u.stato === 'abilitato').map(u => ({ da: u.email, a: u.nuova })),
      inAttesa: attesa.map(u => u.email), daConfermare: attesa.filter(u => u.id).map(u => u.email), formato: 'pratichine', funzioni: ['contatti', 'verbale', 'cambio', 'colleghi', 'ditte'], accettate: accettate, pratiche: uscita, condivise: perCollega_(schede[0], quote, email), ditte: c.ditte ? ditte_(schede[3], email, mio) : undefined,
      proprietario: mio, visto: Math.max(ultimo, accettate.length || fissate.length ? ora : 0) };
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
  const { tab, col, righe } = f, i = righe.get(p.id), prima = i !== undefined ? tab[i] : null;
  if (prima && Number(prima[col('Versione')]) === p.agg) { accettate.push(p.id); return; }
  const q = prima ? JSON.parse(prima[col('Dati')]) : {};
  // Un collega ha scritto la revisione e questo dispositivo non l'ha ancora vista: la revisione resta, il resto si aggiorna.
  if (q.rev > (Number(p.base) || 0)) {
    daMandare.add(p.id);
    if (p.agg <= (q.pro || q.agg)) return;
    const d = Object.assign({}, p.d);
    REVISIONE.forEach(k => { if (q.d[k] === undefined) delete d[k]; else d[k] = q.d[k]; });
    riscrivi_(f, i, Object.assign({}, p, { d, agg: Math.max(p.agg, q.agg) + 1, rev: q.rev }), email, ora, t => COLONNE_REVISIONE.indexOf(t) < 0);
    return;
  }
  if (prima && Number(prima[col('Versione')]) > p.agg) { daMandare.add(p.id); return; }
  riscrivi_(f, i, Object.assign({}, p, { rev: q.rev, pro: undefined }), email, ora, () => true);
  accettate.push(p.id);
}
// Scrive la riga di una scheda. `nuove` dice quali colonne leggibili prendere da p.mostra: le altre restano com'erano.
function riscrivi_(f, i, p, email, ora, nuove) {
  const { s, tab, testa, col, righe } = f, prima = i !== undefined ? tab[i] : null;
  const dati = JSON.stringify({ id: p.id, tipo: TIPI.indexOf(p.tipo) >= 0 ? p.tipo : undefined, creata: p.creata, agg: p.agg, eliminata: !!p.eliminata, rev: p.rev, pro: p.pro, d: p.eliminata ? {} : p.d });
  if (dati.length > 49000) throw new Error('Una pratica contiene troppo testo.');
  const mostra = {};
  if (!p.eliminata) Object.keys(p.mostra || {}).forEach(t => { if (nuove(t)) mostra[t] = p.mostra[t]; });
  Object.keys(mostra).slice(0, 200).forEach(t => {
    if (testa.indexOf(t) >= 0) return;
    testa.push(t);
    if (s.getMaxColumns() < testa.length) s.insertColumnAfter(s.getMaxColumns());
    s.getRange(1, testa.length).setValue(testo_(t)).setFontWeight('bold');
  });
  const fisse = { ID: p.id, Dati: dati, Account: email, Eliminata: p.eliminata ? 'sì' : '' };
  const numeri = { Versione: p.agg, Ricevuta: ora, 'Ultima modifica': new Date(p.agg) };
  const valori = testa.map(t => t in numeri ? numeri[t] : t in fisse ? fisse[t] : p.eliminata || nuove(t) ? mostra[t] : prima[testa.indexOf(t)]);
  const n = prima ? i : tab.length;
  if (s.getMaxRows() < n + 1) s.insertRowAfter(s.getMaxRows());
  s.getRange(n + 1, 1, 1, valori.length).setValues([valori.map(v => typeof v === 'number' || v instanceof Date ? v : testo_(v))]);
  if (p.eliminata) s.hideRows(n + 1); else if (prima && prima[col('Eliminata')]) s.showRows(n + 1);
  tab[n] = valori;
  if (i === undefined) righe.set(p.id, n);
}

/**
 * Revisione fatta da un collega. Chi ha la pratica sceglie i colleghi, tra gli utenti già abilitati: solo loro la ricevono, e
 * possono cambiare solo i campi qui sotto. Il QR da solo non apre niente. Contatti e documenti non passano mai da qui.
 */
const REVISIONE = ['n_arrivate', 'n_esito', 'n_commento', 'f_nome', 'f_ruolo', 'f_luogo', 'f_quando', 'f_firma'];
const COLONNE_REVISIONE = ['Integrazioni - Richiesta - Ricevute il', 'Integrazioni - Valutazione - Esito finale', 'Integrazioni - Valutazione - Commento (serve se non è idoneo)',
  'Conclusione - Firma - Nome e cognome', 'Conclusione - Firma - Qualifica e Comando', 'Conclusione - Firma - Luogo', 'Conclusione - Firma - Firmato il', 'Conclusione - Firma - Firma', 'Stato', 'Scadenza integrazioni'];
const PER_PRATICA = 5;
const inRevisione_ = q => !q.eliminata && !q.d.cestino && !q.d.conclusa && (q.d.v_esito === 'Integrazioni' || !!(q.d.n_dal || q.d.n_arrivate || q.d.n_esito));
const attivo_ = u => u.stato === 'abilitato' || u.stato === 'proprietario';
function condivise_() {
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Condivise');
  return s ? s.getDataRange().getValues().slice(1).map((r, i) => ({ riga: i + 2, pratica: String(r[0]), email: String(r[1]).toLowerCase(), collega: String(r[2]).toLowerCase() })) : [];
}
function togliCondivise_(quali) {
  condivise_().filter(quali).reverse().forEach(q => SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Condivise').deleteRow(q.riga));
}
const rigaDi_ = (f, q) => f.tab.findIndex((r, i) => i > 0 && String(r[f.col('ID')]) === q.pratica && String(r[f.col('Account')]).toLowerCase() === q.email);
function scriviCollega_(f, quote, p, email, ora, accettate) {
  const quota = quote.find(q => q.pratica === p.id && q.collega === email), i = quota ? rigaDi_(f, quota) : -1;
  if (i < 0) return; // condivisione tolta: non si scrive nulla
  const q = JSON.parse(f.tab[i][f.col('Dati')]);
  if (q.eliminata || q.agg === p.agg) { if (!q.eliminata) accettate.push(p.id); return; }
  const d = Object.assign({}, q.d), puo = inRevisione_(q), dopo = p.d || {};
  if (puo) REVISIONE.forEach(k => { if (typeof dopo[k] === 'string' && dopo[k] && dopo[k].length <= 20000) d[k] = dopo[k]; else delete d[k]; });
  const chiaro = x => JSON.stringify(Object.keys(x).sort().map(k => [k, x[k]])), uguale = p.agg > q.agg && chiaro(d) === chiaro(dopo);
  const agg = uguale ? p.agg : Math.max(p.agg, q.agg) + 1;
  riscrivi_(f, i, { id: q.id, creata: q.creata, agg, d, rev: puo ? agg : q.rev, pro: q.pro || q.agg, mostra: p.mostra }, quota.email, ora, t => puo && COLONNE_REVISIONE.indexOf(t) >= 0);
  if (uguale) accettate.push(p.id);
}
// Le pratiche che altri hanno condiviso con questa persona, ogni volta tutte: così sparisce subito quella che non lo è più.
function perCollega_(f, quote, email) {
  const mie = quote.filter(q => q.collega === email);
  if (!mie.length) return [];
  const attivi = new Set(utenti_().filter(attivo_).map(u => u.email)), nomi = nomi_();
  return mie.filter(q => attivi.has(q.email)).map(q => {
    const i = rigaDi_(f, q), p = i > 0 ? JSON.parse(f.tab[i][f.col('Dati')]) : null;
    return p && !p.eliminata && !p.d.cestino ? { id: p.id, creata: p.creata, agg: p.agg, d: p.d, condivisa: nomi[q.email] || 'un collega' } : null;
  }).filter(Boolean);
}
// Qualifica, cognome, nome e Comando dai profili. Le mail non escono mai da qui.
function nomi_() {
  const f = apri_('Turni', ''), nomi = {}, admin = new Set(utenti_().filter(u => u.stato === 'proprietario').map(u => u.email));
  f.tab.slice(1).forEach(r => {
    try {
      const p = JSON.parse(r[f.col('Dati')]).d || {}, chi = [p.cognome, p.nome].filter(Boolean).join(' ');
      if (chi) nomi[String(r[f.col('Account')]).toLowerCase()] = riga_([p.qualifica, chi].filter(Boolean).join(' ') + (p.comando ? ', Comando di ' + p.comando : '') + (admin.has(String(r[f.col('Account')]).toLowerCase()) ? ' (Admin)' : ''));
    } catch (x) { /* riga senza profilo */ }
  });
  return nomi;
}

/**
 * Le ditte sono di tutti gli utenti abilitati, ma solo con i dati comuni, quelli con cui sono state inserite: ragione sociale,
 * partita IVA, sede legale e sito trovato. Quello che una persona aggiunge o corregge resta suo, come le sedi locali, i referenti,
 * le note e i documenti. Le elimina solo chi le ha inserite, oppure il proprietario.
 */
const COMUNI_DITTA = ['nome', 'piva', 'indirizzo', 'web'];
// `d.comune` sono i dati comuni. Le ditte inserite prima che ci fosse hanno quelli scritti allora, senza recapiti né sito.
function comune_(d) {
  if (!d || d.genere !== 'ditta' || d.correzione || (d.ufficiale && !d.comune)) return null; // persona, copia personale o sede locale
  const da = d.comune || { nome: d.nome, piva: d.piva, indirizzo: d.indirizzo }, c = {};
  COMUNI_DITTA.forEach(k => { if (typeof da[k] === 'string' && da[k]) c[k] = da[k].slice(0, 300); });
  return c.nome ? c : null;
}
// Modificare la propria ditta non cambia i dati comuni. Si può solo aggiungere la partita IVA, se mancava.
function fissaComune_(f, p) {
  if (p.tipo !== 'contatto' || p.eliminata || !p.d) return false;
  const i = f.righe.get(p.id), prima = i === undefined ? null : JSON.parse(f.tab[i][f.col('Dati')]), c = prima && !prima.eliminata ? comune_(prima.d) : null;
  if (!c) return false;
  const mandati = JSON.stringify(comune_({ genere: 'ditta', comune: p.d.comune || {} })), giusti = c.piva || !p.d.piva ? c : comune_({ genere: 'ditta', comune: Object.assign({}, c, { piva: p.d.piva }) });
  p.d.comune = giusti;
  if (mandati === JSON.stringify(giusti)) return false;
  p.agg += 1; // la versione salvata è diversa da quella arrivata
  return true;
}
function ditte_(f, email, mio) {
  const uscita = new Map(), di = [], mie = new Set();
  f.righe.forEach(i => {
    const p = JSON.parse(f.tab[i][f.col('Dati')]), c = p.eliminata ? null : comune_(p.d);
    if (c && c.piva) mie.add(c.piva);
  });
  f.tab.forEach((r, i) => {
    const id = String(r[f.col('ID')]), account = String(r[f.col('Account')]).toLowerCase();
    if (!i || !id || account === email || r[f.col('Eliminata')] || f.righe.has(id) || uscita.has(id)) return;
    const p = JSON.parse(r[f.col('Dati')]), c = p.eliminata ? null : comune_(p.d);
    // Una partita IVA compare una volta sola, a meno che questa persona non abbia già una copia sua.
    if (!c || (c.piva && mie.has(c.piva) && !f.righe.has('corr-' + id))) return;
    if (c.piva) mie.add(c.piva);
    di.push([id, account]);
    uscita.set(id, { id, tipo: 'contatto', creata: p.creata, agg: p.agg, d: Object.assign({ genere: 'ditta' }, c), puo: mio });
  });
  const nomi = di.length ? nomi_() : {};
  di.forEach(([id, account]) => { uscita.get(id).altrui = nomi[account] || 'un altro utente'; });
  return [...uscita.values()];
}
// Il proprietario corregge i dati comuni, per tutti. Nelle copie personali cambia solo quello che era uguale ai dati comuni di prima.
const COLONNE_COMUNI = { nome: 'Nome', piva: 'Partita IVA', indirizzo: 'Indirizzo', web: 'Sito web' };
function correggiDitta_(c, email, mio) {
  if (!mio) throw new Error('I dati comuni li corregge solo l’Admin.');
  const nuovi = comune_({ genere: 'ditta', comune: c.comune || {} }), id = String(c.id);
  if (!nuovi) throw new Error('Scrivi la ragione sociale.');
  if (nuovi.piva && !/^\d{11}$/.test(nuovi.piva)) throw new Error('La partita IVA ha 11 cifre.');
  if (nuovi.web && !/^https?:\/\//i.test(nuovi.web)) throw new Error('Il sito web non è valido.');
  const lucchetto = LockService.getScriptLock();
  lucchetto.waitLock(20000);
  try {
    const f = apri_('Contatti', email), righe = f.tab.map((r, i) => i && r[f.col('ID')] && !r[f.col('Eliminata')] ? { i, p: JSON.parse(r[f.col('Dati')]) } : null).filter(Boolean);
    const sua = righe.find(r => r.p.id === id && comune_(r.p.d));
    if (!sua) throw new Error('Questa ditta non è più in rubrica.');
    const prima = comune_(sua.p.d);
    if (nuovi.piva && nuovi.piva !== prima.piva && righe.some(r => r !== sua && (comune_(r.p.d) || {}).piva === nuovi.piva)) throw new Error('C’è già un’altra ditta con questa partita IVA.');
    const ora = Math.max(Date.now(), f.ultimo + 1);
    righe.filter(r => r === sua || r.p.d.correzione === id).forEach(({ i, p }) => {
      const d = Object.assign({}, p.d), mostra = {};
      COMUNI_DITTA.forEach(k => {
        if ((d[k] || '') !== (prima[k] || '')) return; // corretto da questa persona: resta
        if (nuovi[k]) d[k] = nuovi[k]; else delete d[k];
        mostra[COLONNE_COMUNI[k]] = k === 'nome' ? [d.nome, d.sede].filter(Boolean).join(', ') : d[k] || '';
      });
      if (p === sua.p) d.comune = nuovi;
      riscrivi_(f, i, { id: p.id, tipo: 'contatto', creata: p.creata, agg: p.agg + 1, d, mostra }, String(f.tab[i][f.col('Account')]).toLowerCase(), ora, t => t in mostra);
    });
    SpreadsheetApp.flush();
    return { corretta: id };
  } finally { lucchetto.releaseLock(); }
}
// Il proprietario può eliminare una ditta inserita da un altro.
function eliminaDitta_(f, p, email, mio, ora, accettate) {
  if (!mio || !p.eliminata) return;
  const i = f.tab.findIndex((r, n) => n > 0 && String(r[f.col('ID')]) === p.id && String(r[f.col('Account')]).toLowerCase() !== email);
  if (i < 0) return;
  const q = JSON.parse(f.tab[i][f.col('Dati')]), account = String(f.tab[i][f.col('Account')]).toLowerCase();
  if (q.eliminata || !comune_(q.d)) return;
  riscrivi_(f, i, { id: q.id, tipo: 'contatto', creata: q.creata, agg: Math.max(p.agg, q.agg + 1), eliminata: true, d: {} }, account, ora, () => true);
  togliAllegati_(account, r => r.contatto === p.id);
  accettate.push(p.id);
}
function colleghi_(c, email) {
  const lucchetto = LockService.getScriptLock();
  lucchetto.waitLock(20000);
  try {
    const f = apri_('Pratiche', email), id = String(c.pratica), i = f.righe.get(id), q = i === undefined ? null : JSON.parse(f.tab[i][f.col('Dati')]);
    if (!q || q.eliminata) throw new Error('Pratica non trovata.');
    const memoria = PropertiesService.getScriptProperties();
    let chiave = memoria.getProperty('colleghi');
    if (!chiave) memoria.setProperty('colleghi', chiave = Utilities.getUuid());
    // Ogni collega ha un codice al posto della mail.
    const nomi = nomi_(), tutti = utenti_().filter(u => attivo_(u) && u.email !== email).map(u => ({ email: u.email, nome: nomi[u.email], id: Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(u.email, chiave)).slice(0, 24) }));
    const quote = condivise_().filter(x => x.pratica === id && x.email === email), chi = tutti.find(u => u.id === (c.metti || c.togli));
    if ((c.metti || c.togli) && !chi) throw new Error('Collega non trovato.');
    if (c.togli) togliCondivise_(x => x.pratica === id && x.email === email && x.collega === chi.email);
    if (c.metti && !quote.some(x => x.collega === chi.email)) {
      if (!inRevisione_(q)) throw new Error('Si condivide solo una pratica in revisione.');
      if (quote.length >= PER_PRATICA) throw new Error(`Al massimo ${PER_PRATICA} colleghi per pratica.`);
      const g = SpreadsheetApp.getActiveSpreadsheet();
      let s = g.getSheetByName('Condivise');
      if (!s) {
        s = g.insertSheet('Condivise');
        s.getRange(1, 1, 1, 4).setValues([['Pratica', 'Account', 'Collega', 'Dal']]).setFontWeight('bold');
        s.setFrozenRows(1);
      }
      const n = s.getLastRow() + 1;
      if (s.getMaxRows() < n) s.insertRowAfter(s.getMaxRows());
      s.getRange(n, 1, 1, 4).setValues([[testo_(id), testo_(email), testo_(chi.email), new Date()]]);
    }
    SpreadsheetApp.flush();
    const scelti = new Set(condivise_().filter(x => x.pratica === id && x.email === email).map(x => x.collega));
    return { colleghi: tutti.filter(u => u.nome || scelti.has(u.email)).map(u => ({ id: u.id, nome: u.nome || 'Collega senza nome nel profilo', scelto: scelti.has(u.email) })) };
  } finally { lucchetto.releaseLock(); }
}

/**
 * Cambio della mail di accesso. La persona crea il nuovo accesso dal sito e dimostra qui di avere tutti e due.
 * Il passaggio si completa quando entra con la nuova mail confermata, oppure quando lo approva il proprietario.
 * Il ruolo di proprietario passa solo a una mail confermata.
 */
function cambio_(c, email) {
  const riga = utenti_().findIndex(u => u.email === email) + 2, u = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Utenti');
  if (riga < 2) throw new Error('Utente non trovato.');
  if (c.cambio.azione === 'annulla') { if (utenti_()[riga - 2].nuova[0] !== '>') u.getRange(riga, 4, 1, 2).setValues([['', '']]); return { annullato: true }; }
  const io = leggiChi_(String(c.gettone)), nuovo = /^[\w-]+\.[\w-]+\.[\w-]+$/.test(c.cambio.nuovo) ? leggiChi_(c.cambio.nuovo) : null;
  if (!io || io.email !== email || Date.now() - io.entrato > 600000) throw new Error('Scrivi di nuovo la password per confermare.');
  if (!nuovo || nuovo.email === email) throw new Error('Il nuovo accesso non è valido.');
  const gia = utenti_().find(x => x.email === nuovo.email), altro = utenti_().find(x => x.nuova.replace('>', '') === nuovo.email && x.email !== email);
  if (altro || (gia && gia.stato !== 'in attesa' && gia.stato !== 'spostato')) throw new Error('Questa mail è già usata da un altro account.');
  u.getRange(riga, 4, 1, 2).setValues([[testo_(nuovo.email), testo_(nuovo.id)]]);
  return { cambio: nuovo.email };
}
function approvaCambio_(email, si) {
  const i = utenti_().findIndex(u => u.email === email && u.nuova && u.stato === 'abilitato');
  if (i < 0) return;
  if (si) sposta_(email, false, true);
  else SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Utenti').getRange(i + 2, 4, 1, 2).setValues([['', '']]);
}
// Il segno ">" davanti alla nuova mail dice che lo spostamento è deciso: se si interrompe, riparte alla richiesta successiva.
function sposta_(email, verificata, decidi) {
  const lucchetto = LockService.getScriptLock();
  lucchetto.waitLock(20000);
  try {
    const f = SpreadsheetApp.getActiveSpreadsheet(), u = f.getSheetByName('Utenti'), i = utenti_().findIndex(x => x.email === email && x.nuova);
    if (i < 0) return;
    let io = utenti_()[i];
    if (io.nuova[0] !== '>') {
      if (!decidi || (io.stato === 'proprietario' && !verificata)) return;
      u.getRange(i + 2, 4, 1, 2).setValues([[testo_('>' + io.nuova), verificata ? '' : testo_(io.idNuovo)]]);
      SpreadsheetApp.flush();
      io = utenti_()[i];
    }
    const nuova = io.nuova.slice(1);
    [['Pratiche'], ['Impegni'], ['Turni'], ['Contatti'], ['Allegati'], ['Condivise'], ['Condivise', 'Collega']].forEach(([nome, colonna]) => {
      const s = f.getSheetByName(nome), righe = s ? s.getLastRow() - 1 : 0;
      if (righe < 1) return;
      const col = s.getRange(1, 1, 1, 10).getValues()[0].map(String).indexOf(colonna || 'Account') + 1, zona = s.getRange(2, col, righe, 1), v = zona.getValues();
      if (v.some(r => String(r[0]).toLowerCase() === email)) zona.setValues(v.map(r => [testo_(String(r[0]).toLowerCase() === email ? nuova : r[0])]));
    });
    SpreadsheetApp.flush();
    u.getRange(i + 2, 1, 1, 5).setValues([[testo_(nuova), io.stato, testo_(io.idNuovo), '', '']]);
    aggiungiUtente_(email, 'spostato', io.id);
    // Una vecchia iscrizione con la nuova mail non serve più.
    const tutti = utenti_();
    for (let k = tutti.length - 1; k >= 0; k--) if (tutti[k].email === nuova && k !== i) u.deleteRow(k + 2);
    SpreadsheetApp.flush();
  } finally { lucchetto.releaseLock(); }
}

/** Verbale di revisione al destinatario scelto da chi lo ha firmato. Parte solo quando preme Invia. */
function inviaVerbale_(v, email) {
  const a = String(v.a || '').trim(), dati = String(v.pdf || '');
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(a)) throw new Error('Indirizzo email non valido.');
  if (dati.indexOf('JVBER') !== 0 || dati.length > 4e6) throw new Error('Il verbale non è un PDF valido.');
  const f = apri_('Pratiche', email), i = f.righe.get(String(v.pratica));
  if (i === undefined || f.tab[i][f.col('Eliminata')]) throw new Error('Pratica non trovata.');
  const d = JSON.parse(f.tab[i][f.col('Dati')]).d;
  if (!d.r_firma) throw new Error('Il verbale non è firmato.');
  // Un limite al giorno per persona, per non consumare la quota di tutti.
  const memoria = CacheService.getScriptCache(), chiave = 'verbali-' + Utilities.formatDate(new Date(), 'Europe/Rome', 'yyyyMMdd') + '-' + email, fatti = Number(memoria.get(chiave)) || 0;
  if (fatti >= 20 || MailApp.getRemainingDailyQuota() < 2) throw new Error('Per oggi è stato raggiunto il limite di email. Scarica il verbale e invialo dalla tua posta.');
  MailApp.sendEmail({ to: a, name: 'Pratichine', subject: riga_('Verbale di revisione, ' + nomePratica_(d)), body: letteraVerbale_(d, referente_(email, d)),
    attachments: [Utilities.newBlob(Utilities.base64Decode(dati), 'application/pdf', riga_(v.nome || 'Verbale di revisione').replace(/[^\w. -]/g, '').slice(0, 100) + '.pdf')] });
  memoria.put(chiave, String(fatti + 1), 21600);
  return { inviato: a };
}
function letteraVerbale_(d, referente) {
  const ditta = riga_([d.prop_cognome, d.prop_nome].filter(Boolean).join(' ')), dove = riga_([d.via, d.civico, d.contrada, d.comune].filter(Boolean).join(' '));
  const limite = /^\d{4}-\d\d-\d\d$/.test(d.r_dal || '') ? new Date(Date.parse(d.r_dal) + LIMITE * 864e5).toISOString().slice(0, 10).split('-').reverse().join('/') : '';
  return ['Buongiorno,', '', `in allegato il verbale di revisione della ${nomePratica_(d)}${ditta ? ', ditta ' + ditta : ''}${dove ? ', ' + dove : ''}.`, '']
    .concat(d.r_chieste ? ['Integrazioni richieste:', String(d.r_chieste).slice(0, 5000), ''] : [])
    .concat(limite ? [`Il termine è di ${LIMITE} giorni, fino al ${limite}.`, ''] : [])
    .concat([automatica_(referente)]).join('\n');
}
const automatica_ = referente => 'Mail automatica, non rispondere a questa mail. Contattare il referente della pratica' + (referente ? ': ' + referente : '') + '.';
// Qualifica, cognome, nome e mail istituzionale dal profilo di chi segue la pratica. La mail di accesso non si mostra mai.
// Senza nome nel profilo vale quello con cui ha firmato.
function referente_(email, d) {
  const f = apri_('Turni', email), i = [...f.righe.values()][0];
  let p = {};
  try { p = JSON.parse(f.tab[i][f.col('Dati')]).d || {}; } catch (x) { /* profilo non compilato */ }
  return riga_([p.qualifica, [p.cognome, p.nome].filter(Boolean).join(' ') || d.r_nome || d.f_nome].filter(Boolean).join(' ') + (p.mail ? ', ' + p.mail : ''));
}

/**
 * Documenti dei contatti (carta d'identità, tessera). Arrivano già cifrati dal sito: nel foglio c'è solo il testo cifrato,
 * la chiave sta nelle proprietà dello script. Tolta la chiave, non si leggono più nemmeno dalla cronologia del foglio.
 */
const PEZZO = 45000, MASSIMO_ALLEGATO = 2200000, PER_CONTATTO = 6;
function fogliAllegati_() {
  const f = SpreadsheetApp.getActiveSpreadsheet();
  let s = f.getSheetByName('Allegati');
  if (!s) {
    s = f.insertSheet('Allegati');
    s.getRange(1, 1, 1, 5).setValues([['ID', 'Account', 'Contatto', 'Pezzi', 'Documento cifrato']]).setFontWeight('bold');
    s.setFrozenRows(1);
    s.hideSheet();
  }
  return s;
}
const righeAllegati_ = s => s.getRange(1, 1, s.getLastRow(), 4).getValues().slice(1).map((r, i) => ({ riga: i + 2, id: String(r[0]), email: String(r[1]).toLowerCase(), contatto: String(r[2]), pezzi: Number(r[3]) }));
function togliAllegati_(email, quali) {
  const s = fogliAllegati_();
  righeAllegati_(s).filter(r => r.email === email && quali(r)).reverse().forEach(r => {
    PropertiesService.getScriptProperties().deleteProperty('allegato-' + r.id);
    s.deleteRow(r.riga);
  });
}
function allegato_(c, email) {
  const id = String(c.id || '');
  if (!/^[\w-]{8,64}$/.test(id)) throw new Error('Documento non valido.');
  const lucchetto = LockService.getScriptLock();
  lucchetto.waitLock(20000);
  try {
    const s = fogliAllegati_(), tutti = righeAllegati_(s), mio = tutti.find(r => r.id === id && r.email === email), chiavi = PropertiesService.getScriptProperties();
    if (c.azione === 'leggi') {
      if (!mio) throw new Error('Documento non trovato.');
      return { dati: s.getRange(mio.riga, 5, 1, mio.pezzi).getValues()[0].join(''), chiave: chiavi.getProperty('allegato-' + id) };
    }
    if (c.azione === 'togli') { togliAllegati_(email, r => r.id === id); return { tolto: id }; }
    if (c.azione !== 'metti') throw new Error('Richiesta non valida.');
    const dati = String(c.dati || ''), chiave = String(c.chiave || ''), contatto = String(c.contatto || '');
    if (!/^[\w-]{8,64}$/.test(contatto) || !/^[A-Za-z0-9+\/=]{40,60}$/.test(chiave) || !/^[A-Za-z0-9+\/]+=*$/.test(dati) || dati.length > MASSIMO_ALLEGATO) throw new Error('Documento non valido o troppo grande.');
    if (tutti.some(r => r.id === id)) throw new Error('Documento già presente.');
    if (tutti.filter(r => r.email === email && r.contatto === contatto).length >= PER_CONTATTO) throw new Error(`Al massimo ${PER_CONTATTO} documenti per contatto.`);
    const pezzi = [];
    for (let i = 0; i < dati.length; i += PEZZO) pezzi.push(testo_(dati.slice(i, i + PEZZO)));
    const n = s.getLastRow() + 1, largo = 4 + pezzi.length;
    if (s.getMaxRows() < n) s.insertRowAfter(s.getMaxRows());
    while (s.getMaxColumns() < largo) s.insertColumnAfter(s.getMaxColumns());
    chiavi.setProperty('allegato-' + id, chiave);
    s.getRange(n, 1, 1, largo).setValues([[testo_(id), testo_(email), testo_(contatto), pezzi.length].concat(pezzi)]);
    SpreadsheetApp.flush();
    return { messo: id };
  } finally { lucchetto.releaseLock(); }
}

/** Nome e indirizzo di un'impresa dalla partita IVA, dal servizio VIES della Commissione europea. */
function impresa_(piva) {
  if (!/^\d{11}$/.test(piva)) throw new Error('La partita IVA ha 11 cifre.');
  const r = UrlFetchApp.fetch('https://ec.europa.eu/taxation_customs/vies/rest-api/ms/IT/vat/' + piva, { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('Il servizio europeo delle partite IVA non risponde. Riprova tra poco.');
  const j = JSON.parse(r.getContentText()), pulito = t => t && t !== '---' ? String(t).trim().slice(0, 300) : '';
  if (j.isValid !== true && j.userError && j.userError !== 'INVALID') throw new Error('Il servizio europeo delle partite IVA è occupato. Riprova tra poco.');
  return { trovata: j.isValid === true, nome: pulito(j.name), indirizzo: pulito(j.address) };
}

/** Tra i siti proposti, il primo che riporta la partita IVA: in Italia le ditte devono scriverla sulla prima pagina. */
function sito_(c) {
  const piva = String(c.piva);
  if (!/^\d{11}$/.test(piva) || !Array.isArray(c.siti)) throw new Error('Richiesta non valida.');
  const cerca = new RegExp('(^|\\D)' + piva + '(\\D|$)');
  const siti = c.siti.slice(0, 6).map(String).filter(x => /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/[\w.\/%-]*)?$/i.test(x) && x.length <= 100);
  for (const x of siti) {
    try {
      const r = UrlFetchApp.fetch('https://' + x, { muteHttpExceptions: true });
      if (r.getResponseCode() === 200 && cerca.test(r.getContentText().slice(0, 2e6))) return { trovato: x };
    } catch (e) { /* sito che non esiste o non risponde */ }
  }
  return { trovato: '' };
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

// Scheda Utenti: email, stato e, per chi non ha confermato l'email, l'ID del suo accesso. Le altre due colonne servono al cambio di mail.
// Un'email scritta a mano senza stato vale come abilitata.
function utenti_() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Utenti').getDataRange().getValues().slice(1)
    .map(r => ({ email: String(r[0]).trim().toLowerCase(), stato: String(r[1] || '').trim().toLowerCase() || 'abilitato', id: String(r[2] || '').trim(),
      nuova: String(r[3] || '').trim().toLowerCase(), idNuovo: String(r[4] || '').trim() }));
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
  if (nota && nota[0] === '{') return JSON.parse(nota);
  const chi = leggiChi_(gettone);
  if (chi && chi.verificata) memoria.put(chiave, JSON.stringify(chi), 300);
  return chi;
}
function leggiChi_(gettone) {
  const r = cerca_(gettone);
  if (r.getResponseCode() !== 200) return null;
  const u = (JSON.parse(r.getContentText()).users || [])[0];
  if (!u || !u.email || u.disabled) return null;
  return { email: String(u.email).toLowerCase(), verificata: u.emailVerified === true, id: String(u.localId || ''), entrato: Number(u.lastLoginAt) || 0 };
}

function cerca_(gettone) {
  return UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + FIREBASE_API_KEY,
    { method: 'post', contentType: 'application/json', payload: JSON.stringify({ idToken: gettone }), muteHttpExceptions: true });
}
