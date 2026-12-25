// Pratiche salvate sul dispositivo (IndexedDB), separate per account.
import { pulisci, pulisciImpegno, pulisciProfilo, pulisciContatto } from './schema.js';

export const OSPITE = 'ospite';
let db = null, conto = OSPITE;
export let persistente = true;
export const pratiche = new Map();
// Avvisa chi deve ricalcolare qualcosa quando cambiano i dati.
let cambio = () => {};
export const osserva = fn => { cambio = fn; };

const apri = () => new Promise((ok, ko) => {
  const r = indexedDB.open('pratichine', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('pratiche', { keyPath: ['conto', 'id'] });
  r.onsuccess = () => ok(r.result);
  r.onerror = () => ko(r.error);
});
function tx(mode, fn) {
  return new Promise((ok, ko) => {
    const t = db.transaction('pratiche', mode);
    const r = fn(t.objectStore('pratiche'));
    t.oncomplete = () => ok(r?.result);
    t.onerror = t.onabort = () => ko(t.error);
  });
}
const intervallo = c => IDBKeyRange.bound([c], [c, []]);

export async function avvia() {
  try { db = await apri(); } catch { persistente = false; }
}
export async function leggi(c) {
  return db ? tx('readonly', s => s.getAll(intervallo(c))) : [];
}
export async function usaConto(c) {
  const righe = await leggi(c);
  conto = c;
  pratiche.clear();
  for (const { conto: _, ...p } of righe) pratiche.set(p.id, p.tipo === 'contatto' && !p.eliminata ? { ...p, d: pulisciContatto(p.d) } : p); // i contatti di prima prendono la forma nuova
  cambio();
}
export async function scrivi(p) {
  pratiche.set(p.id, p);
  cambio();
  if (db) await tx('readwrite', s => s.put({ ...p, conto }));
}
// Le modifiche non ancora inviate restano sul dispositivo per il prossimo accesso.
export async function mettiDaParte() {
  for (const p of daSincronizzare()) if (db) await tx('readwrite', s => s.put({ ...p, sinc: 0, conto: OSPITE }));
}
export async function svuota(c) {
  if (c === conto) { pratiche.clear(); cambio(); }
  if (db) await tx('readwrite', s => s.delete(intervallo(c)));
}

export const nuovoImpegno = d => ({ ...nuova(), tipo: 'impegno', d: pulisciImpegno(d) });
export const nuovoContatto = d => ({ ...nuova(), tipo: 'contatto', d: pulisciContatto(d) });
// Di una ditta inserita da un altro si può avere una copia personale, con le proprie modifiche: prende il suo posto.
// Se l'originale viene eliminato, la copia resta come un contatto qualunque.
export const idCopia = id => 'corr-' + id;
const vivo = id => { const p = pratiche.get(id); return p && !p.eliminata && p.tipo === 'contatto' ? p : null; };
export function contatto(id) {
  const p = vivo(id), copia = p?.altrui && vivo(idCopia(id));
  return copia ? { ...p, d: copia.d, copia: true } : p;
}
export const contatti = () => [...pratiche.keys()].filter(id => { const p = vivo(id); return p && !(p.d.correzione && vivo(p.d.correzione)); }).map(contatto);
// Turno e salto della persona: una sola voce per account, con lo stesso id su ogni dispositivo.
const PROFILO = 'profilo-personale';
export const profilo = () => pulisciProfilo(pratiche.get(PROFILO)?.d);
export const salvaProfilo = d => scrivi(tocca({ ...(pratiche.get(PROFILO) || nuova()), id: PROFILO, tipo: 'profilo', d: pulisciProfilo(d) }));
export const nuova = () => ({ id: crypto.randomUUID(), creata: Date.now(), agg: 0, sinc: 0, d: {} });
export const tocca = p => { p.agg = Math.max(Date.now(), p.agg + 1); return p; };
export const vive = () => [...pratiche.values()].filter(p => !p.eliminata && !p.tipo && !p.d.cestino);
export const cestino = () => [...pratiche.values()].filter(p => !p.eliminata && !p.tipo && p.d.cestino);
export const impegni = () => [...pratiche.values()].filter(p => !p.eliminata && p.tipo === 'impegno' && !pratiche.get(p.d.pratica)?.d.cestino)
  .sort((a, b) => (a.d.data + a.d.ora).localeCompare(b.d.data + b.d.ora));
export const daSincronizzare = () => [...pratiche.values()].filter(p => p.agg !== p.sinc);

// Una pratica di un collega non sta più qui quando la condivisione finisce, e così la ditta che un altro ha eliminato.
export async function lascia(id) {
  pratiche.delete(id);
  cambio();
  if (db) await tx('readwrite', s => s.delete([conto, id]));
}

// Forma usata fuori dal dispositivo (foglio Google e backup).
export const pulita = ({ sinc, ...p }) => p;
export const esporta = () => ({ formato: 'pratichine', versione: 1, pratiche: [...pratiche.values()].filter(p => !p.condivisa && !p.altrui).map(pulita) });

const PULIZIA = { __proto__: null, impegno: pulisciImpegno, profilo: pulisciProfilo, contatto: pulisciContatto };
export function valida(j) {
  if (j?.formato !== 'pratichine' || !Array.isArray(j.pratiche)) throw new Error('Il file non è un archivio di Pratichine.');
  return j.pratiche.filter(p => p && /^[\w-]{8,64}$/.test(p.id) && Number.isFinite(p.agg)).map(p => ({
    id: p.id, creata: Number(p.creata) || p.agg, agg: p.agg, sinc: 0,
    ...(PULIZIA[p.tipo] ? { tipo: p.tipo } : {}), ...(p.eliminata ? { eliminata: true } : {}),
    d: p.eliminata ? {} : (PULIZIA[p.tipo] || pulisci)(p.d) }));
}

// Per ogni pratica vince la modifica più recente. Ritorna quante sono cambiate qui.
export async function unisci(righe, daFoglio) {
  let n = 0;
  for (const r of righe) {
    const qui = pratiche.get(r.id);
    if (qui && qui.agg > r.agg) continue;
    if (qui && qui.agg === r.agg) {
      if (daFoglio && qui.sinc !== r.agg) { qui.sinc = r.agg; await scrivi(qui); }
      continue;
    }
    await scrivi({ ...r, sinc: daFoglio ? r.agg : 0 });
    n++;
  }
  return n;
}
