// Struttura della scheda, ricavata dalla check list cartacea e dagli audio che la spiegano.
// tipo: text, tel, email, date, num, area (testo lungo), sn (sì/no), uno (una scelta), piu (più scelte),
// note (elenco di note rosse), firma (tratti disegnati). Un gruppo con `su` lo disegna app.js.
const sn = (k, l, extra) => ({ k, l, t: 'sn', ...extra });
const tx = (k, l, extra) => ({ k, l, t: 'text', ...extra });

// Il terzo valore dice per quale impianto serve la voce: GPL, CT (centrale termica) o tutti e due.
export const GPL = 'Deposito GPL', CT = 'Centrale termica';
const DOC = [
  ['d_scia', 'SCIA'],
  ['d_antincendio', 'Dichiarazione conformità sicurezza antincendio'],
  ['d_serbatoio', 'Certificazione installazione serbatoio', GPL],
  ['d_planimetria', 'Planimetria distanze sicurezza autocisterna', GPL],
  ['d_9860', 'Dichiarazione conformità 37/2008 (9860)', GPL],
  ['d_7129', 'Dichiarazione conformità 37/2008 (7129 / 7131)', GPL],
  ['d_ct_plan', 'Planimetria del locale con accessi e aperture', CT],
  ['d_ct_gas', 'Dichiarazione conformità 37/2008, impianto del gas', CT],
  ['d_ct_ele', 'Dichiarazione conformità 37/2008, impianto elettrico', CT],
  ['d_ct_term', 'Dichiarazione conformità 37/2008, impianto termico e scarico fumi', CT],
  ['d_ct_tenuta', 'Prova di tenuta dell’impianto del gas', CT],
  ['d_ct_rei', 'Certificazioni di resistenza al fuoco di strutture e porte', CT],
];

export const SOGGETTI = [
  ['prop', 'Ditta / proprietario'],
  ['tec', 'Tecnico delegato (procura)'],
  ['gas', 'Ditta gas rifornimento', GPL],
  ['add', 'Ditta impianto adduzione (9860)', GPL],
  ['int', 'Ditta impianto interno (7129 / 7131)', GPL],
  ['riq', 'Ditta riqualificazione serbatoio', GPL],
  ['ins', 'Installatore della centrale termica', CT],
  ['man', 'Manutentore / terzo responsabile', CT],
  ['altro', 'Inquilino, vicino di casa o altro'],
];

export const ESITI = ['Idoneo', 'Integrazioni', 'Non idoneo'];
export const PASSI = ['Documenti', 'Visita', 'Conclusioni', 'Integrazioni', 'Revisione']; // gli ultimi due solo se la pratica va in revisione
// Termine per le integrazioni e giorno dell'avviso, contati dalla richiesta. Per l'email vedi anche google/Codice.gs.
export const LIMITE = 45, PREAVVISO = 40;
// Giorni nel cestino prima della cancellazione definitiva, e quando il pallino diventa rosso.
export const CESTINO = 30, CESTINO_AVVISO = 25;

export const SEZIONI = [
  { id: 'pratica', passo: 1, titolo: 'Pratica', gruppi: [
    { campi: [
      { k: 'impianto', l: 'Impianto', t: 'uno', o: [GPL, CT], w: 4 },
      { k: 'tipo', l: 'Tipo di pratica', t: 'piu', o: ['SCIA', 'Voltura', 'Cambio fornitore', 'Nuovo impianto'], w: 4 },
      tx('numero', 'Pratica di prevenzione n°'), tx('protocollo', 'N° protocollo'),
      { k: 'data', l: 'Del', t: 'date' } ] },
    { titolo: 'Indirizzo', campi: [
      tx('coordinate', 'Coordinate', { w: 4, gps: true, ph: '44.12345, 12.12345' }),
      tx('comune', 'Comune', { w: 2, elenco: true, ph: 'Scrivi le prime lettere' }), tx('contrada', 'Contrada / frazione', { w: 2 }),
      tx('via', 'Via / piazza', { w: 3 }), tx('civico', 'N°') ] } ] },

  { id: 'soggetti', passo: 1, titolo: 'Soggetti', gruppi: SOGGETTI.map(([p, titolo, per]) => ({ titolo, per, campi: [
    tx(p + '_cognome', 'Cognome'), tx(p + '_nome', 'Nome'),
    { k: p + '_tel', l: 'Telefono', t: 'tel' }, { k: p + '_mail', l: 'Mail', t: 'email' },
    sn(p + '_ci', 'Carta d’identità'), ...(p === 'tec' ? [] : [tx(p + '_rif', 'Referente della ditta')]) ] })) },

  { id: 'bombolone', per: GPL, passo: 1, titolo: 'Bombolone', gruppi: [
    { campi: [
      { k: 'b_m3', l: 'Capacità (m³)', t: 'num' }, tx('b_tipo', 'Tipo', { ph: 'C1, C2…' }),
      tx('b_marca', 'Marca / costruttore'), { k: 'b_anno', l: 'Anno', t: 'num' },
      tx('b_matricola', 'Matricola'), tx('b_fabbrica', 'Matricola di fabbrica'), tx('b_altre', 'Altre matricole', { w: 2 }),
      { k: 'b_posa', l: 'Posizione', t: 'uno', o: ['Interrato', 'Fuori terra', 'Ricoperto'], w: 4 },
      sn('b_radicale', 'Protezione radicale', { w: 2 }), sn('b_comodato', 'In comodato d’uso', { w: 2 }),
      { k: 'b_note', l: 'Note', t: 'area', w: 4 } ] } ] },

  { id: 'centrale', per: CT, passo: 1, titolo: 'Centrale termica', gruppi: [
    { campi: [
      { k: 't_kw', l: 'Portata termica totale (kW)', t: 'num', w: 2 }, { k: 't_apparecchi', l: 'Quanti apparecchi', t: 'num', w: 2 },
      { k: 't_gas', l: 'Combustibile', t: 'uno', o: ['Metano', 'GPL'], w: 4 },
      { k: 't_dove', l: 'Installazione', t: 'uno', o: ['All’aperto', 'Locale esterno', 'Locale nel fabbricato'], w: 4 },
      { k: 't_quota', l: 'Quota del locale', t: 'uno', o: ['Fuori terra', 'Seminterrato', 'Interrato fino a -5 m', 'Interrato tra -5 e -10 m'], w: 4 },
      { k: 't_note', l: 'Note', t: 'area', w: 4 } ] } ] },

  { id: 'documenti', passo: 1, titolo: 'Documenti', gruppi: [
    { titolo: 'Analisi dei documenti', righe: true, campi: DOC.flatMap(([k, l, per]) => [
      sn(k, l, { doc: 1, per }), { k: k + '_data', l: 'Data', t: 'date', di: k, eti: l + ', data', per }]) },
    { su: 'bozza', per: CT, campi: [] },
    { campi: [{ k: 'd_note', l: 'Note alla documentazione tecnica', t: 'area', w: 4 }] },
    { titolo: 'Note rosse', su: 'rosse', campi: [{ k: 'rosse', l: 'Note rosse', t: 'note' }] } ] },

  { id: 'impegni', passo: 1, titolo: 'Impegni', scheda: 'Programma sopralluogo', gruppi: [] }, // disegnata da app.js: gli impegni sono voci a parte

  { id: 'sopralluogo', passo: 2, titolo: 'Sopralluogo', gruppi: [
    { titolo: 'Note rosse da controllare sul posto', su: 'verifica', campi: [] },
    { titolo: 'Dichiarazioni non ancora verificate', su: 'verificare', campi: [] },
    { per: GPL, titolo: 'Posizione del bombolone', su: 'convalida', campi: [ // si riempiono con il GPS, da app.js
      tx('s_pos', 'Posizione rilevata sul posto'), tx('s_pos_quando', 'Convalidata il'), { k: 's_pos_prec', l: 'Precisione (m)', t: 'num' } ] },
    { per: GPL, titolo: 'Planimetria e autocisterna', righe: true, campi: [
      sn('s_planimetria', 'I luoghi corrispondono alla planimetria'), sn('s_autocisterna', 'L’autocisterna può stare dove è disegnata') ] },
    { per: GPL, campi: [
      { k: 's_auto_serb', l: 'Autocisterna - serbatoio (m)', t: 'num', w: 2 }, { k: 's_auto_fabb', l: 'Autocisterna - fabbricati (m)', t: 'num', w: 2 },
      { k: 's_auto_note', l: 'Differenze rispetto alla planimetria', t: 'area', w: 4 } ] },
    { per: GPL, titolo: 'Copritorrino', campi: [
      { k: 's_copritorrino', l: 'Materiale', t: 'uno', o: ['Metallo', 'Plastica', 'Cemento'], w: 4 } ] },
    { per: GPL, titolo: 'Attorno al deposito', righe: true, campi: [
      sn('s_equipotenziali', 'Equipotenziali'), sn('s_lucchetti', 'Lucchetti'), sn('s_picchetti', 'Picchetti'),
      sn('s_coperchio', 'Coperchio in plastica del serbatoio'), sn('s_fioriere', 'Fioriere / cordoli'), sn('s_alberi', 'Alberi'),
      sn('s_estintori', 'Estintori') ] },
    { per: GPL, campi: [
      { k: 's_est_n', l: 'Quanti estintori', t: 'num' }, tx('s_estintori_note', 'Tipo e scadenza estintori', { w: 2 }), { k: 's_recinzione', l: 'Altezza recinzione (m)', t: 'num' },
      { k: 's_cartelli', l: 'Cartelli', t: 'piu', o: ['Usurati', 'Non presenti', 'Mancano scritte'], w: 4 },
      { k: 's_note', l: 'Note al sopralluogo', t: 'area', w: 4 } ] },
    { per: GPL, titolo: 'Regola tecnica', su: 'regola', campi: [] } ] },

  { id: 'interna', per: GPL, passo: 2, titolo: 'Parte interna', gruppi: [
    { titolo: 'Al controllo vengono esposte le dichiarazioni 37/2008?', evid: true, righe: true, campi: [
      sn('i_esposte_9860', 'UNI 9860 (tubo di adduzione)'), sn('i_esposte_7129', 'UNI 7129 / 7131 (impianto interno)') ] },
    { titolo: 'Impianto interno UNI 7129 / UNI 7131', righe: true, campi: [
      sn('i_dico', 'Dichiarazione di conformità 37/2008 (di chi ha fatto l’impianto)'),
      sn('i_rispondenza', 'Rispondenza (di chi ha controllato un impianto non suo)') ] },
    { titolo: 'Caldaia', campi: [
      tx('c_modello', 'Modello'), tx('c_costruttore', 'Costruttore'),
      { k: 'c_anno', l: 'Anno', t: 'num' }, { k: 'c_kw', l: 'kW', t: 'num' } ] },
    { titolo: 'Piano cottura', campi: [
      tx('p_modello', 'Modello'), { k: 'p_fuochi', l: 'Quanti fuochi', t: 'num' },
      { k: 'p_anno', l: 'Anno', t: 'num' }, { k: 'p_kw', l: 'kW', t: 'num' } ] },
    { titolo: 'Fori di areazione', righe: true, campi: [
      sn('f_tecnologico', 'C’è il foro nel locale tecnologico'), sn('f_cucina', 'C’è il foro in cucina'),
      sn('f_stesso', 'Caldaia e piano cottura sono nello stesso locale'), sn('f_fori', 'Ci sono i fori in quel locale') ] },
    { campi: [{ k: 'i_altri', l: 'Altri utilizzatori (specificare)', t: 'area', w: 4 }] } ] },

  // Bozza ricavata dal DM 8 novembre 2019, da far verificare: per cambiare una voce basta modificare la sua riga.
  // "Sì" vuol dire a posto. `se` mostra la voce solo dove serve.
  { id: 'locale', per: CT, passo: 2, titolo: 'Locale e impianto', gruppi: [
    { su: 'bozza', campi: [] },
    { titolo: 'Locale', righe: true, se: d => d.t_dove !== 'All’aperto', campi: [
      sn('l_uso', 'Il locale è usato solo per la centrale termica'),
      sn('l_quota', 'La quota del pavimento è ammessa'),
      sn('l_parete', 'Parete esterna di almeno il 10% del perimetro', { se: d => d.t_dove !== 'Locale esterno' }),
      sn('l_rei', 'Strutture e pareti hanno la resistenza al fuoco richiesta', { se: d => d.t_dove !== 'Locale esterno' }),
      sn('l_materiali', 'Il locale è in materiale incombustibile'),
      sn('l_spazi', 'Gli apparecchi si raggiungono per regolazione e manutenzione'),
      sn('l_accesso', 'Accesso dall’esterno o da disimpegno ammesso'),
      sn('l_porta', 'Porta di almeno 2 × 0,6 m, apribile verso l’esterno'),
      sn('l_porta_rei', 'Se la porta dà all’interno, è resistente al fuoco', { se: d => d.t_dove !== 'Locale esterno' }) ] },
    { titolo: 'Aerazione', righe: true, se: d => d.t_dove !== 'All’aperto', campi: [
      sn('l_aer_libere', 'Aperture permanenti, su parete esterna e non ostruite'),
      sn('l_aer_basse', 'GPL: almeno due terzi delle aperture a filo pavimento', { se: d => d.t_gas !== 'Metano' }),
      sn('l_rilevatore', 'C’è un rivelatore di gas con elettrovalvola esterna') ] },
    { titolo: 'Installazione all’aperto', righe: true, se: d => !d.t_dove || d.t_dove === 'All’aperto', campi: [
      sn('l_aperto', 'A 0,6 m dalla parete, oppure parete REI/EI 30 senza aperture vicine') ] },
    { titolo: 'Misure', se: d => d.t_dove !== 'All’aperto', campi: [
      { k: 'l_altezza', l: 'Altezza del locale (m)', t: 'num', w: 2 }, { k: 'l_aer', l: 'Superficie di aerazione (m²)', t: 'num', w: 2 } ] },
    { titolo: 'Gas, elettricità e sicurezza', righe: true, campi: [
      sn('l_cavita', 'GPL: rispettata la distanza da cavità e aperture interrate', { se: d => d.t_gas !== 'Metano' }),
      sn('l_valvola', 'Valvola del gas esterna, visibile, a chiusura rapida'),
      sn('l_tubi', 'Tubazioni in guaina o alloggiamento dove richiesto'),
      sn('l_interruttore', 'Interruttore elettrico generale fuori dal locale'),
      sn('l_segnali', 'Segnaletica di valvola e interruttore'),
      sn('l_estintore', 'Estintore 34A 144B all’uscita del locale'),
      sn('l_estintori', 'Altri estintori per gli apparecchi oltre 15 m dall’accesso'),
      sn('l_manutenzione', 'Manutenzione documentata') ] },
    { campi: [{ k: 'l_note', l: 'Note al sopralluogo', t: 'area', w: 4 }] },
    { titolo: 'Regola tecnica', su: 'regola', campi: [] } ] },

  { id: 'esito', passo: 3, titolo: 'Esito visita', gruppi: [ { campi: [
    { k: 'v_data', l: 'Data della visita', t: 'date', w: 2 },
    { k: 'v_esito', l: 'Esito', t: 'uno', o: ESITI, nomi: { Integrazioni: `In revisione, ${LIMITE} giorni con integrazioni` }, w: 4 },
    { k: 'v_commento', l: 'Commento (serve se non è idoneo)', t: 'area', w: 4 } ] } ] },

  // Si firma quando la visita chiede integrazioni. Non chiude la pratica: tiene una copia di quello che si è firmato.
  { id: 'verbale', passo: 3, titolo: 'Verbale di revisione', gruppi: [
    { su: 'verbale', campi: [
      { k: 'r_note', l: 'Osservazioni', t: 'area', w: 4 }, { k: 'r_chieste', l: 'Integrazioni richieste', t: 'area' }, { k: 'r_dal', l: 'Chieste il', t: 'date' },
      tx('r_nome', 'Nome e cognome'), tx('r_ruolo', 'Qualifica e Comando'), tx('r_mail', 'Mail istituzionale'), tx('r_luogo', 'Luogo'), tx('r_quando', 'Firmato il'),
      { k: 'r_firma', l: 'Firma', t: 'firma' }, tx('r_inviato', 'Inviato a') ] } ] },

  { id: 'integrazioni', passo: 4, titolo: 'Integrazioni', gruppi: [
    { titolo: 'Richiesta', campi: [
      { k: 'n_chieste', l: 'Cosa si chiede', col: 'Integrazioni - Richiesta - Cosa si chiede, una voce per riga', t: 'area', voci: true, w: 4 },
      { k: 'n_dal', l: 'Chieste il', t: 'date', w: 2 }, { k: 'n_arrivate', l: 'Ricevute il', t: 'date', w: 2 } ] },
    { su: 'scadenza', campi: [sn('n_tecnico', 'Avvisa anche il tecnico delegato')] } ] },

  // `col` tiene il nome della colonna che c'è già nel foglio.
  { id: 'revisione', passo: 5, titolo: 'Revisione', gruppi: [ { campi: [
    { k: 'n_esito', l: 'Esito finale', col: 'Integrazioni - Valutazione - Esito finale', t: 'uno', o: [ESITI[0], ESITI[2]], w: 4 },
    { k: 'n_commento', l: 'Commento (serve se non è idoneo)', col: 'Integrazioni - Valutazione - Commento (serve se non è idoneo)', t: 'area', w: 4 } ] } ] },

  // Sta nel passo 3, oppure nel 5 se c'è la revisione: lo decide sezioniDi.
  { id: 'conclusione', passo: 3, titolo: 'Conclusione', scheda: 'Firma e documento', gruppi: [
    { titolo: 'Firma', su: 'firma', campi: [
      tx('f_nome', 'Nome e cognome'), tx('f_ruolo', 'Qualifica e Comando'), tx('f_luogo', 'Luogo'), tx('f_quando', 'Firmato il'),
      { k: 'f_firma', l: 'Firma', t: 'firma' } ] } ] },
];

export const CAMPI = SEZIONI.flatMap(s => s.gruppi.flatMap(g => g.campi.map(c => ({ ...c, sez: s.titolo, gruppo: g.titolo || '' }))))
  .concat({ k: 'conclusa', l: 'Conclusa il', t: 'date', sez: '', gruppo: '' }, // con questa data la pratica sta in archivio
    { k: 'cestino', l: 'Nel cestino dal', t: 'date', sez: '', gruppo: '' }); // e con questa nel cestino
// Solo le parti che servono all'impianto della pratica. Senza indicazione è un deposito GPL.
export const impiantoDi = d => d.impianto || GPL;
const serve = d => x => (!x.per || x.per === impiantoDi(d)) && (!x.se || x.se(d));
// Integrazioni e revisione ci sono solo se la visita le chiede, o se sono già state registrate.
export const inRevisione = d => d.v_esito === 'Integrazioni' || !!(d.n_dal || d.n_arrivate || d.n_esito);
export const sezioniDi = d => SEZIONI.filter(serve(d)).filter(s => (s.passo < 4 && (s.id !== 'verbale' || d.v_esito === 'Integrazioni' || d.r_firma)) || (s.passo > 3 && inRevisione(d))).map(s => ({ ...s, passo: s.id === 'conclusione' && inRevisione(d) ? 5 : s.passo, gruppi: s.gruppi.filter(serve(d))
  .map(g => ({ ...g, campi: g.campi.filter(serve(d)) })).filter(g => g.su || g.campi.length) }));
const DOCUMENTI = CAMPI.filter(c => c.doc);
export const documentiDi = d => DOCUMENTI.filter(serve(d));
// Controlli della centrale termica segnati "No": sono difformità, tranne il rivelatore che è una scelta.
export const difformita = d => impiantoDi(d) !== CT ? [] : sezioniDi(d).find(s => s.id === 'locale').gruppi.flatMap(g => g.campi).filter(c => c.t === 'sn' && d[c.k] === 'no' && !['l_rilevatore', 'l_estintori'].includes(c.k)).map(c => c.l);
const PER_CHIAVE = new Map(CAMPI.map(c => [c.k, c]));

// Tiene solo campi noti e del tipo giusto: i dati possono arrivare da un file importato o dal foglio Google.
export function pulisci(d) {
  const out = {};
  for (const [k, v] of Object.entries(d && typeof d === 'object' ? d : {})) {
    const c = PER_CHIAVE.get(k);
    if (!c) continue;
    if (c.t === 'piu') { const a = Array.isArray(v) ? c.o.filter(o => v.includes(o)) : []; if (a.length) out[k] = a; }
    else if (c.t === 'sn') { if (v === 'si' || v === 'no') out[k] = v; }
    else if (c.t === 'uno') { if (c.o.includes(v)) out[k] = v; }
    else if (c.t === 'date') { if (/^\d{4}-\d\d-\d\d$/.test(v)) out[k] = v; }
    else if (c.t === 'note') {
      const a = (Array.isArray(v) ? v : []).filter(n => typeof n?.t === 'string' && n.t).slice(0, 50)
        .map(n => ({ t: n.t.slice(0, 500), e: ['ok', 'ko'].includes(n.e) ? n.e : '', n: typeof n.n === 'string' ? n.n.slice(0, 500) : '' }));
      if (a.length) out[k] = a;
    } else if (c.t === 'firma') { if (typeof v === 'string' && /^(M\d{1,3} \d{1,3}(L\d{1,3} \d{1,3})*)+$/.test(v) && v.length <= 12000) out[k] = v; }
    else if (typeof v === 'string' && v !== '') out[k] = v.slice(0, 5000);
  }
  return out;
}

export function testo(c, v) {
  if (v == null || v === '') return '';
  if (c.t === 'sn') return v === 'si' ? 'Sì' : 'No';
  if (c.t === 'piu') return v.join(', ');
  if (c.t === 'note') return v.map(n => `${n.t}: ${esitoNota(n)}`).join('\n');
  if (c.t === 'firma') return 'Presente';
  if (c.nomi?.[v]) return c.nomi[v];
  if (c.t === 'date') return v.split('-').reverse().join('/');
  return v;
}

export const esitoNota = n => (n.e === 'ok' ? 'a posto' : n.e === 'ko' ? 'non a posto' : 'da controllare') + (n.n ? ', ' + n.n : '');

// Semaforo della pratica. L'esito della visita vale più di quello sulle integrazioni, tranne quando le chiede.
export function semaforo(d) {
  const e = ['Idoneo', 'Non idoneo'].includes(d.v_esito) ? d.v_esito
    : d.n_esito === 'Non idoneo' || (d.v_esito === 'Integrazioni' && d.n_esito) ? d.n_esito
    : d.v_esito === 'Integrazioni' || (d.n_dal && !d.n_esito) ? 'Integrazioni' : 'Aperta';
  return { nome: e, colore: { Aperta: 'blu', Idoneo: 'verde', Integrazioni: 'giallo', 'Non idoneo': 'rosso' }[e], finale: e === 'Idoneo' || e === 'Non idoneo' };
}
export function piuGiorni(data, n) {
  const [a, m, g] = data.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, g + n)).toISOString().slice(0, 10);
}
// Le date delle integrazioni, finché manca la valutazione.
export const scadenza = d => d.n_dal && !d.conclusa && semaforo(d).nome === 'Integrazioni'
  ? { limite: piuGiorni(d.n_dal, LIMITE), avviso: piuGiorni(d.n_dal, PREAVVISO) } : null;

export const intestazione = c => c.col || [c.sez, c.gruppo, c.eti || c.l].filter(Boolean).join(' - ');

// Cosa va chiesto al tecnico: documenti segnati "No" e collaudo decennale senza riscontro.
export function richieste(d, anno = new Date().getFullYear()) {
  const r = documentiDi(d).filter(c => d[c.k] === 'no' && !(c.k === 'd_7129' && d.i_rispondenza === 'si'))
    .map(c => c.k === 'd_7129' ? c.l + ' o dichiarazione di rispondenza' : c.l);
  const a = Number(d.b_anno);
  if (impiantoDi(d) === GPL && a > 1900 && anno - a >= 10 && !d.riq_cognome && !d.riq_nome) r.push(`Riqualificazione (collaudo decennale) del serbatoio, anno ${a}`);
  return r;
}

// Impegni: visite, scadenze e promemoria, legati a una pratica oppure no.
export const SUGGERITI = ['Integrazioni da ricevere', 'Controllo documenti', 'Collaudo decennale serbatoio', 'Telefonare al proprietario'];
export const MAX_AVVISO = 40320; // 4 settimane
// Le due mezze giornate dei sopralluoghi, con l'ora da cui parte il giro.
export const MEZZE = { mattina: '09:00', pomeriggio: '14:00' };
export const oraOParte = d => d.ora || d.parte || '';
export const inOrdineDiOra = (a, b) => { const k = d => d.data + (d.ora || MEZZE[d.parte] || ''); return k(a.d).localeCompare(k(b.d)); };
export function pulisciImpegno(d) {
  const t = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', out = {};
  out.cosa = t(d?.cosa, 200) || 'Impegno';
  out.data = /^\d{4}-\d\d-\d\d$/.test(d?.data) ? d.data : '';
  out.ora = /^([01]\d|2[0-3]):[0-5]\d$/.test(d?.ora) ? d.ora : '';
  out.luogo = t(d?.luogo, 300); out.note = t(d?.note, 1000);
  out.pratica = /^[\w-]{8,64}$/.test(d?.pratica) ? d.pratica : '';
  out.avvisi = [...new Set((Array.isArray(d?.avvisi) ? d.avvisi : []).filter(m => Number.isInteger(m) && m >= 5 && m <= MAX_AVVISO))].sort((x, y) => x - y).slice(0, 5);
  out.fatto = d?.fatto === true;
  if (d?.visita === true && out.pratica) out.visita = true; // sopralluogo programmato: entra nel giro del giorno
  if (out.visita && MEZZE[d.parte]) out.parte = d.parte; // si concorda prima la mezza giornata, poi l'ora
  if (out.visita && Number.isInteger(d.ordine) && d.ordine > 0 && d.ordine < 100) out.ordine = d.ordine; // ordine delle tappe scelto a mano
  return out;
}
// I 106 Comandi, come in FireOps (db/comandi.json).
export const COMANDI = `Agrigento, Alessandria, Ancona, Aosta, Arezzo, Ascoli Piceno, Asti, Avellino, Bari, Barletta-Andria-Trani, Belluno, Benevento, Bergamo, Biella,
  Bologna, Bolzano, Brescia, Brindisi, Cagliari, Caltanissetta, Campobasso, Caserta, Catania, Catanzaro, Chieti, Como, Cosenza, Cremona, Crotone, Cuneo,
  Enna, Fermo, Ferrara, Firenze, Foggia, Forlì-Cesena, Frosinone, Genova, Gorizia, Grosseto, Imperia, Isernia, L'Aquila, La Spezia, Latina, Lecce,
  Lecco, Livorno, Lodi, Lucca, Macerata, Mantova, Massa-Carrara, Matera, Messina, Milano, Modena, Monza e della Brianza, Napoli, Novara, Nuoro,
  Oristano, Padova, Palermo, Parma, Pavia, Perugia, Pesaro e Urbino, Pescara, Piacenza, Pisa, Pistoia, Pordenone, Potenza, Prato, Ragusa, Ravenna,
  Reggio Calabria, Reggio Emilia, Rieti, Rimini, Roma, Rovigo, Salerno, Sassari, Savona, Siena, Siracusa, Sondrio, Taranto, Teramo, Terni, Torino,
  Trapani, Trento, Treviso, Trieste, Udine, Varese, Venezia, Verbano-Cusio-Ossola, Vercelli, Verona, Vibo Valentia, Vicenza, Viterbo`.split(/,\s+/);
// Qualifiche del d.lgs. 231/2026, in vigore dal 30/12/2026. Gli specialisti hanno le stesse dei ruoli operativi.
export const QUALIFICHE = [
  ['Ruoli operativi', ['Vigile del fuoco', 'Vigile del fuoco esperto', 'Vigile del fuoco coordinatore', 'Capo squadra', 'Capo squadra esperto',
    'Viceispettore antincendi', 'Ispettore antincendi', 'Ispettore antincendi capo', 'Sostituto direttore antincendi']],
  ['Ruoli tecnici e sanitari', ['Assistente tecnico', 'Assistente tecnico esperto', 'Assistente tecnico coordinatore', 'Coadiutore tecnico', 'Coadiutore tecnico esperto',
    'Viceispettore tecnico', 'Ispettore tecnico', 'Ispettore tecnico capo', 'Sostituto direttore tecnico',
    'Ispettore sanitario', 'Ispettore sanitario capo', 'Sostituto direttore sanitario']],
  ['Direttivi e dirigenti', ['Vice direttore aggiunto', 'Direttore aggiunto', 'Coordinatore aggiunto', 'Direttore', 'Direttore vicedirigente',
    'Primo dirigente', 'Dirigente superiore', 'Dirigente generale']],
  ['Medici', ['Vice direttore medico', 'Direttore medico', 'Direttore vicedirigente medico', 'Primo dirigente medico', 'Dirigente superiore medico']],
  ['Volontari', ['Vigile del fuoco volontario', 'Capo squadra volontario', 'Capo reparto volontario', 'Funzionario tecnico antincendi volontario']],
  ['Qualifiche precedenti', ['Operatore', 'Operatore esperto', 'Assistente', 'Capo reparto', 'Ispettore antincendi esperto', 'Ispettore antincendi coordinatore', 'Vice direttore']],
];
// Contatti: ditte, comuni a tutti gli utenti con i dati minimi, e persone fisiche, di chi le scrive.
// Una sede locale è una ditta con `sede`, il suo nome, e `ufficiale`, l'id della ditta a cui è collegata.
export const DOCUMENTI_CONTATTO = ['Carta d’identità', 'Tessera di riconoscimento', 'Altro documento'];
export const nomeContatto = d => d.genere === 'persona' ? [d.cognome, d.nome].filter(Boolean).join(' ') : [d.nome, d.sede].filter(Boolean).join(', ');
// ID breve della pratica, da leggere e da mettere nel QR: 8 caratteri senza I, L, O e U. Si ricava dall'identificativo casuale
// della pratica, quindi ce l'hanno tutte, non cambia mai e non dice nulla sul contenuto.
const SIMBOLI = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export function codice(id) {
  let n = /^[\da-f]{8}-[\da-f]{4}-4/i.test(id) ? BigInt('0x' + id.replace('-', '').slice(0, 10))
    : BigInt.asUintN(40, [...id].reduce((s, c) => BigInt.asUintN(64, (s ^ BigInt(c.charCodeAt(0))) * 1099511628211n), 14695981039346656037n));
  let t = '';
  for (let i = 0; i < 8; i++) { t = SIMBOLI[Number(n % 32n)] + t; n /= 32n; }
  return t.slice(0, 4) + '-' + t.slice(4);
}
// Quello che si scrive o si legge dal QR, senza trattino e con le lettere che si confondono messe a posto.
export const codiceLetto = t => t.toUpperCase().replace(/[^\dA-Z]/g, '').replace(/[IL]/g, '1').replace(/O/g, '0');
// L'indirizzo di un sito, solo http o https. Senza prefisso si usa https.
export function sito(v) {
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : 'https://' + v);
    return /^https?:$/.test(u.protocol) && /\.[a-z]{2,}$/i.test(u.hostname) && !u.username ? u.href.slice(0, 300) : '';
  } catch { return ''; }
}
const datiComuni = c => Object.fromEntries(['nome', 'piva', 'indirizzo', 'web'].filter(k => typeof c[k] === 'string' && c[k]).map(k => [k, k === 'web' ? sito(c.web) : c[k].slice(0, 200)]));
export function pulisciContatto(d) {
  const t = (k, n = 200) => typeof d?.[k] === 'string' ? d[k].slice(0, n) : '', persona = d?.genere === 'persona', out = { genere: persona ? 'persona' : 'ditta' };
  for (const k of persona ? ['cognome', 'nome', 'ruolo'] : ['nome', 'sede']) out[k] = t(k);
  if (!persona && /^\d{11}$/.test(d?.piva)) out.piva = d.piva;
  // `comune`: i dati della ditta che vedono tutti. `correzione`: l'id della ditta di un altro di cui questa è la copia personale.
  if (!persona && d?.comune && typeof d.comune.nome === 'string') out.comune = datiComuni(d.comune);
  if (!persona && /^[\w-]{8,64}$/.test(d?.correzione || '')) out.correzione = d.correzione;
  if (!persona) {
    if (/^[\w-]{8,64}$/.test(d?.ufficiale || '')) out.ufficiale = d.ufficiale;
    // Prima c'era un solo nome di riferimento, senza recapiti.
    const l = Array.isArray(d?.referenti) ? d.referenti : d?.referente ? [{ nome: d.referente }] : [], r = (x, k) => typeof x?.[k] === 'string' ? x[k].trim().slice(0, 200) : '';
    out.referenti = l.map(x => Object.fromEntries(['nome', 'ruolo', 'tel', 'mail'].map(k => [k, k === 'mail' && !EMAIL.test(r(x, k)) ? '' : r(x, k)]).filter(([, v]) => v))).filter(x => x.nome).slice(0, 12);
  }
  for (const k of ['tel', 'indirizzo']) out[k] = t(k);
  for (const k of ['mail', 'pec']) if (EMAIL.test(t(k))) out[k] = t(k);
  out.web = d?.web ? sito(t('web', 300)) : '';
  out.note = t('note', 2000);
  out.allegati = (Array.isArray(d?.allegati) ? d.allegati : []).filter(a => /^[\w-]{8,64}$/.test(a?.id)).slice(0, 6)
    .map(a => ({ id: a.id, tipo: DOCUMENTI_CONTATTO.includes(a.tipo) ? a.tipo : DOCUMENTI_CONTATTO[2], mime: a.mime === 'application/pdf' ? a.mime : 'image/jpeg', byte: Number(a.byte) || 0, nome: typeof a.nome === 'string' ? a.nome.slice(0, 100) : '' }));
  return Object.fromEntries(Object.entries(out).filter(([k, v]) => k === 'comune' || v.length));
}
export const TURNI = ['A', 'B', 'C', 'D', 'G'];
export const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;
export const pulisciProfilo = d => {
  const turno = TURNI.includes(d?.turno) ? d.turno : '';
  const sede = typeof d?.sede === 'string' ? d.sede.slice(0, 100) : '', punto = /^-?\d{1,2}\.\d+, -?\d{1,3}\.\d+$/.test(d?.sede_punto) ? d.sede_punto : '';
  const t = v => typeof v === 'string' ? v.slice(0, 60) : '';
  return { cognome: t(d?.cognome), nome: t(d?.nome), mail: EMAIL.test(d?.mail) ? d.mail.slice(0, 120) : '', sede, sede_punto: punto, turno, salto: turno && turno !== 'G' && /^[1-8]$/.test(d?.salto) ? d.salto : '',
    comando: COMANDI.includes(d?.comando) ? d.comando : '', qualifica: QUALIFICHE.some(([, q]) => q.includes(d?.qualifica)) ? d.qualifica : '' };
};
export function avviso(m) {
  const [n, uno, tanti] = m % 10080 === 0 ? [m / 10080, 'settimana', 'settimane'] : m % 1440 === 0 ? [m / 1440, 'giorno', 'giorni']
    : m % 60 === 0 ? [m / 60, 'ora', 'ore'] : [m, 'minuto', 'minuti'];
  return `${n} ${n === 1 ? uno : tanti} prima`;
}

export const nome = d => [d.prop_cognome, d.prop_nome].filter(Boolean).join(' ');
export const luogo = d => [[d.via, d.civico].filter(Boolean).join(' '), d.contrada, d.comune].filter(Boolean).join(', ');
