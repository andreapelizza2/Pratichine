import { SOGGETTI, CAMPI, sezioniDi, documentiDi, impiantoDi, difformita, GPL, CT, testo, intestazione, richieste, avviso as quando, nome as nomeDi, codice, codiceLetto, luogo as luogoDi, SUGGERITI, MAX_AVVISO, COMANDI, QUALIFICHE,
  PASSI, LIMITE, PREAVVISO, CESTINO, CESTINO_AVVISO, piuGiorni, semaforo, scadenza, esitoNota, inRevisione, EMAIL, nomeContatto, DOCUMENTI_CONTATTO, sito, MEZZE, oraOParte, inOrdineDiOra } from './schema.js';
import { AVVISI_EMAIL, NUOVO_INDIRIZZO } from './config.js';
import * as st from './store.js';
import * as ru from './contatti.js';
import * as fg from './foglio.js';
import * as ac from './accesso.js';
import * as bl from './blocco.js';
import * as ponte from './ponte.js';
import { servizio } from './turni.js';
import { metri, distanze, ordina, consiglia, linkMappe, DURATA, MASSIMO } from './giro.js';
import { regola, regolaCentrale, numero, AUTOCISTERNA } from './regola.js';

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
// Icone per chiamare e scrivere, accanto ai nominativi.
function icona(forma) {
  const NS = 'http://www.w3.org/2000/svg', e = document.createElementNS(NS, 'svg'), t = document.createElementNS(NS, 'path');
  e.setAttribute('viewBox', '0 0 24 24'); e.setAttribute('aria-hidden', 'true'); t.setAttribute('d', forma); e.append(t);
  return e;
}
const CORNETTA = 'M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.24 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1.02z';
const BUSTA = 'M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5z';
const MAPPAMONDO = 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.93 6h-2.95a15.65 15.65 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.92 8zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14a8.2 8.2 0 0 1 0-4h3.38a16.5 16.5 0 0 0 0 4H4.26zm.82 2h2.95c.32 1.25.78 2.45 1.38 3.56A7.99 7.99 0 0 1 5.08 16zm2.95-8H5.08a7.99 7.99 0 0 1 4.33-3.56A15.65 15.65 0 0 0 8.03 8zM12 19.96A14.1 14.1 0 0 1 10.09 16h3.82A14.1 14.1 0 0 1 12 19.96zM14.34 14H9.66a14.7 14.7 0 0 1 0-4h4.68a14.7 14.7 0 0 1 0 4zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56zM16.36 14a16.5 16.5 0 0 0 0-4h3.38a8.2 8.2 0 0 1 0 4h-3.38z';
function contatti(d, chi, nomeSoggetto) {
  const tel = (d[chi + '_tel'] || '').replace(/[^\d+]/g, ''), mail = d[chi + '_mail'] || '', web = d[chi + '_web'] && sito(d[chi + '_web']);
  return h('span', { class: 'contatti', 'data-chi': chi }, !cornice && tel && h('a', { href: 'tel:' + tel, title: 'Chiama', 'aria-label': `Chiama ${nomeSoggetto}, ${d[chi + '_tel']}` }, icona(CORNETTA)),
    !cornice && mail.includes('@') && h('a', { href: 'mailto:' + encodeURIComponent(mail).replace(/%40/g, '@'), title: 'Scrivi un’email', 'aria-label': `Scrivi a ${nomeSoggetto}, ${mail}` }, icona(BUSTA)),
    !cornice && web && h('a', { href: web, target: '_blank', rel: 'noopener noreferrer', title: 'Apri il sito web', 'aria-label': `Sito web di ${nomeSoggetto}` }, icona(MAPPAMONDO)));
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
function chiedi(titolo, msg, scelte, no = 'Annulla') {
  return new Promise(ok => {
    const d = $('dialogo');
    d.replaceChildren(h('h2', null, titolo), h('p', null, msg), h('div', { class: 'azioni' },
      scelte.map(([t, v, c]) => bott(t, () => d.close(v), c)), bott(no, () => d.close(''))));
    d.returnValue = '';
    d.onclose = () => ok(d.returnValue);
    if (!d.open) d.showModal(); // può prendere il posto di una finestra già aperta
  });
}

/* ---------- account ---------- */
let conto = null;
try { conto = JSON.parse(localStorage.getItem('pr-conto')); } catch { /* memoria non disponibile */ }
function ricorda(c) {
  conto = c;
  try { c ? localStorage.setItem('pr-conto', JSON.stringify(c)) : localStorage.removeItem('pr-conto'); } catch { /* idem */ }
}

// Chiamata dopo ogni accesso riuscito, con email o con Google.
async function entrato(u) {
  if (!u.verificata && conto?.sub !== u.sub) {
    // Entra lo stesso se basta l'approvazione del proprietario. Altrimenti la pagina chiede di confermare l'email.
    try { if (!await fg.iscrivi()) return disegna(); } catch (e) { avviso(e.message); return disegna(); }
  }
  try {
    await salvaOra();
    const prima = conto;
    if (prima?.sub !== u.sub) {
      if (prima && st.daSincronizzare().length)
        throw new Error(`Ci sono modifiche di ${prima.email} non ancora inviate. Rientra con quell’account, oppure esci.`);
      const ospiti = prima ? [] : (await st.leggi(st.OSPITE)).filter(p => !p.eliminata);
      if (prima) { await st.svuota(prima.sub); fg.dimentica(prima.sub); bl.disattiva(); aperta = null; }
      ricorda({ sub: u.sub, email: u.email, nome: u.nome });
      await st.usaConto(u.sub);
      if (ospiti.length && await chiedi('Pratiche su questo dispositivo',
        'Ci sono dati inseriti prima dell’accesso. Vuoi spostarli nella tua area personale?', [['Sposta', 'si', 'primo']])) {
        await st.unisci(ospiti.map(({ conto: _, ...p }) => p), false);
        await st.svuota(st.OSPITE);
      }
    }
    bloccato = false; document.body.classList.remove('bloccato');
    await sincronizza(rotta() !== 'area');
  } catch (e) { ac.esci(); avviso(e.message); }
  if (!rotta().startsWith('pratica-') || !$('titolo')) disegna();
}
// Anche per l'app Android, che chiede l'account Google per conto suo.
self.pratichineGoogle = t => ac.entraGoogle(t).then(entrato).catch(e => avviso(e.message));

let inCorso = null, ripeti = false;
function sincronizza(muto, approva) {
  if (inCorso) { ripeti = true; return inCorso; }
  inCorso = (async () => {
    const versioni = () => [...st.pratiche.values()].map(p => p.id + p.agg).join(), prima = versioni();
    try {
      do { ripeti = false; await fg.sincronizza(approva); approva = undefined; } while (ripeti);
      await svuotaCestino(ac.oraGoogle());
      if (!muto) avviso('Pratiche sincronizzate con il foglio Google.');
    } catch (e) { if (e.spostata) await spostato(); if (!muto || e.spostata) avviso(e.message); }
    finally {
      inCorso = null; stato();
      if (rotta() === 'calendario') disegnaCalendario();
      else if ($('rubrica') && !bloccato) righeContatti();
      else if (rotta() === 'itinerario' && !bloccato && !itin?.tocco && prima !== versioni()) disegnaItinerario();
      // L'elenco mostra subito quello che è arrivato, senza togliere il cursore dalla ricerca.
      else if ($('scheda-elenco') && !bloccato) { if (prima !== versioni()) document.activeElement?.id === 'cerca' ? righe() : disegnaElenco(); }
      else if ($('impegni') && aperta && st.pratiche.get(aperta.id) === aperta) impegniPratica();
      // Il collega ha tolto la condivisione mentre la pratica era aperta qui.
      if (aperta?.condivisa && !st.pratiche.has(aperta.id) && rotta() === 'pratica-' + aperta.id) { clearTimeout(attesa); attesa = null; aperta = null; location.hash = 'elenco'; avviso('Questa pratica non è più condivisa con te.'); }
      // La scheda aperta è stata aggiornata da un altro dispositivo: si mostra la versione nuova.
      if (!attesa && aperta && rotta() === 'pratica-' + aperta.id && st.pratiche.has(aperta.id) && st.pratiche.get(aperta.id) !== aperta) disegna();
    }
  })();
  return inCorso;
}
async function premiSincronizza() {
  if (!fg.collegato()) return avviso('Prima rientra con il tuo account.');
  await salvaOra();
  await sincronizza();
  if (!rotta().startsWith('pratica-')) disegna();
}

async function esci() {
  await salvaOra();
  const n = st.daSincronizzare().length;
  const r = await chiedi('Uscire dall’area personale?', n
    ? `Attenzione: ${n === 1 ? 'una modifica non è ancora' : n + ' modifiche non sono ancora'} sul foglio Google. Se esci adesso, va perso quello che manca.`
    : 'Le pratiche vengono tolte da questo dispositivo e restano nel foglio Google.',
    [[n ? 'Esci e perdi le modifiche' : 'Esci', 'si', n ? 'via' : 'primo']]);
  if (!r) return;
  await inCorso;
  ac.esci();
  bl.disattiva();
  await st.svuota(conto.sub);
  fg.dimentica(conto.sub);
  ricorda(null);
  bloccato = false; document.body.classList.remove('bloccato');
  await st.usaConto(st.OSPITE);
  disegna();
}

// La mail di accesso è cambiata da un altro dispositivo: si chiude questo accesso. Le modifiche non inviate restano da parte.
async function spostato() {
  const { sub } = conto;
  await salvaOra();
  await st.mettiDaParte();
  await ac.elimina().catch(() => {});
  ac.esci(); bl.disattiva();
  await st.svuota(sub); fg.dimentica(sub);
  ricorda(null); aperta = null;
  await st.usaConto(st.OSPITE);
  disegna();
}
function cambiaMail() {
  const dlg = $('dialogo'), nuova = h('input', { id: 'm-nuova', type: 'email', autocomplete: 'off' }), pass = h('input', { id: 'm-pass', type: 'password', autocomplete: 'current-password' });
  const errore = h('p', { class: 'manca', role: 'alert' }), invia = h('button', { type: 'submit', class: 'primo' }, 'Continua');
  dlg.onclose = null;
  dlg.replaceChildren(h('form', { novalidate: true, onsubmit: async e => {
    e.preventDefault();
    const m = nuova.value.trim();
    errore.textContent = '';
    if (!EMAIL.test(m) || m.toLowerCase() === conto.email.toLowerCase()) { errore.textContent = 'Scrivi la nuova mail.'; return nuova.focus(); }
    if (!pass.value) { errore.textContent = 'Scrivi la password.'; return pass.focus(); }
    invia.disabled = true;
    try {
      if (!fg.funzioni.includes('cambio')) await sincronizza(true);
      if (!fg.funzioni.includes('cambio')) throw new Error('Il cambio di mail non è ancora attivo sul foglio Google. Riprova più tardi.');
      await fg.cambiaMail(m, pass.value);
      dlg.close(); disegna();
      avviso('Richiesta inviata. Apri il link che arriva alla nuova mail.');
    } catch (x) { errore.textContent = x.message; }
    invia.disabled = false;
  } }, h('h2', null, 'Cambia mail'), h('p', null, 'Pratiche, contatti, calendario e ruolo passano alla nuova mail. La password resta la stessa.'),
    h('div', { class: 'griglia' }, h('div', { class: 'campo w4' }, h('label', { for: 'm-nuova' }, 'Nuova mail'), nuova), h('div', { class: 'campo w4' }, h('label', { for: 'm-pass' }, 'La tua password di adesso'), pass)),
    errore, h('div', { class: 'azioni' }, invia, bott('Annulla', () => dlg.close()))));
  dlg.showModal();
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
  // Numero, ditta e luogo compaiono anche nelle righe degli impegni sul foglio: se cambiano, si aggiornano.
  if (base !== firma(aperta)) {
    base = firma(aperta);
    for (const i of st.impegni()) if (i.d.pratica === aperta.id && !i.d.fatto) await st.scrivi(st.tocca({ ...i }));
  }
  inviaTraPoco();
}
let base = '';
const firma = p => JSON.stringify([fg.etichetta(p.d), luogo(p)]);
function inviaTraPoco() {
  if (fg.collegato()) { clearTimeout(attesaInvio); attesaInvio = setTimeout(() => sincronizza(true), 4000); }
}
addEventListener('pagehide', salvaOra);
document.addEventListener('visibilitychange', () => document.hidden ? salvaOra() : riprendi());
// L'app e il sito restano aperti per ore: quando si torna qui si legge quello che è stato scritto da un altro dispositivo.
let riletto = Date.now();
function riprendi() {
  if (cornice || document.hidden || !conto || !fg.collegato() || Date.now() - riletto < 15000) return;
  riletto = Date.now(); sincronizza(true);
}
for (const e of ['focus', 'online', 'pageshow']) addEventListener(e, riprendi);

function statoTesto() {
  if (!st.persistente) return 'Non salvato: memoria del browser non disponibile';
  if (attesa) return 'Salvataggio…';
  if (!conto) return 'Salvato solo su questo dispositivo';
  if (!fg.collegato()) return 'Accesso scaduto: rientra dall’area personale per aggiornare';
  const n = st.daSincronizzare().length;
  return n ? `Salvato qui, ${n === 1 ? '1 modifica' : n + ' modifiche'} da inviare al foglio` : 'Sincronizzato con il foglio Google';
}
function chiSono() { const { cognome, nome } = st.profilo(); return [nome, cognome].filter(Boolean).join(' ') || (conto && conto.nome !== conto.email ? conto.nome : ''); }
function stato() { if ($('chi')) $('chi').textContent = chiSono(); if ($('ruolo')) $('ruolo').hidden = !fg.proprietario; document.querySelectorAll('.stato').forEach(e => { e.textContent = statoTesto(); }); }

/* ---------- notifiche dell'app Android ---------- */
// L'app riceve l'elenco completo a ogni modifica e tiene lei le sveglie, anche da chiusa.
let attesaAvvisi = null, permesso = true, blocco = '';
function mandaAvvisi() {
  clearTimeout(attesaAvvisi); attesaAvvisi = null;
  const lista = tuttiImpegni().filter(i => !i.d.fatto && i.d.data).flatMap(i => {
    const d = i.d, p = praticaDi(i), dove = d.luogo || (p && luogo(p)), inizio = new Date(`${d.data}T${d.ora || MEZZE[d.parte] || '09:00'}`).getTime();
    return d.avvisi.map(m => ({ id: i.id, quando: inizio - m * 60000, inizio, titolo: [d.cosa, p && fg.etichetta(p.d)].filter(Boolean).join(' · '),
      testo: [aParole(d.data, { weekday: 'long', day: 'numeric', month: 'long' }) + (d.ora ? ', ore ' + d.ora : d.parte ? ', ' + d.parte : ''), dove].filter(Boolean).join(' · '),
      pagina: p ? 'pratica-' + p.id : 'calendario' }));
  }).concat(senzaOrari().map(g => {
    // Due giorni prima si ricorda di definire gli orari. Se è già passato, il giorno prima.
    const alle9 = n => new Date(piuGiorni(g.data, -n) + 'T09:00').getTime();
    return { id: `orari-${g.data}-${g.parte}`, quando: [alle9(2), alle9(1)].find(t => t > Date.now()) || 0, inizio: new Date(`${g.data}T${MEZZE[g.parte]}`).getTime(), titolo: 'Orari da definire',
      testo: `${aParole(g.data, { weekday: 'long', day: 'numeric', month: 'long' })}, ${g.parte}: ${quante(g.l.length)}. Conferma ordine e orari.`, pagina: 'calendario' };
  })).filter(a => a.quando > Date.now());
  ponte.manda('avvisi', { lista });
}
if (ponte.app) {
  st.osserva(() => { clearTimeout(attesaAvvisi); attesaAvvisi = setTimeout(mandaAvvisi, 300); });
  document.addEventListener('visibilitychange', () => document.hidden && attesaAvvisi && mandaAvvisi());
  ponte.ascolta('stato', m => {
    if (permesso === m.notifiche && blocco === m.blocco) return;
    permesso = m.notifiche; blocco = m.blocco;
    if (rotta() === 'calendario') disegnaCalendario(); else if ($('blocco')) $('blocco').replaceWith(bloccoApp()); else if ($('impegni')) impegniPratica();
  });
  ponte.ascolta('messaggio', m => avviso(m.testo));
}

// L'app chiede l'impronta quando si apre. Le app della versione 1.0 non hanno questa funzione.
function bloccoApp() {
  const box = h('div', { id: 'blocco', hidden: !blocco }, h('h2', null, 'Impronta'));
  if (blocco === 'assente') box.append(h('p', null, 'Per proteggere l’app imposta prima un’impronta o un PIN nelle impostazioni del telefono.'));
  else box.append(h('p', null, blocco === 'attivo' ? 'All’apertura l’app chiede l’impronta, il volto o il PIN del telefono.' : 'L’app si apre senza chiedere l’impronta.'),
    bott(blocco === 'attivo' ? 'Non chiedere più' : 'Chiedi l’impronta', () => ponte.manda('blocco', { attivo: blocco !== 'attivo' })));
  return box;
}

/* ---------- dati derivati ---------- */
const conta = n => n === 1 ? '1 pratica' : n + ' pratiche';
const nome = p => nomeDi(p.d);
const titolo = p => (p.d.numero ? 'Pratica ' + p.d.numero : 'Pratica senza numero') + (nome(p) ? ' · ' + nome(p) : '');
const luogo = p => luogoDi(p.d);
const mancanti = p => richieste(p.d);
const aperti = p => documentiDi(p.d).filter(c => !p.d[c.k]);
const oggi = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
function documenti(p) {
  const m = mancanti(p).length, a = aperti(p).length;
  if (!m && !a) return [h('span', null, 'Documenti a posto')];
  return [m > 0 && h('span', { class: 'manca' }, m === 1 ? '1 cosa da chiedere' : m + ' cose da chiedere'), m > 0 && a > 0 && ', ',
    a > 0 && h('span', { class: 'verifica' }, a === 1 ? '1 documento da controllare' : a + ' documenti da controllare')];
}

const lampada = d => { const s = semaforo(d); return h('span', { class: 'semaforo ' + s.colore }, s.nome); };
// Agli impegni si aggiunge la scadenza delle integrazioni, con la notifica al giorno di preavviso.
const scadenze = () => st.vive().filter(p => scadenza(p.d)).map(p => ({ id: p.id + '-s', auto: true,
  d: { cosa: 'Scadenza integrazioni', data: scadenza(p.d).limite, ora: '', luogo: '', note: '', pratica: p.id, avvisi: [(LIMITE - PREAVVISO) * 1440], fatto: false } }));
const tuttiImpegni = () => [...st.impegni(), ...scadenze()].sort(inOrdineDiOra);

/* ---------- cestino ---------- */
const spariscono = p => piuGiorni(p.d.cestino, CESTINO);
const restano = p => Math.round((Date.parse(spariscono(p)) - Date.parse(oggi())) / 864e5);
const quasi = () => st.cestino().filter(p => restano(p) <= CESTINO - CESTINO_AVVISO);
// Cancella per sempre le pratiche scadute. Con l'account si fa solo subito dopo una sincronizzazione riuscita, così
// un ripristino fatto altrove è già arrivato, e solo se anche l'ora di Google è oltre la scadenza.
async function svuotaCestino(ora) {
  const giorno = new Date(Math.min(Date.now(), ora + 36e5)).toISOString().slice(0, 10);
  const via = st.cestino().filter(p => spariscono(p) <= giorno && spariscono(p) <= oggi());
  for (const p of via) {
    for (const i of [...st.pratiche.values()]) if (i.tipo === 'impegno' && !i.eliminata && i.d.pratica === p.id) await st.scrivi(st.tocca({ ...i, eliminata: true, d: {} }));
    await st.scrivi(st.tocca({ ...p, eliminata: true, d: {} }));
  }
  if (via.length) inviaTraPoco();
}
async function ripristina(id) {
  const p = st.pratiche.get(id);
  if (!p || p.eliminata) return;
  const { cestino: _, ...d } = p.d;
  await st.scrivi(st.tocca({ ...p, d }));
  inviaTraPoco(); disegna();
  avviso('Pratica ripristinata.', ['Apri', () => { location.hash = 'pratica-' + id; }]);
}
function righeCestino() {
  const l = st.cestino().sort((a, b) => a.d.cestino.localeCompare(b.d.cestino)), it = v => testo({ t: 'date' }, v);
  return l.length ? [h('p', null, `Le pratiche eliminate restano qui ${CESTINO} giorni, poi si cancellano per sempre, anche dal foglio Google.`),
    h('ul', { class: 'elenco cestino' }, l.map(p => { const n = restano(p), presto = n <= CESTINO - CESTINO_AVVISO; return h('li', null,
      h('span', null, h('b', null, p.d.numero ? 'Pratica ' + p.d.numero : 'Pratica senza numero'), nome(p) || 'Proprietario da indicare', h('br'), h('span', { class: 'muto' }, luogo(p) || 'Indirizzo da indicare')),
      h('span', null, 'Eliminata il ' + it(p.d.cestino), h('br'), h('span', { class: presto ? 'manca' : 'muto' },
        presto && 'Sei sicuro di volerla eliminare? ', n <= 0 ? 'Si cancella alla prossima sincronizzazione.' : `Si cancella il ${it(spariscono(p))}, ${n === 1 ? 'manca 1 giorno' : `mancano ${n} giorni`}.`)),
      bott('Ripristina', () => ripristina(p.id), presto ? 'primo' : null)); }))]
    : [h('div', { class: 'vuoto' }, h('h3', null, 'Il cestino è vuoto'), h('p', null, `Le pratiche eliminate restano qui ${CESTINO} giorni e si possono ripristinare.`))];
}

/* ---------- elenco ---------- */
const filtro = { q: '', tipo: '', stato: '', ordine: 'recenti' };
const inCorsoOra = () => st.vive().filter(p => !p.d.conclusa), concluse = () => st.vive().filter(p => p.d.conclusa);
const archivio = () => rotta() === 'archivio';
const norm = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
function filtrate() {
  const parole = norm(filtro.q).split(/\s+/).filter(Boolean);
  return (archivio() ? concluse() : inCorsoOra())
    .filter(p => !filtro.stato || semaforo(p.d).nome === filtro.stato)
    .filter(p => !filtro.tipo || p.d.tipo?.includes(filtro.tipo) || impiantoDi(p.d) === filtro.tipo)
    .filter(p => { const t = norm(CAMPI.map(c => c.t === 'sn' ? '' : testo(c, p.d[c.k])).join(' ')); return parole.every(w => t.includes(w)) || codice(p.id).replace('-', '') === codiceLetto(filtro.q); })
    .sort((a, b) => filtro.ordine === 'mancanti' ? mancanti(b).length - mancanti(a).length || b.agg - a.agg : b.agg - a.agg);
}
function prossima(p) {
  const i = tuttiImpegni().find(x => x.d.pratica === p.id && !x.d.fatto);
  return i && [h('br'), `${i.d.cosa}: ${testo({ t: 'date' }, i.d.data)}${oraOParte(i.d) && ', ' + oraOParte(i.d)}`];
}
function righe() {
  const l = filtrate(), vuoto = !(archivio() ? concluse() : inCorsoOra()).length;
  $('risultati').replaceChildren(l.length ? h('ul', { class: 'elenco' }, l.map(p => h('li', null,
    h('a', { href: '#pratica-' + p.id },
      h('span', null, h('b', null, p.d.numero ? 'Pratica ' + p.d.numero : 'Pratica senza numero'), h('span', { class: 'muto' }, [impiantoDi(p.d) === CT && CT, ...(p.d.tipo || [])].filter(Boolean).join(', ') || 'Tipo da indicare'), h('br'), lampada(p.d)),
      h('span', null, nome(p) || 'Proprietario da indicare', h('br'), h('span', { class: 'muto' }, luogo(p) || 'Indirizzo da indicare')),
      h('span', null, p.d.conclusa && [h('span', null, 'Conclusa il ' + testo({ t: 'date' }, p.d.conclusa)), h('br')], documenti(p), p.condivisa && [h('br'), h('span', { class: 'muto' }, 'Condivisa da ' + p.condivisa)], ...(prossima(p) || []))), contatti(p.d, 'prop', nome(p) || 'il proprietario'))))
    : h('div', { class: 'vuoto' }, h('h3', null, !vuoto ? 'Nessuna pratica trovata' : archivio() ? 'L’archivio è vuoto' : concluse().length ? 'Nessuna pratica in corso' : 'Ancora nessuna pratica'),
      h('p', null, !vuoto ? 'Prova con meno parole o togli i filtri.' : archivio() ? 'Quando segni una pratica come conclusa la trovi qui. Il comando è nella pratica, alla voce “Firma e documento”.' : 'Premi “Nuova pratica” e compila la scheda come faresti sul foglio: si salva da sola.')));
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
  $('vai-pratiche').classList.toggle('avvisa', quasi().length > 0);
  const n = inCorsoOra().length, a = concluse().length, c = st.cestino().length, presto = quasi().length, qui = rotta() === 'cestino';
  vista.replaceChildren(
    h('section', { class: 'fascia' }, h('div', null, h('h1', null, 'Le tue pratiche'),
      h('p', null, n || a ? `${conta(n)} in corso, ${a} in archivio. ` : 'La check list del sopralluogo, sul telefono e sul computer. ', h('span', { class: 'stato' }, statoTesto()), '.'),
      h('a', { class: 'bott primo', href: '#nuova' }, 'Nuova pratica')), bombolone()),
    cornice && h('p', { class: 'nota' }, 'Anteprima con due pratiche di esempio inventate. Accesso Google, stampa, file e installazione funzionano solo sul sito pubblicato.') || '',
    h('section', { class: 'corpo', id: 'scheda-elenco' }, !qui && !archivio() && ricordaOrari(2), presto > 0 && !qui && h('p', { class: 'conclusa' }, h('span', null, presto === 1 ? 'Una pratica nel cestino sta per essere cancellata per sempre.' : presto + ' pratiche nel cestino stanno per essere cancellate per sempre.'), h('a', { class: 'bott', href: '#cestino' }, 'Vai al cestino')),
      linguette(qui ? 'cestino' : archivio() ? 'archivio' : 'elenco', [['elenco', 'In corso'], ['archivio', 'Archivio'],
        ['cestino', ['Cestino', c > 0 && h('span', { class: 'pallino' + (presto ? ' presto' : ''), 'aria-label': (c === 1 ? '1 pratica eliminata' : c + ' pratiche eliminate') + (presto ? ', cancellazione vicina' : '') }, String(c))]]], 'Pratiche'),
      qui ? righeCestino() : [h('div', { class: 'filtri' },
      h('label', { for: 'cerca' }, 'Cerca', h('input', { id: 'cerca', type: 'search', value: filtro.q, placeholder: 'Numero, nome, comune, matricola', oninput: e => { filtro.q = e.target.value; righe(); } })),
      tendina('f-stato', 'Stato', 'stato', [['', 'Tutti'], ...['Aperta', 'Idoneo', 'Integrazioni', 'Non idoneo'].map(x => [x, x])]),
      tendina('f-tipo', 'Tipo', 'tipo', [['', 'Tutti'], ...[GPL, CT, ...CAMPI.find(c => c.k === 'tipo').o].map(o => [o, o])]),
      tendina('f-ordine', 'Ordina per', 'ordine', [['recenti', 'Ultima modifica'], ['mancanti', 'Cose da chiedere']])),
      h('div', { id: 'risultati' })]));
  if (!qui) righe();
}

/* ---------- contatti ---------- */
const attrezzi = () => ({ h, bott, avviso, chiedi, scarica, aggiorna: () => sincronizza(true), dialogo: $('dialogo'), cambiato: () => { stato(); inviaTraPoco(); righeContatti(); } });
let cercaContatto = '';
function righeContatti() {
  const persone = rotta() === 'persone', l = ru.cerca(cercaContatto, persone ? 'persona' : 'ditta'), box = $('rubrica');
  if (!box) return;
  box.replaceChildren(l.length ? h('ul', { class: 'elenco rubrica' }, l.map(c => { const { d } = c, n = ru.nomeDi(c), sedi = ru.sediDi(c.id).length, doc = (d.allegati || []).length; return h('li', null,
    h('button', { type: 'button', onclick: () => ru.modifica(attrezzi(), c) }, h('b', null, n), h('span', { class: 'muto' }, [d.ruolo, d.ufficiale && 'Sede locale', sedi > 0 && (sedi === 1 ? '1 sede locale' : sedi + ' sedi locali'), d.referenti?.length > 0 && 'Riferimento: ' + d.referenti.map(r => r.nome).join(', '), d.indirizzo, ru.modificata(c) && 'Con le tue modifiche', c.altrui && 'Inserita da ' + c.altrui, doc > 0 && (doc === 1 ? '1 documento' : doc + ' documenti')].filter(Boolean).join(' · '))),
    contatti({ x_tel: d.tel, x_mail: d.mail || d.pec, x_web: d.web }, 'x', n)); }))
    : h('div', { class: 'vuoto' }, h('h3', null, cercaContatto ? 'Nessun contatto trovato' : persone ? 'Ancora nessuna persona' : 'Ancora nessuna ditta'),
      h('p', null, cercaContatto ? 'Prova con meno parole.' : 'Quello che salvi qui lo scegli da un elenco quando compili i soggetti di una pratica.')));
}
function disegnaContatti() {
  const persone = rotta() === 'persone', nuovo = () => ru.modifica(attrezzi(), null, { genere: persone ? 'persona' : 'ditta', ...(persone ? { cognome: ru.cerca(cercaContatto).length ? '' : cercaContatto } : { cerca: cercaContatto }) });
  vista.replaceChildren(h('section', { class: 'corpo' }, h('h1', null, 'Contatti'), h('p', null, persone ? 'Le persone che salvi qui le vedi solo tu.' : 'Le ditte sono comuni a tutti gli utenti abilitati. Quello che aggiungi o correggi lo vedi solo tu.'),
    h('p', { class: 'stato muto' }, statoTesto()),
    linguette(persone ? 'persone' : 'contatti', [['contatti', 'Ditte'], ['persone', 'Persone fisiche']], 'Contatti'),
    h('div', { class: 'conbott cercacontatti' }, h('input', { id: 'cerca-contatti', type: 'search', 'aria-label': 'Cerca nei contatti', placeholder: 'Cerca nome, telefono, comune', value: cercaContatto, oninput: e => { cercaContatto = e.target.value; righeContatti(); } }),
      bott(persone ? 'Nuova persona' : 'Nuova ditta', nuovo, 'primo')), h('div', { id: 'rubrica' })));
  righeContatti();
}
// Nei soggetti della pratica: si sceglie dalla rubrica, oppure si aggiunge chi manca.
function sceltaContatto(p, titolo) {
  const el = h('input', { id: 'k-' + p + '-cerca', type: 'text', autocomplete: 'off', placeholder: 'Cerca nei contatti, o aggiungi', 'aria-label': `${titolo}: scegli dai contatti` });
  const k = x => p + '_' + x, chiavi = ['cognome', 'nome', 'tel', 'mail', 'ci', ...(p === 'tec' ? [] : ['rif'])];
  const usa = (c, r = {}) => {
    const d = c.d, prima = Object.fromEntries(chiavi.map(x => [x, aperta.d[k(x)] || ''])), id = aperta.id;
    const metti = v => { for (const [x, t] of Object.entries(v)) modifica(k(x), t); if (sezione === 'soggetti') { apriSezione('soggetti'); $('c-' + k('cognome'))?.focus({ preventScroll: true }); } };
    const ci = (d.allegati || []).some(a => a.tipo !== DOCUMENTI_CONTATTO[2]);
    metti({ ...(d.genere === 'persona' ? { cognome: d.cognome || '', nome: d.nome || '' } : { cognome: ru.nomeDi(c), nome: '' }), tel: r.tel || d.tel || '', mail: r.mail || d.mail || d.pec || '', ci: ci ? 'si' : '', ...(p === 'tec' ? {} : { rif: r.nome || '' }) });
    avviso([r.nome, ru.nomeDi(c)].filter(Boolean).join(', ') + (d.genere === 'ditta' && !r.nome ? ' inserita.' : ' inserito.'), ['Annulla', () => aperta?.id === id && metti(prima)]);
  };
  const nuovo = (genere, d) => ru.modifica(attrezzi(), null, { genere, ...d }, usa);
  const { lista, chiudi } = suggerisci(el, 'Contatti', q => {
    const prima = ['tec', 'prop', 'altro'].includes(p) ? 'persona' : 'ditta', l = ru.cerca(q), d = aperta.d, n = [d[k('cognome')], d[k('nome')]].filter(Boolean).join(' ');
    const [cognome, ...resto] = q.split(/\s+/);
    return [...l.filter(c => c.d.genere === prima), ...l.filter(c => c.d.genere !== prima)].slice(0, 50).flatMap(c => [{ testo: ru.nomeDi(c), sotto: [c.d.ruolo || (c.d.genere === 'ditta' && (c.d.ufficiale ? 'Sede locale' : 'Ditta')), c.d.indirizzo || c.d.tel].filter(Boolean).join(' · '), fai: () => usa(c) },
      ...(p === 'tec' ? [] : c.d.referenti || []).map(r => ({ testo: `${r.nome}, ${ru.nomeDi(c)}`, sotto: ['Referente', r.ruolo, r.tel].filter(Boolean).join(' · '), fai: () => usa(c, r) }))])
      .concat(n && !ru.trovato(n) ? [{ testo: `Salva “${n}” tra le persone`, classe: 'aggiungi', fai: () => nuovo('persona', { cognome: d[k('cognome')], nome: d[k('nome')], tel: d[k('tel')], mail: d[k('mail')] }) },
        { testo: `Salva “${n}” tra le ditte`, classe: 'aggiungi', fai: () => nuovo('ditta', { cerca: n, tel: d[k('tel')], mail: d[k('mail')] }) }] : [])
      .concat([{ testo: 'Nuova ditta dalla partita IVA', classe: 'aggiungi', fai: () => nuovo('ditta', { cerca: q }) },
        { testo: q ? `Aggiungi la persona “${q}”` : 'Nuova persona', classe: 'aggiungi', fai: () => nuovo('persona', { cognome, nome: resto.join(' '), ruolo: p === 'tec' ? 'Tecnico delegato' : '' }) }]);
  });
  el.addEventListener('blur', chiudi);
  return h('div', { class: 'contendina scegli-contatto', 'data-modifica': true }, el, lista);
}

/* ---------- calendario ---------- */
let mese = null, giorno = null;
const iso = (a, m, g) => { const d = new Date(a, m, g, 12); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
const aParole = (v, o) => new Date(v + 'T12:00').toLocaleDateString('it-IT', o);
const praticaDi = i => st.vive().find(p => p.id === i.d.pratica);
const daChiudere = i => !i.d.fatto && i.d.data < oggi();
function voci(l, conPratica = true) {
  return h('ul', { class: 'elenco impegni' }, l.map(i => {
    const p = praticaDi(i), dove = i.d.luogo || (p && luogo(p));
    return h('li', null, h('button', { type: 'button', onclick: () => i.auto ? (sezione = 'integrazioni', aperta = praticaDi(i), location.hash = 'pratica-' + i.d.pratica) : impegno(i) },
      h('span', null, h('b', null, aParole(i.d.data, { weekday: 'short', day: 'numeric', month: 'long', year: i.d.data.slice(0, 4) === oggi().slice(0, 4) ? undefined : 'numeric' }) + (oraOParte(i.d) && ', ' + oraOParte(i.d))),
        i.d.fatto ? h('span', { class: 'muto' }, 'Fatto') : daChiudere(i) && h('span', { class: 'manca' }, 'Da chiudere')),
      h('span', null, i.d.cosa, conPratica && p && h('br'), conPratica && p && h('span', { class: 'muto' }, titolo(p))),
      h('span', { class: 'muto' }, dove || '', dove && h('br'), i.d.avvisi.length ? 'Avviso: ' + i.d.avvisi.map(quando).join(', ') : 'Nessuna notifica')));
  }));
}

// Ora scelta da due elenchi, con i minuti di quarto in quarto. Un orario salvato prima con altri minuti resta com'è. Il valore sta nel campo nascosto.
function sceltaOra(id, v, senza) {
  const campo = h('input', { type: 'hidden', id }), due = n => String(n).padStart(2, '0'), quarti = ['00', '15', '30', '45'];
  const ore = h('select', { id: id + '-h' }, h('option', { value: '' }, senza), Array.from({ length: 24 }, (_, i) => h('option', { value: due(i) }, String(i))));
  const minuti = h('select', { id: id + '-m', 'aria-label': 'Minuti' });
  const leggi = () => { campo.value = ore.value && ore.value + ':' + (minuti.value || '00'); minuti.disabled = !ore.value; };
  const metti = x => {
    const [o = '', m = '00'] = x ? x.split(':') : [];
    minuti.replaceChildren(...[...new Set([...quarti, m])].sort().map(q => h('option', { value: q }, q)));
    ore.value = o; minuti.value = m; leggi();
  };
  const e = h('div', { class: 'ora' }, ore, h('span', { 'aria-hidden': 'true' }, ':'), minuti, campo);
  e.addEventListener('change', leggi);
  metti(v);
  return { e, metti, leggi: () => campo.value };
}
// Finestra per aggiungere o modificare un impegno.
function impegno(i, iniziale = {}) {
  const dlg = $('dialogo'), nuovo = !i;
  i ??= st.nuovoImpegno({ cosa: ' ', data: oggi(), avvisi: [1440], ...iniziale });
  const d = { ...i.d, cosa: nuovo ? iniziale.cosa || '' : i.d.cosa };
  let avv = [...d.avvisi];
  const casella = (id, eti, attr, cls) => h('div', { class: 'campo ' + (cls || 'w4') }, h('label', { for: id }, eti), h('input', { id, autocomplete: 'off', ...attr }));
  const listaAvvisi = h('div', { class: 'scelte' });
  const mostraAvvisi = () => listaAvvisi.replaceChildren(...(avv.length ? avv.map(m => h('button', { type: 'button', 'aria-label': 'Togli ' + quando(m), onclick: () => { avv = avv.filter(x => x !== m); mostraAvvisi(); } }, quando(m) + ' ×')) : [h('span', { class: 'muto' }, 'Nessuna notifica')]));
  const errore = h('p', { class: 'manca', role: 'alert' });
  const aggiungi = () => {
    const m = Number($('i-n').value) * Number($('i-u').value);
    if (!Number.isInteger(m) || m < 5 || m > MAX_AVVISO) { errore.textContent = 'Una notifica può arrivare da 5 minuti a 4 settimane prima.'; return; }
    if (!avv.includes(m) && avv.length >= 5) { errore.textContent = 'Al massimo 5 notifiche per impegno.'; return; }
    errore.textContent = '';
    avv = [...new Set([...avv, m])].sort((a, b) => a - b); mostraAvvisi();
  };
  const salva = async (cambi = {}) => {
    const v = { cosa: $('i-cosa').value.trim(), data: $('i-data').value, ora: $('i-ora').value, luogo: $('i-luogo').value.trim(), note: $('i-note').value.trim(), pratica: $('i-pratica').value };
    if (!v.cosa) { errore.textContent = 'Scrivi di cosa si tratta.'; $('i-cosa').focus(); return; }
    if (!v.data) { errore.textContent = 'Scegli il giorno.'; $('i-data').focus(); return; }
    dlg.close();
    await scriviImpegno({ ...i, d: { ...v, visita: d.visita, parte: v.ora && v.ora !== d.ora ? parteDi({ d: { ora: v.ora } }) : d.parte, ordine: v.data === d.data && v.ora === d.ora ? d.ordine : undefined, avvisi: avv, fatto: d.fatto, ...cambi } });
    avviso(cambi.fatto ? 'Impegno chiuso.' : 'Impegno salvato.');
  };
  const pr = st.vive().sort((a, b) => titolo(a).localeCompare(titolo(b), 'it', { numeric: true }));
  dlg.onclose = null;
  dlg.replaceChildren(h('form', { novalidate: true, onsubmit: e => { e.preventDefault(); salva(); } }, h('h2', null, nuovo ? 'Nuovo impegno' : 'Impegno'),
    h('div', { class: 'griglia' },
      casella('i-cosa', 'Cosa', { value: d.cosa, list: 'i-idee', maxlength: 200, placeholder: 'Visita, controllo, scadenza…' }), h('datalist', { id: 'i-idee' }, SUGGERITI.map(x => h('option', { value: x }))),
      casella('i-data', 'Giorno', { type: 'date', value: d.data }, 'w2'), h('div', { class: 'campo w2' }, h('label', { for: 'i-ora-h' }, 'Ora'), sceltaOra('i-ora', nuovo ? d.ora || '09:00' : d.ora, 'Senza ora').e),
      h('div', { class: 'campo w4' }, h('label', { for: 'i-pratica' }, 'Pratica'), h('select', { id: 'i-pratica' }, h('option', { value: '' }, 'Nessuna, impegno libero'),
        pr.map(p => h('option', { value: p.id, selected: p.id === d.pratica }, titolo(p))))),
      casella('i-luogo', 'Luogo (vuoto: quello della pratica)', { value: d.luogo, maxlength: 300 }),
      h('div', { class: 'campo w4' }, h('label', { for: 'i-note' }, 'Note'), h('textarea', { id: 'i-note', maxlength: 1000 }, d.note)),
      h('div', { class: 'campo w4' }, h('span', { class: 'eti' }, 'Notifiche'), listaAvvisi,
        h('div', { class: 'conbott nuovoavviso' }, h('input', { id: 'i-n', type: 'text', inputmode: 'numeric', value: '1', 'aria-label': 'Quanto prima' }),
          h('select', { id: 'i-u', 'aria-label': 'Unità' }, [[1, 'minuti'], [60, 'ore'], [1440, 'giorni'], [10080, 'settimane']].map(([v, t]) => h('option', { value: v, selected: v === 1440 }, t))),
          bott('Aggiungi', aggiungi)))),
    errore, h('div', { class: 'azioni' }, h('button', { type: 'submit', class: 'primo' }, 'Salva'),
      !nuovo && bott(d.fatto ? 'Riapri' : 'Segna fatto', () => salva({ fatto: !d.fatto })),
      !nuovo && bott('Elimina', async () => { dlg.close(); await togliImpegno(i); }, 'via'), bott('Annulla', () => dlg.close()))));
  mostraAvvisi();
  dlg.showModal();
}
async function scriviImpegno(i) {
  try { await st.scrivi(st.tocca({ ...i, d: st.nuovoImpegno(i.d).d })); } catch { avviso('Salvataggio non riuscito: lo spazio del dispositivo potrebbe essere pieno.'); }
  inviaTraPoco(); aggiornaImpegni();
}
async function togliImpegno(i) {
  await st.scrivi(st.tocca({ ...i, eliminata: true, d: {} }));
  inviaTraPoco(); aggiornaImpegni();
  avviso('Impegno eliminato.', ['Ripristina', () => { const { eliminata: _, ...q } = st.pratiche.get(i.id) || i; return scriviImpegno({ ...q, d: i.d }); }]);
}
// Ridisegna solo dove si vedono gli impegni, senza toccare i campi che si stanno compilando.
function aggiornaImpegni() {
  if (rotta() === 'calendario') disegnaCalendario();
  else if ($('impegni')) impegniPratica();
  else if ($('risultati')) righe();
  stato();
}
function impegniPratica() {
  const l = st.impegni().filter(i => i.d.pratica === aperta.id);
  $('impegni').replaceChildren(l.length ? voci(l, false) : h('p', { class: 'muto' }, 'Nessun impegno per questa pratica.'),
    h('div', { class: 'azioni' }, bott('Nuovo impegno', async () => {
      // La pratica deve esistere prima di poterle legare un impegno.
      if (!st.pratiche.has(aperta.id)) await st.scrivi(st.tocca(aperta));
      impegno(null, { pratica: aperta.id });
    }, 'primo')), h('p', { class: 'muto' }, notifiche()));
}
function notifiche() {
  if (!ponte.app) return 'Le notifiche arrivano sul telefono con l’app Android Pratichine. Qui vedi il calendario.';
  return permesso ? h('span', null, 'Le notifiche arrivano da questa app, anche quando è chiusa. ', bott('Prova una notifica', () => ponte.manda('prova')))
    : h('span', { class: 'manca' }, 'Le notifiche sono spente: l’app non può avvisarti. ', bott('Attiva le notifiche', () => ponte.manda('permesso')));
}
// Le due parti dell'area personale.
const linguette = (r, voci, nome) => h('div', { class: 'schede parti', role: 'group', 'aria-label': nome }, voci.map(([v, t]) => h('a', { href: '#' + v, 'aria-current': v === r && 'page' }, t)));
const parti = r => linguette(r, [['calendario', 'Calendario'], ['area', 'Account e dati']], 'Area personale');

const NOMI = { giorno: ['Diurno', 'In servizio di giorno, 8:00-20:00'], notte: ['Notturno', 'In servizio di notte, 20:00-8:00'] };
const turnoDi = d => { const p = st.profilo(); return servizio(d, p.turno, p.salto); };
const giornaliero = () => st.profilo().turno === 'G';
const nomeTurno = s => s.salto ? 'Salto' : giornaliero() ? 'Servizio' : NOMI[s.fascia][0];
const descriviTurno = s => !s ? 'Libero dal servizio' : s.salto ? `Salto turno: niente servizio ${s.fascia === 'giorno' ? 'di giorno' : 'di notte'}` : giornaliero() ? 'In servizio, giornaliero' : NOMI[s.fascia][1];
// Una voce è [valore, testo], oppure [titolo, [valori]] per un gruppo.
const scelta = (id, eti, val, voci, su, spento) => h('div', { class: 'campo' }, h('label', { for: id }, eti),
  h('select', { id, disabled: spento, onchange: e => su(e.target.value) }, voci.map(([v, t]) => Array.isArray(t)
    ? h('optgroup', { label: v }, t.map(x => h('option', { value: x, selected: x === val }, x))) : h('option', { value: v, selected: v === val }, t))));
// Il calendario usa turno e salto del profilo, che si scelgono in "Account e dati".
function rigaTurno() {
  const { turno, salto } = st.profilo();
  return h('p', { class: 'turno' }, turno === 'G' ? 'Giornaliero, lun-ven. ' : turno ? `Turno ${turno}${salto ? `, salto ${turno}${salto}` : ', salto da scegliere'}. ` : 'Scegli turno e salto per vederli nel calendario. ',
    h('a', { href: '#area' }, turno ? 'Cambia nel profilo' : 'Vai al profilo'));
}
function disegnaCalendario() {
  const ev = tuttiImpegni();
  mese ??= oggi().slice(0, 7);
  const lista = giorno ? ev.filter(e => e.d.data === giorno) : ev.filter(e => !e.d.fatto);
  vista.replaceChildren(h('section', { class: 'corpo' }, h('h1', null, 'Area personale'), parti('calendario'), ricordaOrari(), rigaTurno(),
    grigliaMese(mese, giorno, m => { mese = m; giorno = null; disegnaCalendario(); }, d => { giorno = giorno === d ? null : d; disegnaCalendario(); vista.querySelector(`[data-g="${d}"]`)?.focus(); }),
    h('h2', null, giorno ? aParole(giorno, { weekday: 'long', day: 'numeric', month: 'long' }) : 'Impegni'),
    giorno && st.profilo().turno && h('p', null, descriviTurno(turnoDi(giorno))) || '',
    giorno ? giroDel(giorno) : giriInProgramma(),
    lista.length ? voci(lista) : h('p', { class: 'vuoto' }, giorno ? 'Niente in programma.' : 'Niente in programma. Puoi aggiungere visite, scadenze e promemoria per qualsiasi giorno, anche senza una pratica.'),
    h('div', { class: 'azioni' }, bott(giorno ? 'Nuovo impegno in questo giorno' : 'Nuovo impegno', () => impegno(null, giorno ? { data: giorno } : {}), 'primo')),
    h('p', { class: 'muto' }, notifiche())));
}
// Un mese con i turni di chi ha fatto l'accesso e gli impegni, per il calendario e per scegliere il giorno del sopralluogo.
function grigliaMese(mese, scelto, vaiA, premi, dal) {
  const g = oggi(), ev = tuttiImpegni(), [a, m] = mese.split('-').map(Number), primo = (new Date(a, m - 1, 1).getDay() + 6) % 7, quanti = new Date(a, m, 0).getDate();
  const sposta = n => () => vaiA(iso(a, m - 1 + n, 1).slice(0, 7));
  const celle = Array.from({ length: Math.ceil((primo + quanti) / 7) * 7 }, (_, i) => {
    const n = i - primo + 1;
    if (n < 1 || n > quanti) return h('span');
    const d = iso(a, m - 1, n), s = turnoDi(d), qui = ev.filter(e => e.d.data === d);
    return h('button', { type: 'button', 'data-g': d, class: [d === g && 'oggi', s && (s.salto ? 'salto' : s.fascia)].filter(Boolean).join(' ') || null, 'aria-pressed': String(scelto === d), disabled: !!dal && d < dal,
      'aria-label': aParole(d, { day: 'numeric', month: 'long' }) + (s ? ', ' + descriviTurno(s) : '') + (qui.length ? ', ' + qui.map(e => e.d.cosa).join(', ') : ''),
      onclick: () => premi(d) },
      h('b', null, String(n)), s && h('span', { class: 'serv' }, nomeTurno(s)), qui.slice(0, 2).map(e => h('span', { class: 'ev' + (e.d.fatto ? '' : daChiudere(e) ? ' tardi' : ' attivo') }, (e.d.ora ? e.d.ora + ' ' : e.d.parte ? e.d.parte[0].toUpperCase() + e.d.parte.slice(1, 4) + '. ' : '') + e.d.cosa)), qui.length > 2 && h('span', { class: 'ev' }, '+' + (qui.length - 2)));
  });
  return h('div', { class: 'mensile' }, h('div', { class: 'mese' }, bott('Mese prima', sposta(-1)), h('h2', null, aParole(mese + '-01', { month: 'long', year: 'numeric' })), bott('Mese dopo', sposta(1))),
    h('div', { class: 'giorni' }, ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'].map(x => h('span', { class: 'muto' }, x)), celle));
}

/* ---------- sopralluoghi e giro del giorno ---------- */
const visite = () => st.impegni().filter(i => i.d.visita && !i.d.fatto && st.pratiche.get(i.d.pratica));
const visitaDi = p => visite().find(i => i.d.pratica === p.id);
// I sopralluoghi fissati prima delle mezze giornate hanno solo l'ora.
const parteDi = i => i.d.parte || (i.d.ora >= '13:00' ? 'pomeriggio' : 'mattina');
const visiteDel = (data, tranne, parte) => visite().filter(i => i.d.data === data && i.d.pratica !== tranne && (!parte || parteDi(i) === parte));
const quandoGiro = (data, parte) => `${dataBreve(data)}, ${parte}`;
// I giri per mezza giornata, in ordine: [{ data, parte, l }].
const giri = l => [...Map.groupBy(l, i => i.d.data + ' ' + parteDi(i))].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => ({ data: k.slice(0, 10), parte: k.slice(11), l: v }));
const senzaOrari = () => giri(visite().filter(i => i.d.data >= oggi())).filter(g => g.l.some(i => !i.d.ora));
// Promemoria nel sito, per chi non usa l'app: `entro` sono i giorni che mancano.
const ricordaOrari = (entro = Infinity) => senzaOrari().filter(g => entro === Infinity || g.data <= piuGiorni(oggi(), entro)).map(g => h('p', { class: 'conclusa orari' },
  h('span', null, h('b', null, 'Orari da definire: '), `${quandoGiro(g.data, g.parte)}, ${quante(g.l.length)}.`), bott('Definisci gli orari', () => definisci(g.data, g.parte))));
const sceltaParte = (scelta, su) => h('div', { class: 'scelte mezza', role: 'group', 'aria-label': 'Mattina o pomeriggio' }, Object.keys(MEZZE).map(k => h('button', { type: 'button', 'data-parte': k, 'aria-pressed': String(k === scelta), onclick: () => su(k) }, k[0].toUpperCase() + k.slice(1))));
const puntoDi = p => leggiPunto(p.d.coordinate);
const sede = () => leggiPunto(st.profilo().sede_punto);
const daProgrammare = p => !p.d.v_esito && !p.d.v_data && !visitaDi(p);
const dataBreve = v => aParole(v, { weekday: 'short', day: 'numeric', month: 'long' });
const quante = n => n === 1 ? '1 sopralluogo' : n + ' sopralluoghi';
const tempo = min => { const o = Math.floor(min / 60), m = Math.round(min % 60); return [o && (o === 1 ? '1 ora' : o + ' ore'), m && m + ' min'].filter(Boolean).join(' e ') || '0 min'; };

// Alla fine del passo 1: la data concordata, o il pulsante per sceglierla.
function rigaProgramma() {
  const p = aperta, v = visitaDi(p);
  return h('p', { id: 'programma', hidden: bloccata(p.d) || !!p.d.v_esito }, v ? [h('span', null, 'Sopralluogo: ', h('b', null, dataBreve(v.d.data) + ', ' + (v.d.ora || parteDi(v) + ', orari da definire'))), !v.d.ora && v.d.data >= oggi() && bott('Definisci gli orari', () => definisci(v.d.data, parteDi(v))), bott('Cambia', () => programma(p)),
    h('a', { href: '#calendario', onclick: () => mostraGiorno(v.d.data) }, 'Vedi il giro')] : bott('Programma sopralluogo', () => programma(p)));
}
function mostraGiorno(data) { giorno = data; mese = data.slice(0, 7); }
// L'esito chiude il sopralluogo in programma e propone la sua data.
function visitaFatta() {
  const v = visitaDi(aperta);
  if (!aperta.d.v_data) { modifica('v_data', v && v.d.data <= oggi() ? v.d.data : oggi()); if ($('c-v_data')) $('c-v_data').value = aperta.d.v_data; }
  if (v && v.d.data <= oggi()) scriviImpegno({ ...v, d: { ...v.d, fatto: true } });
}
const VICINO = 30000; // metri
async function programma(p) {
  await salvaOra();
  if (!st.pratiche.has(p.id)) await st.scrivi(st.tocca(p));
  const dlg = $('dialogo'), v = visitaDi(p), qui = puntoDi(p), casa = sede();
  const data = { value: v?.d.data || '' }, cal = h('div', { id: 'v-cal' }), mezza = h('div', { id: 'v-parte' }), vicini = h('div', { id: 'v-vicini' });
  let parte = v ? parteDi(v) : 'mattina', rifaiConsigli = () => {};
  const insieme = new Set(); // pratiche vicine da mettere nello stesso giro
  const nota = h('p', { id: 'v-nota', role: 'status' }), consigli = h('div', { id: 'v-consigli' }), errore = h('p', { class: 'manca', role: 'alert' });
  let mostrato = (data.value || oggi()).slice(0, 7);
  const calendario = () => cal.replaceChildren(grigliaMese(mostrato, data.value, m => { mostrato = m; calendario(); }, d => { scegli(d); cal.querySelector(`[data-g="${d}"]`)?.focus(); }, oggi()));
  const scegli = (d, quale = parte) => { data.value = d; if (d) mostrato = d.slice(0, 7); parte = quale; calendario(); mezzaGiornata(); controlla(); mostraVicini(); rifaiConsigli(); };
  const mezzaGiornata = () => mezza.replaceChildren(sceltaParte(parte, k => { scegli(data.value, k); mezza.querySelector(`[data-parte=${k}]`).focus(); }));
  // Le pratiche entro 30 km in linea d'aria, o nello stesso comune se manca il punto: prima quelle con una data, da accorpare.
  const mostraVicini = () => {
    const l = inCorsoOra().filter(x => x.id !== p.id).map(x => {
      const i = visitaDi(x), b = puntoDi(x), m = qui && b ? metri(qui, b) : p.d.comune && x.d.comune === p.d.comune ? 0 : Infinity;
      return { x, i: i && i.d.data >= oggi() ? i : null, m, nota: qui && b ? 'a ' + distanza(m) : 'stesso comune', senza: daProgrammare(x) };
    }).filter(t => t.m <= VICINO && (t.i || t.senza)).sort((a, b) => a.m - b.m);
    const dati = t => [h('b', null, nome(t.x) || titolo(t.x)), h('span', null, `${luogo(t.x) || 'Indirizzo da indicare'}, ${t.nota}`)];
    const conData = t => { const stesso = t.i.d.data === data.value && parteDi(t.i) === parte;
      return h('li', null, h('div', null, dati(t), h('span', { class: 'quando' }, dataBreve(t.i.d.data) + ', ' + (t.i.d.ora || parteDi(t.i)))), stesso ? h('span', { class: 'a-posto' }, 'Stesso giro') : bott('Stesso giro', () => scegli(t.i.d.data, parteDi(t.i)))); };
    const daScegliere = t => h('li', null, h('label', null, h('input', { type: 'checkbox', value: t.x.id, checked: insieme.has(t.x.id), onchange: e => { insieme[e.target.checked ? 'add' : 'delete'](t.x.id); controlla(); } }), h('span', null, dati(t))));
    const con = l.filter(t => t.i).slice(0, 3), senza = l.filter(t => t.senza).slice(0, 8);
    vicini.replaceChildren(...(con.length || senza.length ? [h('h3', null, 'Luoghi vicini'), senza.length > 0 && h('p', null, 'Scegli quelli da visitare nello stesso giro.'), senza.length > 0 && h('ul', { class: 'vicini' }, senza.map(daScegliere)),
      con.length > 0 && h('h4', null, 'Già in programma'), con.length > 0 && h('ul', { class: 'vicini' }, con.map(conData)), h('p', { class: 'muto' }, 'Distanze in linea d’aria, fino a 30 km.')].filter(Boolean)
      : [h('p', { class: 'muto' }, qui || p.d.comune ? 'Nessuna pratica da visitare entro 30 km.' : 'Per vedere i luoghi vicini segna il punto dell’impianto sulla mappa.')]));
  };
  const controlla = () => {
    errore.textContent = '';
    if (!data.value) return nota.replaceChildren('Tocca il giorno del sopralluogo.');
    const l = visiteDel(data.value, p.id, parte), n = l.length + 1 + insieme.size, t = turnoDi(data.value);
    nota.replaceChildren(...[h('b', null, quandoGiro(data.value, parte) + '. '), st.profilo().turno && descriviTurno(t) + '. ', l.length ? `In quella mezza giornata ${l.length === 1 ? 'c’è' : 'ci sono'} già ${quante(l.length)}. ` : 'Nessun altro sopralluogo in quella mezza giornata. ',
      insieme.size > 0 && `Con questo ne programmi ${insieme.size + 1}. `,
      n > MASSIMO && h('b', { class: 'manca' }, `In tutto sono ${n}: più di ${MASSIMO} in mezza giornata difficilmente ci stanno.`)].filter(Boolean));
  };
  const salva = async () => {
    if (!data.value) { errore.textContent = 'Scegli il giorno.'; return; }
    if (data.value < oggi()) { errore.textContent = 'Il giorno è già passato.'; return; }
    dlg.close();
    const fermo = v && v.d.data === data.value && parteDi(v) === parte; // stesso giro: l'orario già definito resta
    await scriviImpegno(v ? { ...v, d: { ...v.d, data: data.value, parte, ora: fermo ? v.d.ora : '', ordine: fermo ? v.d.ordine : undefined } } : nuovaVisita(p.id, data.value, parte));
    // Nel frattempo un altro dispositivo può averle già programmate.
    const altre = [...insieme].filter(id => visitabile(st.pratiche.get(id)) && daProgrammare(st.pratiche.get(id)));
    for (const id of altre) await scriviImpegno(nuovaVisita(id, data.value, parte));
    dopoProgramma();
    const mancano = visiteDel(data.value, null, parte).some(i => !i.d.ora);
    avviso(`${altre.length ? altre.length + 1 + ' sopralluoghi programmati' : 'Sopralluogo programmato'}: ${quandoGiro(data.value, parte)}.`, mancano ? ['Definisci gli orari', () => definisci(data.value, parte)]
      : ['Vedi il giro', () => { mostraGiorno(data.value); rotta() === 'calendario' ? disegnaCalendario() : location.hash = 'calendario'; }]);
  };
  dlg.onclose = null;
  dlg.replaceChildren(h('form', { novalidate: true, onsubmit: e => { e.preventDefault(); salva(); } }, h('h2', null, 'Programma sopralluogo'), h('p', { class: 'muto' }, [titolo(p), luogo(p)].filter(Boolean).join(', ')),
    rigaTurno(), cal, mezza, vicini, nota, consigli, h('p', { class: 'muto' }, 'L’ordine e gli orari si definiscono dopo, per tutto il giro.'), errore,
    h('div', { class: 'azioni' }, h('button', { type: 'submit', class: 'primo' }, 'Salva'), v && bott('Togli dal programma', async () => { dlg.close(); await togliImpegno(v); dopoProgramma(); }, 'via'), bott('Annulla', () => dlg.close()))));
  calendario(); mezzaGiornata(); controlla(); mostraVicini();
  dlg.querySelector('.turno a').addEventListener('click', () => dlg.close());
  dlg.showModal();
  // Giorni che hanno già sopralluoghi vicini.
  const giorni = Map.groupBy(visite().filter(i => i.d.data >= oggi() && i.d.pratica !== p.id), i => i.d.data);
  const occupati = g => giorni.get(g).filter(i => parteDi(i) === parte).length;
  const mostra = (l, spiega) => (rifaiConsigli = () => consigli.replaceChildren(h('h3', null, 'Giorni consigliati'), h('div', { class: 'giorni-consigliati' }, l.slice(0, 4).map(([g, testoKm]) => {
    const t = giorni.get(g), dove = [...new Set(t.map(i => st.pratiche.get(i.d.pratica).d.comune).filter(Boolean))].join(', ');
    return h('button', { type: 'button', 'data-g': g, onclick: () => scegli(g) }, h('b', null, dataBreve(g)), h('span', null, `${quante(t.length)}${dove ? ': ' + dove : ''}`), h('span', { class: occupati(g) >= MASSIMO ? 'manca' : 'muto' }, occupati(g) >= MASSIMO ? parte + (parte === 'mattina' ? ' piena' : ' pieno') : testoKm));
  })), h('p', { class: 'muto' }, spiega)))();
  if (!giorni.size) return consigli.replaceChildren(h('p', { class: 'muto' }, 'Quando avrai altri sopralluoghi in programma, qui trovi i giorni più comodi.'));
  const stessi = [...giorni].filter(([, l]) => l.some(i => p.d.comune && st.pratiche.get(i.d.pratica).d.comune === p.d.comune)).map(([g]) => [g, 'stesso comune']).sort();
  const conPunto = [...giorni].map(([g, l]) => ({ data: g, punti: l.map(i => puntoDi(st.pratiche.get(i.d.pratica))).filter(Boolean) })).filter(g => g.punti.length).sort((a, b) => a.data.localeCompare(b.data)).slice(0, 20);
  if (!qui || !conPunto.length) return stessi.length ? mostra(stessi, 'Per calcolare la strada serve il punto dell’impianto sulla mappa.') : consigli.replaceChildren(h('p', { class: 'muto' }, 'Per avere i giorni consigliati segna il punto dell’impianto sulla mappa.'));
  const punti = [qui, ...(casa ? [casa] : [])];
  for (const g of conPunto) g.tappe = g.punti.map(x => punti.push(x) - 1);
  const m = await distanze(punti);
  if (!dlg.open || !consigli.isConnected) return;
  const pieno = g => occupati(g.data) >= MASSIMO;
  mostra(consiglia(m.m, conPunto, 0, casa ? 1 : null).sort((a, b) => pieno(a) - pieno(b)).map(g => [g.data, (casa ? '+' : 'a ') + distanza(g.piu)]),
    (casa ? 'Strada in più rispetto al giro già previsto.' : 'Distanza dal sopralluogo più vicino. Imposta la sede nel profilo per calcolare il giro intero.') + (m.strada ? '' : ' Stima: il servizio delle strade non risponde.'));
}
const nuovaVisita = (pratica, data, parte, ordine) => st.nuovoImpegno({ cosa: 'Sopralluogo', data, parte, pratica, visita: true, avvisi: [1440], ordine });
function dopoProgramma() { if ($('programma')) $('programma').replaceWith(rigaProgramma()); if (rotta() === 'calendario') disegnaCalendario(); else if (rotta() === 'itinerario') disegnaItinerario(); else if ($('scheda-elenco')) disegnaElenco(); }

// Seconda fase: l'ordine migliore per quella mezza giornata e un'ora tra una visita e l'altra. Si corregge e si conferma.
const INTERVALLO = 60, TOLLERANZA = 15; // minuti
const inMinuti = o => Number(o.slice(0, 2)) * 60 + Number(o.slice(3));
const inOra = m => { m = Math.min(m, 1425); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
async function definisci(data, parte) {
  const l = visiteDel(data, null, parte).map(i => ({ i, p: st.pratiche.get(i.d.pratica) })), casa = sede(), con = l.filter(x => puntoDi(x.p));
  if (!l.length) return avviso('In quella mezza giornata non ci sono più sopralluoghi.');
  const [g, m] = con.length ? [await calcola(con, casa, false), await distanze([...(casa ? [casa] : []), ...con.map(x => puntoDi(x.p))])] : [];
  const dlg = $('dialogo'), decise = l.every(x => x.i.d.ora), migliore = [...(g?.fila || []), ...l.filter(x => !puntoDi(x.p))];
  if (dlg.open) return; // nel frattempo si è aperto altro
  let fila = l.every(x => x.i.d.ordine) ? perOrdine(l) : decise ? l : migliore;
  const indice = x => x ? con.indexOf(x) + (casa ? 1 : 0) : 0, passo = (a, b) => (a ? puntoDi(a.p) : casa) && puntoDi(b.p) ? [m.m[indice(a)][indice(b)], m.s[indice(a)][indice(b)] / 60] : null;
  // Un'ora, oppure di più se la strada è così lunga che non basta.
  const stacco = i => { const serve = DURATA + (passo(fila[i - 1], fila[i])?.[1] || 0); return serve > INTERVALLO + TOLLERANZA ? Math.ceil(serve / 15) * 15 : INTERVALLO; };
  const ore = new Map(), daQui = n => { for (let i = n; i < fila.length; i++) ore.set(fila[i], inOra(inMinuti(ore.get(fila[i - 1])) + stacco(i))); };
  const proponi = (prima = MEZZE[parte]) => { ore.set(fila[0], prima); daQui(1); };
  for (const x of l) ore.set(x, x.i.d.ora);
  if (!decise || fila.some((x, i) => i && x.i.d.ora < fila[i - 1].i.d.ora)) proponi();
  const lista = h('ol', { class: 'tappe orari' }), nota = h('p', { id: 'o-nota', role: 'status' }), chi = x => nome(x.p) || titolo(x.p);
  const freccia = (t, eti, f, spento) => h('button', { type: 'button', class: 'icona', 'aria-label': eti, title: eti, disabled: spento, onclick: f }, t);
  const cambia = (t, eti) => { const prima = ore.get(fila[0]); fila = t; proponi(prima); mostra(); [...lista.querySelectorAll('.icona:enabled')].find(b => b.ariaLabel === eti)?.focus({ preventScroll: true }); };
  const sposta = (i, a) => { const t = [...fila]; t.splice(a, 0, t.splice(i, 1)[0]); cambia(t, (a < i ? 'Sposta prima ' : 'Sposta dopo ') + chi(fila[i])); };
  const mostra = () => {
    lista.replaceChildren(...fila.map((x, i) => {
      const ora = sceltaOra('o-' + i, ore.get(x), 'Ora'), km = i || casa ? passo(fila[i - 1], x) : null;
      ora.e.querySelector('select').setAttribute('aria-label', 'Ora, ' + chi(x));
      ora.e.addEventListener('change', e => {
        // Chi viene dopo segue con lo stesso passo. Senza ora non si può confermare.
        const id = e.target.id; if (!ora.leggi()) ora.metti(ore.get(x)); ore.set(x, ora.leggi()); daQui(i + 1); mostra(); $(id)?.focus({ preventScroll: true });
      });
      return h('li', null, h('div', null, h('b', null, chi(x)), h('span', null, luogo(x.p) || 'Indirizzo da indicare'),
        h('span', { class: 'muto' }, [km && `${m.strada ? '' : 'circa '}${distanza(km[0])}, ${tempo(km[1])} ${i ? 'dalla tappa prima' : 'dalla sede'}`, !puntoDi(x.p) && 'manca il punto sulla mappa'].filter(Boolean).join(', ')),
        x.i.d.ora && x.i.d.ora !== ore.get(x) && h('span', { class: 'verifica' }, `Prima era alle ${x.i.d.ora}`), h('div', { class: 'riga-ora' }, ora.e, contatti(x.p.d, 'prop', chi(x)))),
        h('span', { class: 'sposta' }, freccia('↑', 'Sposta prima ' + chi(x), () => sposta(i, i - 1), !i), freccia('↓', 'Sposta dopo ' + chi(x), () => sposta(i, i + 1), i === fila.length - 1)));
    }));
    const diverso = migliore.some((x, i) => x !== fila[i]);
    nota.replaceChildren(`Ultima visita finita verso le ${inOra(inMinuti(ore.get(fila.at(-1))) + DURATA)}. `, l.length > 1 && con.length > 1 ? diverso ? 'L’ordine non è quello con meno strada. ' : 'È l’ordine con meno strada. ' : '',
      ...(diverso ? [bott('Usa l’ordine migliore', () => cambia([...migliore]))] : []));
  };
  const conferma = async () => {
    dlg.close();
    for (const [n, x] of fila.entries()) {
      const ora = st.pratiche.get(x.i.id); // com'è adesso: può essere stato cambiato da un altro dispositivo
      if (ora && !ora.eliminata && !ora.d.fatto && ora.d.data === data) await scriviImpegno({ ...ora, d: { ...ora.d, parte, ora: ore.get(x), ordine: n + 1 } });
    }
    dopoProgramma();
    avviso(`Orari confermati: ${quandoGiro(data, parte)}.`, ['Vedi il giro', () => { mostraGiorno(data); rotta() === 'calendario' ? disegnaCalendario() : location.hash = 'calendario'; }]);
  };
  dlg.onclose = null;
  dlg.replaceChildren(h('form', { novalidate: true, onsubmit: e => { e.preventDefault(); conferma(); } }, h('h2', null, 'Definisci gli orari'), h('p', null, h('b', null, quandoGiro(data, parte) + '. '), 'Correggi l’ordine o le ore: chi viene dopo si sposta di conseguenza.'),
    lista, nota, h('div', { class: 'azioni' }, h('button', { type: 'submit', class: 'primo' }, 'Conferma gli orari'), bott('Annulla', () => dlg.close()))));
  mostra();
  dlg.showModal();
}

// Strada di un giro. `con`: [{ i, p }], tutte con il punto. Se l'ordine è stato scelto a mano resta quello, altrimenti si cerca il più corto.
const aMano = l => l.some(x => x.i.d.ordine);
const perOrdine = l => [...l].sort((a, b) => (a.i.d.ordine || 99) - (b.i.d.ordine || 99));
async function calcola(con, casa, manuale) {
  const m = await distanze([...(casa ? [casa] : []), ...con.map(x => puntoDi(x.p))]);
  const s = casa ? 0 : null, primo = casa ? 1 : 0, tutte = con.map((_, i) => i + primo), somma = (t, giro) => giro.reduce((n, x, i) => i ? n + t[giro[i - 1]][x] : 0, 0);
  // Al contrario la strada è quasi la stessa: se così si rispettano gli orari concordati, si gira al contrario.
  const inOrdine = t => t.map(t => con[t - primo].i?.d.ora).filter(Boolean).every((o, i, l) => !i || o >= l[i - 1]);
  let g = ordina(m.m, tutte, s);
  const minima = g.m;
  if (manuale) { const giro = casa ? [0, ...tutte, 0] : tutte; g = { tappe: tutte, giro, m: somma(m.m, giro) }; }
  else if (!inOrdine(g.tappe)) {
    const giro = [...g.giro].reverse(), tappe = [...g.tappe].reverse(), m2 = somma(m.m, giro);
    if (inOrdine(tappe) && m2 <= g.m * 1.05) g = { tappe, giro, m: m2 };
  }
  const circa = m.strada ? '' : 'circa ';
  return { fila: g.tappe.map(t => con[t - primo]), metri: g.m, minima, strada: m.strada, orari: inOrdine(g.tappe),
    salto: i => { const da = g.giro[g.giro.indexOf(g.tappe[i]) - 1]; return da === undefined ? '' : `${circa}${distanza(m.m[da][g.tappe[i]])} dal punto prima`; },
    rientro: casa ? circa + distanza(m.m[g.tappe.at(-1)][0]) : '',
    totale: n => [h('b', null, circa + distanza(g.m)), `, ${tempo(somma(m.s, g.giro) / 60)} di strada più ${tempo(DURATA * n)} di sopralluoghi.`, ...(m.strada ? [] : [' Stima in linea d’aria: il servizio delle strade non risponde.'])] };
}
const apriMappe = (fila, casa) => { const l = linkMappe(fila.map(x => puntoDi(x.p)), casa);
  return l.map((href, i) => h('a', { class: 'bott primo', href, target: '_blank', rel: 'noopener noreferrer' }, 'Apri in Google Maps' + (l.length > 1 ? `, parte ${i + 1}` : ''))); };
const mancaSede = () => h('p', { class: 'sugg' }, 'Manca la sede di partenza. ', h('a', { href: '#area' }, 'Impostala nel profilo'));
const troppe = n => n > MASSIMO && h('p', { class: 'manca' }, `${quante(n)}: più di ${MASSIMO} in mezza giornata difficilmente ci stanno.`);
const fonte = strada => h('p', { class: 'muto' }, strada ? 'Distanze di OSRM su dati OpenStreetMap, con coordinate arrotondate.' : '');

// Giro del giorno scelto nel calendario. Prima l'elenco, poi l'ordine migliore quando arrivano le distanze.
function giroDel(data) {
  const l = giri(visiteDel(data));
  return l.length ? h('div', { id: 'giro' }, l.map(g => giroDi(data, g.parte))) : '';
}
function giroDi(data, parte) {
  const l = perOrdine(visiteDel(data, null, parte).map(i => ({ i, p: st.pratiche.get(i.d.pratica) })));
  const casa = sede(), con = l.filter(x => puntoDi(x.p)), decise = l.every(x => x.i.d.ora), senza = l.filter(x => !puntoDi(x.p)), nomeSede = st.profilo().sede || 'Sede', manuale = aMano(l);
  const box = h('div', { class: 'giro' }), tot = h('p', null, 'Calcolo il giro…'), lista = h('ol', { class: 'tappe' }), azioni = h('div', { class: 'azioni' }, data >= oggi() && bott(decise ? 'Cambia gli orari' : 'Definisci gli orari', () => definisci(data, parte)), h('a', { class: 'bott', href: '#itinerario', onclick: () => caricaItinerario(data, parte) }, 'Modifica l’itinerario'));
  const riga = ({ i, p }, prima) => h('li', null, h('a', { href: '#pratica-' + p.id }, h('b', null, nome(p) || titolo(p)), h('span', null, luogo(p) || 'Indirizzo da indicare'), h('span', { class: 'muto' }, [i.d.ora ? 'ore ' + i.d.ora : 'ora da definire', prima].filter(Boolean).join(', '))), contatti(p.d, 'prop', nome(p) || 'il proprietario'));
  lista.append(...con.map(x => riga(x)));
  box.append(...[h('h2', null, parte === 'mattina' ? 'Giro della mattina' : 'Giro del pomeriggio'), troppe(l.length), !casa && mancaSede(), con.length > 0 && tot, con.length > 0 && lista,
    senza.length > 0 && h('div', null, h('p', { class: 'verifica' }, 'Fuori dal calcolo: manca il punto sulla mappa.'), h('ul', { class: 'tappe' }, senza.map(x => riga(x)))), azioni].filter(Boolean));
  if (con.length) calcola(con, casa, manuale).then(g => {
    if (!box.isConnected) return;
    lista.replaceChildren(...[casa && h('li', { class: 'sede' }, `Partenza: ${nomeSede}`), ...g.fila.map((x, i) => riga(x, g.salto(i))), casa && h('li', { class: 'sede' }, `Rientro: ${nomeSede}, ${g.rientro}`)].filter(Boolean));
    tot.replaceChildren(...g.totale(l.length), ...(manuale ? [decise ? ' Ordine degli orari confermati.' : ' Ordine scelto da te.'] : []),
      ...(!g.orari ? [h('br'), h('span', { class: 'verifica' }, manuale ? 'Gli orari concordati seguono un ordine diverso da questo.' : 'Gli orari concordati seguono un ordine diverso da questo, che è il più corto.')] : []));
    azioni.prepend(...apriMappe(g.fila, casa));
    azioni.after(fonte(g.strada));
  });
  return box;
}

/* ---------- itinerario ---------- */
// Si scelgono le pratiche e l'ordine delle tappe. Nel calendario cambia qualcosa solo con "Salva itinerario".
let itin = null; // { data, parte, tappe: [id delle pratiche], manuale, tocco }
function caricaItinerario(data, parte = giri(visiteDel(data))[0]?.parte || 'mattina') {
  const l = perOrdine(visiteDel(data, null, parte).map(i => ({ i })));
  itin = { data, parte, tappe: l.map(x => x.i.d.pratica), manuale: aMano(l), tocco: false };
}
const visitabile = p => p && !p.eliminata && !p.d.cestino && !p.d.conclusa && !p.d.v_esito;
function disegnaItinerario() {
  if (!itin?.tocco) caricaItinerario(itin?.data || visite().map(i => i.d.data).filter(d => d >= oggi()).sort()[0] || oggi(), itin?.parte);
  itin.tappe = itin.tappe.filter(id => visitabile(st.pratiche.get(id)));
  const { data, parte } = itin, casa = sede(), nomeSede = st.profilo().sede || 'Sede', tappe = itin.tappe.map(id => ({ p: st.pratiche.get(id), i: visitaDi(st.pratiche.get(id)) }));
  for (const x of tappe) if (x.i?.d.data !== data || parteDi(x.i) !== parte) x.i = null; // l'orario di un altro giro qui non vale
  const altre = inCorsoOra().filter(p => visitabile(p) && !itin.tappe.includes(p.id)), via = visiteDel(data, null, parte).filter(i => !itin.tappe.includes(i.d.pratica));
  const cambia = (t, manuale = itin.manuale) => { Object.assign(itin, { tappe: t, manuale, tocco: true }); disegnaItinerario(); };
  const con = tappe.filter(x => puntoDi(x.p)), senza = tappe.filter(x => !puntoDi(x.p));
  const tot = h('p', { id: 'it-totale' }, 'Calcolo la strada…'), lista = h('ol', { class: 'tappe' }), mappe = h('div', { class: 'azioni' }), coda = h('div');
  const dati = (p, sotto) => h('a', { href: '#pratica-' + p.id }, h('b', null, nome(p) || titolo(p)), h('span', null, luogo(p) || 'Indirizzo da indicare'), h('span', { class: 'muto' }, sotto || ''));
  const chi = p => nome(p) || titolo(p), icona = (t, eti, f, spento) => h('button', { type: 'button', class: 'icona', 'aria-label': eti, title: eti, disabled: !!spento, onclick: f }, t);
  const togli = p => icona('✕', 'Togli ' + chi(p), () => { cambia(itin.tappe.filter(x => x !== p.id)); $('it-tappe').focus(); });
  const fuoco = eti => { const x = [...$('itinerario').querySelectorAll('.icona:enabled')].find(b => b.ariaLabel === eti); x?.focus({ preventScroll: true }); return x; };
  // Da qui in poi conta l'ordine che si vede, che può essere quello calcolato.
  const sposta = (fila, da, a) => { const t = fila.map(x => x.p.id); t.splice(a, 0, t.splice(da, 1)[0]); cambia([...t, ...senza.map(x => x.p.id)], true);
fuoco((a < da ? 'Sposta prima ' : 'Sposta dopo ') + chi(fila[da].p)) || fuoco((a < da ? 'Sposta dopo ' : 'Sposta prima ') + chi(fila[da].p)); };
  const mostra = (fila, g) => lista.replaceChildren(...[casa && h('li', { class: 'sede' }, `Partenza: ${nomeSede}`),
    ...fila.map((x, i) => h('li', null, dati(x.p, [x.i?.d.ora && 'ore ' + x.i.d.ora, g?.salto(i)].filter(Boolean).join(', ')), h('span', { class: 'sposta' },
      icona('↑', 'Sposta prima ' + chi(x.p), () => sposta(fila, i, i - 1), !i), icona('↓', 'Sposta dopo ' + chi(x.p), () => sposta(fila, i, i + 1), i === fila.length - 1), togli(x.p)))),
    casa && h('li', { class: 'sede' }, `Rientro: ${nomeSede}${g ? ', ' + g.rientro : ''}`)].filter(Boolean));
  mostra(con);
  const altriGiorni = giri(visite().filter(i => i.d.data >= oggi()));
  vista.replaceChildren(h('section', { class: 'corpo', id: 'itinerario' }, h('h1', null, 'Itinerario'), h('p', null, 'Scegli le pratiche da visitare e l’ordine delle tappe, poi apri il percorso in Google Maps.'),
    h('div', { class: 'griglia' }, h('div', { class: 'campo w2' }, h('label', { for: 'it-data' }, 'Giorno'), h('input', { id: 'it-data', type: 'date', min: oggi(), value: data, onchange: e => {
      const v = e.target.value; if (!v) return;
      // Le tappe scelte e non ancora salvate restano: cambia solo il giorno.
      if (itin.tocco && itin.tappe.length) itin.data = v; else caricaItinerario(v);
      disegnaItinerario(); $('it-data').focus(); } })),
      h('div', { class: 'campo w2' }, h('span', { class: 'eti' }, 'Parte della giornata'), sceltaParte(parte, k => { if (itin.tocco && itin.tappe.length) itin.parte = k; else caricaItinerario(data, k); disegnaItinerario(); vista.querySelector(`[data-parte=${k}]`).focus(); }))),
    altriGiorni.length > 0 && h('div', { class: 'giorni-consigliati', id: 'it-giorni' }, altriGiorni.map(g => h('button', { type: 'button', 'aria-pressed': String(g.data === data && g.parte === parte), onclick: () => { caricaItinerario(g.data, g.parte); disegnaItinerario(); } }, h('b', null, quandoGiro(g.data, g.parte)), h('span', null, quante(g.l.length))))),
    h('h2', { id: 'it-tappe', tabindex: '-1' }, 'Tappe'), troppe(tappe.length), !casa && mancaSede(),
    !tappe.length && h('p', { class: 'vuoto' }, altre.length ? 'Ancora nessuna tappa. Aggiungile dall’elenco qui sotto.' : 'Non ci sono pratiche da visitare.'),
    con.length > 0 && [tot, lista],
    senza.length > 0 && [h('p', { class: 'verifica' }, 'Fuori dal percorso: manca il punto sulla mappa. Aprile e segnalo.'), h('ul', { class: 'tappe' }, senza.map(x => h('li', null, dati(x.p), h('span', { class: 'sposta' }, togli(x.p)))))],
    mappe, via.length > 0 && h('p', { class: 'verifica' }, `Salvando, ${via.length === 1 ? 'esce' : 'escono'} dal programma di questo giro: ${via.map(i => chi(st.pratiche.get(i.d.pratica))).join(', ')}.`),
    !itin.tocco && tappe.length > 0 && data >= oggi() && h('div', { class: 'azioni' }, bott(tappe.every(x => x.i?.d.ora) ? 'Cambia gli orari' : 'Definisci gli orari', () => definisci(data, parte), 'primo')),
    itin.tocco && (tappe.length > 0 || via.length > 0) && h('div', { class: 'azioni salva' }, bott(`Salva itinerario per ${quandoGiro(data, parte)}`, salvaItinerario, 'primo'), bott('Annulla le modifiche', () => { caricaItinerario(data, parte); disegnaItinerario(); })), coda,
    altre.length > 0 && [h('h2', null, 'Aggiungi una tappa'), h('ul', { class: 'tappe', id: 'it-altre' }, altre.map(p => { const v = visitaDi(p);
      return h('li', null, dati(p, v ? `già in programma ${dataBreve(v.d.data)}` : ''), bott('Aggiungi', () => cambia([...itin.tappe, p.id]))); }))]));
  if (con.length) calcola(con, casa, itin.manuale).then(g => {
    if (!lista.isConnected) return;
    const eti = lista.contains(document.activeElement) && document.activeElement.ariaLabel;
    mostra(g.fila, g);
    if (eti) fuoco(eti);
    const piu = g.metri - g.minima;
    tot.replaceChildren(...g.totale(tappe.length), ...(itin.manuale ? [piu > 500 ? ` È ${distanza(piu)} più lungo dell’ordine migliore.` : ' È già l’ordine più corto.'] : con.length > 1 ? [' Ordine più corto.'] : []),
      ...(!g.orari ? [h('br'), h('span', { class: 'verifica' }, 'Gli orari concordati seguono un ordine diverso da questo.')] : []));
    mappe.replaceChildren(...apriMappe(g.fila, casa), ...(itin.manuale && piu > 500 ? [bott('Usa l’ordine migliore', () => { cambia(itin.tappe, false); $('it-tappe').focus(); })] : []));
    coda.replaceChildren(fonte(g.strada));
  });
}
async function salvaItinerario() {
  const { data, parte, manuale } = itin, tappe = [...itin.tappe];
  if (data < oggi()) return avviso('Il giorno è già passato: scegline un altro.');
  try {
    for (const i of visiteDel(data, null, parte)) if (!tappe.includes(i.d.pratica)) await st.scrivi(st.tocca({ ...i, eliminata: true, d: {} }));
    for (const [n, id] of tappe.entries()) {
      const v = visitaDi(st.pratiche.get(id)), ordine = manuale ? n + 1 : undefined;
      if (!v) await st.scrivi(st.tocca(nuovaVisita(id, data, parte, ordine)));
      else { const fermo = v.d.data === data && parteDi(v) === parte; if (!fermo || v.d.ordine !== ordine) await st.scrivi(st.tocca({ ...v, d: st.nuovoImpegno({ ...v.d, data, parte, ora: fermo ? v.d.ora : '', ordine }).d })); }
    }
  } catch { return avviso('Salvataggio non riuscito: lo spazio del dispositivo potrebbe essere pieno.'); }
  itin.tocco = false;
  inviaTraPoco(); stato();
  if (rotta() === 'itinerario') disegnaItinerario();
  avviso('Itinerario salvato nel calendario.', visiteDel(data, null, parte).some(i => !i.d.ora) ? ['Definisci gli orari', () => definisci(data, parte)] : ['Vedi il giorno', () => { mostraGiorno(data); location.hash = 'calendario'; }]);
}
// Sotto il calendario: giorni che hanno già sopralluoghi e pratiche ancora senza data.
function giriInProgramma() {
  const l = inCorsoOra().filter(daProgrammare);
  const g = giri(visite());
  return h('div', { id: 'giri' }, g.length > 0 && [h('h2', null, 'Giri in programma'), h('div', { class: 'giorni-consigliati' }, g.map(({ data, parte, l: v }) => h('button', { type: 'button', onclick: () => { mostraGiorno(data); disegnaCalendario(); $('giro')?.scrollIntoView({ block: 'center' }); } },
    h('b', null, quandoGiro(data, parte)), h('span', null, quante(v.length) + (v.every(i => i.d.ora) ? '' : ', orari da definire')), h('span', { class: data < oggi() ? 'manca' : 'muto' }, data < oggi() ? 'data passata' : [...new Set(v.map(i => st.pratiche.get(i.d.pratica).d.comune).filter(Boolean))].join(', ')))))],
    l.length > 0 && [h('h2', null, 'Da programmare'), h('ul', { class: 'tappe' }, l.map(p => h('li', null, h('a', { href: '#pratica-' + p.id }, h('b', null, nome(p) || titolo(p)), h('span', null, luogo(p) || 'Indirizzo da indicare')), contatti(p.d, 'prop', nome(p) || 'il proprietario'), bott('Programma', () => programma(p)))))]);
}

// Regola tecnica del deposito, con i valori per la sua capacità, e i controlli che si possono fare sui numeri scritti.
function limiti() {
  const d = aperta.d, centrale = impiantoDi(d) === CT, r = centrale ? regolaCentrale(d) : regola(d), aperto = $('limiti')?.querySelector('details')?.open;
  const avvisi = centrale ? r?.avvisi || [] : [['s_auto_serb', 'dal serbatoio', AUTOCISTERNA.serbatoio], ['s_auto_fabb', 'dai fabbricati', AUTOCISTERNA.fabbricati]]
    .filter(([k, , m]) => numero(d[k]) && numero(d[k]) < m).map(([, da, m]) => `L’autocisterna è a meno di ${m} m ${da}.`);
  const manca = centrale ? (numero(d.t_kw) ? 'Il DM 8 novembre 2019 vale sopra i 35 kW.' : 'Scrivi la portata termica nel passo 1 per vedere i valori richiesti dal DM 8 novembre 2019.')
    : numero(d.b_m3) ? 'Il DM 14 maggio 2004 vale fino a 13 m³.' : 'Scrivi la capacità del bombolone nel passo 1 per vedere distanze ed estintori richiesti dal DM 14 maggio 2004.';
  return h('div', { id: 'limiti' }, avvisi.map(t => h('p', { class: 'manca' }, t)),
    r ? h('details', { open: aperto }, h('summary', null, centrale ? `DM 8 novembre 2019, centrale da ${r.nome}` : `DM 14 maggio 2004, deposito ${r.nome}`), h('dl', null, r.righe.map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b)))), h('p', { class: 'muto' }, 'Promemoria: in caso di dubbio vale il testo del decreto.'))
      : h('p', { class: 'muto' }, manca));
}

/* ---------- scheda ---------- */
let sezione = 'pratica';
function scelte(c, idEti) {
  const multi = c.t === 'piu', voci = c.t === 'sn' ? [['si', 'Sì'], ['no', 'No']] : c.o.map(o => [o, c.nomi?.[o] || o]);
  const attivo = v => multi ? !!aperta.d[c.k]?.includes(v) : aperta.d[c.k] === v;
  const box = h('div', { class: 'scelte', role: 'group', 'aria-labelledby': idEti }, voci.map(([v, t]) =>
    h('button', { type: 'button', 'data-v': v, 'aria-pressed': String(attivo(v)), onclick: () => {
      const a = aperta.d[c.k] || [];
      modifica(c.k, multi ? c.o.filter(o => o === v ? !a.includes(o) : a.includes(o)) : attivo(v) ? '' : v);
      for (const b of box.children) b.setAttribute('aria-pressed', String(attivo(b.dataset.v)));
      if (c.k === 's_copritorrino') suggerimento();
      // Cambiano le sezioni o le voci da mostrare.
      if (['impianto', 't_gas', 't_dove', 't_quota', 'v_esito'].includes(c.k)) { apriSezione(sezione); $('c-' + c.k)?.parentNode.querySelector('button')?.focus({ preventScroll: true }); }
      if (c.k === 'v_esito' && aperta.d.v_esito) visitaFatta();
      if (c.k === 'v_esito' && aperta.d.v_esito === 'Integrazioni') proponiRichiesta();
      segnaPassi();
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
  if (c.voci) return vociUnaAllaVolta(c, id, cls);
  const val = aperta.d[c.k] || '', oninput = e => modifica(c.k, e.target.value.trim());
  const el = c.t === 'area' ? h('textarea', { id, oninput }, val)
    : h('input', { id, oninput, value: val, placeholder: c.ph, autocomplete: 'off', type: c.t === 'num' ? 'text' : c.t, inputmode: c.t === 'num' ? 'decimal' : null });
  if (c.gps) el.addEventListener('change', indirizzoDaPunto); // coordinate scritte a mano
  if (c.elenco) return h('div', { class: cls }, h('label', { for: id }, c.l), sceltaComune(el));
  return h('div', { class: cls }, h('label', { for: id }, c.l), c.gps ? h('div', { class: 'conbott' }, el,
    !cornice && bott('Usa la mia posizione', () => posizione(el)), !cornice && bott('Scegli sulla mappa', () => scegliPunto(el)), bott('Apri in Google Maps', () => mappa(el.value))) : el,
    c.gps && !cornice && h('div', { id: 'da-punto', class: 'muto', role: 'status', tabindex: -1 }));
}
// Elenco scritto una voce alla volta. Nella pratica resta un testo solo, una voce per riga.
function vociUnaAllaVolta(c, id, cls) {
  const ul = h('ul', { class: 'voci' });
  const salva = () => modifica(c.k, [...ul.querySelectorAll('textarea')].map(e => e.value.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n'));
  const numera = () => [...ul.children].forEach((li, i) => { li.firstChild.setAttribute('aria-label', `Voce ${i + 1}`); li.lastChild.setAttribute('aria-label', `Elimina la voce ${i + 1}`); });
  const alta = e => { e.style.height = 'auto'; if (e.scrollHeight) e.style.height = e.scrollHeight + 2 + 'px'; };
  const voce = t => {
    const e = h('textarea', { rows: 1, oninput: () => { alta(e); salva(); }, onkeydown: k => { if (k.key === 'Enter' && !k.isComposing) { k.preventDefault(); if (e.value.trim()) nuova(li); } } }, t);
    const li = h('li', null, e, h('button', { type: 'button', class: 'testo', 'data-modifica': true, onclick: () => { li.remove(); numera(); salva(); $(id).focus(); } }, 'Elimina'));
    return li;
  };
  // Si aggiunge in fondo, oppure subito dopo la voce in cui si preme Invio. Una voce ancora vuota si riusa.
  const nuova = dopo => {
    const vuota = [...ul.querySelectorAll('textarea')].find(e => !e.value.trim());
    if (vuota) return vuota.focus();
    const li = voce('');
    if (dopo) dopo.after(li); else ul.append(li);
    numera(); alta(li.firstChild); li.firstChild.focus();
  };
  ul.append(...elencoRighe(aperta.d[c.k]).map(voce)); numera();
  // Alla prima comparsa e quando cambia la larghezza, per esempio ruotando il telefono.
  let largo = 0;
  new ResizeObserver(() => { if (ul.clientWidth !== largo) { largo = ul.clientWidth; ul.querySelectorAll('textarea').forEach(alta); } }).observe(ul);
  return h('div', { class: cls, role: 'group', 'aria-labelledby': id + '-eti' }, h('span', { class: 'eti', id: id + '-eti' }, c.l), ul,
    h('button', { type: 'button', id, 'data-modifica': true, onclick: () => nuova() }, '+ Aggiungi voce'));
}
// Le integrazioni partono da quello che manca: documenti segnati "No" e note rosse non a posto.
function proponiRichiesta() {
  const l = [...richieste(aperta.d), ...difformita(aperta.d).map(x => 'Non a posto: ' + x), ...(aperta.d.rosse || []).filter(n => n.e === 'ko').map(n => n.t + (n.n ? ': ' + n.n : ''))];
  if (!aperta.d.n_chieste && l.length) modifica('n_chieste', l.join('\n'));
}
// Note rosse: si scrivono nel passo 1 e si spuntano sul posto nel passo 2.
function rosse(sulPosto) {
  const box = h('div', { class: 'rosse' }), l = aperta.d.rosse || [];
  const cambia = nuove => { modifica('rosse', nuove); box.replaceWith(rosse(sulPosto)); };
  const riscrivi = (i, d) => aperta.d.rosse.map((n, k) => k === i ? { ...n, ...d } : n);
  const nuova = h('input', { id: 'nuova-rossa', maxlength: 500, autocomplete: 'off', placeholder: 'Cosa va controllato sul posto', onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); aggiungi(); } } });
  const aggiungi = () => { const t = nuova.value.trim(); if (t) { cambia([...(aperta.d.rosse || []), { t, e: '', n: '' }]); $('nuova-rossa').focus(); } else nuova.focus(); };
  box.append(l.length ? h('ul', null, l.map((n, i) => h('li', { class: n.e || null }, h('span', null, n.t),
    sulPosto ? [h('div', { class: 'scelte', role: 'group', 'aria-label': n.t }, [['ok', 'A posto'], ['ko', 'Non a posto']].map(([v, t]) =>
      h('button', { type: 'button', 'data-v': v, 'aria-pressed': String(n.e === v), onclick: () => cambia(riscrivi(i, { e: n.e === v ? '' : v })) }, t))),
      h('input', { value: n.n, maxlength: 500, placeholder: 'Commento', 'aria-label': 'Commento: ' + n.t, oninput: e => modifica('rosse', riscrivi(i, { n: e.target.value.trim() })) })]
      : [n.e && h('span', { class: 'muto' }, esitoNota(n)), h('button', { type: 'button', class: 'testo', 'data-modifica': true, 'aria-label': 'Togli: ' + n.t, onclick: () => cambia(aperta.d.rosse.filter((_, k) => k !== i)) }, 'Togli')])))
    : h('p', { class: 'muto' }, sulPosto ? 'Nessuna nota rossa.' : 'Scrivi qui i dubbi emersi dai documenti: li ritrovi nella visita, da spuntare uno per uno.'),
    h('div', { class: 'conbott', 'data-modifica': true }, h('label', { for: 'nuova-rossa', class: 'nascosta' }, 'Nuova nota rossa'), nuova, bott('Aggiungi', aggiungi)));
  return box;
}
// Termine delle integrazioni, notifica ed email di preavviso.
function riquadroScadenza() {
  const d = aperta.d, s = scadenza(d), it = v => testo({ t: 'date' }, v), tecnico = d.n_tecnico !== 'no';
  const invii = s && AVVISI_EMAIL && s.avviso >= oggi();
  const manca = s && Math.round((Date.parse(s.limite) - Date.parse(oggi())) / 864e5);
  return h('div', { id: 'scadenza' },
    !s ? h('p', { class: 'muto' }, d.n_dal ? 'Nessun termine in corso.' : `I ${LIMITE} giorni partono dalla data della richiesta. Premi “Prepara la mail” oppure scrivi la data.`)
      : h('p', null, h('b', { class: manca < 0 ? 'manca' : null }, manca < 0 ? `Termine scaduto il ${it(s.limite)}` : `Termine: ${it(s.limite)}, ${manca === 0 ? 'è oggi' : manca === 1 ? 'manca 1 giorno' : `mancano ${manca} giorni`}`), h('br'),
        `La notifica nell’app è prevista per il ${it(s.avviso)}, al ${PREAVVISO}° giorno.`),
    invii && conto && h('p', null, `Lo stesso giorno parte un’email a te, ${conto.email}`, d.n_arrivate ? '.' : !d.tec_mail ? '. Al tecnico no: manca la sua email in “Soggetti”.' : tecnico ? `, e al tecnico delegato, ${d.tec_mail}.` : '. Al tecnico non arriva.'),
    invii && d.tec_mail && !d.n_arrivate && h('label', { class: 'spunta' }, h('input', { type: 'checkbox', checked: tecnico, id: 'avvisa-tecnico', onchange: e => { modifica('n_tecnico', e.target.checked ? 'si' : 'no'); $('scadenza').replaceWith(riquadroScadenza()); $('avvisa-tecnico').focus(); } }), 'Avvisa anche il tecnico delegato'),
    h('div', { class: 'azioni', 'data-modifica': true }, !cornice && bott('Prepara la mail', mail)));
}
function suggerimento() { const s = $('sugg'); if (s) s.hidden = aperta.d.s_copritorrino !== 'Metallo'; }
// Elenco che si apre sotto un campo mentre si scrive. `cerca` dà le voci: { testo, sotto, fai }.
function suggerisci(el, eti, cerca) {
  const lista = h('ul', { class: 'tendina', id: el.id + '-lista', role: 'listbox', 'aria-label': eti, hidden: true });
  let voci = [], qui = -1;
  const chiudi = () => { lista.hidden = true; qui = -1; el.setAttribute('aria-expanded', 'false'); el.removeAttribute('aria-activedescendant'); };
  const scegli = v => { chiudi(); v.fai(); };
  const mostra = async () => {
    const nuove = await cerca(el.value.trim());
    if (!nuove || document.activeElement !== el) return;
    voci = nuove; qui = -1;
    lista.replaceChildren(...voci.map((v, i) => h('li', { role: 'option', id: `${lista.id}-${i}`, 'aria-selected': 'false', class: v.classe, onclick: () => scegli(v) }, v.testo, v.sotto && h('small', null, v.sotto))));
    if (!voci.length) return chiudi();
    lista.hidden = false; lista.scrollTop = 0; el.setAttribute('aria-expanded', 'true');
  };
  const vai = n => {
    lista.children[qui]?.setAttribute('aria-selected', 'false');
    qui = (n + voci.length) % voci.length;
    lista.children[qui].setAttribute('aria-selected', 'true');
    lista.children[qui].scrollIntoView({ block: 'nearest' });
    el.setAttribute('aria-activedescendant', lista.children[qui].id);
  };
  for (const [k, v] of Object.entries({ role: 'combobox', 'aria-expanded': 'false', 'aria-autocomplete': 'list', 'aria-controls': lista.id })) el.setAttribute(k, v);
  lista.addEventListener('mousedown', e => e.preventDefault()); // il campo resta attivo mentre si sceglie
  el.addEventListener('focus', () => {
    el.select(); mostra();
    // Sul telefono porta il campo in alto, così la tastiera non copre l'elenco.
    if (innerWidth < 760) setTimeout(() => document.activeElement === el && el.parentNode.scrollIntoView({ block: 'start', behavior: 'smooth' }), 300);
  });
  el.addEventListener('input', mostra);
  el.addEventListener('keydown', e => {
    if (e.key === 'Escape') return chiudi();
    if (lista.hidden) { if (e.key === 'ArrowDown') mostra(); return; }
    if (e.key === 'ArrowDown') vai(qui + 1); else if (e.key === 'ArrowUp') vai(qui < 0 ? -1 : qui - 1);
    else if (e.key === 'Enter' && qui >= 0) scegli(voci[qui]); else return;
    e.preventDefault();
  });
  return { lista, chiudi };
}
// I comuni: prima quelli del Comando scelto nel profilo.
function sceltaComune(el) {
  const nota = h('p', { class: 'muto', hidden: true }, 'Questo nome non è nell’elenco dei comuni: controllalo.');
  let dati = null;
  const metti = c => { el.value = c.voce; modifica('comune', c.voce); nota.hidden = true; };
  const { lista, chiudi } = suggerisci(el, 'Comuni', async testo => {
    dati ??= await import('./comuni.js').catch(() => null);
    if (!dati) return null;
    const q = norm(testo), mie = dati.provinceDi(st.profilo().comando), mia = c => mie.includes(c.sigla);
    const inizia = c => norm(c.voce).startsWith(q), ordina = l => [...l.filter(mia), ...l.filter(c => !mia(c))];
    return (!q ? dati.COMUNI.filter(mia) : [...ordina(dati.COMUNI.filter(inizia)), ...ordina(dati.COMUNI.filter(c => !inizia(c) && norm(c.voce).includes(q)))].slice(0, 50))
      .map(c => ({ testo: c.voce, fai: () => metti(c) }));
  });
  el.addEventListener('blur', () => {
    chiudi();
    const q = norm(el.value.trim());
    if (!q || !dati) { nota.hidden = true; return; }
    const uguali = dati.COMUNI.filter(c => norm(c.voce) === q || norm(c.nome) === q), mie = dati.provinceDi(st.profilo().comando);
    const c = uguali.length > 1 ? uguali.find(x => mie.includes(x.sigla)) : uguali[0];
    if (c && el.value !== c.voce) metti(c);
    nota.hidden = uguali.length > 0;
  });
  return h('div', { class: 'contendina' }, el, lista, nota);
}
const leggiPunto = v => {
  const m = /^\s*(-?\d{1,2}[.,]\d+)\s*[,;\s]\s*(-?\d{1,3}[.,]\d+)\s*$/.exec(v || '');
  return m && [m[1], m[2]].map(x => Number(x.replace(',', '.')));
};
async function scegliPunto(el) {
  const p = aperta, vicina = p.d.comune && st.vive().find(x => x.id !== p.id && x.d.comune === p.d.comune && leggiPunto(x.d.coordinate));
  let m;
  try { m = await import('./mappa.js'); } catch { return avviso('La mappa non è disponibile. Controlla la connessione.'); }
  const punto = await m.scegli({ dialogo: $('dialogo'), h, bott, avviso, titolo: luogo(p) || 'Punto dell’impianto',
    punto: leggiPunto(el.value), vicino: vicina && leggiPunto(vicina.d.coordinate) }).catch(e => avviso(e.message));
  if (!punto || aperta !== p || !el.isConnected) return;
  el.value = punto.map(x => x.toFixed(5)).join(', ');
  modifica('coordinate', el.value);
  avviso('Punto inserito.');
  indirizzoDaPunto();
}
// Compila l'indirizzo dal punto. Quello scritto a mano non si tocca: se è diverso, si propone.
const INDIRIZZO = ['comune', 'contrada', 'via', 'civico'], automatico = new Map();
async function indirizzoDaPunto() {
  const { id } = aperta, scritto = aperta.d.coordinate, punto = leggiPunto(scritto);
  const nota = (...x) => $('da-punto')?.replaceChildren(...x);
  if (!punto || cornice) return nota();
  const ancora = () => aperta?.id === id && aperta.d.coordinate === scritto && !aperta.d.conclusa;
  nota('Cerco l’indirizzo…');
  let t;
  try { t = await (await import('./indirizzo.js')).trova(punto); } catch {
    if (ancora()) nota('Indirizzo non trovato: controlla la connessione. ', h('button', { type: 'button', class: 'testo', onclick: indirizzoDaPunto }, 'Riprova'));
    return;
  }
  if (!ancora()) return;
  if (!t) return nota('In questo punto non risulta un indirizzo: scrivilo tu.');
  const uguale = (a, b) => norm(a || '') === norm(b || '');
  const usa = () => {
    const d = aperta.d, stessaVia = !d.via || !t.via || uguale(d.via, t.via), stesso = !d.comune || !t.comune || uguale(d.comune, t.comune), auto = automatico.get(id);
    for (const k of INDIRIZZO) {
      // Quello che la mappa non sa e che è stato scritto a mano resta, se il posto è lo stesso.
      if (!t[k] && d[k] && d[k] !== auto?.[k] && stesso && (k !== 'civico' || stessaVia)) continue;
      if (k === 'contrada' && d[k] && d[k] !== auto?.[k] && stesso) continue;
      if ((d[k] || '') !== t[k]) modifica(k, t[k]);
      if ($('c-' + k)) $('c-' + k).value = t[k];
    }
    automatico.set(id, t);
    nota(t.via && t.civico ? 'Indirizzo preso dal punto. Controlla via e civico, puoi correggerli.' : t.via ? 'Indirizzo preso dal punto. Il civico non risulta: scrivilo tu.' : 'Comune preso dal punto. La via non risulta: scrivila tu.',
      ' Dati ', h('a', { href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener' }, '© OpenStreetMap'));
  };
  const d = aperta.d, auto = automatico.get(id);
  const diverso = ['comune', 'via', 'civico'].some(k => d[k] && t[k] && !uguale(d[k], t[k]) && d[k] !== auto?.[k]);
  if (!diverso) return usa();
  nota('Dal punto risulta: ', h('b', null, luogo({ d: t })), '. ', h('button', { type: 'button', class: 'testo', onclick: () => { if (!ancora()) return; usa(); $('da-punto')?.focus({ preventScroll: true }); } }, 'Usa questo indirizzo'),
    ' Dati ', h('a', { href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener' }, '© OpenStreetMap'));
}
// Tiene la lettura migliore: la prima del telefono è spesso imprecisa.
function gps() {
  return new Promise((ok, ko) => {
    if (!navigator.geolocation) return ko(new Error('Questo dispositivo non fornisce la posizione.'));
    let meglio = null, fatto = false;
    const chiudi = () => {
      if (fatto) return;
      fatto = true; clearTimeout(fine); navigator.geolocation.clearWatch(id);
      meglio ? ok(meglio) : ko(new Error('Posizione non disponibile. Controlla il permesso e che il GPS sia acceso.'));
    };
    const fine = setTimeout(chiudi, 20000);
    const id = navigator.geolocation.watchPosition(({ coords: c }) => {
      if (!meglio || c.accuracy < meglio.accuracy) meglio = c;
      if (c.accuracy <= 15) setTimeout(chiudi);
    }, e => { if (e.code === 1 || !meglio) setTimeout(chiudi); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  });
}
const distanza = m => m < 1000 ? Math.round(m) + ' m' : (m / 1000).toLocaleString('it-IT', { maximumFractionDigits: 1 }) + ' km';
// Confronta la posizione rilevata sul posto con il punto della pratica. Oltre la precisione del GPS si lasciano 30 m.
function confronto(d) {
  const qui = leggiPunto(d.s_pos), punto = leggiPunto(d.coordinate);
  if (!qui || !punto) return null;
  const m = metri(qui, punto);
  return { m, vicino: m <= 30 + (Number(d.s_pos_prec) || 0) };
}
function convalida() {
  const d = aperta.d, box = h('div', { class: 'convalida' }), c = confronto(d);
  const rifai = () => { if (box.isConnected) box.replaceWith(convalida()); };
  const leggi = bott(d.s_pos ? 'Convalida di nuovo' : 'Convalida la posizione', async () => {
    const p = aperta;
    leggi.disabled = true; leggi.textContent = 'Cerco la posizione…';
    try {
      const g = await gps();
      if (aperta !== p || !box.isConnected) return;
      if (g.accuracy > 100) throw new Error(`Posizione troppo imprecisa, circa ${distanza(g.accuracy)}. Riprova all’aperto dal telefono, con la posizione precisa attiva.`);
      const punto = g.latitude.toFixed(5) + ', ' + g.longitude.toFixed(5);
      modifica('s_pos', punto); modifica('s_pos_prec', String(Math.round(g.accuracy))); modifica('s_pos_quando', adesso());
      if (!leggiPunto(p.d.coordinate)) modifica('coordinate', punto);
      avviso('Posizione del bombolone convalidata.');
    } catch (e) { avviso(e.message); }
    rifai();
  }, d.s_pos ? null : 'primo');
  box.append(...(d.s_pos ? [h('p', null, h('span', { class: 'a-posto' }, 'Convalidata il ' + d.s_pos_quando), h('br'), `${d.s_pos}, precisione circa ${d.s_pos_prec} m`),
    c && h('p', { class: c.vicino ? null : 'manca' }, c.vicino ? `Corrisponde al punto della pratica (distanza ${distanza(c.m)}).` : `Il punto della pratica è a ${distanza(c.m)} da qui: controlla quale dei due è giusto.`)].filter(Boolean)
    : [h('p', null, 'Quando sei accanto al bombolone, conferma la posizione con il GPS del telefono. Si salvano anche data e ora.')]),
    h('div', { class: 'azioni' }, !cornice && leggi, c && !c.vicino && bott('Usa questa posizione nella pratica', () => { modifica('coordinate', d.s_pos); avviso('Punto della pratica aggiornato.'); rifai(); }),
      d.s_pos && bott('Togli la convalida', () => { for (const k of ['s_pos', 's_pos_quando', 's_pos_prec']) modifica(k, ''); rifai(); }, 'via')));
  return box;
}
function posizione(el) {
  if (!navigator.geolocation) return avviso('Questo dispositivo non fornisce la posizione.');
  avviso('Cerco la posizione…');
  const p = aperta;
  navigator.geolocation.getCurrentPosition(({ coords: c }) => {
    if (aperta !== p || !el.isConnected) return;
    el.value = c.latitude.toFixed(5) + ', ' + c.longitude.toFixed(5);
    modifica('coordinate', el.value);
    avviso(`Posizione inserita, precisione circa ${Math.round(c.accuracy)} m.`);
    if (c.accuracy <= 100) indirizzoDaPunto(); else $('da-punto')?.replaceChildren();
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
  $('scadenza')?.contains(document.activeElement) || $('scadenza')?.replaceWith(riquadroScadenza());
  $('riassunto').replaceChildren(lampada(aperta.d), h('span', { class: 'muto' }, luogo(aperta) || 'Indirizzo da indicare'), h('span', null, documenti(aperta)), h('span', { class: 'muto' }, 'ID ' + codice(aperta.id)), h('span', { class: 'muto stato' }, statoTesto()));
  $('programma')?.replaceWith(rigaProgramma());
  for (const e of document.querySelectorAll('#sezione .contatti')) e.replaceWith(contatti(aperta.d, e.dataset.chi, SOGGETTI.find(x => x[0] === e.dataset.chi)[1]));
  for (const e of document.querySelectorAll('[data-chi-e]')) e.textContent = chiSoggetto(e.dataset.chiE);
  $('limiti')?.replaceWith(limiti());
  const b = $('chiedere');
  if (!b) return;
  const l = richieste(aperta.d);
  b.hidden = !l.length;
  const d = aperta.d;
  b.replaceChildren(h('h3', null, 'Da chiedere al tecnico'), h('ul', null, l.map(t => h('li', null, t))), ...(inRevisione(d) ? [bott('Vai alle integrazioni', () => { proponiRichiesta(); apriSezione('integrazioni'); scrollTo(0, 0); })]
    : d.v_esito ? [] : [h('p', { class: 'muto' }, 'Si chiedono nel passo 3, scegliendo “In revisione”.')]));
}
function mail() {
  const p = aperta, a = p.d.tec_mail || '';
  proponiRichiesta();
  if (!p.d.n_chieste) return avviso('Scrivi prima cosa si chiede.');
  if (!p.d.n_dal) modifica('n_dal', oggi());
  apriSezione('integrazioni');
  const s = scadenza(p.d);
  const corpo = ['Buongiorno,', '', `per la pratica di prevenzione incendi${p.d.numero ? ' n. ' + p.d.numero : ''}${nome(p) ? ', ditta ' + nome(p) : ''}${luogo(p) ? ', ' + luogo(p) : ''}, chiedo a integrazione:`,
    '', ...p.d.n_chieste.split('\n').filter(t => t.trim()).map(t => '- ' + t.trim()), '', ...(s ? [`Il termine è di ${LIMITE} giorni, fino al ${testo({ t: 'date' }, s.limite)}.`, ''] : []), 'Cordiali saluti'].join('\r\n');
  h('a', { href: `mailto:${encodeURIComponent(a)}?subject=${encodeURIComponent('Integrazione pratica' + (p.d.numero ? ' n. ' + p.d.numero : ' prevenzione incendi'))}&body=${encodeURIComponent(corpo)}` }).click();
  if (!a) avviso('Manca la mail del tecnico delegato: aggiungi tu il destinatario.');
}
// I passi in alto, con la spunta su quelli completati. Senza revisione sono tre.
function segnaPassi() {
  const d = aperta.d, mie = sezioniDi(d), qui = mie.find(s => s.id === sezione).passo;
  const fatti = [!aperti(aperta).length, !!d.v_esito, inRevisione(d) ? !!d.v_esito : !!d.conclusa, !!(d.n_arrivate || d.n_esito), !!d.conclusa];
  $('passi').replaceChildren(...PASSI.map((t, i) => [t, i]).filter(([, i]) => mie.some(s => s.passo === i + 1)).map(([t, i], n) => h('a', { href: '#', class: fatti[i] ? 'fatto' : null, 'aria-current': qui === i + 1 && 'step', 'aria-label': `Passo ${n + 1}, ${t}${fatti[i] ? ', completato' : ''}`,
    onclick: e => { e.preventDefault(); apriSezione(mie.find(s => s.passo === i + 1).id); scrollTo(0, 0); } }, h('b', null, fatti[i] ? '✓' : String(n + 1)), h('span', null, t))));
}
const SU = { bozza: () => h('p', { class: 'sugg bozza' }, 'Bozza ricavata dal DM 8 novembre 2019, da far verificare a chi segue le centrali termiche prima di usarla.'),
  verificare: () => { const l = documentiDi(aperta.d).filter(c => aperta.d[c.k] !== 'si'); return l.length ? h('div', { class: 'righe' }, l.map(campo)) : h('p', { class: 'muto' }, 'Tutti i documenti risultano presenti.'); },
  regola: limiti, rosse: () => rosse(false), verifica: () => rosse(true), convalida, scadenza: riquadroScadenza, firma: conclusione, verbale };
// Ogni soggetto si apre e si chiude da solo. Da chiuso mostra chi è stato scelto; quelli aperti restano aperti finché si lavora sulla stessa pratica.
const espansi = { pratica: '', chi: new Set() };
function chiSoggetto(p) {
  const v = x => aperta.d[p + '_' + x], n = [v('cognome'), v('nome')].filter(Boolean).join(' ');
  return n ? [n, v('rif')].filter(Boolean).join(' · ') : ['tel', 'mail', 'ci', 'rif'].some(v) ? 'Manca il nome' : 'Da compilare';
}
function riquadroSoggetto(g) {
  const p = g.campi[0].k.split('_')[0];
  if (espansi.pratica !== aperta.id) { espansi.pratica = aperta.id; espansi.chi.clear(); }
  return h('fieldset', { class: 'soggetto', 'aria-label': g.titolo },
    h('details', { open: espansi.chi.has(p), ontoggle: e => espansi.chi[e.target.open ? 'add' : 'delete'](p) },
      h('summary', null, h('b', null, g.titolo), h('span', { class: 'chi-e muto', 'data-chi-e': p }, chiSoggetto(p))),
      sceltaContatto(p, g.titolo), h('div', { class: 'griglia sog' }, g.campi.map(campo))),
    contatti(aperta.d, p, g.titolo));
}
function apriSezione(id) {
  const tutte = sezioniDi(aperta.d);
  if (!tutte.some(s => s.id === id)) id = tutte.find(s => s.passo > 1).id; // sezione che non serve più
  sezione = id;
  const i = tutte.findIndex(s => s.id === id), s = tutte[i];
  segnaPassi();
  const mie = tutte.filter(x => x.passo === s.passo);
  $('schede').hidden = mie.length < 2;
  $('schede').replaceChildren(...mie.map(x => h('a', { href: '#', 'data-s': x.id, onclick: e => { e.preventDefault(); apriSezione(x.id); scrollTo(0, 0); } }, x.scheda || x.titolo)));
  for (const b of $('schede').children) {
    b.dataset.s === id ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current');
    if (b.dataset.s === id) $('schede').scrollTo({ left: b.offsetLeft - 60 });
  }
  const vai = (t, d) => tutte[i + d] && bott(t + (tutte[i + d].scheda || tutte[i + d].titolo), () => { apriSezione(tutte[i + d].id); scrollTo(0, 0); }, d > 0 ? 'primo' : null);
  $('sezione').replaceChildren(h('div', { class: 'sezione' }, h('h2', null, s.scheda || s.titolo), id === 'impegni' && [rigaProgramma(), h('h3', null, 'Impegni della pratica'), h('div', { id: 'impegni' })], id === 'documenti' && h('div', { id: 'chiedere', class: 'evid' }), s.gruppi.map(g => id === 'soggetti' ? riquadroSoggetto(g) : h('fieldset', { class: g.evid ? 'evid' : g.su && 'su-' + g.su },
    g.titolo && h('legend', null, g.titolo), g.su ? SU[g.su]() : h('div', { class: g.righe ? 'righe' : 'griglia' }, g.campi.map(campo))))),
    h('div', { class: 'passi' }, vai('Indietro: ', -1) || h('a', { class: 'bott', href: aperta.d.conclusa ? '#archivio' : '#elenco' }, 'Torna alle pratiche'), vai('Avanti: ', 1) || h('a', { class: 'bott', href: aperta.d.conclusa ? '#archivio' : '#elenco' }, 'Torna alle pratiche')));
  suggerimento(); riassunto();
  if (id === 'impegni') impegniPratica();
  if (bloccata(aperta.d) || (aperta.condivisa && !['revisione', 'conclusione'].includes(id))) blinda();
  if (aperta.condivisa && !bloccata(aperta.d) && $('c-n_arrivate')) $('c-n_arrivate').disabled = false;
  if (id === 'revisione' && !aperta.condivisa && !aperta.d.conclusa) colleghi();
}
// Firmata o in archivio, la pratica si legge soltanto.
const bloccata = d => !!(d.conclusa || d.f_firma);
function blinda() {
  for (const e of $('sezione').querySelectorAll('input,textarea,.scelte button')) e.disabled = true;
  for (const e of $('sezione').querySelectorAll('.convalida .azioni,[data-modifica]')) e.remove();
  for (const e of $('sezione').querySelectorAll('.conbott button')) if (!['Apri in Google Maps'].includes(e.textContent)) e.remove();
}
const impegniAperti = p => st.impegni().filter(i => i.d.pratica === p.id && !i.d.fatto);
// Cosa resta in sospeso, per il passaggio finale e per il PDF.
const senzaCommento = d => (d.v_esito === 'Non idoneo' && !d.v_commento) || (d.v_esito !== 'Non idoneo' && d.n_esito === 'Non idoneo' && !d.n_commento);
function sospesi(p) {
  const d = p.d, n = impegniAperti(p).length, c = confronto(d), s = semaforo(d), t = scadenza(d);
  return [!s.finale && (s.nome === 'Aperta' ? 'Esito della visita da indicare' : 'Esito finale della revisione da indicare'), senzaCommento(d) && 'Commento sull’esito non idoneo da scrivere',
    t && 'Integrazioni attese entro il ' + testo({ t: 'date' }, t.limite), s.nome === 'Integrazioni' && !d.n_dal && 'Data della richiesta di integrazioni da indicare',
    ...(d.rosse || []).filter(x => !x.e).map(x => 'Nota rossa da controllare: ' + x.t), ...mancanti(p).map(x => 'Da chiedere: ' + x), ...aperti(p).map(x => 'Da controllare: ' + x.l),
    ...difformita(d).map(x => 'Non a posto: ' + x), impiantoDi(d) === GPL && !d.s_pos && 'Posizione del bombolone da convalidare sul posto', c && !c.vicino && `Posizione rilevata sul posto a ${distanza(c.m)} dal punto della pratica`,
    n > 0 && (n === 1 ? '1 impegno ancora da chiudere' : n + ' impegni ancora da chiudere')].filter(Boolean);
}
const adesso = () => { const o = new Date(); return `${testo({ t: 'date' }, oggi())}, ore ${String(o.getHours()).padStart(2, '0')}:${String(o.getMinutes()).padStart(2, '0')}`; };
function disegnoFirma(d) {
  const NS = 'http://www.w3.org/2000/svg', e = document.createElementNS(NS, 'svg'), t = document.createElementNS(NS, 'path');
  e.setAttribute('viewBox', '0 0 600 200'); e.setAttribute('role', 'img'); e.setAttribute('aria-label', 'Firma'); e.setAttribute('class', 'firma');
  t.setAttribute('d', d); e.append(t);
  return e;
}
// Il riquadro dove si firma. I tratti restano in uno spazio di 600 per 200, uguale su ogni schermo.
function lavagna() {
  const e = disegnoFirma('');
  let d = '', ultimo = null;
  e.setAttribute('aria-label', 'Riquadro per firmare con il dito o il mouse');
  const punto = v => { const q = e.getBoundingClientRect(), n = (x, m) => Math.max(0, Math.min(m, Math.round(x))); return [n((v.clientX - q.left) / q.width * 600, 600), n((v.clientY - q.top) / q.height * 200, 200)]; };
  const segna = (c, p) => { if (d.length > 11980) return; d += c + p.join(' '); ultimo = p; e.firstChild.setAttribute('d', d); };
  e.addEventListener('pointerdown', v => { v.preventDefault(); e.setPointerCapture(v.pointerId); const p = punto(v); segna('M', p); segna('L', [Math.min(600, p[0] + 1), p[1]]); });
  e.addEventListener('pointermove', v => { if (!ultimo) return; const p = punto(v); if (Math.hypot(p[0] - ultimo[0], p[1] - ultimo[1]) >= 3) segna('L', p); });
  for (const x of ['pointerup', 'pointercancel']) e.addEventListener(x, () => { ultimo = null; });
  return { e, leggi: () => d, pulisci: () => { d = ''; ultimo = null; e.firstChild.setAttribute('d', ''); } };
}
// Nel passo 5: chi ha la pratica sceglie i colleghi che possono fare la revisione. Il permesso lo controlla lo script del foglio.
async function colleghi() {
  if (cornice || !fg.collegato()) return;
  const p = aperta, box = h('div', { class: 'colleghi' }), errore = h('p', { class: 'manca', role: 'alert' });
  $('sezione').querySelector('.sezione').append(h('h3', null, 'Revisione con un collega'),
    h('p', { class: 'muto' }, 'Chi scegli vede questa pratica nel suo elenco e la apre anche dal QR. Può compilare e firmare solo la revisione. Le tue persone e i documenti allegati restano privati.'), box, errore);
  const chiama = async cosa => {
    errore.textContent = '';
    for (const e of box.querySelectorAll('button,select')) e.disabled = true;
    try {
      await salvaOra();
      if (!st.pratiche.has(p.id) || st.pratiche.get(p.id).sinc !== st.pratiche.get(p.id).agg || !fg.funzioni.length) await sincronizza(true);
      if (!fg.funzioni.includes('colleghi')) throw new Error(fg.funzioni.length ? 'La condivisione non è ancora attiva sul foglio Google.' : 'Serve la connessione per scegliere un collega.');
      mostra((await fg.domanda({ colleghi: { pratica: p.id, ...cosa } })).colleghi);
      if (cosa) avviso(cosa.metti ? 'Pratica condivisa.' : 'Condivisione tolta.');
    } catch (x) { errore.textContent = x.message; for (const e of box.querySelectorAll('button,select')) e.disabled = false; if (!box.children.length) box.append(bott('Riprova', () => chiama())); }
  };
  const mostra = l => {
    const si = l.filter(c => c.scelto), no = l.filter(c => !c.scelto).sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
    const menu = h('select', { id: 'collega' }, h('option', { value: '' }, 'Scegli un collega'), no.map(c => h('option', { value: c.id }, c.nome)));
    box.replaceChildren(...[si.length > 0 && h('ul', null, si.map(c => h('li', null, h('span', null, c.nome), bott('Togli', () => chiama({ togli: c.id }))))),
      no.length ? h('div', null, h('label', { for: 'collega' }, 'Condividi con'), h('div', { class: 'conbott' }, menu, bott('Condividi', () => menu.value ? chiama({ metti: menu.value }) : menu.focus())))
        : !si.length && h('p', null, 'Non ci sono ancora colleghi da scegliere: compaiono quando sono abilitati e hanno scritto cognome e nome nel profilo.')].filter(Boolean));
  };
  await chiama();
}
// Ultimo passo: cosa resta, firma, documento e proposta di archiviare.
function conclusione() {
  const d = aperta.d, s = semaforo(d), l = sospesi(aperta), pronta = s.finale && !senzaCommento(d);
  const pdf = !cornice && bott(d.f_firma ? 'Crea il documento conclusivo' : 'Crea un riepilogo provvisorio', creaPdf, d.f_firma ? 'primo' : null);
  const archivia = !d.conclusa && !aperta.condivisa && bott('Archivia la pratica', concludi);
  const lista = l.length > 0 && [h('p', null, 'Resta in sospeso:'), h('ul', { class: 'daFare' }, l.map(t => h('li', null, t)))];
  if (d.f_firma) return h('div', null, ...firmato(d, 'f'), lista, h('div', { class: 'azioni' }, pdf, archivia));
  if (d.conclusa || !pronta) return h('div', null, !d.conclusa && h('p', null, senzaCommento(d) ? 'Prima di firmare scrivi il commento sull’esito non idoneo.' : 'Il documento conclusivo si firma quando c’è l’esito finale, idoneo o non idoneo.'),
    lista, h('div', { class: 'azioni' }, pdf, archivia));
  return h('div', null, lista, ...firmabile('f', 'Firma il documento', dati => {
    for (const [k, v] of Object.entries(dati)) if (k !== 'mail') modifica('f_' + k, v);
    disegnaScheda();
    avviso('Documento firmato.');
  }), h('p', { class: 'muto' }, 'È una firma grafica, non una firma digitale. Dopo la firma la pratica non si modifica più, a meno di togliere la firma.'), h('div', { class: 'azioni' }, pdf, archivia));
}
const mioNome = () => { const p = st.profilo(); return [p.nome, p.cognome].filter(Boolean).join(' '); };
// La firma si mette dopo la visita: il luogo è il comune in cui si trova l'impianto. Vale il punto convalidato sul posto, poi quello
// della pratica; senza punto resta il comune della pratica. Non tocca quello che si scrive a mano.
async function luogoImpianto(el, nota) {
  const d = aperta.d, qui = impiantoDi(d) === GPL && leggiPunto(d.s_pos), punto = qui || leggiPunto(d.coordinate);
  let scritto = false;
  el.addEventListener('input', () => { scritto = true; nota.textContent = ''; });
  if (!punto || cornice) return;
  let t;
  try { t = await (await import('./indirizzo.js')).trova(punto); } catch { /* senza rete vale il comune della pratica */ }
  if (!t?.comune || scritto || !el.isConnected) return;
  el.value = t.comune;
  nota.replaceChildren(qui ? 'Luogo preso dalla posizione convalidata del bombolone, puoi correggerlo. Dati ' : 'Luogo preso dal punto della pratica, puoi correggerlo. Dati ', h('a', { href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener' }, '© OpenStreetMap'));
}
// Riquadro della firma: passa nome, ruolo, luogo, data e tratti a chi lo usa.
function firmabile(k, pulsante, fatto) {
  const d = aperta.d, gia = d[k + '_luogo'], mio = d[k + '_nome'] || mioNome();
  const casella = (id, eti, v) => h('div', { class: 'campo w2' }, h('label', { for: id }, eti), h('input', { id, value: v, maxlength: 200, autocomplete: 'off' }));
  const tela = lavagna(), errore = h('p', { class: 'manca', role: 'alert' });
  const nota = h('p', { class: 'muto', role: 'status' }), dove = casella('f-luogo', 'Luogo', gia || d.comune || '');
  if (!gia) luogoImpianto(dove.lastChild, nota);
  const firmaOra = () => {
    const chi = $('f-nome').value.trim(), dove = $('f-luogo').value.trim();
    errore.textContent = !chi ? 'Scrivi nome e cognome.' : !dove ? 'Scrivi il luogo.' : tela.leggi().length < 40 ? 'Firma nel riquadro.' : '';
    if (errore.textContent) return;
    const { qualifica, comando, mail } = st.profilo();
    fatto({ nome: chi, luogo: dove, ruolo: [qualifica, comando && 'Comando di ' + comando].filter(Boolean).join(', '), quando: adesso(), firma: tela.leggi(), mail });
  };
  return [h('div', { class: 'griglia' }, casella('f-nome', 'Nome e cognome', mio), dove), nota,
    !mio && h('p', { class: 'muto' }, 'Scrivi cognome e nome in ', h('a', { href: '#area' }, 'Area personale'), ': la prossima volta li trovi già qui.'),
    h('p', { class: 'invito' }, 'Firma qui sotto con il dito o con il mouse. Data e ora si aggiungono da sole.'), h('div', { class: 'foglio' }, tela.e), errore,
    h('div', { class: 'azioni' }, bott(pulsante, firmaOra, 'primo'), bott('Cancella e rifai', tela.pulisci))];
}
const firmato = (d, k) => [h('div', { class: 'foglio' }, disegnoFirma(d[k + '_firma'])),
  h('p', null, h('b', null, d[k + '_nome']), d[k + '_ruolo'] && h('br'), d[k + '_ruolo'], d[k + '_mail'] && h('br'), d[k + '_mail'], h('br'), `${d[k + '_luogo']}, ${d[k + '_quando']}`)];

/* ---------- verbale di revisione ---------- */
// Si compila e si firma nel passo 3. La pratica resta aperta: si va avanti con integrazioni e revisione.
function verbale() {
  const d = aperta.d, nel = k => campo(CAMPI.find(c => c.k === k)), it = v => testo({ t: 'date' }, v);
  const scaricalo = !cornice && bott(d.r_firma ? 'Scarica il verbale' : 'Scarica la bozza', async e => {
    const b = e.currentTarget;
    b.disabled = true;
    try { scarica(nomeVerbale() + '.pdf', 'application/pdf', await pdfVerbale()); } catch (x) { console.warn(x); avviso('Il PDF non è stato creato. Controlla la connessione e riprova.'); }
    b.disabled = false;
  }, d.r_firma ? 'primo' : null);
  if (!d.r_firma) {
    if (bloccata(d) || aperta.condivisa) return h('p', null, 'Il verbale non è stato firmato.');
    // Oggi è solo proposto: la data si salva firmando o cambiandola, perché da lì partono il termine e gli avvisi.
    const dal = nel('n_dal'), giorno = dal.querySelector('input');
    giorno.value ||= oggi();
    return h('div', null, h('p', null, `Il verbale riporta i dati della pratica, le integrazioni richieste e il termine di ${LIMITE} giorni. Il termine parte dalla data “Chieste il”, che si salva quando firmi.`),
      h('div', { class: 'griglia' }, nel('n_chieste'), dal, nel('r_note')), ...firmabile('r', 'Firma il verbale', dati => {
        if (!aperta.d.n_chieste) { avviso('Scrivi prima cosa si chiede.'); return $('c-n_chieste').focus(); }
        if (!aperta.d.n_dal) modifica('n_dal', giorno.value || oggi());
        for (const [k, v] of Object.entries(dati)) modifica('r_' + k, v);
        modifica('r_chieste', aperta.d.n_chieste); modifica('r_dal', aperta.d.n_dal); modifica('r_inviato', '');
        apriSezione('verbale');
        avviso('Verbale firmato.');
      }), h('p', { class: 'muto' }, 'È una firma grafica, non una firma digitale. Non chiude la pratica: dopo si continua con integrazioni e revisione.'), h('div', { class: 'azioni' }, scaricalo));
  }
  const cambiato = d.r_chieste !== d.n_chieste || d.r_dal !== d.n_dal;
  return h('div', null, h('p', null, h('b', null, 'Integrazioni richieste')), h('ul', { class: 'daFare' }, elencoRighe(d.r_chieste).map(t => h('li', null, t))),
    h('p', null, `Chieste il ${it(d.r_dal)}, da presentare entro il ${it(piuGiorni(d.r_dal, LIMITE))}.`), d.r_note && h('p', null, d.r_note), ...firmato(d, 'r'),
    cambiato && h('p', { class: 'manca' }, 'Le integrazioni o la data sono cambiate dopo la firma. Se vuoi aggiornare il verbale, togli la firma e rifallo.'),
    h('div', { class: 'azioni' }, scaricalo, h('button', { type: 'button', 'data-modifica': true, onclick: () => { for (const k of ['r_firma', 'r_quando', 'r_ruolo', 'r_mail', 'r_chieste', 'r_dal', 'r_inviato']) modifica(k, ''); apriSezione('verbale'); } }, 'Togli la firma e correggi')),
    invioVerbale());
}
const elencoRighe = t => (t || '').split('\n').map(x => x.trim()).filter(Boolean);
// Il QR contiene solo il link con l'ID: per vedere la pratica serve entrare con l'account che la tiene.
const testaPdf = p => ({ testa: p.d.numero ? 'Pratica n. ' + p.d.numero : 'Pratica senza numero', titolo: nome(p) || 'Titolare da indicare', id: codice(p.id), link: location.href.split('#')[0] + '#p-' + codice(p.id).replace('-', '') });
const nomeVerbale = () => ['Verbale di revisione', aperta.d.numero, nome(aperta)].filter(Boolean).join(' ').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\w.-]+/g, ' ').trim();
async function pdfVerbale() {
  const { pdf } = await import('./riepilogo.js'), p = aperta, d = p.d, it = v => v && testo({ t: 'date' }, v), dal = d.r_firma ? d.r_dal : d.n_dal || oggi(), coppie = l => l.filter(x => x[1]);
  return pdf({ ...testaPdf(p), sotto: luogo(p), tipo: d.r_firma ? 'Verbale di revisione' : 'Bozza del verbale di revisione', stato: '', esito: { nome: 'In revisione', colore: 'giallo' }, data: it(oggi()), parti: [
    { titolo: 'Pratica', gruppi: [{ righe: coppie([['Pratica di prevenzione n°', d.numero], ['N° protocollo', d.protocollo], ['Del', it(d.data)], ['Impianto', impiantoDi(d)], ['Ditta / proprietario', nome(p)], ['Indirizzo', luogo(p)],
      ['Tecnico delegato', [d.tec_cognome, d.tec_nome].filter(Boolean).join(' ')], ['Data della visita', it(d.v_data)], ['Commento sulla visita', d.v_commento]]) }] },
    { titolo: 'Integrazioni richieste', gruppi: [{ righe: elencoRighe(d.r_firma ? d.r_chieste : d.n_chieste).map(t => [t]) }] },
    dal && { titolo: 'Termine', gruppi: [{ righe: [['Chieste il', it(dal)], ['Da presentare entro il', `${it(piuGiorni(dal, LIMITE))} (${LIMITE} giorni)`]] }] },
    d.r_note && { titolo: 'Osservazioni', gruppi: [{ righe: elencoRighe(d.r_note).map(t => [t]) }] }].filter(Boolean),
    firma: d.r_firma && { tratti: d.r_firma, nome: d.r_nome, ruolo: [d.r_ruolo, d.r_mail].filter(Boolean).join(', '), dove: `${d.r_luogo}, ${d.r_quando}` } });
}
// L'email parte solo premendo Invia, all'indirizzo scritto qui.
function invioVerbale() {
  const d = aperta.d;
  if (cornice || d.conclusa || aperta.condivisa || !fg.collegato()) return null;
  const a = h('input', { id: 'r-a', type: 'email', autocomplete: 'off', value: d.tec_mail || '', placeholder: 'nome@esempio.it' }), errore = h('p', { class: 'manca', role: 'alert' }), { qualifica, cognome, nome: n, mail } = st.profilo();
  const invia = h('button', { type: 'submit' }, 'Invia per email');
  const manda = async () => {
    const p = aperta, dove = a.value.trim();
    errore.textContent = '';
    if (!EMAIL.test(dove)) { errore.textContent = 'Scrivi l’email del destinatario.'; return a.focus(); }
    invia.disabled = true; invia.textContent = 'Invio…';
    try {
      const byte = await pdfVerbale(), file = nomeVerbale();
      await salvaOra(); await sincronizza(true);
      if (!fg.funzioni.includes('verbale')) throw new Error('L’invio non è ancora attivo sul foglio Google. Intanto scarica il verbale.');
      if (st.pratiche.get(p.id)?.sinc !== st.pratiche.get(p.id)?.agg) throw new Error('La pratica non è ancora sul foglio Google. Controlla la connessione e riprova.');
      await fg.domanda({ verbale: { pratica: p.id, a: dove, nome: file, pdf: base64(byte) } });
      if (aperta?.id === p.id) { modifica('r_inviato', `${dove}, il ${adesso()}`); if (sezione === 'verbale') apriSezione('verbale'); }
      avviso('Verbale inviato a ' + dove + '.');
    } catch (x) { errore.textContent = x.message; }
    invia.disabled = false; invia.textContent = 'Invia per email';
  };
  const chi = [qualifica, [cognome, n].filter(Boolean).join(' ') || d.r_nome].filter(Boolean).join(' ') + (mail ? ', ' + mail : '');
  return h('form', { novalidate: true, class: 'invio', onsubmit: e => { e.preventDefault(); manda(); } }, h('label', { for: 'r-a' }, 'Invia il verbale a'), h('div', { class: 'conbott' }, a, invia), errore,
    d.r_inviato && h('p', null, h('span', { class: 'a-posto' }, 'Inviato a ' + d.r_inviato)),
    h('p', { class: 'muto' }, `È una mail automatica: chi la riceve non può rispondere e trova scritto di contattare ${chi || 'il referente della pratica'}. `, (!cognome || !qualifica || !mail) && h('a', { href: '#area' }, 'Completa il profilo')));
}
const base64 = byte => { let s = ''; for (let i = 0; i < byte.length; i += 8192) s += String.fromCharCode(...byte.subarray(i, i + 8192)); return btoa(s); };
function togliFirma() {
  for (const k of ['f_firma', 'f_quando', 'f_ruolo']) modifica(k, '');
  disegnaScheda();
}
async function creaPdf(e) {
  const b = e.currentTarget, p = aperta, d = p.d, nota = b.textContent;
  let fatto = false;
  b.disabled = true; b.textContent = 'Preparo il PDF…';
  try {
    const { pdf } = await import('./riepilogo.js'), l = sospesi(p), c = confronto(d);
    const parti = sezioniDi(d).filter(s => s.id !== 'conclusione').map(s => ({ titolo: s.titolo, gruppi: s.gruppi.map(g => ({ titolo: g.titolo, righe: [
      ...g.campi.filter(c => d[c.k] != null && d[c.k] !== '' && !c.di && !['note', 'firma'].includes(c.t) && c.k !== 'n_tecnico').map(c => [c.l, testo(c, d[c.k]) + (c.doc && d[c.k + '_data'] ? ', del ' + testo({ t: 'date' }, d[c.k + '_data']) : '')]),
      ...g.campi.filter(x => x.di && d[x.k] && !d[x.di]).map(x => [x.eti, testo(x, d[x.k])]),
      ...g.campi.filter(x => x.t === 'note').flatMap(x => (d[x.k] || []).map(n => [n.t, esitoNota(n)])),
      ...(g.su === 'convalida' && c ? [['Distanza dal punto della pratica', distanza(c.m)]] : [])] })).filter(g => g.righe.length) })).filter(s => s.gruppi.length);
    const imp = st.impegni().filter(i => i.d.pratica === p.id);
    if (imp.length) parti.push({ titolo: 'Impegni', gruppi: [{ righe: imp.map(({ d: i }) => [testo({ t: 'date' }, i.data) + (oraOParte(i) && ', ' + oraOParte(i)), i.cosa + (i.fatto ? ' (fatto)' : '') + (i.note ? '. ' + i.note : '')]) }] });
    if (l.length) parti.push({ titolo: 'In sospeso', gruppi: [{ righe: l.map(t => [t]) }] });
    const s = semaforo(d), byte = await pdf({ ...testaPdf(p), sotto: luogo(p), parti, esito: s, tipo: d.f_firma ? 'Documento conclusivo' : 'Riepilogo provvisorio',
      stato: [s.nome === 'Integrazioni' && scadenza(d) ? 'Integrazioni attese entro il ' + testo({ t: 'date' }, scadenza(d).limite) : '', d.conclusa && 'Archiviata il ' + testo({ t: 'date' }, d.conclusa)].filter(Boolean).join('. '),
      firma: d.f_firma && { tratti: d.f_firma, nome: d.f_nome, ruolo: d.f_ruolo, dove: `${d.f_luogo}, ${d.f_quando}` }, data: testo({ t: 'date' }, oggi()) });
    const file = [d.f_firma ? 'Documento conclusivo pratica' : 'Riepilogo pratica', d.numero, nome(p)].filter(Boolean).join(' ').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\w.-]+/g, ' ').trim();
    scarica(file + '.pdf', 'application/pdf', byte); fatto = true;
  } catch (x) { console.warn(x); avviso('Il PDF non è stato creato. Controlla la connessione e riprova.'); }
  b.disabled = false; b.textContent = nota;
  if (fatto && d.f_firma && !d.conclusa && !p.condivisa && aperta === p && await chiedi('Archiviare la pratica?', 'Il documento conclusivo è pronto. In archivio la pratica resta consultabile e si può riaprire.', [['Archivia', 'si', 'primo']], 'Non ora')) archiviaOra();
}
async function cambiaConclusa(p, data) {
  const d = { ...p.d };
  if (data) d.conclusa = data; else delete d.conclusa;
  await st.scrivi(st.tocca({ ...p, d }));
  inviaTraPoco();
}
async function concludi() {
  const l = sospesi(aperta);
  if (!l.length || await chiedi('Archiviare lo stesso?', l.length === 1 ? 'Resta una cosa in sospeso. ' + l[0] + '.' : `Restano ${l.length} cose in sospeso. Le ritrovi nella pratica anche dopo.`, [['Archivia', 'si', 'primo']])) archiviaOra();
}
async function archiviaOra() {
  await salvaOra();
  const id = aperta.id;
  await cambiaConclusa(st.pratiche.get(id) || aperta, oggi());
  location.hash = 'archivio';
  avviso('Pratica conclusa e spostata in archivio.', ['Annulla', () => riapri(id)]);
}
async function riapri(id) {
  await cambiaConclusa(st.pratiche.get(id));
  disegna(); avviso('Pratica riaperta: è di nuovo tra quelle in corso.');
}
function disegnaScheda() {
  base = firma(aperta);
  const d = aperta.d;
  vista.replaceChildren(h('div', { class: 'scheda-testa' }, h('h1', { id: 'titolo' }), h('p', { id: 'riassunto', class: 'riassunto' })),
    h('div', { class: 'scheda-guida' }, h('div', { id: 'passi', class: 'percorso', role: 'group', 'aria-label': 'Passi della pratica' }), h('div', { class: 'schede', id: 'schede' })),
    h('div', { class: 'corpo' + (bloccata(d) ? ' archiviata' : '') },
      aperta.condivisa && h('div', { class: 'conclusa' }, h('p', null, 'La segue ', h('b', null, aperta.condivisa), '. Puoi compilare e firmare la revisione, il resto si legge soltanto.')),
      d.conclusa ? h('div', { class: 'conclusa' }, h('p', null, h('b', null, 'Conclusa il ' + testo({ t: 'date' }, d.conclusa)), '. È in archivio e si può solo leggere.'), !aperta.condivisa && bott('Riapri la pratica', () => riapri(aperta.id)))
        : d.f_firma && h('div', { class: 'conclusa' }, h('p', null, h('b', null, 'Firmata il ' + d.f_quando), '. Per modificarla va tolta la firma.'), bott('Togli la firma', togliFirma)), h('div', { id: 'sezione' }), h('div', { class: 'azioni' },
      !cornice && bott('Stampa la scheda', () => { stampa(aperta); ponte.app ? ponte.manda('stampa', { nome: titolo(aperta) }) : print(); }), !aperta.condivisa && bott('Elimina pratica', elimina, 'via'))));
  apriSezione(sezione);
}
async function elimina() {
  await salvaOra();
  const p = aperta;
  if (!st.pratiche.has(p.id)) { location.hash = 'elenco'; return; } // appena aperta e mai compilata
  if (!await chiedi('Eliminare la pratica?', `${titolo(p)} e i suoi impegni passano nel cestino, su tutti i tuoi dispositivi.`, [['Continua', 'si', 'via']])) return;
  if (!await chiedi('Sei sicuro di voler eliminare questa pratica?', `${titolo(p)}. Potrai ripristinarla per ${CESTINO} giorni, poi si cancella per sempre.`, [['Sì, elimina', 'si', 'via']], 'No, tienila')) return;
  const q = st.pratiche.get(p.id);
  await st.scrivi(st.tocca({ ...q, d: { ...q.d, cestino: oggi() } }));
  inviaTraPoco();
  location.hash = 'elenco';
  avviso('Pratica spostata nel cestino.', ['Ripristina', () => ripristina(p.id)]);
}
function stampa(p) {
  $('stampa').replaceChildren(h('h1', null, titolo(p)), h('p', null, ['ID ' + codice(p.id), luogo(p), p.d.conclusa && 'Conclusa il ' + testo({ t: 'date' }, p.d.conclusa)].filter(Boolean).join('. ')), ...sezioniDi(p.d).filter(s => s.id !== 'verbale' || p.d.r_firma).map(s => ({ ...s, gruppi: s.gruppi.filter(g => g.campi.length) })).filter(s => s.gruppi.length).flatMap(s => [h('h2', null, s.titolo),
    ...s.gruppi.flatMap(g => [g.titolo && h('h3', null, g.titolo), h('dl', null, g.campi.map(c => h('div', null, h('dt', null, c.eti || c.l), h('dd', null, testo(c, p.d[c.k]) || '–'))))])].filter(Boolean)));
}

/* ---------- area personale ---------- */
function scarica(nomeFile, tipo, contenuto) {
  if (ponte.app) return ponte.scarica(nomeFile, tipo, contenuto);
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
  const testate = ['Stato', ...CAMPI.map(intestazione)];
  return '\ufeff' + [testate, ...st.vive().map(p => [semaforo(p.d).nome, ...CAMPI.map(c => testo(c, p.d[c.k]))])].map(r => r.map(cella).join(';')).join('\r\n');
}
async function importa(e) {
  const f = e.target.files[0];
  if (!f) return;
  try {
    let j; try { j = JSON.parse(await f.text()); } catch { throw new Error('Il file non è un archivio di Pratichine.'); }
    const n = await st.unisci(st.valida(j), false);
    avviso(n ? `Importazione riuscita: ${n === 1 ? '1 voce' : n + ' voci'} tra pratiche, impegni e contatti.` : 'Nessuna novità: avevi già tutto.');
    if (fg.collegato()) sincronizza(true);
  } catch (err) { avviso(err.message); }
  e.target.value = '';
  stato();
}
let invito = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); invito = e; if (rotta() === 'area') disegna(); });
addEventListener('appinstalled', () => { invito = null; if (rotta() === 'area') disegna(); });
const scritto = (id, eti, value, attr, fn) => h('div', { class: 'campo' }, h('label', { for: id }, eti), h('input', { id, value, maxlength: 120, ...attr, onchange: e => fn(e.target.value.trim()) }));
// Il profilo della persona: nome, recapito, comando, qualifica, turno e salto, salvati appena si scelgono.
function sceltaServizio() {
  const p = st.profilo(), conSalto = !!p.turno && p.turno !== 'G';
  const salva = async d => { await st.salvaProfilo({ ...st.profilo(), ...d }); inviaTraPoco(); };
  const cambiaTurno = async v => { await salva({ turno: v }); $('profilo')?.replaceWith(sceltaServizio()); $('t-turno')?.focus(); };
  return h('div', { id: 'profilo' }, h('h2', null, 'Profilo'), h('div', { class: 'servizio' },
    scritto('t-cognome', 'Cognome', p.cognome, { autocomplete: 'family-name' }, v => salva({ cognome: v })), scritto('t-nome', 'Nome', p.nome, { autocomplete: 'given-name' }, v => salva({ nome: v })),
    scritto('t-mail', 'Mail istituzionale (facoltativa)', p.mail, { type: 'email', autocomplete: 'off', placeholder: 'nome.cognome@vigilfuoco.it' }, async v => {
      $('t-mail-nota').textContent = v && !EMAIL.test(v) ? 'Questo indirizzo non è valido: non è stato salvato.' : 'È il recapito che compare nelle mail automatiche e nei verbali. Non cambia la mail con cui entri.';
      if (!v || EMAIL.test(v)) await salva({ mail: v });
    }), h('p', { class: 'muto', id: 't-mail-nota', role: 'status' }, 'È il recapito che compare nelle mail automatiche e nei verbali. Non cambia la mail con cui entri.'),
    scelta('t-comando', 'Comando di appartenenza', p.comando, [['', 'Da scegliere'], ...COMANDI.map(c => [c, c])], async v => { await salva({ comando: v }); $('sede')?.replaceWith(sceltaSede()); }),
    scelta('t-qualifica', 'Qualifica', p.qualifica, [['', 'Da scegliere'], ...QUALIFICHE], v => salva({ qualifica: v })),
    scelta('t-turno', 'Turno', p.turno, [['', 'Da scegliere'], ...['A', 'B', 'C', 'D'].map(x => [x, 'Turno ' + x]), ['G', 'Giornaliero, lun-ven']], cambiaTurno),
    scelta('t-salto', 'Salto', p.salto, [['', p.turno === 'G' ? 'Non previsto' : 'Da scegliere'], ...[1, 2, 3, 4, 5, 6, 7, 8].map(x => [String(x), conSalto ? p.turno + x : String(x)])], v => salva({ salto: v }), !conSalto)),
    sceltaSede());
}
// La sede di partenza dei giri, dall'elenco del proprio Comando. Se non c'è, si dà un nome e si sceglie il punto sulla mappa.
function sceltaSede(aMano = false) {
  const box = h('div', { id: 'sede' }), p = st.profilo();
  const salva = async d => { await st.salvaProfilo({ ...st.profilo(), ...d }); inviaTraPoco(); };
  const rifai = mano => $('sede')?.replaceWith(sceltaSede(mano));
  box.append(h('h3', null, 'Sede'), h('p', { class: 'muto' }, 'Da qui partono e qui tornano i giri dei sopralluoghi.'));
  import('./sedi.js').then(({ sediDi }) => {
    const l = sediDi(p.comando), qui = l.findIndex(x => x.nome === p.sede && x.punto === p.sede_punto), mano = aMano || (qui < 0 && !!(p.sede || p.sede_punto));
    const cambia = async v => {
      if (v === 'mano') { rifai(true); return $('t-sede')?.focus(); }
      await salva(v === '' ? { sede: '', sede_punto: '' } : { sede: l[v].nome, sede_punto: l[v].punto });
      rifai(false); $('t-elenco')?.focus();
      if (v !== '') avviso('Sede salvata.');
    };
    box.append(l.length ? h('div', { class: 'servizio' }, scelta('t-elenco', 'Sede di partenza', mano ? 'mano' : qui < 0 ? '' : String(qui), [['', 'Da scegliere'], ...l.map((x, i) => [String(i), x.nome]), ['mano', 'Altro punto, dalla mappa']], cambia))
      : h('p', null, 'Scegli il Comando di appartenenza per vedere le sue sedi, oppure indica la sede sulla mappa.'));
    if (mano || !l.length) box.append(h('div', { class: 'servizio' }, h('div', { class: 'campo' }, h('label', { for: 't-sede' }, 'Nome della sede'),
      h('input', { id: 't-sede', value: qui < 0 ? p.sede : '', maxlength: 100, autocomplete: 'off', placeholder: 'Distaccamento di…', onchange: e => salva({ sede: e.target.value.trim() }) }))),
    h('p', { id: 't-punto' }, qui < 0 && p.sede_punto ? `Punto sulla mappa: ${p.sede_punto}` : 'Punto sulla mappa da scegliere.'), cornice ? '' : bott(qui < 0 && p.sede_punto ? 'Cambia il punto' : 'Scegli sulla mappa', async () => {
      let m; try { m = await import('./mappa.js'); } catch { return avviso('La mappa non è disponibile. Controlla la connessione.'); }
      const nome = $('t-sede').value.trim(), punto = await m.scegli({ dialogo: $('dialogo'), h, bott, avviso, titolo: nome || 'La tua sede', punto: leggiPunto(p.sede_punto) }).catch(e => avviso(e.message));
      if (!punto) return;
      await salva({ sede: nome, sede_punto: punto.map(x => x.toFixed(5)).join(', ') });
      rifai(false);
      avviso('Sede salvata.');
    }));
  }).catch(() => box.append(h('p', { class: 'manca' }, 'L’elenco delle sedi non è disponibile. Controlla la connessione.')));
  return box;
}
// Il tema vale per questo dispositivo: si può volere scuro sul telefono e chiaro sul computer.
function sceltaTema() {
  const qui = document.documentElement.dataset.theme || '';
  const box = h('div', { class: 'scelte', role: 'group', 'aria-labelledby': 'tema' }, [['light', 'Chiaro'], ['dark', 'Scuro'], ['', 'Come il dispositivo']].map(([v, t]) =>
    h('button', { type: 'button', 'data-v': v, 'aria-pressed': String(v === qui), onclick: () => {
      self.pratichineTema(v);
      for (const b of box.children) b.setAttribute('aria-pressed', String(b.dataset.v === v));
    } }, t)));
  return h('div', null, h('h2', { id: 'tema' }, 'Tema'), box);
}
// Con l'accesso configurato, senza account si vede solo questa pagina. L'indirizzo aperto resta e si riprende dopo l'accesso.
const serveAccesso = () => fg.configurato && !conto && !cornice;
function disegnaAccesso() {
  vista.replaceChildren(h('section', { class: 'corpo chiuso' }, h('img', { src: 'icons/logo.svg', alt: '', width: 96, height: 96 }), h('h1', null, 'Accedi a Pratichine'),
    rotta().startsWith('p-') && h('p', { class: 'conclusa' }, 'QR riservato all’amministratore VVF della pratica. Per aprirla entra con il tuo account.'),
    fg.configurato ? datiAccesso() : [h('p', null, 'La registrazione con email e password non è ancora attiva. Quando lo sarà, da qui potrai accedere o creare il tuo account.'),
      h('p', null, 'Intanto puoi già usare pratiche e calendario. Restano su questo dispositivo e al primo accesso potrai spostarli nel tuo account.'),
      h('div', { class: 'azioni' }, h('a', { class: 'bott primo', href: '#elenco' }, 'Vai alle pratiche'))]));
}
function disegnaArea() {
  const installata = ponte.app || matchMedia('(display-mode: standalone)').matches;
  const accesso = datiAccesso();
  vista.replaceChildren(h('section', { class: 'corpo' }, h('h1', null, 'Area personale'), parti('area'), h('div', { class: 'area' },
    h('div', null, h('h2', null, 'Account'), accesso, fg.inAttesa.length > 0 && iscritti(), fg.cambi.length > 0 && cambiDaApprovare()),
    ponte.app && bloccoApp() || '',
    sceltaServizio(),
    sceltaTema(),
    h('div', null, h('h2', null, 'Installa l’app'), installata ? h('p', null, 'L’app è già installata su questo dispositivo.')
      : invito ? [h('p', null, 'Aggiungi Pratichine alle app del dispositivo. Funziona anche senza connessione.'), bott('Installa', async () => { const i = invito; invito = null; await i.prompt(); disegna(); }, 'primo')]
      : h('p', null, 'In Chrome apri il menu e scegli “Installa app” o “Aggiungi a schermata Home”. Su iPhone, in Safari, usa Condividi e poi “Aggiungi alla schermata Home”.')),
    h('div', null, h('h2', null, 'Copie ed Excel'), cornice ? h('p', null, 'Backup ed esportazione per Excel sono disponibili sul sito pubblicato.')
      : [h('p', null, 'Il backup contiene pratiche, impegni e contatti, senza i documenti allegati, e si può reimportare. Il file per Excel serve per elenchi e statistiche. Contengono dati personali: conservali con cura.'),
        h('div', { class: 'azioni' }, bott('Scarica backup', () => scarica(`pratichine-${oggi()}.json`, 'application/json', JSON.stringify(st.esporta(), null, 1))),
          bott('Scarica per Excel', () => scarica(`pratichine-${oggi()}.csv`, 'text/csv', csv())), bott('Importa backup', () => $('file').click())),
        h('input', { type: 'file', id: 'file', accept: '.json,application/json', hidden: true, onchange: importa })]),
    h('div', null, h('h2', null, 'Dove sono i dati'), h('p', null, 'Le pratiche non finiscono mai su GitHub, dove c’è solo il codice del sito. Una copia resta su questo dispositivo per lavorare senza connessione: proteggilo con un blocco schermo ed esci dall’account sui computer condivisi.')))));
}

function datiAccesso() {
  if (cornice || !fg.configurato) return [h('p', null, 'L’accesso non è ancora attivo. Per ora le pratiche restano solo su questo dispositivo.')];
  const u = ac.utente();
  if (ac.collegato() && u && !u.verificata && !conto) return [
    h('p', null, 'Ti abbiamo mandato un’email a ', h('b', null, u.email), '. Apri il link per confermare l’indirizzo, poi torna qui. Se non la trovi, guarda nella posta indesiderata. La posta di lavoro a volte la blocca: in quel caso premi Annulla e registrati con un indirizzo personale.'),
    h('div', { class: 'azioni' }, bott('Ho confermato', async () => {
      try { await ac.prendiGettone(true); await entrato(ac.utente()); if (!conto) avviso('L’email non risulta ancora confermata.'); } catch (e) { avviso(e.message); disegna(); }
    }, 'primo'), bott('Rimanda l’email', () => ac.confermaEmail().then(() => avviso('Email inviata.')).catch(e => avviso(e.message))),
    bott('Annulla', () => { ac.esci(); disegna(); }))];
  if (!conto) return [h('p', null, 'Per creare e modificare le pratiche serve un account. Le ritrovi su telefono e computer, salvate nel foglio Google “Pratichine”, e ognuno vede solo le proprie.'), modulo()];
  return [h('p', null, h('b', { id: 'chi' }, chiSono()), ' ', h('span', { id: 'ruolo', class: 'ruolo', hidden: !fg.proprietario }, 'Admin'), h('br'), conto.email), h('p', { class: 'stato' }, statoTesto()),
    fg.permesso === 'attesa' && h('p', { class: 'sugg' }, 'Iscrizione in attesa di approvazione. Le pratiche restano su questo dispositivo finché non viene approvata.'),
    h('div', { class: 'azioni' }, ac.collegato() && bott('Sincronizza ora', premiSincronizza, 'primo'), bott('Esci', esci), ac.collegato() && !fg.cambio && bott('Cambia mail', cambiaMail)),
    ac.collegato() && fg.cambio && h('div', { class: 'sugg' }, h('p', null, 'Cambio in corso verso ', h('b', null, fg.cambio), '. Apri il link che hai ricevuto lì, poi esci ed entra con la nuova mail e la stessa password. Se il link non arriva, il cambio può approvarlo l’Admin; per l’account dell’Admin il link è obbligatorio.'),
      bott('Annulla il cambio', async () => { try { await fg.annullaCambio(); avviso('Cambio annullato.'); } catch (e) { avviso(e.message); } disegna(); })),
    ac.collegato() ? h('div', { id: 'impronta' }) : h('div', null, h('p', { class: 'sugg' }, 'Per sincronizzare rientra con il tuo account.'), modulo(conto.email))];
}

// Accesso, registrazione e password dimenticata in un solo modulo.
let registrazione = false;
function modulo(email = '') {
  const errore = h('p', { class: 'manca', role: 'alert' }), box = h('div', { class: 'modulo' });
  const mostraModulo = (e = email) => {
    const mail = h('input', { id: 'a-email', name: 'email', type: 'email', autocomplete: 'username', value: e, required: true });
    const pass = h('input', { id: 'a-pass', name: 'password', type: 'password', autocomplete: registrazione ? 'new-password' : 'current-password', required: true });
    const invia = h('button', { type: 'submit', class: 'primo' }, registrazione ? 'Registrati' : 'Accedi');
    const google = h('div', { class: 'google' });
    const prova = async fn => { errore.textContent = ''; invia.disabled = true; try { await fn(); } catch (x) { errore.textContent = x.message; } invia.disabled = false; };
    box.replaceChildren(h('form', { novalidate: true, onsubmit: ev => {
      ev.preventDefault();
      const m = mail.value.trim();
      if (!/^\S+@\S+\.\S+$/.test(m)) { errore.textContent = 'Scrivi la tua email.'; return mail.focus(); }
      if (!pass.value || (registrazione && pass.value.length < 8)) { errore.textContent = registrazione ? 'Scegli una password di almeno 8 caratteri.' : 'Scrivi la password.'; return pass.focus(); }
      prova(async () => entrato(await (registrazione ? ac.registra : ac.entra)(m, pass.value)));
    } },
      h('div', { class: 'campo' }, h('label', { for: 'a-email' }, 'Email'), mail),
      h('div', { class: 'campo' }, h('label', { for: 'a-pass' }, registrazione ? 'Password, almeno 8 caratteri' : 'Password'), pass),
      h('label', { class: 'spunta' }, h('input', { type: 'checkbox', onchange: ev => { pass.type = ev.target.checked ? 'text' : 'password'; } }), 'Mostra la password'),
      errore, h('div', { class: 'azioni' }, invia, bott(registrazione ? 'Ho già un account' : 'Crea un account', () => { registrazione = !registrazione; errore.textContent = ''; mostraModulo(mail.value); })),
      !registrazione && h('button', { type: 'button', class: 'testo', onclick: () => {
        const m = mail.value.trim();
        if (!m) { errore.textContent = 'Scrivi prima la tua email qui sopra.'; return mail.focus(); }
        prova(async () => { await ac.dimenticata(m); avviso('Se l’email è registrata, riceverai un link per scegliere una nuova password.'); });
      } }, 'Password dimenticata?')), ...(ac.conGoogle ? [h('p', { class: 'muto' }, 'Oppure'), google] : []));
    if (ac.conGoogle) ac.pulsanteGoogle(google, self.pratichineGoogle);
  };
  mostraModulo();
  return box;
}

function iscritti() {
  const rispondi = (email, si) => sincronizza(false, { email, si }).then(disegna);
  return h('div', { class: 'evid iscritti' }, h('h3', null, 'Iscritti da approvare'), fg.inAttesa.map(m => h('div', { class: 'campo' }, h('span', null, m, fg.daConfermare.includes(m) && h('span', { class: 'muto' }, ' (email non confermata: approva solo se sai chi è)')),
    h('div', { class: 'azioni' }, bott('Approva', () => rispondi(m, true), 'primo'), bott('Rifiuta', () => rispondi(m, false))))));
}

function cambiDaApprovare() {
  const rispondi = (email, si) => sincronizza(false, { email, si, cambio: true }).then(disegna);
  return h('div', { class: 'evid iscritti' }, h('h3', null, 'Cambi di mail da approvare'), fg.cambi.map(({ da, a }) => h('div', { class: 'campo' }, h('span', null, `${da} vuole usare ${a}`, h('span', { class: 'muto' }, ' (approva solo se sai che è la sua: di solito basta il link ricevuto per email)')),
    h('div', { class: 'azioni' }, bott('Approva', () => rispondi(da, true), 'primo'), bott('Rifiuta', () => rispondi(da, false))))));
}

/* ---------- blocco con impronta ---------- */
let bloccato = bl.attivo() && !!conto && !cornice, uscito = 0;
async function sceltaImpronta() {
  const box = $('impronta');
  if (!box || !(bl.attivo() || await bl.disponibile()) || !box.isConnected) return;
  box.replaceChildren(h('p', { class: 'muto' }, bl.attivo() ? 'Il sito chiede l’impronta quando lo riapri.' : 'Puoi chiedere l’impronta (o il volto, o il PIN del dispositivo) ogni volta che riapri il sito.'),
    bott(bl.attivo() ? 'Togli il blocco con impronta' : 'Attiva l’impronta', async () => {
      if (bl.attivo()) bl.disattiva();
      else try { await bl.attiva(conto.email); avviso('Impronta attivata su questo dispositivo.'); } catch { avviso('Impronta non attivata.'); }
      sceltaImpronta();
    }));
}
async function blocca() {
  await salvaOra();
  bloccato = true;
  if ($('dialogo').open) $('dialogo').close('');
  $('stampa').replaceChildren(); $('avviso').replaceChildren();
  disegna();
}
async function sblocca() {
  try { await bl.sblocca(); } catch { return avviso('Non sbloccato. Riprova, oppure entra con il tuo account.'); }
  bloccato = false; document.body.classList.remove('bloccato');
  disegna();
}
function disegnaBlocco() {
  document.body.classList.add('bloccato');
  const altro = h('div');
  vista.replaceChildren(h('section', { class: 'corpo chiuso' }, h('img', { src: 'icons/logo.svg', alt: '', width: 96, height: 96 }), h('h1', null, 'Pratichine è bloccato'),
    h('p', null, conto.email), h('div', { class: 'azioni' }, bott('Sblocca con impronta', sblocca, 'primo'),
      bott('Entra con il tuo account', () => altro.replaceChildren(modulo(conto.email)))), altro));
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) uscito = Date.now();
  else if (!bloccato && conto && bl.attivo() && uscito && Date.now() - uscito > 60000) blocca().then(sblocca);
});

/* ---------- navigazione ---------- */
const rotta = () => location.hash.slice(1) || 'elenco';
// Link del QR stampato sui PDF. Dopo il trasloco disegna() lo manda al nuovo sito. Chi non ha la pratica non vede nulla.
let cercato = '';
async function daQr(letto) {
  const qui = rotta(), trova = () => [...st.pratiche.values()].find(p => !p.tipo && !p.eliminata && codice(p.id).replace('-', '') === codiceLetto(letto));
  let p = trova();
  if (!p && fg.collegato() && !cornice) {
    vista.replaceChildren(h('section', { class: 'corpo' }, h('h1', null, 'Cerco la pratica…'), h('p', { class: 'muto' }, 'ID ' + letto)));
    if (cercato === qui) return; // la ricerca è già partita
    cercato = qui;
    try { await sincronizza(true); } finally { cercato = ''; }
    if (rotta() !== qui || bloccato || serveAccesso()) return;
    p = trova();
  }
  if (p) { aperta = p; sezione = inRevisione(p.d) && !p.d.conclusa ? 'revisione' : 'pratica'; }
  history.replaceState(null, '', p ? '#pratica-' + p.id : '#elenco');
  disegna();
  if (!p) avviso('QR riservato all’amministratore VVF della pratica. Nessuna pratica con questo ID nel tuo account: se la segue un collega, chiedigli di condividerla con te.');
}
function disegna() {
  if (NUOVO_INDIRIZZO && rotta().startsWith('p-')) return location.replace(NUOVO_INDIRIZZO + '#' + rotta());
  if (bloccato) return disegnaBlocco();
  document.body.classList.toggle('bloccato', serveAccesso());
  if (serveAccesso()) return disegnaAccesso();
  $('vai-accesso').hidden = !!conto || cornice;
  let r = rotta();
  if (r.startsWith('p-')) return daQr(r.slice(2));
  if (r === 'accesso' && conto) history.replaceState(null, '', '#' + (r = 'elenco'));
  if (r === 'nuova') { aperta = st.nuova(); sezione = 'pratica'; history.replaceState(null, '', '#pratica-' + aperta.id); disegnaScheda(); }
  else if (r.startsWith('pratica-')) {
    const id = r.slice(8), p = st.pratiche.get(id);
    if (p?.d.cestino) { history.replaceState(null, '', '#cestino'); disegnaElenco(); }
    else if (p && !p.eliminata) { if (aperta?.id !== id) sezione = 'pratica'; aperta = p; disegnaScheda(); }
    else if (aperta?.id === id && !p) disegnaScheda();
    else { history.replaceState(null, '', '#elenco'); disegnaElenco(); }
  } else if (r === 'calendario') disegnaCalendario();
  else if (r === 'itinerario') disegnaItinerario();
  else if (r === 'contatti' || r === 'persone') disegnaContatti();
  else if (r === 'area') { disegnaArea(); sceltaImpronta(); }
  else if (r === 'accesso') disegnaAccesso();
  else disegnaElenco();
  for (const a of document.querySelectorAll('nav a')) a.hash.slice(1) === (['area', 'calendario'].includes(r) ? 'calendario' : ['accesso', 'itinerario', 'contatti'].includes(r) ? r : r === 'persone' ? 'contatti' : 'elenco') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
}
addEventListener('hashchange', async () => { await salvaOra(); disegna(); riprendi(); scrollTo(0, 0); vista.focus({ preventScroll: true }); });

if (NUOVO_INDIRIZZO) $('testata').after(h('aside', { id: 'trasloco' }, h('span', null, h('b', null, 'Pratichine ha cambiato indirizzo. '), 'Le pratiche salvate nel foglio sono già di là: entra con la stessa email e password.', ponte.app ? ' Installa anche la nuova app.' : ''),
  h('a', { class: 'bott', href: NUOVO_INDIRIZZO }, 'Vai al nuovo sito')));

await st.avvia();
await st.usaConto(conto?.sub || st.OSPITE);
if (!fg.configurato) await svuotaCestino(Date.now());
if (cornice && !st.pratiche.size) await (await import('./esempi.js')).aggiungi(st);
disegna();
if (bloccato) sblocca();
// Accesso rimasto attivo: si riparte da soli, senza chiedere nulla.
if (fg.collegato() && !cornice) ac.prendiGettone().then(() => conto ? sincronizza(true) : entrato(ac.utente())).catch(() => {}).then(() => { if (rotta() === 'area') disegna(); });
if ('serviceWorker' in navigator && !cornice) navigator.serviceWorker.register('sw.js').catch(() => {});
