// Dal punto scelto all'indirizzo, con Nominatim (dati OpenStreetMap). Si inviano solo le coordinate.
// Regole del servizio: al massimo una richiesta al secondo, solo quando si sceglie un punto, e niente ricerche ripetute.
// https://operations.osmfoundation.org/policies/nominatim/
import { COMUNI } from './comuni.js';
import { metri } from './giro.js';

const BASE = 'https://nominatim.openstreetmap.org/', memoria = new Map(), pausa = () => new Promise(ok => setTimeout(ok, 1100));
let turno = Promise.resolve();
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'").toLowerCase().trim();

// Il nome del comune come nell'elenco ISTAT. Nominatim può mettere una frazione al posto del comune: vale solo ciò che è in elenco.
function comuneDi(a) {
  const sigla = /^IT-([A-Z]{2})$/.exec(a['ISO3166-2-lvl6'] || '')?.[1];
  const nota = COMUNI.some(c => c.sigla === sigla); // non lo sono le province nuove della Sardegna
  const nomi = [a.municipality, a.city, a.town, a.village].filter(Boolean).flatMap(n => [n, ...n.split(/\s*[/]\s*|\s+-\s+/)]).map(norm);
  for (const n of nomi) {
    const uguali = COMUNI.filter(c => norm(c.nome) === n), c = uguali.find(x => x.sigla === sigla) || (!nota && uguali.length === 1 ? uguali[0] : null);
    if (c) return c;
  }
  return null;
}
export function leggi(j, punto, comune = comuneDi(j?.address || {})) {
  const a = j?.address;
  if (!a || a.country_code !== 'it') return null;
  const corto = s => (s || '').trim().slice(0, 120);
  // Dentro una città il nome della frazione vicina non serve, e spesso è sbagliato.
  const quartiere = a.suburb || a.quarter || a.neighbourhood;
  const frazione = !quartiere && [a.hamlet, a.isolated_dwelling, a.locality, !a.town && !a.city && a.village].find(x => x && norm(x) !== norm(comune?.nome || ''));
  const via = corto(a.road || a.pedestrian || a.square || a.place);
  // Un civico lontano è di un'altra casa: meglio lasciarlo da scrivere.
  const vicino = metri(punto, [Number(j.lat), Number(j.lon)]) <= 100;
  const r = { comune: comune?.voce || '', contrada: corto(frazione), via, civico: via && vicino ? corto(a.house_number) : '' };
  return r.comune || r.via ? r : null;
}
// Restituisce comune, contrada, via e civico, oppure null se lì non risulta un indirizzo. Senza rete dà errore.
export function trova(punto) {
  const [lat, lon] = punto.map(x => x.toFixed(5)), k = lat + ',' + lon;
  if (memoria.has(k)) return memoria.get(k);
  const chiedi = async zoom => {
    const r = await fetch(`${BASE}reverse?format=jsonv2&layer=address&zoom=${zoom}&accept-language=it&lat=${lat}&lon=${lon}`,
      { signal: AbortSignal.timeout(10000), referrerPolicy: 'origin' });
    if (!r.ok) throw new Error('Servizio non disponibile');
    return r.json();
  };
  const esito = turno.then(async () => {
    const j = await chiedi(18);
    if (j.address?.country_code !== 'it' || comuneDi(j.address)) return leggi(j, punto);
    // Nelle frazioni a volte manca il comune: si chiede a parte.
    await pausa();
    return leggi(j, punto, comuneDi((await chiedi(10)).address || {}));
  });
  memoria.set(k, esito);
  esito.catch(() => memoria.delete(k));
  turno = esito.catch(() => {}).then(pausa);
  return esito;
}

// Ditte con questo nome presenti su OpenStreetMap, con i recapiti se ci sono. Si cerca solo premendo il pulsante.
const cercate = new Map();
export function cercaDitte(q) {
  const k = norm(q);
  if (cercate.has(k)) return cercate.get(k);
  const esito = turno.then(async () => {
    let r;
    try { r = await fetch(`${BASE}search?format=jsonv2&layer=poi&countrycodes=it&addressdetails=1&extratags=1&limit=6&accept-language=it&q=${encodeURIComponent(q.slice(0, 150))}`, { signal: AbortSignal.timeout(10000), referrerPolicy: 'origin' }); } catch { throw new Error('Ricerca non riuscita: controlla la connessione.'); }
    if (!r.ok) throw new Error('Il servizio di ricerca non risponde. Riprova tra poco.');
    const primo = (e, ...n) => String(n.map(x => e[x]).find(Boolean) || '').split(';')[0].trim().slice(0, 200);
    return (await r.json()).filter(x => x.name).map(x => {
      const e = x.extratags || {}, a = x.address || {}, c = comuneDi(a);
      return { nome: x.name.slice(0, 200), sigla: c?.sigla || '', comune: c?.nome || a.city || a.town || a.village || '', indirizzo: [[a.road, a.house_number].filter(Boolean).join(' '), [a.postcode, c?.voce || a.city || a.town || a.village].filter(Boolean).join(' ')].filter(Boolean).join(', '),
        tel: primo(e, 'phone', 'contact:phone', 'mobile', 'contact:mobile'), mail: primo(e, 'email', 'contact:email'), web: primo(e, 'website', 'contact:website', 'url'), piva: /^(IT)?\d{11}$/.test(e['ref:vatin'] || '') ? e['ref:vatin'].replace('IT', '') : '' };
    });
  });
  cercate.set(k, esito);
  esito.catch(() => cercate.delete(k));
  turno = esito.catch(() => {}).then(pausa);
  return esito;
}
