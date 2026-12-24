// Promemoria del DM 14 maggio 2004 (depositi di GPL fino a 13 m³) nel testo modificato dal DM 4 marzo 2014.
// Fasce: fino a 0,3, 3, 5 e 13 m³. Se cambia il decreto si aggiornano questi numeri.
const FASCE = [
  { fino: 0.3, nome: 'fino a 0,3 m³', fabbricati: '2,5', pubblico: '5', protezione: '1,5', estintori: 'un estintore da almeno 4 kg, 13A 89B-C' },
  { fino: 3, nome: 'oltre 0,3 e fino a 3 m³', fabbricati: '5', pubblico: '10', protezione: '3', estintori: 'almeno due estintori da 4 kg, 13A 89B-C' },
  { fino: 5, nome: 'oltre 3 e fino a 5 m³', fabbricati: '7,5', pubblico: '15', protezione: '3', estintori: 'almeno due estintori da 4 kg, 13A 89B-C' },
  { fino: 13, nome: 'oltre 5 e fino a 13 m³', fabbricati: '15', pubblico: '22', protezione: '6', estintori: 'almeno due estintori da 6 kg, 21A 113B-C' },
];
export const numero = v => { const n = Number(String(v || '').replace(',', '.')); return n > 0 ? n : 0; };
export const AUTOCISTERNA = { serbatoio: 3, fabbricati: 5 }; // metri, punti 7.4 e 7.5

// Righe [voce, regola] per la capacità del deposito, oppure null se non si applica.
export function regola(d) {
  const m3 = numero(d.b_m3), f = FASCE.find(x => m3 <= x.fino);
  if (!m3 || !f) return null;
  const interrato = d.b_posa === 'Interrato', ricoperto = d.b_posa === 'Ricoperto';
  return { nome: f.nome, righe: [
    ['Categoria (DPR 151/2011, attività 4)', m3 <= 0.3 ? 'da verificare: la soglia è 0,3 m³' : m3 <= 5 ? 'A' : 'B'],
    ['Da fabbricati, fognature, fonti di accensione (7.1)', f.fabbricati + ' m'],
    ['Da locali pubblici e luoghi di riunione (7.1)', f.pubblico + ' m'],
    ['Riduzione delle distanze (7.2)', 'fino alla metà con interramento o muro, nei casi previsti'],
    ['Distanza di protezione dal confine (8)', f.protezione + ' m'],
    ['Autocisterna (7.4 e 7.5)', `almeno ${AUTOCISTERNA.serbatoio} m dal serbatoio e ${AUTOCISTERNA.fabbricati} m dai fabbricati`],
    ['Recinzione, se richiesta (9)', 'alta almeno 1,8 m, a 1 m dagli elementi pericolosi, porta verso l’esterno con chiusura'],
    ['Vegetazione (10)', interrato || ricoperto ? 'niente alberi di alto fusto entro 5 m, o 1 m con barriera contro le radici' : 'area sgombra per 5 m, oppure muretto da 0,5 m alla base della recinzione'],
    ['Estintori (15)', f.estintori],
    ...(m3 > 5 && !interrato && !ricoperto ? [['Naspo (16)', 'almeno uno DN 25']] : []),
  ] };
}
