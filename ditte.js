// Ricerca delle ditte per nome, su più fonti insieme. Parte solo premendo il pulsante e invia solo il testo cercato.
// 1. Gli elenchi della cartella ditte/, da Overture Maps: installatori e ditte di gas ed edilizia, anche piccoli. Non escono dal sito.
// 2. Il registro mondiale GLEIF (codici LEI): dà la partita IVA, soprattutto delle società.
// 3. OpenStreetMap.
import { cercaDitte as mappa } from './indirizzo.js';
import { pivaValida } from './contatti.js';

const REGIONI = { 21: 'AL AT BI CN NO TO VB VC', 23: 'AO', 25: 'BG BS CO CR LC LO MB MI MN PV SO VA', 32: 'BZ TN', 34: 'BL PD RO TV VE VI VR', 36: 'GO PN TS UD', 42: 'GE IM SP SV',
  45: 'BO FC FE MO PC PR RA RE RN', 52: 'AR FI GR LI LU MS PI PO PT SI', 55: 'PG TR', 57: 'AN AP FM MC PU', 62: 'FR LT RI RM VT', 65: 'AQ CH PE TE', 67: 'CB IS', 72: 'AV BN CE NA SA',
  75: 'BA BR BT FG LE TA', 77: 'MT PZ', 78: 'CS CZ KR RC VV', 82: 'AG CL CT EN ME PA RG SR TP', 88: 'CA CI NU OG OR OT SS SU VS' };
export const regioneDi = sigla => Object.keys(REGIONI).find(r => REGIONI[r].split(' ').includes(sigla)) || '';

const norm = s => (s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[’`'.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const FORME = /\b(srls?|snc|sas|spa|sapa|scarl|scrl|societa a responsabilita limitata( semplificata)?|societa per azioni|societa in (nome collettivo|accomandita semplice))\b/g;
const chiave = s => norm(s).replace(FORME, ' ').replace(/\s+/g, ' ').trim();
const maiuscole = s => s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[^\p{L}])\p{L}/gu, x => x.toUpperCase()) : s;

const letti = new Map();
function elenco(r) {
  if (!letti.has(r)) {
    const l = fetch(`ditte/${r}.txt`, { signal: AbortSignal.timeout(30000) }).then(x => { if (!x.ok) throw new Error('Elenco non disponibile'); return x.text(); })
      .then(t => t.split('\n').filter(Boolean).map(riga => { const [nome, via, cap, comune, tel = '', web = ''] = riga.split('\t'); return { nome, comune, indirizzo: [maiuscole(via || ''), [cap, comune].filter(Boolean).join(' ')].filter(Boolean).join(', '), tel, web, testo: norm(nome) + ' ' + norm(comune) }; }));
    letti.set(r, l);
    l.catch(() => letti.delete(r));
  }
  return letti.get(r);
}
async function aperti(parole, regione) {
  const l = await Promise.all((regione ? [regione] : Object.keys(REGIONI)).map(elenco));
  return l.flat().filter(d => parole.every(p => d.testo.includes(p)));
}
async function registro(q, parole) {
  const r = await fetch(`https://api.gleif.org/api/v1/lei-records?filter[fulltext]=${encodeURIComponent(q.slice(0, 150))}&filter[entity.legalAddress.country]=IT&page[size]=30`, { signal: AbortSignal.timeout(10000), referrerPolicy: 'no-referrer' });
  if (!r.ok) throw new Error('Registro non disponibile');
  return (await r.json()).data.map(x => x.attributes.entity).filter(e => e.status === 'ACTIVE').map(e => {
    const a = e.legalAddress, comune = maiuscole(a.city || '');
    return { nome: e.legalName.name.slice(0, 200), sigla: (a.region || '').slice(3), comune, indirizzo: [maiuscole((a.addressLines || []).join(', ')), [a.postalCode, comune].filter(Boolean).join(' ')].filter(Boolean).join(', '),
      piva: pivaValida(e.registeredAs || '') ? e.registeredAs : '' };
  }).filter(d => { const t = norm(d.nome) + ' ' + norm(d.comune); return parole.every(p => t.includes(p)); });
}

// `regione` vuota: tutta Italia. Restituisce { ditte, altre, mancano }: quante non sono mostrate e se una fonte non ha risposto.
export async function cerca(q, regione, quante = 12) {
  const parole = chiave(q).split(' ').filter(Boolean), k = parole.join(' ');
  if (k.length < 3) throw new Error('Scrivi un nome un po’ più lungo.');
  const esiti = await Promise.allSettled([aperti(parole, regione), registro(k, parole), mappa(q)]);
  if (esiti.every(e => e.status === 'rejected')) throw new Error('Ricerca non riuscita: controlla la connessione.');
  // La stessa ditta su più fonti diventa una voce sola, con i dati che si completano.
  const uniche = new Map();
  for (const d of esiti.flatMap(e => e.value || [])) {
    const id = chiave(d.nome) + '|' + norm(d.comune || d.indirizzo), gia = uniche.get(id);
    if (gia) { for (const c of ['indirizzo', 'tel', 'mail', 'web', 'piva']) gia[c] ||= d[c]; } else uniche.set(id, { ...d });
  }
  // Prima la regione di chi cerca, poi il nome più simile.
  const lontana = d => regione && d.sigla && regioneDi(d.sigla) !== regione ? 10 : 0;
  const voto = d => lontana(d) + (() => { const n = chiave(d.nome); return n === k ? 0 : n.startsWith(k) ? 1 : parole.every(p => n.includes(p)) ? 2 : 3; })();
  const l = [...uniche.values()].map(d => [voto(d), d]).sort((a, b) => a[0] - b[0] || a[1].nome.localeCompare(b[1].nome, 'it')).map(x => x[1]);
  return { ditte: l.slice(0, quante), altre: Math.max(0, l.length - quante), mancano: esiti.some(e => e.status === 'rejected') };
}
