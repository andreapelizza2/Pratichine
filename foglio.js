// Accesso con Google e archivio nel foglio Google, attraverso lo script google/Codice.gs.
import { GOOGLE_CLIENT_ID, SCRIPT_URL } from './config.js';
import { CAMPI, intestazione, testo } from './schema.js';
import { daSincronizzare, valida, unisci, pratiche, scrivi, pulita } from './store.js';

let gettone = null, scade = 0, account = null;

export const configurato = !!(GOOGLE_CLIENT_ID && SCRIPT_URL);
export const collegato = () => !!gettone && Date.now() < scade;
export function scollega() {
  gettone = null; scade = 0;
  self.google?.accounts?.id?.disableAutoSelect();
}

let libreria;
export function prepara(entrato) {
  return libreria ??= new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.onload = () => {
      google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID, auto_select: true, cancel_on_tap_outside: false,
        callback: r => {
          const u = leggiGettone(r.credential);
          gettone = r.credential; account = u.sub; scade = u.exp * 1000 - 60000;
          entrato({ sub: String(u.sub), email: String(u.email || ''), nome: String(u.name || u.email || '') });
        },
      });
      ok();
    };
    s.onerror = () => { libreria = null; s.remove(); ko(new Error('Google non è raggiungibile. Controlla la connessione.')); };
    document.head.append(s);
  });
}
// Rientro senza clic per chi ha già fatto l'accesso su questo dispositivo.
export const rientra = () => google.accounts.id.prompt();
export const bottone = box => google.accounts.id.renderButton(box, { theme: 'outline', size: 'large', text: 'signin_with', locale: 'it' });

// Qui serve solo per mostrare nome ed email: il controllo vero lo fa lo script.
function leggiGettone(t) {
  const b = atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0))));
}

const segno = () => 'pr-visto-' + account;
const visto = () => { try { return Number(localStorage.getItem(segno())) || 0; } catch { return 0; } };
export function dimentica(sub) { try { localStorage.removeItem('pr-visto-' + sub); } catch { /* niente da togliere */ } }

// Valori leggibili per le colonne del foglio.
const mostra = p => p.eliminata ? {} : Object.fromEntries(CAMPI.map(c => [intestazione(c), testo(c, p.d[c.k])]));

export async function sincronizza() {
  // Il punto "già visto" vale solo se le pratiche sono davvero su questo dispositivo.
  let dal = pratiche.size ? visto() : 0;
  for (;;) {
    const invio = daSincronizzare().slice(0, 50);
    let r;
    try {
      // text/plain evita la richiesta preliminare che Apps Script non sa gestire.
      r = await fetch(SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ gettone, dal, pratiche: invio.map(p => ({ ...pulita(p), mostra: mostra(p) })) }) });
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
    if (invio.length < 50) return;
  }
}
