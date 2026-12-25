// Rubrica. Le ditte sono comuni a tutti gli utenti, con i dati minimi: modifiche, sedi locali, referenti, note e documenti li vede solo
// chi li scrive, come le persone fisiche.
import * as st from './store.js';
import * as fg from './foglio.js';
import { EMAIL, DOCUMENTI_CONTATTO, nomeContatto, sito } from './schema.js';

const norm = s => (s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const perNome = (a, b) => nomeDi(a).localeCompare(nomeDi(b), 'it');
// Una sede locale porta il nome della ditta ufficiale, anche se poi cambia. Se la ditta non c'è più resta quello salvato.
const ufficialeDi = c => { const u = c.d.ufficiale && st.contatto(c.d.ufficiale); return u?.d.genere === 'ditta' ? u : null; };
export const nomeDi = c => { const u = ufficialeDi(c); return nomeContatto(u ? { ...c.d, nome: u.d.nome } : c.d); };
export const sediDi = id => st.contatti().filter(c => c.d.ufficiale === id).sort(perNome);
const CAMPI = {
  ditta: [['nome', 'Ragione sociale', { w: 4 }], ['piva', 'Partita IVA', { inputmode: 'numeric', maxlength: 20, w: 2 }]],
  persona: [['cognome', 'Cognome', { w: 2 }], ['nome', 'Nome', { w: 2 }], ['ruolo', 'Ruolo', { w: 4, list: 'k-ruoli', placeholder: 'Tecnico delegato, proprietario…' }]],
};
const RECAPITI = [['tel', 'Telefono', { type: 'tel', w: 2 }], ['mail', 'Mail', { type: 'email', w: 2 }], ['pec', 'PEC', { type: 'email', w: 2 }], ['web', 'Sito web', { w: 2, inputmode: 'url', placeholder: 'www.esempio.it' }], ['indirizzo', 'Indirizzo', { w: 4 }]];
const RUOLI = ['Tecnico delegato', 'Proprietario', 'Legale rappresentante', 'Installatore', 'Manutentore', 'Inquilino'];

// Cifra di controllo della partita IVA.
export function pivaValida(p) {
  if (!/^\d{11}$/.test(p) || /^0+$/.test(p)) return false;
  const s = [...p].reduce((t, c, i) => { const n = Number(c) * (i % 2 ? 2 : 1); return t + (n > 9 ? n - 9 : n); }, 0);
  return s % 10 === 0;
}
export function cerca(q, genere) {
  const parole = norm(q).split(/\s+/).filter(Boolean);
  return st.contatti().filter(c => !genere || c.d.genere === genere)
    .filter(c => { const t = norm([nomeDi(c), c.d.piva, c.d.ruolo, ...(c.d.referenti || []).flatMap(r => [r.nome, r.tel, r.mail]), c.d.tel, c.d.mail, c.d.pec, c.d.web, c.d.indirizzo, c.d.note].join(' ')); return parole.every(p => t.includes(p)); }).sort(perNome);
}
export const trovato = nome => st.contatti().find(c => norm(nomeDi(c)) === norm(nome));

// I dati che di una ditta vedono tutti, oppure null se è solo di chi l'ha scritta.
const MINIMI = ['nome', 'piva', 'indirizzo'];
function comune(c) {
  const p = st.pratiche.get(c.id);
  if (!p || p.d.genere !== 'ditta' || p.d.correzione) return null;
  if (p.altrui) return p.d;
  return p.d.comune || (p.d.ufficiale ? null : Object.fromEntries(MINIMI.filter(k => p.d[k]).map(k => [k, p.d[k]])));
}
const PROPRI = ['nome', 'sede', 'piva', 'ufficiale', 'referenti', 'tel', 'indirizzo', 'mail', 'pec', 'web'];
const diversa = (d, base) => PROPRI.some(k => JSON.stringify(d[k] || '') !== JSON.stringify(base[k] || ''));
export const modificata = c => { const b = comune(c); return !!b && diversa(c.d, b); };

/* ---------- documenti ---------- */
const MASSIMO = 1.5e6;
const base64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const byte = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
// Le foto si rimpiccioliscono, e perdono posizione e altri dati nascosti. I PDF restano come sono.
async function prepara(file) {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    const b = new Uint8Array(await file.arrayBuffer());
    if (String.fromCharCode(...b.subarray(0, 4)) !== '%PDF') throw new Error('Questo file non è un PDF valido.');
    if (b.length > MASSIMO) throw new Error('Il PDF supera 1,5 MB. Prova con una foto del documento.');
    return { b, mime: 'application/pdf' };
  }
  let img;
  try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw new Error('Questo file non si può leggere. Scegli una foto JPEG o PNG, oppure un PDF.'); }
  for (const lato of [1800, 1300, 900]) {
    const k = Math.min(1, lato / Math.max(img.width, img.height)), t = document.createElement('canvas');
    t.width = Math.round(img.width * k); t.height = Math.round(img.height * k);
    const c = t.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, t.width, t.height); c.drawImage(img, 0, 0, t.width, t.height);
    const f = await new Promise(ok => t.toBlob(ok, 'image/jpeg', 0.82));
    if (f && f.size <= MASSIMO) return { b: new Uint8Array(await f.arrayBuffer()), mime: 'image/jpeg' };
  }
  throw new Error('La foto è troppo grande.');
}
// Il documento si cifra qui: nel foglio arriva solo il testo cifrato, e la chiave si conserva a parte.
async function carica(contatto, id, b) {
  const chiave = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12));
  const k = await crypto.subtle.importKey('raw', chiave, 'AES-GCM', false, ['encrypt']);
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, b)), tutto = new Uint8Array(12 + c.length);
  tutto.set(iv); tutto.set(c, 12);
  await fg.domanda({ allegato: { azione: 'metti', id, contatto, chiave: base64(chiave), dati: base64(tutto) } });
}
async function apri(id) {
  const r = await fg.domanda({ allegato: { azione: 'leggi', id } }), t = byte(r.dati);
  const k = await crypto.subtle.importKey('raw', byte(r.chiave), 'AES-GCM', false, ['decrypt']);
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: t.subarray(0, 12) }, k, t.subarray(12)));
}

const spazi = p => p.replace(/^\s*IT/i, '').replace(/[\s.]/g, '');
// Una ditta nuova si aggiunge solo dalla partita IVA, che è unica: se c'è già si apre quella.
function nuovaDitta(s, iniziale, poi) {
  const { h, bott, avviso, dialogo: dlg, aggiorna } = s, { cerca: q = '', ...altro } = iniziale;
  const piva = h('input', { id: 'k-nuova-piva', inputmode: 'numeric', maxlength: 20, autocomplete: 'off', value: pivaValida(spazi(q)) ? spazi(q) : '' });
  const esito = h('div', { class: 'esiti', role: 'status' }), vai = h('button', { type: 'submit', class: 'primo' }, 'Cerca');
  const aMano = p => modifica(s, null, { ...altro, piva: p }, poi);
  const presente = p => st.contatti().find(c => c.d.genere === 'ditta' && !c.d.ufficiale && (c.d.piva === p || comune(c)?.piva === p));
  const apri = c => { modifica(s, c, null, poi); avviso('Questa ditta è già in rubrica.'); };
  dlg.onclose = null;
  dlg.replaceChildren(h('form', { novalidate: true, onsubmit: async e => {
    e.preventDefault();
    const p = spazi(piva.value);
    if (!pivaValida(p)) { esito.replaceChildren(h('p', { class: 'manca' }, 'Scrivi una partita IVA corretta, di 11 cifre.')); return piva.focus(); }
    if (presente(p)) return apri(presente(p));
    vai.disabled = true; esito.replaceChildren('Cerco la ditta…');
    const qui = () => dlg.open && esito.isConnected;
    try {
      if (!fg.collegato()) throw new Error('Per cercare la ditta serve l’accesso con il tuo account.');
      await aggiorna(); // un altro utente potrebbe averla appena inserita
      if (!qui()) return;
      if (presente(p)) return apri(presente(p));
      const { daPiva, cercaSito } = await import('./ditte.js'), r = await daPiva(p);
      if (!qui()) return;
      if (!r) throw new Error('Questa partita IVA non risulta negli archivi. Alcune ditte attive non sono iscritte: controlla il numero, poi scrivi i dati a mano.');
      if (!r.nome) throw new Error('La partita IVA è attiva, ma gli archivi non danno il nome.');
      esito.replaceChildren(`Trovata: ${r.nome}. Cerco il sito…`);
      const w = await cercaSito({ piva: p, ...r }).catch(() => null);
      if (!qui()) return;
      const base = { nome: r.nome, piva: p, indirizzo: r.indirizzo };
      modifica(s, null, { ...altro, ...base, web: w?.web || '', comune: { ...base, ...(w?.sicuro ? { web: w.web } : {}) } }, poi,
        `Dati presi da: ${r.fonte}. ` + (!w ? 'Il sito web non è stato trovato.' : w.sicuro ? 'Il sito trovato riporta questa partita IVA.' : 'Il sito è solo una proposta: controlla che sia il suo.'));
    } catch (x) {
      if (qui()) esito.replaceChildren(h('p', { class: 'manca' }, x.message), bott('Scrivi i dati a mano', () => aMano(p)));
    }
    vai.disabled = false;
  } }, h('h2', null, 'Nuova ditta'), h('div', { class: 'campo' }, h('label', { for: 'k-nuova-piva' }, 'Partita IVA'), piva), esito,
    h('p', { class: 'muto' }, 'Non la conosci? ', h('a', { href: 'https://www.google.com/search?q=' + encodeURIComponent((q || 'ditta') + ' partita IVA'), target: '_blank', rel: 'noopener noreferrer' }, 'Cercala su Google'), ' o sul ',
      h('a', { href: 'https://www.registroimprese.it/', target: '_blank', rel: 'noopener noreferrer' }, 'Registro Imprese'), '.'),
    h('div', { class: 'azioni' }, vai, bott('Annulla', () => dlg.close()))));
  if (!dlg.open) dlg.showModal();
  piva.focus();
}

// `s` porta gli strumenti di app.js. `poi` riceve il contatto salvato.
export function modifica(s, contatto, iniziale, poi, nota) {
  if (!contatto && iniziale.genere === 'ditta' && !iniziale.piva && !iniziale.ufficiale) return nuovaDitta(s, iniziale, poi);
  const { h, bott, avviso, chiedi, dialogo: dlg, cambiato, scarica } = s;
  let c = contatto || st.nuovoContatto({ genere: 'ditta', ...iniziale }), esiste = !!contatto;
  const altrui = !!c.altrui, mia = () => altrui ? st.idCopia(c.id) : c.id; // dove si scrive
  const ditta = c.d.genere === 'ditta', $ = id => document.getElementById(id);
  const riapri = () => modifica(s, st.contatto(c.id), null, poi);
  const errore = h('p', { class: 'manca', role: 'alert' });
  const casella = ([k, l, { w, ...a }]) => h('div', { class: 'campo w' + w }, h('label', { for: 'k-' + k }, l), h('input', { id: 'k-' + k, value: c.d[k] || '', autocomplete: 'off', maxlength: 200, ...a }));
  const campi = [...CAMPI[c.d.genere], ...RECAPITI];
  const leggi = () => {
    const v = Object.fromEntries([...campi.map(([k]) => k), 'note', 'ufficiale', 'sede'].filter(k => $('k-' + k)).map(k => [k, $('k-' + k).value.trim()]));
    if (ditta && !v.ufficiale) v.sede = '';
    if (v.piva) v.piva = v.piva.replace(/^IT/i, '').replace(/\s/g, '');
    const chi = ditta ? 'nome' : 'cognome', ko = (k, t) => { errore.textContent = t; $('k-' + k).focus(); return null; };
    if (!v[chi]) return ko(chi, ditta ? 'Scrivi la ragione sociale.' : 'Scrivi il cognome.');
    if (v.ufficiale && !v.sede) return ko('sede', 'Scrivi il nome della sede locale, per esempio la città.');
    if (v.piva && !pivaValida(v.piva)) return ko('piva', 'La partita IVA non è corretta: controlla le 11 cifre.');
    for (const k of ['mail', 'pec']) if (v[k] && !EMAIL.test(v[k])) return ko(k, 'Questo indirizzo email non è valido.');
    if (v.web && !sito(v.web)) return ko('web', 'Questo indirizzo web non è valido.');
    if (ditta) {
      v.referenti = [...document.querySelectorAll('.referente')].map(r => Object.fromEntries([...r.querySelectorAll('input')].map(i => [i.dataset.r, i.value.trim()]))).filter(r => Object.values(r).some(Boolean));
      if (v.referenti.some(r => !r.nome)) { errore.textContent = 'Scrivi il nome del referente.'; return null; }
      if (v.referenti.some(r => r.mail && !EMAIL.test(r.mail))) { errore.textContent = 'La mail di un referente non è valida.'; return null; }
    }
    errore.textContent = '';
    return v;
  };
  const registra = async (altro = {}) => {
    const v = leggi();
    if (!v) return false;
    const base = comune(c), ora = st.contatto(c.id) || c, d = st.nuovoContatto({ ...ora.d, ...v, ...altro }).d;
    if (!altrui) {
      // Modificare la propria ditta non cambia i dati comuni. Si può solo aggiungere la partita IVA, se mancava.
      const { copia, ...p } = ora;
      if (ditta && !d.correzione) d.comune = base ? { ...base, ...(!base.piva && d.piva ? { piva: d.piva } : {}) } : d.comune || (d.ufficiale ? undefined : Object.fromEntries(MINIMI.filter(k => d[k]).map(k => [k, d[k]])));
      if (!d.comune) delete d.comune;
      await st.scrivi(st.tocca({ ...p, d }));
    } else {
      const gia = st.pratiche.get(mia());
      if (diversa(d, base) || d.note || d.allegati) await st.scrivi(st.tocca({ ...(gia || { ...st.nuova(), id: mia(), tipo: 'contatto' }), eliminata: undefined, d: { ...d, correzione: c.id } }));
      else if (gia && !gia.eliminata) await st.scrivi(st.tocca({ ...gia, eliminata: true, d: {} }));
    }
    esiste = true; c = st.contatto(c.id);
    cambiato();
    return true;
  };
  const ripristina = async () => {
    const base = comune(c);
    if (await chiedi('Ripristinare i dati comuni?', `Di ${nomeDi(c)} tornano i dati che vedono tutti. Le tue modifiche si cancellano, con recapiti e referenti che hai aggiunto. Note, documenti e sedi locali restano.`, [['Ripristina', 'si', 'primo']])) {
      const { note, allegati } = c.d, d = { ...st.nuovoContatto({ ...base, genere: 'ditta', note, allegati }).d, ...(altrui ? { correzione: c.id } : { comune: base }) }, p = st.pratiche.get(mia());
      await st.scrivi(st.tocca(altrui && !d.note && !d.allegati ? { ...p, eliminata: true, d: {} } : { ...p, d }));
      cambiato(); avviso('Dati ripristinati.');
    }
    riapri();
  };

  // Solo per il proprietario: cambia i dati comuni, per tutti gli utenti.
  const perTutti = async () => {
    if (!await registra()) return;
    const base = comune(c), campo = (k, l, a) => h('div', { class: 'campo' }, h('label', { for: 'k-t-' + k }, l), h('input', { id: 'k-t-' + k, value: base[k] || '', autocomplete: 'off', maxlength: 200, ...a }));
    const ko = h('p', { class: 'manca', role: 'alert' }), vai = h('button', { type: 'submit', class: 'primo' }, 'Correggi per tutti');
    dlg.replaceChildren(h('form', { novalidate: true, onsubmit: async e => {
      e.preventDefault();
      const v = Object.fromEntries(['nome', 'piva', 'indirizzo', 'web'].map(k => [k, $('k-t-' + k).value.trim()]));
      v.piva = spazi(v.piva); ko.textContent = '';
      if (!v.nome) { ko.textContent = 'Scrivi la ragione sociale.'; return; }
      if (v.piva ? !pivaValida(v.piva) : base.piva) { ko.textContent = 'La partita IVA non è corretta: controlla le 11 cifre.'; return; }
      if (v.web && !(v.web = sito(v.web))) { ko.textContent = 'Questo indirizzo web non è valido.'; return; }
      vai.disabled = true;
      try {
        await s.aggiorna(); // prima partono le modifiche rimaste qui
        await fg.domanda({ ditta: { id: c.id, comune: v } });
        await s.aggiorna();
        if (!dlg.open || !vai.isConnected) return;
        cambiato(); avviso('Dati corretti per tutti.'); riapri();
      } catch (x) { ko.textContent = x.message; vai.disabled = false; }
    } }, h('h2', null, 'Correggi per tutti'), h('p', null, 'Questi dati li vedono tutti gli utenti. Chi li ha già corretti per conto suo tiene la propria versione.'),
      campo('nome', 'Ragione sociale'), campo('piva', 'Partita IVA', { inputmode: 'numeric' }), campo('indirizzo', 'Sede legale'), campo('web', 'Sito web', { inputmode: 'url' }), ko,
      h('div', { class: 'azioni' }, vai, bott('Annulla', riapri))));
  };

  /* sito web e dati dalla partita IVA */
  const esiti = h('div', { class: 'esiti', role: 'status' }, nota || '');
  const impegna = async (b, fn) => { b.disabled = true; esiti.replaceChildren('Cerco…'); try { await fn(await import('./ditte.js')); } catch (x) { esiti.replaceChildren(h('p', { class: 'manca' }, x.message)); } b.disabled = false; };
  const trovaSito = e => {
    const v = k => $('k-' + k).value.trim();
    if (!v('nome')) { errore.textContent = 'Scrivi la ragione sociale.'; return; }
    impegna(e.currentTarget, async ({ cercaSito }) => {
      const w = await cercaSito({ piva: spazi(v('piva')), nome: v('nome'), indirizzo: v('indirizzo') });
      if (w) $('k-web').value = w.web;
      esiti.replaceChildren(!w ? 'Sito non trovato. ' : w.sicuro ? 'Il sito trovato riporta questa partita IVA.' : 'Il sito è solo una proposta: controlla che sia il suo. ',
        !w?.sicuro && h('a', { href: 'https://www.google.com/search?q=' + encodeURIComponent([v('nome'), v('piva')].join(' ')), target: '_blank', rel: 'noopener noreferrer' }, 'Cerca su Google') || '');
    });
  };
  const perPiva = e => {
    const p = spazi($('k-piva').value);
    if (!pivaValida(p)) { errore.textContent = 'Scrivi una partita IVA corretta, di 11 cifre.'; return $('k-piva').focus(); }
    errore.textContent = '';
    impegna(e.currentTarget, async ({ daPiva }) => {
      const r = await daPiva(p);
      if (!r?.nome) throw new Error(r ? 'La partita IVA è attiva, ma gli archivi non danno il nome.' : 'Questa partita IVA non risulta negli archivi. Alcune ditte attive non sono iscritte.');
      $('k-nome').value = r.nome; $('k-piva').value = p; if (r.indirizzo) $('k-indirizzo').value = r.indirizzo;
      esiti.replaceChildren(`Dati presi da: ${r.fonte}. Controllali prima di salvare.`);
    });
  };

  /* ditta ufficiale, sedi locali e referenti */
  const sede = () => {
    const mie = esiste ? sediDi(c.id) : [], u = ufficialeDi(c);
    const altre = st.contatti().filter(x => x.d.genere === 'ditta' && !x.d.ufficiale && x.id !== c.id).sort(perNome);
    const nomeSede = h('div', { class: 'campo w2' }, h('label', { for: 'k-sede' }, 'Nome della sede locale'), h('input', { id: 'k-sede', value: c.d.sede || '', autocomplete: 'off', maxlength: 100, placeholder: 'Città o filiale' }));
    const scelta = h('select', { id: 'k-ufficiale', onchange: () => collega() }, h('option', { value: '' }, 'No, è la ditta ufficiale'), altre.map(x => h('option', { value: x.id }, nomeDi(x))),
      c.d.ufficiale && !altre.some(x => x.id === c.d.ufficiale) && h('option', { value: c.d.ufficiale }, c.d.nome || 'Ditta non più in rubrica'));
    scelta.value = c.d.ufficiale || '';
    // La partita IVA identifica la ditta comune: una volta messa non si cambia.
    const bloccaPiva = !!(c.d.comune?.piva || comune(c)?.piva);
    // Nome e partita IVA di una sede locale sono quelli della ditta ufficiale.
    const collega = () => {
      const x = altre.find(y => y.id === scelta.value);
      nomeSede.hidden = !scelta.value;
      for (const k of ['nome', 'piva']) { const e = $('k-' + k); if (x) e.value = x.d[k] || ''; e.disabled = !!scelta.value || (k === 'piva' && bloccaPiva); }
    };
    return { collega, el: h('fieldset', { class: 'sedi' }, h('legend', null, 'Sedi locali'), h('p', { class: 'muto' }, 'Le sedi locali e i referenti che aggiungi li vedi solo tu.'),
      (esiste || c.d.ufficiale) && !mie.length && h('div', { class: 'griglia' }, h('div', { class: 'campo w2' }, h('label', { for: 'k-ufficiale' }, 'È una sede locale di un’altra ditta?'), scelta), nomeSede),
      mie.length > 0 && h('ul', null, mie.map(x => h('li', null, h('span', null, h('b', null, x.d.sede || nomeDi(x)), h('span', { class: 'muto' }, [x.d.indirizzo, x.d.tel].filter(Boolean).join(' · '))),
        h('span', { class: 'azioni' }, bott('Apri', async () => { if (await registra()) modifica(s, x, null, poi); }), poi && bott('Usa', () => { dlg.close(); poi(x); }))))),
      u ? bott('Apri la ditta ufficiale', async () => { if (await registra()) modifica(s, u, null, poi); })
        : bott('Aggiungi una sede locale', async () => { if (await registra()) c.d.ufficiale ? avviso('Questa è già una sede locale.') : modifica(s, null, { genere: 'ditta', ufficiale: c.id }, poi); })) };
  };
  const referenti = () => {
    const riga = (r = {}) => {
      const e = h('div', { class: 'referente griglia' }, [['nome', 'Nome e cognome'], ['ruolo', 'Ruolo'], ['tel', 'Telefono', 'tel'], ['mail', 'Mail', 'email']].map(([k, l, type = 'text']) =>
        h('div', { class: 'campo w2' }, h('label', null, l, h('input', { 'data-r': k, type, value: r[k] || '', autocomplete: 'off', maxlength: 200 })))), h('div', { class: 'w4' }, bott('Togli questo referente', () => e.remove(), 'via')));
      return e;
    };
    const box = h('div', null, (c.d.referenti || []).map(riga));
    return h('fieldset', { class: 'referenti' }, h('legend', null, 'Referenti'), box, bott('+ Aggiungi referente', () => { if (box.children.length >= 12) return avviso('Al massimo 12 referenti.'); const r = riga(); box.append(r); r.querySelector('input').focus(); }));
  };

  /* documenti allegati */
  const documenti = () => {
    const l = c.d.allegati || [], tipo = h('select', { id: 'k-tipo', 'aria-label': 'Tipo di documento' }, DOCUMENTI_CONTATTO.map(t => h('option', null, t)));
    const nota = h('p', { class: 'muto', role: 'status' }, 'Foto o PDF. Li vedi solo tu dal tuo account: sono cifrati e si aprono solo con la connessione. Tieni solo quelli che servono.');
    const file = h('input', { type: 'file', accept: 'image/*,application/pdf', hidden: true, onchange: async e => {
      const f = e.target.files[0];
      e.target.value = '';
      if (!f || !await registra()) return;
      const id = crypto.randomUUID(), t = tipo.value;
      allega.disabled = true; nota.textContent = 'Carico il documento…';
      try {
        const { b, mime } = await prepara(f);
        await carica(mia(), id, b);
        const ora = st.contatto(c.id);
        await registra({ allegati: [...(ora.d.allegati || []), { id, tipo: t, mime, byte: b.length, nome: f.name }] });
        avviso('Documento allegato.');
        if (dlg.open) riapri();
      } catch (x) { nota.textContent = x.message; nota.className = 'manca'; allega.disabled = false; }
    } });
    const allega = bott('Allega', () => fg.collegato() ? file.click() : avviso('Per i documenti serve l’accesso con il tuo account.'));
    const usa = async (a, b) => {
      b.disabled = true;
      try {
        const dati = await apri(a.id), nome = [a.tipo, nomeContatto(c.d)].join(' ').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\w.-]+/g, ' ').trim();
        if (a.mime === 'application/pdf') return scarica(nome + '.pdf', a.mime, dati);
        if (!await registra()) return;
        const url = URL.createObjectURL(new Blob([dati], { type: 'image/jpeg' }));
        dlg.replaceChildren(h('h2', null, a.tipo), h('img', { class: 'documento', src: url, alt: `${a.tipo} di ${nomeContatto(c.d)}` }),
          h('div', { class: 'azioni' }, bott('Torna al contatto', () => { URL.revokeObjectURL(url); riapri(); }, 'primo'), bott('Scarica', () => scarica(nome + '.jpg', 'image/jpeg', dati))));
        dlg.onclose = () => URL.revokeObjectURL(url);
      } catch (x) { avviso(x.message); } finally { b.disabled = false; }
    };
    const togli = async a => {
      if (!await registra()) return;
      if (await chiedi('Eliminare il documento?', `${a.tipo} di ${nomeContatto(c.d)}. Si cancella per sempre.`, [['Elimina', 'si', 'via']])) {
        try {
          await fg.domanda({ allegato: { azione: 'togli', id: a.id } });
          const p = st.pratiche.get(mia());
          await st.scrivi(st.tocca({ ...p, d: { ...p.d, allegati: p.d.allegati.filter(x => x.id !== a.id) } })); cambiato();
          avviso('Documento eliminato.');
        } catch (x) { avviso(x.message); }
      }
      riapri();
    };
    return h('fieldset', { class: 'allegati' }, h('legend', null, 'Documenti'), l.length > 0 && h('ul', null, l.map(a => h('li', null, h('span', null, h('b', null, a.tipo), h('span', { class: 'muto' }, a.mime === 'application/pdf' ? 'PDF' : 'Foto')),
      h('span', { class: 'azioni' }, bott(a.mime === 'application/pdf' ? 'Scarica' : 'Apri', e => usa(a, e.currentTarget)), bott('Elimina', () => togli(a), 'via'))))),
      l.length < 6 && h('div', { class: 'conbott' }, tipo, allega, file), nota);
  };
  dlg.onclose = null;
  const parteSede = ditta && sede();
  dlg.replaceChildren(h('form', { novalidate: true, onsubmit: async e => {
    e.preventDefault();
    if (!await registra()) return;
    dlg.close(); avviso('Contatto salvato.'); poi?.(c);
  } }, h('h2', null, (esiste ? '' : ditta ? 'Nuova ' : 'Nuova ') + (ditta ? esiste ? 'Ditta' : 'ditta' : esiste ? 'Persona' : 'persona')),
    ditta && esiste && comune(c) && h('div', { class: 'comuni' }, h('p', null, altrui && `Inserita da ${c.altrui}. `, 'Quello che aggiungi o correggi qui lo vedi solo tu.'), h('div', { class: 'azioni' }, modificata(c) && bott('Ripristina i dati comuni', ripristina), fg.proprietario && bott('Correggi per tutti', perTutti))) || '',
    ditta && !esiste && !c.d.ufficiale && h('p', null, `Ragione sociale, partita IVA${c.d.comune?.web ? ', sede legale e sito' : ' e sede legale'} saranno visibili a tutti gli utenti. Il resto lo vedi solo tu.`) || '',
    h('div', { class: 'griglia' }, campi.slice(0, ditta ? 2 : 3).map(casella),
      ditta && !c.d.ufficiale && h('div', { class: 'campo w4 cercaditta' }, h('div', { class: 'azioni' }, !(c.d.comune?.piva || comune(c)?.piva) && bott('Compila dalla partita IVA', perPiva), bott('Cerca il sito web', trovaSito)), esiti),
      campi.slice(ditta ? 2 : 3).map(casella), !ditta && h('datalist', { id: 'k-ruoli' }, RUOLI.map(r => h('option', { value: r }))),
      h('div', { class: 'campo w4' }, h('label', { for: 'k-note' }, 'Note'), h('textarea', { id: 'k-note', maxlength: 2000 }, c.d.note || ''))),
    ditta && [parteSede.el, referenti()] || '', documenti(), errore, h('div', { class: 'azioni' }, h('button', { type: 'submit', class: 'primo' }, poi ? 'Salva e usa' : 'Salva'),
      esiste && (!altrui || c.puo) && bott('Elimina contatto', async () => {
        const n = (c.d.allegati || []).length;
        if (!await chiedi('Eliminare il contatto?', `${nomeContatto(c.d)}${n ? (n === 1 ? ' e il suo documento' : ` e i suoi ${n} documenti`) + ' si cancellano per sempre' : ditta ? ' si cancella' : ' si cancella dalla tua rubrica'}${comune(c) ? ', per tutti gli utenti' : ''}${altrui ? ', con gli eventuali documenti di chi l’ha inserita' : ''}. Le pratiche non cambiano.`, [['Elimina', 'si', 'via']])) return riapri();
        for (const p of [st.pratiche.get(c.id), altrui && st.pratiche.get(mia())]) if (p) await st.scrivi(st.tocca({ ...p, eliminata: true, d: {} }));
        cambiato();
        avviso('Contatto eliminato.');
      }, 'via'), bott('Annulla', () => dlg.close()))));
  parteSede && parteSede.collega();
  if (!dlg.open) dlg.showModal();
}
