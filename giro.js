// Giro dei sopralluoghi di un giorno: ordine che fa meno strada, con partenza e rientro alla sede.
// Le distanze su strada arrivano da OSRM (dati OpenStreetMap). Si inviano solo coordinate, arrotondate a circa 100 metri.
export const DURATA = 45, MASSIMO = 4; // minuti per ogni sopralluogo, e quanti se ne riescono a fare in una mattina
const memoria = new Map();

export function metri([a, b], [c, d]) {
  const r = Math.PI / 180, s = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(s));
}

// Distanze tra tutti i punti. Senza rete, o se il servizio non risponde, si stimano dalla linea d'aria.
export async function distanze(punti) {
  const c = punti.map(([a, b]) => b.toFixed(3) + ',' + a.toFixed(3)).join(';');
  if (memoria.has(c)) return memoria.get(c);
  if (punti.length > 1 && punti.length <= 100) try {
    const r = await fetch(`https://router.project-osrm.org/table/v1/driving/${c}?annotations=distance,duration`, { signal: AbortSignal.timeout(8000), referrerPolicy: 'origin' });
    const j = r.ok ? await r.json() : {};
    if (j.code === 'Ok' && [j.distances, j.durations].every(m => m?.length === punti.length && m.every(x => x.length === punti.length && x.every(Number.isFinite)))) {
      const esito = { strada: true, m: j.distances, s: j.durations };
      memoria.set(c, esito);
      return esito;
    }
  } catch { /* si passa alla stima */ }
  const m = punti.map(p => punti.map(q => metri(p, q) * 1.4));
  return { strada: false, m, s: m.map(r => r.map(x => x / 12.5)) }; // circa 45 km/h
}

const lungo = (m, giro) => giro.reduce((t, x, i) => i ? t + m[giro[i - 1]][x] : 0, 0);
// `tappe` sono indici di m. Con la sede (indice) si parte e si torna lì; senza, si parte dalla tappa più comoda.
export function ordina(m, tappe, sede = null) {
  const chiudi = t => sede === null ? t : [sede, ...t, sede];
  let meglio = tappe, min = Infinity;
  const prova = t => { const l = lungo(m, chiudi(t)); if (l < min - 1e-6) { min = l; meglio = t; } };
  if (tappe.length <= 7) {
    const permuta = (fatte, restano) => { if (!restano.length) return prova(fatte); restano.forEach((x, i) => permuta([...fatte, x], restano.filter((_, k) => k !== i))); };
    permuta([], tappe);
  } else {
    // Troppe per provarle tutte: ogni volta la più vicina, poi si raddrizzano gli incroci.
    const restano = [...tappe], t = [restano.shift()];
    if (sede !== null) { restano.push(t.pop()); restano.sort((a, b) => m[sede][a] - m[sede][b]); t.push(restano.shift()); }
    while (restano.length) { restano.sort((a, b) => m[t.at(-1)][a] - m[t.at(-1)][b]); t.push(restano.shift()); }
    prova(t);
    for (let prima = Infinity; min < prima;) {
      prima = min;
      for (let i = 0; i < t.length; i++) for (let k = i + 1; k < t.length; k++) prova([...meglio.slice(0, i), ...meglio.slice(i, k + 1).reverse(), ...meglio.slice(k + 1)]);
    }
  }
  return { tappe: meglio, m: tappe.length ? lungo(m, chiudi(meglio)) : 0, giro: chiudi(meglio) };
}

// Quanta strada in più costa aggiungere `nuova` a ognuno dei giorni. `giorni`: [{ data, tappe }].
export function consiglia(m, giorni, nuova, sede = null) {
  return giorni.map(g => ({ ...g, piu: Math.max(0, sede === null ? Math.min(...g.tappe.map(x => m[x][nuova])) : ordina(m, [...g.tappe, nuova], sede).m - ordina(m, g.tappe, sede).m) }))
    .sort((a, b) => a.piu - b.piu || a.data.localeCompare(b.data));
}

// Google Maps accetta al massimo 9 tappe intermedie: i giri più lunghi si dividono in più collegamenti.
export function linkMappe(punti, sede) {
  const giro = [...(sede ? [sede] : [null]), ...punti, ...(sede ? [sede] : [])].map(p => p && p.join(',')), l = []; // null: si parte da dove si è
  for (let i = 0; i < giro.length - 1; i += 10) {
    const [da, ...t] = giro.slice(i, i + 11), a = t.pop();
    l.push('https://www.google.com/maps/dir/?' + new URLSearchParams({ api: '1', ...(da ? { origin: da } : {}), destination: a, ...(t.length ? { waypoints: t.join('|') } : {}), travelmode: 'driving' }));
  }
  return l;
}
