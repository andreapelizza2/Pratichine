// Accesso con Google e archivio nel foglio Google, attraverso lo script google/Codice.gs.
import { GOOGLE_CLIENT_ID, SCRIPT_URL } from './config.js';
import { CAMPI, intestazione, testo, avviso, nome, luogo } from './schema.js';
import { daSincronizzare, valida, unisci, pratiche, scrivi, pulita } from './store.js';
import { app, manda, ascolta } from './ponte.js';

let gettone = null, scade = 0, account = null;

export const configurato = !!(GOOGLE_CLIENT_ID && SCRIPT_URL);
export const collegato = () => !!gettone && Date.now() < scade;
export function scollega() {
  gettone = null; scade = 0;
  if (app) manda('esci'); else self.google?.accounts?.id?.disableAutoSelect();
}

let libreria;
export function prepara(entrato) {
  const ricevi = credenziale => {
    const u = leggiGettone(credenziale);
    gettone = credenziale; account = u.sub; scade = u.exp * 1000 - 60000;
    return entrato({ sub: String(u.sub), email: String(u.email || ''), nome: String(u.name || u.email || '') });
  };
  // Google non permette l'accesso dentro le app che mostrano un sito: lì lo fa Android.
  if (app) { ascolta('gettone', m => ricevi(m.gettone)); return Promise.resolve(); }
  return libreria ??= new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.onload = () => {
      google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID, auto_select: true, cancel_on_tap_outside: false,
        callback: r => ricevi(r.credential),
      });
      ok();
    };
    s.onerror = () => { libreria = null; s.remove(); ko(new Error('Google non è raggiungibile. Controlla la connessione.')); };
    document.head.append(s);
  });
}
// Rientro senza clic per chi ha già fatto l'accesso su questo dispositivo.
export const rientra = () => app ? manda('accedi', { cliente: GOOGLE_CLIENT_ID, muto: true }) : google.accounts.id.prompt();
export function bottone(box) {
  if (!app) return bottoneWeb(box);
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = 'Accedi con Google';
  b.onclick = () => manda('accedi', { cliente: GOOGLE_CLIENT_ID });
  box.replaceChildren(b);
}
const bottoneWeb = box => google.accounts.id.renderButton(box, { theme: 'outline', size: 'large', text: 'signin_with', locale: 'it' });

// Qui serve solo per mostrare nome ed email: il controllo vero lo fa lo script.
function leggiGettone(t) {
  const b = atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0))));
}

const segno = () => 'pr-visto-' + account;
const visto = () => { try { return Number(localStorage.getItem(segno())) || 0; } catch { return 0; } };
export function dimentica(sub) { try { localStorage.removeItem('pr-visto-' + sub); } catch { /* niente da togliere */ } }

// Valori leggibili per le colonne del foglio.
const diImpegno = i => pratiche.get(i.d.pratica)?.d || {};
function mostra(p) {
  if (p.eliminata) return {};
  if (p.tipo !== 'impegno') return Object.fromEntries(CAMPI.map(c => [intestazione(c), testo(c, p.d[c.k])]));
  const d = p.d, q = diImpegno(p);
  return { Impegno: d.cosa, Giorno: d.data.split('-').reverse().join('/'), Ora: d.ora, 'Pratica n°': q.numero || '', Ditta: nome(q),
    Luogo: d.luogo || luogo(q), Note: d.note, Notifiche: d.avvisi.map(avviso).join(', '), Fatto: d.fatto ? 'Sì' : 'No' };
}

// Evento che lo script crea in Google Calendar: le notifiche arrivano anche a sito chiuso.
export const etichetta = q => [q.numero && 'pratica ' + q.numero, nome(q)].filter(Boolean).join(' · ');
export const recapiti = q => [luogo(q), q.prop_tel && 'Proprietario: ' + q.prop_tel, q.altro_tel && 'Inquilino o altro: ' + q.altro_tel, q.tec_tel && 'Tecnico: ' + q.tec_tel].filter(Boolean);
export function evento(p) {
  if (p.eliminata || p.tipo !== 'impegno' || p.d.fatto || !p.d.data) return null;
  const d = p.d, q = diImpegno(p);
  return { data: d.data, ora: d.ora, avvisi: d.avvisi, luogo: d.luogo || q.coordinate || luogo(q),
    titolo: [d.cosa, etichetta(q)].filter(Boolean).join(' · '),
    note: [d.note, ...recapiti(q), location.origin + location.pathname + (d.pratica ? '#pratica-' + d.pratica : '#calendario')].filter(Boolean).join('\n') };
}

// Dopo la prima sincronizzazione: 'si', 'no' (account senza calendario) o il testo dell'errore.
export let calendario = '';

export async function sincronizza() {
  // Il punto "già visto" vale solo se le pratiche sono davvero su questo dispositivo.
  let dal = pratiche.size ? visto() : 0;
  for (;;) {
    const invio = daSincronizzare().slice(0, 50);
    let r;
    try {
      // text/plain evita la richiesta preliminare che Apps Script non sa gestire.
      r = await fetch(SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ gettone, dal, pratiche: invio.map(p => ({ ...pulita(p), mostra: mostra(p), evento: evento(p) })) }) });
      if (!r.ok) throw 0;
      r = await r.json();
    } catch { throw new Error('Il foglio Google non risponde: le pratiche restano salvate qui.'); }
    if (r.errore === 'accesso') { gettone = null; throw new Error('Accesso scaduto: rientra con Google.'); }
    if (r.errore === 'permesso') throw new Error('Questo account non è abilitato. Aggiungi la sua email nella scheda “Utenti” del foglio.');
    if (r.errore) throw new Error('Il foglio Google ha risposto con un errore: ' + r.errore);
    const inviate = invio.map(p => [p.id, p.agg]);
    await unisci(valida(r), true);
    for (const id of r.accettate) {
      const agg = inviate.find(x => x[0] === id)?.[1], p = pratiche.get(id);
      if (p && agg && p.sinc !== agg) { p.sinc = agg; await scrivi(p); }
    }
    dal = r.visto;
    try { localStorage.setItem(segno(), dal); } catch { /* la prossima volta rilegge tutto */ }
    calendario = r.calendario;
    if (invio.length < 50 && !(r.eventiRimasti && calendario === 'si')) return;
  }
}
