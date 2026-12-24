// Turnazione nazionale dei Vigili del Fuoco, 12/24 e 12/48: quattro turni (A-D) e otto salti.
// Il ciclo è di 32 giorni. Riferimento: 1 gennaio 2026, giorno B6 e notte A6, come nel turnario di FireOps.
const RIF = Date.UTC(2026, 0, 1), INDICE = 21, LETTERE = 'ABCD';
const resto = (n, m) => ((n % m) + m) % m;
const sigla = n => LETTERE[n % 4] + (Math.floor(n / 4) + 1);

// data 'AAAA-MM-GG'. La sigla (es. B6) è il turno in servizio con il gruppo che quel giorno fa salto.
export function turniDel(data) {
  const [a, m, g] = data.split('-').map(Number);
  const i = INDICE + Math.round((Date.UTC(a, m - 1, g) - RIF) / 864e5); // in UTC l'ora legale non conta
  return { giorno: sigla(resto(i, 32)), notte: sigla(resto(i - 1, 32)) };
}

// Cosa fa una persona in quella data: { fascia: 'giorno' | 'notte', salto } oppure null se è libera.
export function servizio(data, turno, salto) {
  if (!turno) return null;
  if (turno === 'G') {
    const g = new Date(data + 'T12:00').getDay();
    return g >= 1 && g <= 5 ? { fascia: 'giorno', salto: false } : null;
  }
  const t = turniDel(data);
  for (const fascia of ['giorno', 'notte']) if (t[fascia][0] === turno) return { fascia, salto: t[fascia][1] === String(salto) };
  return null;
}
