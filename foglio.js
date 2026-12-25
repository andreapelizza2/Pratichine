// Archivio nel foglio Google, attraverso lo script google/Codice.gs.
import { SCRIPT_URL } from './config.js';
import * as ac from './accesso.js';
import { CAMPI, intestazione, testo, avviso, nome, luogo, semaforo, scadenza, nomeContatto, oraOParte } from './schema.js';
import { daSincronizzare, valida, unisci, pratiche, scrivi, pulita, lascia } from './store.js';

export const configurato = !!(ac.attivo && SCRIPT_URL);
export const collegato = () => configurato && ac.collegato();

// Il nome cambia quando arriva un tipo di dato nuovo: così si rilegge tutto una volta.
const SEGNO = 'pr-visto-2-', segno = () => SEGNO + ac.utente()?.sub;
const visto = () => { try { return Number(localStorage.getItem(segno())) || 0; } catch { return 0; } };
export function dimentica(sub) { proprietario = false; cambio = ''; cambi = []; inAttesa = []; try { localStorage.removeItem(SEGNO + sub); } catch { /* niente da togliere */ } }

// Valori leggibili per le colonne del foglio.
const diImpegno = i => pratiche.get(i.d.pratica)?.d || {};
function mostra(p) {
  if (p.eliminata) return {};
  if (p.tipo === 'profilo') return { Cognome: p.d.cognome, Nome: p.d.nome, 'Mail istituzionale': p.d.mail, Turno: p.d.turno === 'G' ? 'Giornaliero' : p.d.turno, Salto: p.d.salto, Comando: p.d.comando, Qualifica: p.d.qualifica, Sede: p.d.sede, 'Coordinate sede': p.d.sede_punto };
  if (p.tipo === 'contatto') return { Tipo: p.d.genere === 'persona' ? 'Persona fisica' : p.d.correzione ? 'Ditta, copia personale' : p.d.ufficiale && !p.d.comune ? 'Sede locale' : 'Ditta', Nome: nomeContatto(p.d), Ruolo: p.d.ruolo, 'Partita IVA': p.d.piva, Sede: p.d.sede, Riferimento: (p.d.referenti || []).map(r => [r.nome, r.ruolo, r.tel, r.mail].filter(Boolean).join(', ')).join('; '), Telefono: p.d.tel, Mail: p.d.mail, PEC: p.d.pec,
    'Sito web': p.d.web, Indirizzo: p.d.indirizzo, Note: p.d.note, Documenti: (p.d.allegati || []).map(a => a.tipo).join(', ') };
  if (p.tipo !== 'impegno') return { ...Object.fromEntries(CAMPI.map(c => [intestazione(c), testo(c, p.d[c.k])])),
    Stato: semaforo(p.d).nome, 'Scadenza integrazioni': (scadenza(p.d)?.limite || '').split('-').reverse().join('/') };
  const d = p.d, q = diImpegno(p);
  return { Impegno: d.cosa, Giorno: d.data.split('-').reverse().join('/'), Ora: oraOParte(d), 'Pratica n°': q.numero || '', Ditta: nome(q),
    Luogo: d.luogo || luogo(q), Note: d.note, Notifiche: d.avvisi.map(avviso).join(', '), Fatto: d.fatto ? 'Sì' : 'No' };
}

export const etichetta = q => [q.numero && 'pratica ' + q.numero, nome(q)].filter(Boolean).join(' · ');

export let permesso = ''; // 'si', 'attesa' o 'bloccato'
export let cambio = ''; // nuova mail richiesta e non ancora confermata
export let cambi = []; // richieste da approvare, solo per il proprietario
export let proprietario = false; // approva gli iscritti e corregge le ditte per tutti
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
const ERRORI = { spostata: 'Questo account ora usa un’altra mail: entra con quella nuova.', cambio: 'Per completare il cambio apri il link che hai ricevuto, oppure aspetta l’approvazione. Intanto puoi entrare con la mail di prima.', accesso: 'Accesso scaduto: rientra con il tuo account.', attesa: 'La tua iscrizione è in attesa di approvazione.', bloccato: 'Questo account non è abilitato.', verifica: 'Prima conferma la tua email.' };
// Iscrive chi non ha confermato l'email. Falso se il foglio vuole prima la conferma.
export async function iscrivi() {
  const { errore } = await chiedi({ gettone: await ac.prendiGettone(), dal: Number.MAX_SAFE_INTEGER, pratiche: [] });
  if (errore === 'cambio') throw new Error(ERRORI.cambio);
  return errore !== 'verifica';
}
export async function cambiaMail(nuova, password) {
  const a = await ac.nuovoAccesso(nuova, password);
  try { await domanda({ gettone: a.vecchio, cambio: { azione: 'chiedi', nuovo: a.nuovo } }); } catch (e) { await a.disfa(); throw e; }
  cambio = nuova.toLowerCase();
  await a.conferma().catch(() => {}); // se non parte, resta l'approvazione
}
export async function annullaCambio() { await domanda({ cambio: { azione: 'annulla' } }); cambio = ''; }

export async function sincronizza(approva) {
  await ac.prendiGettone();
  // Il punto "già visto" vale solo se le pratiche sono davvero su questo dispositivo.
  let dal = pratiche.size ? visto() : 0;
  for (;;) {
    const gettone = await ac.prendiGettone();
    // I contatti partono solo se lo script pubblicato li conosce.
    const tutte = daSincronizzare(), conosce = funzioni.includes('contatti'), invio = tutte.filter(p => conosce || p.tipo !== 'contatto').slice(0, 50);
    const r = await chiedi({ gettone, dal, approva, contatti: true, ditte: true, pratiche: invio.map(p => ({ ...pulita(p), base: p.sinc, mostra: mostra(p) })) });
    if (r.errore === 'accesso') { ac.esci(); throw new Error('Accesso scaduto: rientra con il tuo account.'); }
    if (r.errore === 'spostata') throw Object.assign(new Error(ERRORI.spostata), { spostata: true });
    if (r.errore === 'cambio') throw new Error(ERRORI.cambio);
    if (r.errore === 'verifica') throw new Error('Prima conferma la tua email: apri il link che hai ricevuto.');
    permesso = r.errore === 'attesa' || r.errore === 'bloccato' ? r.errore : 'si';
    if (permesso === 'attesa') throw new Error('Iscrizione ricevuta: aspetta che l’Admin la approvi. Intanto le pratiche restano salvate qui.');
    if (permesso === 'bloccato') throw new Error('Questo account non è abilitato.');
    if (r.errore) throw new Error('Il foglio Google ha risposto con un errore: ' + r.errore);
    const inviate = invio.map(p => [p.id, p.agg]);
    await unisci(valida(r), true);
    // Pratiche in revisione condivise da un collega, ognuna con il nome di chi la segue.
    const condivise = new Map((r.condivise || []).map(p => [p.id, String(p.condivisa).slice(0, 200)]));
    for (const p of [...pratiche.values()]) if (p.condivisa && !condivise.has(p.id)) await lascia(p.id);
    if (condivise.size) await unisci(valida({ ...r, pratiche: r.condivise }).map(p => ({ ...p, condivisa: condivise.get(p.id) })), true);
    // Le ditte inserite dagli altri, ognuna con il nome di chi l'ha scritta.
    if (r.ditte) {
      const ditte = new Map(r.ditte.filter(p => { const qui = pratiche.get(p.id); return !qui || qui.altrui; }).map(p => [p.id, p]));
      for (const p of [...pratiche.values()]) if (p.altrui && !ditte.has(p.id)) await lascia(p.id);
      await unisci(valida({ ...r, pratiche: [...ditte.values()] }).map(p => ({ ...p, altrui: String(ditte.get(p.id).altrui).slice(0, 200), puo: ditte.get(p.id).puo === true })), true);
    }
    for (const id of r.accettate) {
      const agg = inviate.find(x => x[0] === id)?.[1], p = pratiche.get(id);
      if (p && agg && p.sinc !== agg) { p.sinc = agg; await scrivi(p); }
    }
    dal = r.visto;
    try { localStorage.setItem(segno(), dal); } catch { /* la prossima volta rilegge tutto */ }
    proprietario = r.proprietario === true; funzioni = r.funzioni || []; cambio = r.cambio || ''; cambi = r.cambi || [];
    inAttesa = r.inAttesa || []; daConfermare = r.daConfermare || [];
    approva = undefined;
    if (invio.length < 50 && (conosce || !funzioni.includes('contatti') || !tutte.some(p => p.tipo === 'contatto'))) return;
  }
}
