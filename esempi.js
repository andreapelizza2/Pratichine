// Pratiche inventate, mostrate solo nell'anteprima incorporata.
export async function aggiungi(st) {
  const tra = n => { const d = new Date(Date.now() + n * 864e5); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'); };
  for (const d of [
    { tipo: ['SCIA', 'Nuovo impianto'], numero: 'ESEMPIO-1', protocollo: '0001', data: tra(-20), comune: 'Comune di esempio', via: 'Via dei Prati', civico: '12',
      prop_cognome: 'Rossi', prop_nome: 'Mario', prop_tel: '555 0101', prop_ci: 'si', b_m3: '1,65', b_posa: 'Interrato', b_radicale: 'si', b_comodato: 'si',
      d_scia: 'si', d_antincendio: 'si', d_serbatoio: 'no', d_planimetria: 'si', d_9860: 'si', d_7129: 'no', b_anno: '1996', b_tipo: 'C1', tec_cognome: 'Verdi', tec_nome: 'Luca', s_copritorrino: 'Metallo' },
    { tipo: ['Cambio fornitore'], numero: 'ESEMPIO-2', comune: 'Comune di esempio', contrada: 'Frazione Colle', prop_cognome: 'Bianchi', prop_nome: 'Anna', b_m3: '1', b_posa: 'Fuori terra', d_scia: 'si' },
  ]) await st.scrivi(st.tocca({ ...st.nuova(), d }));
  await st.salvaProfilo({ turno: 'B', salto: '6' });
  await st.scrivi(st.tocca(st.nuovoImpegno({ cosa: 'Visita', data: tra(5), ora: '10:00', pratica: st.vive()[0].id, avvisi: [120, 1440] })));
}
