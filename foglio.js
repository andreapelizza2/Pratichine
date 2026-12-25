// Archivio nel foglio Google, attraverso lo script google/Codice.gs.
import { SCRIPT_URL } from './config.js';
import * as ac from './accesso.js';
import { CAMPI, intestazione, testo, avviso, nome, luogo, semaforo, scadenza } from './schema.js';
import { daSincronizzare, valida, unisci, pratiche, scrivi, pulita } from './store.js';

export const configurato = !!(ac.attivo && SCRIPT_URL);
export const collegato = () => configurato && ac.collegato();

const segno = () => 'pr-visto-' + ac.utente()?.sub;
const visto = () => { try { return Number(localStorage.getItem(segno())) || 0; } catch { return 0; } };
export function dimentica(sub) { try { localStorage.removeItem('pr-visto-' + sub); } catch { /* niente da togliere */ } }

// Valori leggibili per le colonne del foglio.
const diImpegno = i => pratiche.get(i.d.pratica)?.d || {};
function mostra(p) {
  if (p.eliminata) return {};
  if (p.tipo === 'profilo') return { Cognome: p.d.cognome, Nome: p.d.nome, 'Mail istituzionale': p.d.mail, Turno: p.d.turno === 'G' ? 'Giornaliero' : p.d.turno, Salto: p.d.salto, Comando: p.d.comando, Qualifica: p.d.qualifica, Sede: p.d.sede, 'Coordinate sede': p.d.sede_punto };
  if (p.tipo !== 'impegno') return { ...Object.fromEntries(CAMPI.map(c => [intestazione(c), testo(c, p.d[c.k])])),
    Stato: semaforo(p.d).nome, 'Scadenza integrazioni': (scadenza(p.d)?.limite || '').split('-').reverse().join('/') };
  const d = p.d, q = diImpegno(p);
  return { Impegno: d.cosa, Giorno: d.data.split('-').reverse().join('/'), Ora: d.ora, 'Pratica n°': q.numero || '', Ditta: nome(q),
    Luogo: d.luogo || luogo(q), Note: d.note, Notifiche: d.avvisi.map(avviso).join(', '), Fatto: d.fatto ? 'Sì' : 'No' };
}

export const etichetta = q => [q.numero && 'pratica ' + q.numero, nome(q)].filter(Boolean).join(' · ');

export let permesso = ''; // 'si', 'attesa' o 'bloccato'
export let funzioni = []; // cosa sa fare lo script pubblicato
export let inAttesa = []; // iscritti da approvare, solo per il proprietario
export let daConfermare = []; // quelli di loro che non hanno confermato l'email

async function chiedi(corpo) {
  try {
    // text/plain evita la richiesta preliminare che Apps Script non sa gestire.
    const r = await fetch(SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo) });
    if (!r.ok) throw 0;
    return await r.json();
  } catch { throw new Error('Il foglio Google non risponde: le pratiche restano salvate qui.'); }
}
// Una richiesta a parte, per email e documenti. Serve la connessione.
export async function domanda(corpo) {
  const r = await chiedi({ gettone: await ac.prendiGettone(), ...corpo });
  if (r.errore) throw new Error(ERRORI[r.errore] || r.errore);
  return r;
}
const ERRORI = { accesso: 'Accesso scaduto: rientra con il tuo account.', attesa: 'La tua iscrizione è in attesa di approvazione.', bloccato: 'Questo account non è abilitato.', verifica: 'Prima conferma la tua email.' };
// Iscrive chi non ha confermato l'email. Falso se il foglio vuole prima la conferma.
export const iscrivi = async () => (await chiedi({ gettone: await ac.prendiGettone(), dal: Number.MAX_SAFE_INTEGER, pratiche: [] })).errore !== 'verifica';

export async function sincronizza(approva) {
  await ac.prendiGettone();
  // Il punto "già visto" vale solo se le pratiche sono davvero su questo dispositivo.
  let dal = pratiche.size ? visto() : 0;
  for (;;) {
    const gettone = await ac.prendiGettone();
    const invio = daSincronizzare().slice(0, 50);
    const r = await chiedi({ gettone, dal, approva, pratiche: invio.map(p => ({ ...pulita(p), mostra: mostra(p) })) });
    if (r.errore === 'accesso') { ac.esci(); throw new Error('Accesso scaduto: rientra con il tuo account.'); }
    if (r.errore === 'verifica') throw new Error('Prima conferma la tua email: apri il link che hai ricevuto.');
    permesso = r.errore === 'attesa' || r.errore === 'bloccato' ? r.errore : 'si';
    if (permesso === 'attesa') throw new Error('Iscrizione ricevuta: aspetta che il responsabile la approvi. Intanto le pratiche restano salvate qui.');
    if (permesso === 'bloccato') throw new Error('Questo account non è abilitato.');
    if (r.errore) throw new Error('Il foglio Google ha risposto con un errore: ' + r.errore);
    const inviate = invio.map(p => [p.id, p.agg]);
    await unisci(valida(r), true);
    for (const id of r.accettate) {
      const agg = inviate.find(x => x[0] === id)?.[1], p = pratiche.get(id);
      if (p && agg && p.sinc !== agg) { p.sinc = agg; await scrivi(p); }
    }
    dal = r.visto;
    try { localStorage.setItem(segno(), dal); } catch { /* la prossima volta rilegge tutto */ }
    funzioni = r.funzioni || [];
    inAttesa = r.inAttesa || []; daConfermare = r.daConfermare || [];
    approva = undefined;
    if (invio.length < 50) return;
  }
}
