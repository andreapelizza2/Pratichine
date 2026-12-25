// Una ditta dalla partita IVA, e il suo sito web. Si cerca solo premendo il pulsante e si invia solo ciò che serve alla ricerca.
import { cercaDitte as mappa } from './indirizzo.js';
import { domanda } from './foglio.js';

const REGIONI = { 21: 'AL AT BI CN NO TO VB VC', 23: 'AO', 25: 'BG BS CO CR LC LO MB MI MN PV SO VA', 32: 'BZ TN', 34: 'BL PD RO TV VE VI VR', 36: 'GO PN TS UD', 42: 'GE IM SP SV',
  45: 'BO FC FE MO PC PR RA RE RN', 52: 'AR FI GR LI LU MS PI PO PT SI', 55: 'PG TR', 57: 'AN AP FM MC PU', 62: 'FR LT RI RM VT', 65: 'AQ CH PE TE', 67: 'CB IS', 72: 'AV BN CE NA SA',
  75: 'BA BR BT FG LE TA', 77: 'MT PZ', 78: 'CS CZ KR RC VV', 82: 'AG CL CT EN ME PA RG SR TP', 88: 'CA CI NU OG OR OT SS SU VS' };
const norm = s => (s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[’`'.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const FORME = /\b(srls?|snc|sas|spa|sapa|scarl|scrl|societa a responsabilita limitata( semplificata)?|societa per azioni|societa in (nome collettivo|accomandita semplice))\b/g;
const chiave = s => norm(s).replace(FORME, ' ').replace(/\s+/g, ' ').trim();

// Ragione sociale e sede legale: prima l'archivio europeo VIES, dallo script, poi il registro mondiale GLEIF.
// Restituisce null se la partita IVA non risulta da nessuna parte.
export async function daPiva(piva) {
  const [vies, gleif] = await Promise.allSettled([domanda({ piva }), registro(piva)]);
  const v = vies.value, g = gleif.value;
  if (v?.trovata && v.nome) return { nome: v.nome, indirizzo: v.indirizzo.replace(/\s*\n\s*/g, ', ').replace(/\s+/g, ' ') || g?.indirizzo || '', fonte: 'archivio europeo VIES' };
  if (g) return { ...g, fonte: 'registro GLEIF' };
  if (vies.status === 'rejected') throw vies.reason;
  return v?.trovata ? { nome: '', indirizzo: '', fonte: '' } : null;
}
async function registro(piva) {
  const r = await fetch(`https://api.gleif.org/api/v1/lei-records?filter[entity.registeredAs]=${piva}&filter[entity.legalAddress.country]=IT&page[size]=3`, { signal: AbortSignal.timeout(10000), referrerPolicy: 'no-referrer' });
  if (!r.ok) throw new Error('Registro non disponibile');
  const e = (await r.json()).data.map(x => x.attributes.entity).find(x => x.registeredAs === piva && x.status === 'ACTIVE');
  if (!e) return null;
  const a = e.legalAddress, sigla = (a.region || '').slice(3);
  return { nome: e.legalName.name.slice(0, 200), indirizzo: [(a.addressLines || []).join(', '), [a.postalCode, a.city, sigla].filter(Boolean).join(' ')].filter(Boolean).join(', ').slice(0, 200) };
}

// Elenchi della cartella ditte/, uno per regione: nome, cap, comune e sito, da Overture Maps. La ricerca si fa qui, senza inviare nulla.
async function daElenchi(k, indirizzo) {
  const sigla = /\b([A-Z]{2})\)?\s*$/.exec(indirizzo)?.[1], regione = Object.keys(REGIONI).find(r => REGIONI[r].split(' ').includes(sigla));
  const testi = await Promise.all((regione ? [regione] : Object.keys(REGIONI)).map(r => fetch(`ditte/${r}.txt`).then(x => { if (!x.ok) throw new Error('Elenco non disponibile'); return x.text(); })));
  const dove = ' ' + norm(indirizzo) + ' ', voti = [];
  for (const riga of testi.join('').split('\n')) {
    const [nome, cap, comune, web] = riga.split('\t');
    if (!web) continue;
    const n = chiave(nome), uguale = n === k, simile = n.length > 5 && (k.startsWith(n + ' ') || n.startsWith(k + ' ')), qui = (cap && dove.includes(' ' + cap + ' ')) || dove.includes(' ' + norm(comune) + ' ');
    if ((uguale || simile) && (qui || uguale)) voti.push([(uguale ? 0 : 1) + (qui ? 0 : 2), web, qui]);
  }
  return voti.sort((a, b) => a[0] - b[0]).map(([, web, qui]) => ({ web, qui }));
}
/**
 * Il sito della ditta. Vale come sicuro solo se la pagina riporta la partita IVA, e lo controlla lo script.
 * Senza conferma si propone soltanto un sito della stessa ditta nello stesso comune.
 */
export async function cercaSito({ piva, nome, indirizzo }) {
  const k = chiave(nome);
  if (k.length < 3) return null;
  const citta = norm(indirizzo), [elenchi, osm] = await Promise.allSettled([daElenchi(k, indirizzo || ''), mappa(nome)]);
  const noti = [...(elenchi.value || []), ...(osm.value || []).filter(d => d.web && chiave(d.nome) === k).map(d => ({ web: d.web, qui: !!d.comune && citta.includes(norm(d.comune)) }))];
  const unito = k.replace(/ /g, ''), prove = unito.length <= 30 ? [unito + '.it', unito + '.com', ...(k.includes(' ') ? [k.replace(/ /g, '-') + '.it'] : [])] : [];
  const siti = [...new Set([...noti.slice(0, 3).map(x => x.web.replace(/^https?:\/\//i, '').replace(/\/$/, '')), ...prove])].slice(0, 6);
  if (piva && siti.length) {
    const r = await domanda({ sito: { piva, siti } }).catch(() => null);
    if (r?.trovato) return { web: r.trovato, sicuro: true };
  }
  const vicino = noti.find(x => x.qui);
  return vicino ? { web: vicino.web, sicuro: false } : null;
}
