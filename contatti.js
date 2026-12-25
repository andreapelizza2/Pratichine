// Rubrica: le ditte sono comuni a tutti gli utenti, con sedi locali e referenti. Persone fisiche, note e documenti li vede solo chi li scrive.
import * as st from './store.js';
import * as fg from './foglio.js';
import { EMAIL, DOCUMENTI_CONTATTO, nomeContatto, sito } from './schema.js';

const norm = s => (s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const perNome = (a, b) => nomeDi(a).localeCompare(nomeDi(b), 'it');
// Una sede locale porta il nome della ditta ufficiale, anche se poi cambia. Se la ditta non c'è più resta quello salvato.
const ufficialeDi = c => { const u = c.d.ufficiale && st.pratiche.get(c.d.ufficiale); return u && !u.eliminata && u.d.genere === 'ditta' ? u : null; };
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

// `s` porta gli strumenti di app.js. `poi` riceve il contatto salvato.
export function modifica(s, contatto, iniziale, poi) {
  const { h, bott, avviso, chiedi, dialogo: dlg, cambiato, scarica } = s;
  let c = contatto || st.nuovoContatto({ genere: 'ditta', ...iniziale }), esiste = !!contatto;
  // Una ditta inserita da un altro: il proprietario la corregge, gli altri la leggono e possono aggiungere una sede locale.
  const altrui = !!c.altrui, leggere = altrui && !c.puo;
  const ditta = c.d.genere === 'ditta', $ = id => document.getElementById(id);
  const riapri = () => modifica(s, st.pratiche.get(c.id), null, poi);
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
      // La stessa ditta non si inserisce due volte, anche se l'ha scritta un altro.
      const gia = !esiste && !v.ufficiale && v.piva && st.contatti().find(x => x.d.genere === 'ditta' && !x.d.ufficiale && x.d.piva === v.piva);
      if (gia) {
        errore.replaceChildren(`${nomeDi(gia)} è già in rubrica con questa partita IVA. `, h('span', { class: 'azioni' }, bott('Apri quella', () => modifica(s, gia, null, poi)), bott('Aggiungi una sede locale', () => modifica(s, null, { ufficiale: gia.id }, poi))));
        return null;
      }
    }
    errore.textContent = '';
    return v;
  };
  const registra = async (altro = {}) => {
    const v = leggi();
    if (!v) return false;
    const ora = st.pratiche.get(c.id) || c;
    c = { ...ora, d: st.nuovoContatto({ ...ora.d, ...v, ...altro }).d };
    await st.scrivi(st.tocca(c)); esiste = true;
    cambiato();
    return true;
  };
  // Scelta un'altra ditta, i dati messi da una ricerca precedente non devono restare mescolati ai nuovi.
  let messi = {};
  const metti = r => {
    for (const [k, v] of Object.entries(messi)) if ($('k-' + k).value === v && !$('k-' + k).disabled) $('k-' + k).value = '';
    messi = Object.fromEntries(Object.entries(r).filter(([k, v]) => v && $('k-' + k) && !$('k-' + k).disabled));
    for (const [k, v] of Object.entries(messi)) $('k-' + k).value = v;
  };

  /* ricerca su internet, solo per le ditte */
  const esiti = h('div', { class: 'esiti', role: 'status' });
  const impegna = async (b, fn) => { b.disabled = true; esiti.replaceChildren('Cerco…'); try { await fn(); } catch (x) { esiti.replaceChildren(h('p', { class: 'manca' }, x.message)); } b.disabled = false; };
  const fuori = (testo, url) => h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, testo);
  const perNomeDitta = async (b, ovunque) => {
    const q = $('k-nome').value.trim();
    if (q.length < 3) { errore.textContent = 'Scrivi il nome della ditta, meglio se con il comune.'; return $('k-nome').focus(); }
    errore.textContent = '';
    await impegna(b, async () => {
      const [{ cerca: trova, regioneDi }, { provinceDi }] = await Promise.all([import('./ditte.js'), import('./comuni.js')]);
      const regione = ovunque ? '' : regioneDi(provinceDi(st.profilo().comando)[0]), { ditte, altre, mancano } = await trova(q, regione);
      esiti.replaceChildren(h('p', null, ditte.length ? 'Scegli quella giusta, poi controlla i dati:' : `Nessuna ditta trovata con questo nome${regione ? ' nella tua regione' : ''}.`),
        ditte.length > 0 && h('ul', { class: 'trovate' }, ditte.map(r => h('li', null, h('button', { type: 'button', onclick: () => { metti(r); esiti.replaceChildren('Dati inseriti: controllali prima di salvare.'); } },
          h('b', null, r.nome), h('span', null, [r.indirizzo, r.tel, r.web, r.piva && 'P. IVA ' + r.piva].filter(Boolean).join(' · ')))))) || '',
        altre > 0 && h('p', null, `Altre ${altre} non mostrate: aggiungi il comune al nome.`) || '',
        mancano && h('p', null, 'Una delle fonti non ha risposto: l’elenco può essere incompleto.') || '',
        regione && h('div', { class: 'azioni' }, bott('Cerca in tutta Italia', e => perNomeDitta(e.currentTarget, true))) || '',
        h('p', null, 'Cerca anche su: ', fuori('PagineGialle', 'https://www.paginegialle.it/ricerca/' + encodeURIComponent(q)), ', ', fuori('Google', 'https://www.google.com/search?q=' + encodeURIComponent(q + ' partita IVA')), ', ',
          fuori('Registro Imprese', 'https://www.registroimprese.it/'), ', ', fuori('INI-PEC', 'https://www.inipec.gov.it/'), ' (per la PEC).'),
        h('p', { class: 'muto' }, 'Dati: ', fuori('Overture Maps', 'https://docs.overturemaps.org/attribution/'), ', ', fuori('GLEIF', 'https://www.gleif.org/'), ', ', fuori('© OpenStreetMap', 'https://www.openstreetmap.org/copyright')));
    });
  };
  const perPiva = e => {
    const p = $('k-piva').value.replace(/^\s*IT/i, '').replace(/\s/g, '');
    if (!pivaValida(p)) { errore.textContent = 'Scrivi una partita IVA corretta, di 11 cifre.'; return $('k-piva').focus(); }
    errore.textContent = '';
    impegna(e.currentTarget, async () => {
      const r = await fg.domanda({ piva: p });
      if (r.trovata === undefined) throw new Error('La ricerca per partita IVA non è ancora attiva sul foglio Google.');
      if (!r.trovata) throw new Error('Questa partita IVA non risulta attiva nell’archivio europeo VIES. Alcune ditte attive non sono iscritte: controlla e scrivi i dati a mano.');
      metti({ piva: p, nome: r.nome, indirizzo: r.indirizzo.replace(/\s*\n\s*/g, ', ').replace(/\s+/g, ' ') });
      esiti.replaceChildren(r.nome ? 'Dati presi dall’archivio europeo delle partite IVA (VIES): controllali prima di salvare.' : 'La partita IVA è attiva, ma l’archivio non dà il nome.');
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
    // Nome e partita IVA di una sede locale sono quelli della ditta ufficiale.
    const collega = () => {
      const x = altre.find(y => y.id === scelta.value);
      nomeSede.hidden = !scelta.value;
      for (const k of ['nome', 'piva']) { const e = $('k-' + k); if (x) e.value = x.d[k] || ''; e.disabled = leggere || !!scelta.value; }
    };
    return { collega, el: h('fieldset', { class: 'sedi' }, h('legend', null, 'Sede'),
      !mie.length && h('div', { class: 'griglia' }, h('div', { class: 'campo w2' }, h('label', { for: 'k-ufficiale' }, 'È una sede locale di un’altra ditta?'), scelta), nomeSede),
      mie.length > 0 && h('ul', null, mie.map(x => h('li', null, h('span', null, h('b', null, x.d.sede || nomeDi(x)), h('span', { class: 'muto' }, [x.d.indirizzo, x.d.tel].filter(Boolean).join(' · '))),
        h('span', { class: 'azioni' }, bott('Apri', async () => { if (leggere || await registra()) modifica(s, x, null, poi); }, 'sempre'), poi && bott('Usa', () => { dlg.close(); poi(x); }, 'sempre'))))),
      u ? bott('Apri la ditta ufficiale', async () => { if (leggere || await registra()) modifica(s, u, null, poi); }, 'sempre')
        : bott('Aggiungi una sede locale', async () => { if (leggere || await registra()) c.d.ufficiale ? avviso('Questa è già una sede locale.') : modifica(s, null, { ufficiale: c.id }, poi); }, 'sempre')) };
  };
  const referenti = () => {
    const riga = (r = {}) => {
      const e = h('div', { class: 'referente griglia' }, [['nome', 'Nome e cognome'], ['ruolo', 'Ruolo'], ['tel', 'Telefono', 'tel'], ['mail', 'Mail', 'email']].map(([k, l, type = 'text']) =>
        h('div', { class: 'campo w2' }, h('label', null, l, h('input', { 'data-r': k, type, value: r[k] || '', autocomplete: 'off', maxlength: 200 })))), h('div', { class: 'w4' }, bott('Togli questo referente', () => e.remove(), 'via')));
      return e;
    };
    const box = h('div', null, (c.d.referenti || []).map(riga));
    return h('fieldset', { class: 'referenti' }, h('legend', null, 'Referenti'), box, (!leggere || !c.d.referenti?.length) && (leggere ? h('p', { class: 'muto' }, 'Nessun referente indicato.')
      : bott('+ Aggiungi referente', () => { if (box.children.length >= 12) return avviso('Al massimo 12 referenti.'); const r = riga(); box.append(r); r.querySelector('input').focus(); })));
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
        await carica(c.id, id, b);
        const ora = st.pratiche.get(c.id) || c;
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
          const ora = st.pratiche.get(c.id);
          c = { ...ora, d: { ...ora.d, allegati: ora.d.allegati.filter(x => x.id !== a.id) } };
          await st.scrivi(st.tocca(c)); cambiato();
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
    altrui && h('p', null, 'Inserita da ' + c.altrui + '. ', leggere ? 'La può modificare chi l’ha inserita, o il responsabile. Tu puoi usarla e aggiungere una sede locale.' : 'Le modifiche valgono per tutti.') || '',
    h('div', { class: 'griglia' }, campi.slice(0, ditta ? 2 : 3).map(casella),
      ditta && !leggere && h('div', { class: 'campo w4 cercaditta' }, h('div', { class: 'azioni' }, bott('Cerca il nome su internet', e => perNomeDitta(e.currentTarget)), bott('Compila dalla partita IVA', perPiva)), esiti),
      campi.slice(ditta ? 2 : 3).map(casella), !ditta && h('datalist', { id: 'k-ruoli' }, RUOLI.map(r => h('option', { value: r }))),
      !altrui && h('div', { class: 'campo w4' }, h('label', { for: 'k-note' }, ditta ? 'Note (le vedi solo tu)' : 'Note'), h('textarea', { id: 'k-note', maxlength: 2000 }, c.d.note || ''))),
    ditta && [parteSede.el, referenti()] || '', !altrui && documenti() || '', errore, h('div', { class: 'azioni' }, leggere ? poi && bott('Usa', () => { dlg.close(); poi(c); }, 'primo sempre') : h('button', { type: 'submit', class: 'primo' }, poi ? 'Salva e usa' : 'Salva'),
      esiste && !leggere && bott('Elimina contatto', async () => {
        const n = (c.d.allegati || []).length;
        if (!await chiedi('Eliminare il contatto?', `${nomeContatto(c.d)}${n ? (n === 1 ? ' e il suo documento' : ` e i suoi ${n} documenti`) + ' si cancellano per sempre' : ditta ? ' si cancella' : ' si cancella dalla tua rubrica'}${ditta ? ', per tutti gli utenti' : ''}${altrui ? ', con gli eventuali documenti di chi l’ha inserita' : ''}. Le pratiche non cambiano.`, [['Elimina', 'si', 'via']])) return riapri();
        await st.scrivi(st.tocca({ ...(st.pratiche.get(c.id) || c), eliminata: true, d: {} })); cambiato();
        avviso('Contatto eliminato.');
      }, 'via'), bott(leggere ? 'Chiudi' : 'Annulla', () => dlg.close(), 'sempre'))));
  parteSede && parteSede.collega();
  if (leggere) for (const e of dlg.querySelectorAll('input, select, textarea, button:not(.sempre)')) e.disabled = true;
  if (!dlg.open) dlg.showModal();
  if (leggere) dlg.scrollTop = 0;
}
