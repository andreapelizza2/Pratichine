import { SEZIONI, CAMPI, DOCUMENTI, testo, intestazione, richieste } from './schema.js';
import * as st from './store.js';
import * as fg from './foglio.js';

const $ = id => document.getElementById(id);
const vista = $('vista');
const cornice = window.self !== window.top; // aperto dentro un'altra pagina: niente stampa, download o accesso

// Crea elementi. I testi passano sempre come testo, mai come HTML.
function h(tag, attr, ...figli) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...figli.flat().filter(x => x != null && x !== false));
  return e;
}
const bott = (t, onclick, classe) => h('button', { type: 'button', class: classe, onclick }, t);

/* ---------- avvisi e conferme ---------- */
let timer;
function avviso(msg, azione) {
  clearTimeout(timer);
  $('avviso').replaceChildren(h('div', null, h('span', null, msg),
    azione && bott(azione[0], () => { $('avviso').replaceChildren(); azione[1](); })));
  timer = setTimeout(() => $('avviso').replaceChildren(), azione ? 9000 : 5000);
}
function chiedi(titolo, msg, scelte) {
  return new Promise(ok => {
    const d = $('dialogo');
    d.replaceChildren(h('h2', null, titolo), h('p', null, msg), h('div', { class: 'azioni' },
      scelte.map(([t, v, c]) => bott(t, () => d.close(v), c)), bott('Annulla', () => d.close(''))));
    d.returnValue = '';
    d.onclose = () => ok(d.returnValue);
    d.showModal();
  });
}

/* ---------- account ---------- */
let conto = null;
try { conto = JSON.parse(localStorage.getItem('pr-conto')); } catch { /* memoria non disponibile */ }
function ricorda(c) {
  conto = c;
  try { c ? localStorage.setItem('pr-conto', JSON.stringify(c)) : localStorage.removeItem('pr-conto'); } catch { /* idem */ }
}

// Chiamata da Google quando l'accesso è riuscito, anche in automatico.
async function entrato(u) {
  try {
    await salvaOra();
    if (conto?.sub !== u.sub) {
      if (conto && st.daSincronizzare().length)
        throw new Error(`Ci sono modifiche di ${conto.email} non ancora inviate. Rientra con quell’account, oppure esci.`);
      const ospiti = (await st.leggi(st.OSPITE)).filter(p => !p.eliminata);
      ricorda(u);
      await st.usaConto(u.sub);
      if (ospiti.length && await chiedi('Pratiche su questo dispositivo',
        `Ci sono ${conta(ospiti.length)} inserite prima dell’accesso. Vuoi spostarle nella tua area personale?`,
        [['Sposta', 'si', 'primo']])) {
        await st.unisci(ospiti.map(({ conto: _, ...p }) => p), false);
        await st.svuota(st.OSPITE);
      }
    } else ricorda(u);
    await sincronizza(rotta() !== 'area');
  } catch (e) { fg.scollega(); avviso(e.message); }
  if (!rotta().startsWith('pratica-')) disegna();
}

let inCorso = null, ripeti = false;
function sincronizza(muto) {
  if (inCorso) { ripeti = true; return inCorso; }
  inCorso = (async () => {
    try {
      do { ripeti = false; await fg.sincronizza(); } while (ripeti);
      if (!muto) avviso('Pratiche sincronizzate con il foglio Google.');
    } catch (e) { if (!muto) avviso(e.message); }
    finally {
      inCorso = null; stato();
      // La scheda aperta è stata aggiornata da un altro dispositivo: si mostra la versione nuova.
      if (!attesa && aperta && rotta() === 'pratica-' + aperta.id && st.pratiche.has(aperta.id) && st.pratiche.get(aperta.id) !== aperta) disegna();
    }
  })();
  return inCorso;
}
async function premiSincronizza() {
  if (!fg.collegato()) return avviso('Prima rientra con Google.');
  await salvaOra();
  await sincronizza();
  if (!rotta().startsWith('pratica-')) disegna();
}

async function esci() {
  await salvaOra();
  const n = st.daSincronizzare().length;
  const r = await chiedi('Uscire dall’area personale?', n
    ? `Attenzione: ${conta(n)} con modifiche non ancora sul foglio Google. Se esci adesso, quelle modifiche vanno perse.`
    : 'Le pratiche vengono tolte da questo dispositivo e restano nel foglio Google.',
    [[n ? 'Esci e perdi le modifiche' : 'Esci', 'si', n ? 'via' : 'primo']]);
  if (!r) return;
  await inCorso;
  fg.scollega();
  await st.svuota(conto.sub);
  fg.dimentica(conto.sub);
  ricorda(null);
  await st.usaConto(st.OSPITE);
  disegna();
}

/* ---------- salvataggio ---------- */
let aperta = null, attesa = null, attesaInvio = null;
function modifica(k, v) {
  const p = aperta;
  if (v == null || v === '' || v.length === 0) delete p.d[k]; else p.d[k] = v;
  st.tocca(p);
  st.pratiche.set(p.id, p);
  clearTimeout(attesa);
  attesa = setTimeout(salvaOra, 400);
  stato(); riassunto();
}
async function salvaOra() {
  if (!attesa) return;
  clearTimeout(attesa); attesa = null;
  // La sincronizzazione può avere sostituito l'oggetto: si salva quello più recente.
  const qui = st.pratiche.get(aperta.id);
  if (qui && qui !== aperta && qui.agg > aperta.agg) return;
  try { await st.scrivi(aperta); } catch { avviso('Salvataggio non riuscito: lo spazio del dispositivo potrebbe essere pieno.'); }
  stato();
  if (fg.collegato()) { clearTimeout(attesaInvio); attesaInvio = setTimeout(() => sincronizza(true), 4000); }
}
addEventListener('pagehide', salvaOra);
document.addEventListener('visibilitychange', () => document.hidden && salvaOra());

function statoTesto() {
  if (!st.persistente) return 'Non salvato: memoria del browser non disponibile';
  if (attesa) return 'Salvataggio…';
  if (!conto) return 'Salvato solo su questo dispositivo';
  const n = st.daSincronizzare().length;
  return n ? `Salvato qui, ${n === 1 ? '1 pratica' : n + ' pratiche'} da inviare al foglio` : 'Sincronizzato con il foglio Google';
}
function stato() { document.querySelectorAll('.stato').forEach(e => { e.textContent = statoTesto(); }); }

/* ---------- dati derivati ---------- */
const conta = n => n === 1 ? '1 pratica' : n + ' pratiche';
const nome = p => [p.d.prop_cognome, p.d.prop_nome].filter(Boolean).join(' ');
const titolo = p => (p.d.numero ? 'Pratica ' + p.d.numero : 'Pratica senza numero') + (nome(p) ? ' · ' + nome(p) : '');
const luogo = p => [[p.d.via, p.d.civico].filter(Boolean).join(' '), p.d.contrada, p.d.comune].filter(Boolean).join(', ');
const mancanti = p => richieste(p.d);
const aperti = p => DOCUMENTI.filter(c => !p.d[c.k]);
const oggi = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
function documenti(p) {
  const m = mancanti(p).length, a = aperti(p).length;
  if (!m && !a) return [h('span', null, 'Documenti a posto')];
  return [m > 0 && h('span', { class: 'manca' }, m === 1 ? '1 cosa da chiedere' : m + ' cose da chiedere'), m > 0 && a > 0 && ', ',
    a > 0 && h('span', { class: 'verifica' }, a === 1 ? '1 documento da controllare' : a + ' documenti da controllare')];
}

/* ---------- elenco ---------- */
const filtro = { q: '', tipo: '', ordine: 'recenti' };
const norm = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
function filtrate() {
  const parole = norm(filtro.q).split(/\s+/).filter(Boolean);
  return st.vive()
    .filter(p => !filtro.tipo || p.d.tipo?.includes(filtro.tipo))
    .filter(p => { const t = norm(CAMPI.map(c => c.t === 'sn' ? '' : testo(c, p.d[c.k])).join(' ')); return parole.every(w => t.includes(w)); })
    .sort((a, b) => filtro.ordine === 'mancanti' ? mancanti(b).length - mancanti(a).length || b.agg - a.agg : b.agg - a.agg);
}
function righe() {
  const l = filtrate();
  $('risultati').replaceChildren(l.length ? h('ul', { class: 'elenco' }, l.map(p => h('li', null,
    h('a', { href: '#pratica-' + p.id },
      h('span', null, h('b', null, p.d.numero ? 'Pratica ' + p.d.numero : 'Pratica senza numero'), h('span', { class: 'muto' }, p.d.tipo?.join(', ') || 'Tipo da indicare')),
      h('span', null, nome(p) || 'Proprietario da indicare', h('br'), h('span', { class: 'muto' }, luogo(p) || 'Indirizzo da indicare')),
      h('span', null, documenti(p))))))
    : h('div', { class: 'vuoto' }, h('h3', null, st.vive().length ? 'Nessuna pratica trovata' : 'Ancora nessuna pratica'),
      h('p', null, st.vive().length ? 'Prova con meno parole o togli il filtro sul tipo.' : 'Premi “Nuova pratica” e compila la scheda come faresti sul foglio: si salva da sola.')));
}
function tendina(id, eti, chiave, voci) {
  return h('label', { for: id }, eti, h('select', { id, onchange: e => { filtro[chiave] = e.target.value; righe(); } },
    voci.map(([v, t]) => h('option', { value: v, selected: filtro[chiave] === v }, t))));
}
function bombolone() {
  const d = h('div');
  d.innerHTML = `<svg viewBox="0 0 560 250" aria-hidden="true"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#f3dfd9"/><stop offset="1" stop-color="#c99f97"/></linearGradient></defs>
<path d="M40 205V60M520 205V60M40 82h480M40 130h480" stroke="#b8464a" stroke-width="6"/><path d="M90 205V60M140 205V60M190 205V60M240 205V60M290 205V60M340 205V60M390 205V60M440 205V60M480 205V60" stroke="#96252a" stroke-width="3"/>
<path d="M-3000 205h6000v45h-6000z" fill="#4d0609"/><path d="M130 205h50l-6-36h-38zM380 205h50l-6-36h-38z" fill="#b98b83"/>
<rect x="75" y="82" width="410" height="106" rx="53" fill="url(#g)"/><path d="M140 82v106M420 82v106" stroke="#d6b5ae" stroke-width="3"/>
<path d="M246 84V64a34 20 0 0 1 68 0v20z" fill="#e9cdc6"/><path d="M240 84h80" stroke="#b98b83" stroke-width="6" stroke-linecap="round"/>
<path d="M280 106c5 20 26 30 26 52 0 5-1 9-3 13h-46c-2-4-3-8-3-13 0-13 7-20 12-28 1 6 4 9 7 11 1-12 2-23 7-35z" fill="#e0650d"/>
<path d="M56 205c0-22 14-32 26-32 4-14 26-14 30 2 12-2 20 12 18 30zM462 205c0-16 10-24 20-24 6-12 28-10 30 4 12 0 18 10 16 20z" fill="#6d1115"/></svg>`;
  return d.firstChild;
}
function disegnaElenco() {
  const n = st.vive().length;
  vista.replaceChildren(
    h('section', { class: 'fascia' }, h('div', null, h('h1', null, 'Le tue pratiche'),
      h('p', null, n ? conta(n) + ' in archivio. ' : 'La check list del sopralluogo, sul telefono e sul computer. ', h('span', { class: 'stato' }, statoTesto()), '.'),
      h('a', { class: 'bott primo', href: '#nuova' }, 'Nuova pratica')), bombolone()),
    cornice && h('p', { class: 'nota' }, 'Anteprima con due pratiche di esempio inventate. Accesso Google, stampa, file e installazione funzionano solo sul sito pubblicato.') || '',
    h('section', { class: 'corpo' }, h('div', { class: 'filtri' },
      h('label', { for: 'cerca' }, 'Cerca', h('input', { id: 'cerca', type: 'search', value: filtro.q, placeholder: 'Numero, nome, comune, matricola', oninput: e => { filtro.q = e.target.value; righe(); } })),
      tendina('f-tipo', 'Tipo', 'tipo', [['', 'Tutti'], ...CAMPI.find(c => c.k === 'tipo').o.map(o => [o, o])]),
      tendina('f-ordine', 'Ordina per', 'ordine', [['recenti', 'Ultima modifica'], ['mancanti', 'Cose da chiedere']])),
      h('div', { id: 'risultati' })));
  righe();
}

/* ---------- scheda ---------- */
let sezione = 'pratica';
function scelte(c, idEti) {
  const multi = c.t === 'piu', voci = c.t === 'sn' ? [['si', 'Sì'], ['no', 'No']] : c.o.map(o => [o, o]);
  const attivo = v => multi ? !!aperta.d[c.k]?.includes(v) : aperta.d[c.k] === v;
  const box = h('div', { class: 'scelte', role: 'group', 'aria-labelledby': idEti }, voci.map(([v, t]) =>
    h('button', { type: 'button', 'data-v': v, 'aria-pressed': String(attivo(v)), onclick: () => {
      const a = aperta.d[c.k] || [];
      modifica(c.k, multi ? c.o.filter(o => o === v ? !a.includes(o) : a.includes(o)) : attivo(v) ? '' : v);
      for (const b of box.children) b.setAttribute('aria-pressed', String(attivo(b.dataset.v)));
      if (c.k === 's_copritorrino') suggerimento();
    } }, t)));
  return box;
}
function campo(c) {
  const id = 'c-' + c.k, cls = 'campo' + (c.w ? ' w' + c.w : '');
  if (c.di) return null; // le date stanno sulla riga del loro documento
  if (['sn', 'uno', 'piu'].includes(c.t)) return h('div', { class: cls }, h('span', { class: 'eti', id }, c.l), c.doc
      ? h('div', { class: 'condata' }, h('input', { type: 'date', id: id + '_data', 'aria-label': c.l + ', data', value: aperta.d[c.k + '_data'] || '', oninput: e => modifica(c.k + '_data', e.target.value) }), scelte(c, id))
      : scelte(c, id),
    c.k === 's_copritorrino' && h('p', { class: 'sugg', id: 'sugg' }, 'Copritorrino in metallo: occhio agli equipotenziali.'));
  const val = aperta.d[c.k] || '', oninput = e => modifica(c.k, e.target.value.trim());
  const el = c.t === 'area' ? h('textarea', { id, oninput }, val)
    : h('input', { id, oninput, value: val, placeholder: c.ph, autocomplete: 'off', type: c.t === 'num' ? 'text' : c.t, inputmode: c.t === 'num' ? 'decimal' : null });
  return h('div', { class: cls }, h('label', { for: id }, c.l), c.gps ? h('div', { class: 'conbott' }, el,
    !cornice && bott('Usa la mia posizione', () => posizione(el)), bott('Apri la mappa', () => mappa(el.value)))
    : c.t === 'tel' ? h('div', { class: 'conbott' }, el, !cornice && bott('Chiama', () => el.value.trim() ? h('a', { href: 'tel:' + el.value.replace(/[^\d+]/g, '') }).click() : avviso('Scrivi prima il numero.'))) : el);
}
function suggerimento() { const s = $('sugg'); if (s) s.hidden = aperta.d.s_copritorrino !== 'Metallo'; }
function posizione(el) {
  if (!navigator.geolocation) return avviso('Questo dispositivo non fornisce la posizione.');
  avviso('Cerco la posizione…');
  const p = aperta;
  navigator.geolocation.getCurrentPosition(({ coords: c }) => {
    if (aperta !== p || !el.isConnected) return;
    el.value = c.latitude.toFixed(5) + ', ' + c.longitude.toFixed(5);
    modifica('coordinate', el.value);
    avviso(`Posizione inserita, precisione circa ${Math.round(c.accuracy)} m.`);
  }, () => avviso('Posizione non disponibile. Controlla il permesso del browser.'), { enableHighAccuracy: true, timeout: 20000 });
}
function mappa(v) {
  const cerca = v.trim() || luogo(aperta);
  if (!cerca) return avviso('Scrivi prima le coordinate o l’indirizzo.');
  h('a', { href: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(cerca), target: '_blank', rel: 'noopener noreferrer' }).click();
}
function riassunto() {
  if (!$('riassunto')) return;
  $('titolo').textContent = titolo(aperta);
  $('riassunto').replaceChildren(h('span', { class: 'muto' }, luogo(aperta) || 'Indirizzo da indicare'), h('span', null, documenti(aperta)), h('span', { class: 'muto stato' }, statoTesto()));
  const b = $('chiedere');
  if (!b) return;
  const l = richieste(aperta.d);
  b.hidden = !l.length;
  b.replaceChildren(h('h3', null, 'Da chiedere al tecnico'), h('ul', null, l.map(t => h('li', null, t))), !cornice && bott('Prepara la mail', mail) || '');
}
function mail() {
  const p = aperta, a = p.d.tec_mail || '';
  const corpo = ['Buongiorno,', '', `per la pratica di prevenzione incendi${p.d.numero ? ' n. ' + p.d.numero : ''}${nome(p) ? ', ditta ' + nome(p) : ''}${luogo(p) ? ', ' + luogo(p) : ''}, chiedo a integrazione:`,
    '', ...richieste(p.d).map(t => '- ' + t), '', 'Cordiali saluti'].join('\r\n');
  h('a', { href: `mailto:${encodeURIComponent(a)}?subject=${encodeURIComponent('Integrazione pratica' + (p.d.numero ? ' n. ' + p.d.numero : ' prevenzione incendi'))}&body=${encodeURIComponent(corpo)}` }).click();
  if (!a) avviso('Manca la mail del tecnico delegato: aggiungi tu il destinatario.');
}
function apriSezione(id) {
  sezione = id;
  const i = SEZIONI.findIndex(s => s.id === id), s = SEZIONI[i];
  for (const b of $('schede').children) {
    b.dataset.s === id ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current');
    if (b.dataset.s === id) $('schede').scrollTo({ left: b.offsetLeft - 60 });
  }
  const vai = (t, d) => SEZIONI[i + d] && bott(t + SEZIONI[i + d].titolo, () => { apriSezione(SEZIONI[i + d].id); scrollTo(0, 0); }, d > 0 ? 'primo' : null);
  $('sezione').replaceChildren(h('div', { class: 'sezione' }, h('h2', null, s.titolo), id === 'documenti' && h('div', { id: 'chiedere', class: 'evid' }), s.gruppi.map(g => h('fieldset', { class: g.evid && 'evid' },
    g.titolo && h('legend', null, g.titolo), h('div', { class: g.righe ? 'righe' : 'griglia' + (id === 'soggetti' ? ' sog' : '') }, g.campi.map(campo))))),
    h('div', { class: 'passi' }, vai('Indietro: ', -1) || h('a', { class: 'bott', href: '#elenco' }, 'Torna alle pratiche'), vai('Avanti: ', 1) || h('a', { class: 'bott primo', href: '#elenco' }, 'Finito')));
  suggerimento(); riassunto();
}
function disegnaScheda() {
  vista.replaceChildren(h('div', { class: 'scheda-testa' }, h('h1', { id: 'titolo' }), h('p', { id: 'riassunto', class: 'riassunto' }),
    h('div', { class: 'schede', id: 'schede' }, SEZIONI.map(s => h('a', { href: '#', 'data-s': s.id, onclick: e => { e.preventDefault(); apriSezione(s.id); scrollTo(0, 0); } }, s.titolo)))),
    h('div', { class: 'corpo' }, h('div', { id: 'sezione' }), h('div', { class: 'azioni' },
      !cornice && bott('Stampa la scheda', () => { stampa(aperta); print(); }), bott('Elimina pratica', elimina, 'via'))));
  apriSezione(sezione);
}
async function elimina() {
  if (!await chiedi('Eliminare la pratica?', titolo(aperta) + ' sparirà anche dagli altri dispositivi collegati.', [['Elimina', 'si', 'via']])) return;
  clearTimeout(attesa); attesa = null;
  const p = aperta, prima = p.d;
  if (st.pratiche.has(p.id)) await st.scrivi(st.tocca({ ...p, eliminata: true, d: {} }));
  location.hash = 'elenco';
  avviso('Pratica eliminata.', ['Ripristina', async () => {
    const { eliminata: _, ...q } = st.pratiche.get(p.id) || p;
    await st.scrivi(st.tocca({ ...q, d: prima }));
    disegna();
  }]);
}
function stampa(p) {
  $('stampa').replaceChildren(h('h1', null, titolo(p)), h('p', null, luogo(p)), ...SEZIONI.flatMap(s => [h('h2', null, s.titolo),
    ...s.gruppi.flatMap(g => [g.titolo && h('h3', null, g.titolo), h('dl', null, g.campi.map(c => h('div', null, h('dt', null, c.eti || c.l), h('dd', null, testo(c, p.d[c.k]) || '–'))))])].filter(Boolean)));
}

/* ---------- area personale ---------- */
function scarica(nomeFile, tipo, contenuto) {
  const url = URL.createObjectURL(new Blob([contenuto], { type: tipo }));
  h('a', { href: url, download: nomeFile }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
function csv() {
  const cella = v => {
    let s = String(v);
    if (/^[=@\t\r]/.test(s) || (/^[+-]/.test(s) && !/^[+-][\d\s.,]+$/.test(s))) s = "'" + s; // Excel non deve leggerla come formula
    return '"' + s.replace(/"/g, '""') + '"';
  };
  const testate = CAMPI.map(intestazione);
  return '\ufeff' + [testate, ...st.vive().map(p => CAMPI.map(c => testo(c, p.d[c.k])))].map(r => r.map(cella).join(';')).join('\r\n');
}
async function importa(e) {
  const f = e.target.files[0];
  if (!f) return;
  try {
    let j; try { j = JSON.parse(await f.text()); } catch { throw new Error('Il file non è un archivio di Pratichine.'); }
    const n = await st.unisci(st.valida(j), false);
    avviso(n ? 'Importazione riuscita: ' + conta(n) + '.' : 'Nessuna novità: avevi già tutto.');
    if (fg.collegato()) sincronizza(true);
  } catch (err) { avviso(err.message); }
  e.target.value = '';
  stato();
}
let invito = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); invito = e; if (rotta() === 'area') disegna(); });
addEventListener('appinstalled', () => { invito = null; if (rotta() === 'area') disegna(); });
function disegnaArea() {
  const installata = matchMedia('(display-mode: standalone)').matches;
  const accesso = conto
    ? [h('p', null, h('b', null, conto.nome), h('br'), conto.email), h('p', { class: 'stato' }, statoTesto()),
      h('div', { class: 'azioni' }, fg.collegato() && bott('Sincronizza ora', premiSincronizza, 'primo'), bott('Esci', esci)),
      !fg.collegato() && h('div', null, h('p', { class: 'sugg' }, 'Per sincronizzare rientra con Google.'), h('div', { id: 'google' }))]
    : fg.configurato && !cornice
      ? [h('p', null, 'Entra con Google per ritrovare le stesse pratiche su telefono e computer. Vengono salvate nel foglio Google “Pratichine”, e ognuno vede solo le proprie.'),
        h('div', { id: 'google' })]
      : [h('p', null, 'L’accesso con Google non è ancora attivo. Per ora le pratiche restano solo su questo dispositivo.')];
  vista.replaceChildren(h('section', { class: 'corpo' }, h('h1', null, 'Area personale'), h('div', { class: 'area' },
    h('div', null, h('h2', null, 'Account'), accesso),
    h('div', null, h('h2', null, 'Installa l’app'), installata ? h('p', null, 'L’app è già installata su questo dispositivo.')
      : invito ? [h('p', null, 'Aggiungi Pratichine alle app del dispositivo. Funziona anche senza connessione.'), bott('Installa', async () => { const i = invito; invito = null; await i.prompt(); disegna(); }, 'primo')]
      : h('p', null, 'In Chrome apri il menu e scegli “Installa app” o “Aggiungi a schermata Home”. Su iPhone, in Safari, usa Condividi e poi “Aggiungi alla schermata Home”.')),
    h('div', null, h('h2', null, 'Copie ed Excel'), cornice ? h('p', null, 'Backup ed esportazione per Excel sono disponibili sul sito pubblicato.')
      : [h('p', null, 'Il backup contiene tutte le pratiche e si può reimportare. Il file per Excel serve per elenchi e statistiche. Contengono dati personali: conservali con cura.'),
        h('div', { class: 'azioni' }, bott('Scarica backup', () => scarica(`pratichine-${oggi()}.json`, 'application/json', JSON.stringify(st.esporta(), null, 1))),
          bott('Scarica per Excel', () => scarica(`pratichine-${oggi()}.csv`, 'text/csv', csv())), bott('Importa backup', () => $('file').click())),
        h('input', { type: 'file', id: 'file', accept: '.json,application/json', hidden: true, onchange: importa })]),
    h('div', null, h('h2', null, 'Dove sono i dati'), h('p', null, 'Le pratiche non finiscono mai su GitHub, dove c’è solo il codice del sito. Una copia resta su questo dispositivo per lavorare senza connessione: proteggilo con un blocco schermo ed esci dall’account sui computer condivisi.')))));
}

function bottoneGoogle() {
  const b = $('google');
  if (b) fg.prepara(entrato).then(() => b.isConnected && fg.bottone(b)).catch(e => { b.textContent = e.message; });
}

/* ---------- navigazione ---------- */
const rotta = () => location.hash.slice(1) || 'elenco';
function disegna() {
  const r = rotta();
  if (r === 'nuova') { aperta = st.nuova(); sezione = 'pratica'; history.replaceState(null, '', '#pratica-' + aperta.id); disegnaScheda(); }
  else if (r.startsWith('pratica-')) {
    const id = r.slice(8), p = st.pratiche.get(id);
    if (p && !p.eliminata) { if (aperta?.id !== id) sezione = 'pratica'; aperta = p; disegnaScheda(); }
    else if (aperta?.id === id && !p) disegnaScheda();
    else { history.replaceState(null, '', '#elenco'); disegnaElenco(); }
  } else if (r === 'area') { disegnaArea(); bottoneGoogle(); }
  else disegnaElenco();
  for (const a of document.querySelectorAll('nav a')) a.hash.slice(1) === (r === 'area' ? 'area' : 'elenco') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
}
addEventListener('hashchange', async () => { await salvaOra(); disegna(); scrollTo(0, 0); vista.focus({ preventScroll: true }); });

await st.avvia();
await st.usaConto(conto?.sub || st.OSPITE);
if (cornice && !st.pratiche.size) await (await import('./esempi.js')).aggiungi(st);
disegna();
if (fg.configurato && !cornice) fg.prepara(entrato).then(() => conto && fg.rientra()).catch(() => {});
if ('serviceWorker' in navigator && !cornice) navigator.serviceWorker.register('sw.js').catch(() => {});
