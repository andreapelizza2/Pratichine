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

// Promemoria del DM 8 novembre 2019 (centrali termiche a gas oltre 35 kW).
export function regolaCentrale(d) {
  const q = numero(d.t_kw), aperto = d.t_dove === 'All’aperto', esterno = d.t_dove === 'Locale esterno', gpl = d.t_gas === 'GPL', oltre = q > 116;
  if (q <= 35) return null;
  const profondo = d.t_quota === 'Interrato tra -5 e -10 m', fuori = d.t_quota === 'Fuori terra', rilevatore = d.l_rilevatore === 'si';
  const altezza = (esterno ? [2, 2, 2.3, 2.6] : [2, 2.3, 2.6, 2.9])[q <= 116 ? 0 : q <= 350 ? 1 : q <= 580 ? 2 : 3];
  const ridotta = !esterno && altezza > 2 ? altezza - 0.3 : altezza;
  const k = profondo ? 0.002 : fuori ? 0.001 : 0.0015, z = !rilevatore || profondo ? 1 : fuori ? 0.8 : 0.9;
  const aerazione = d.t_quota && d.t_dove ? Math.max(k * z * q, esterno ? 0 : gpl ? 0.5 : 0.3) : 0;
  const m = (n, c = 2) => n.toLocaleString('it-IT', { minimumFractionDigits: c, maximumFractionDigits: 3 });
  const avvisi = aperto ? [] : [d.t_dove && numero(d.l_altezza) && numero(d.l_altezza) < ridotta - 1e-9 && `L’altezza è sotto il minimo di ${m(ridotta)} m.`,
    d.t_dove && numero(d.l_altezza) >= ridotta - 1e-9 && numero(d.l_altezza) < altezza - 1e-9 && `L’altezza è sotto ${m(altezza)} m: è ammessa solo con aerazione doppia o rivelatore di gas.`,
    aerazione && numero(d.l_aer) && numero(d.l_aer) < aerazione - 1e-9 && `L’aerazione è sotto il minimo di ${m(aerazione)} m².`,
    esterno && profondo && 'Un locale esterno non può stare sotto i 5 m di profondità.'].filter(Boolean);
  return { nome: `${m(q, 0)} kW`, avvisi, righe: [
    ['Categoria (DPR 151/2011, attività 74)', !oltre ? 'non soggetta: la soglia è 116 kW' : q <= 350 ? 'A' : q <= 700 ? 'B' : 'C'],
    ...(aperto ? [['Distanza dalla parete (3.1)', '0,6 m, oppure parete REI/EI 30 senza aperture entro 0,5 m ai lati e 1 m sopra']] : !d.t_dove ? [['Locale', 'indica dove è installata nel passo 1']] : [
      ['Quota del pavimento', esterno ? 'non sotto -5 m (3.2.2)' : 'non sotto -10 m (3.3.2)'],
      ['Altezza minima', m(altezza) + ' m' + (ridotta < altezza ? `, o ${m(ridotta)} m con aerazione doppia o rivelatore di gas` : '')],
      ['Aerazione minima', aerazione ? m(aerazione) + ' m²' + (rilevatore && !profondo ? ', ridotta per il rivelatore di gas' : '') : 'indica la quota del locale nel passo 1'],
      ...(esterno ? [] : [['Resistenza al fuoco (3.3.3)', oltre ? 'strutture R 120, pareti REI/EI 120' : 'strutture R 60, pareti REI/EI 60'],
        ['Porta verso l’interno (3.3.5)', oltre ? 'EI 60, con disimpegno di tipo 3' : 'EI 30, con disimpegno di tipo 1']]),
      ['Verso della porta', oltre ? 'verso l’esterno' : 'libero fino a 116 kW']]),
    ...(gpl ? [['GPL, distanza da cavità e aperture interrate (2.1)', (aperto || esterno ? (oltre ? '5' : '2,5') : (oltre ? '4,5' : '2')) + ' m']] : []),
  ] };
}
