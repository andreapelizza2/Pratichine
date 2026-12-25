// Riepilogo in PDF, creato sul dispositivo: nessun dato esce da qui.
let pronto = null;
async function prepara() {
  await import('./jspdf/jspdf.umd.min.js');
  const leggi = async f => {
    const r = await fetch(f);
    if (!r.ok) throw new Error(f);
    let s = '';
    for (const b of new Uint8Array(await r.arrayBuffer())) s += String.fromCharCode(b);
    return btoa(s);
  };
  return Promise.all([import('./qrcode/qrcode.js'), leggi('fonts/Barlow-Regular.ttf'), leggi('fonts/Barlow-SemiBold.ttf')]);
}

// testa: 'Pratica n. …'. id e link: l'ID breve e l'indirizzo che riapre la pratica, senza altri dati.
// parti: [{ titolo, gruppi: [{ titolo, righe: [[voce, valore]] }] }]. Restituisce i byte del file.
export async function pdf({ testa, id, link, titolo, sotto, stato, esito, tipo, firma, parti, data }) {
  const [{ default: qrcode }, normale, forte] = await (pronto ??= prepara().catch(e => { pronto = null; throw e; }));
  const doc = new self.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
  for (const [file, dati, stile] of [['n.ttf', normale, 'normal'], ['f.ttf', forte, 'bold']]) { doc.addFileToVFS(file, dati); doc.addFont(file, 'Barlow', stile); }
  doc.setProperties({ title: testa });
  const SX = 16, DX = 194, FONDO = 280, META = 84;
  let y = 0;
  const carattere = (dim, stile = 'normal', colore = '#231716') => { doc.setFont('Barlow', stile).setFontSize(dim).setTextColor(colore); return dim * 0.45; };
  const spazio = mm => { if (y + mm > FONDO) { doc.addPage(); y = 18; } };
  const scrivi = (t, x, largo, passo) => {
    for (const r of doc.splitTextToSize(String(t), largo)) { spazio(passo); doc.text(r, x, y + passo * 0.75); y += passo; }
  };

  doc.setFillColor('#b8161c').rect(0, 0, 210, 14, 'F');
  carattere(13, 'bold', '#ffffff'); doc.text(doc.splitTextToSize(testa, 100)[0], SX, 9.2);
  carattere(10, 'normal', '#ffffff'); doc.text(tipo + ', prevenzione incendi', DX, 9.2, { align: 'right' });
  const q = qrcode(0, 'M'), LATO = 28, QX = DX - LATO, QY = 19, STRETTO = QX - SX - 8;
  q.addData(link); q.make();
  const n = q.getModuleCount(), m = LATO / n;
  doc.setFillColor('#000000');
  // I quadretti vicini si disegnano insieme, così non restano righe bianche in mezzo.
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) { let k = c; while (k < n && q.isDark(r, k)) k++; doc.rect(QX + c * m, QY + r * m, (k - c) * m, m + 0.02, 'F'); c = k; }
  doc.link(QX, QY, LATO, LATO, { url: link });
  carattere(10, 'bold'); doc.text('ID ' + id, QX + LATO / 2, QY + LATO + 4.5, { align: 'center' });
  const passo = carattere(7.5, 'normal', '#6a5553'), avviso = doc.splitTextToSize('QR riservato all’amministratore VVF della pratica', LATO);
  avviso.forEach((r, i) => doc.text(r, QX + LATO / 2, QY + LATO + 8 + i * passo, { align: 'center' }));
  const SOTTO = QY + LATO + 7 + avviso.length * passo;
  y = 21;
  scrivi(titolo, SX, STRETTO, carattere(19, 'bold') * 0.95);
  if (sotto) scrivi(sotto, SX, STRETTO, carattere(12));
  y += 2;
  doc.setFillColor({ blu: '#1f5fbf', verde: '#1c7a3d', giallo: '#f2c200', rosso: '#c4161c' }[esito.colore]).roundedRect(SX, y, 52, 8, 1.5, 1.5, 'F');
  carattere(12, 'bold', esito.colore === 'giallo' ? '#231716' : '#ffffff'); doc.text(esito.nome, SX + 26, y + 5.5, { align: 'center' });
  y += 10;
  if (stato) scrivi(stato, SX, STRETTO, carattere(11, 'normal', '#6a5553'));
  y = Math.max(y, SOTTO);

  for (const p of parti) {
    y += 5; spazio(22);
    scrivi(p.titolo, SX, DX - SX, carattere(14, 'bold', '#a51218'));
    doc.setDrawColor('#b8161c').setLineWidth(0.4).line(SX, y + 0.6, DX, y + 0.6); y += 2.4;
    for (const g of p.gruppi) {
      if (g.titolo) { y += 1.5; spazio(14); scrivi(g.titolo, SX, DX - SX, carattere(11, 'bold')); y += 0.6; }
      for (const [voce, valore] of g.righe) {
        const passo = carattere(10), solo = !valore, a = doc.splitTextToSize(voce, solo ? DX - SX : META - SX - 4);
        doc.setFont('Barlow', 'bold');
        const b = solo ? [] : doc.splitTextToSize(String(valore), DX - META), n = Math.max(a.length, b.length);
        if (n * passo + 2 < 80) spazio(n * passo + 2); // le note lunghe si dividono tra le pagine
        for (let i = 0; i < n; i++) {
          spazio(passo);
          if (a[i]) { carattere(10, 'normal', solo ? '#231716' : '#6a5553'); doc.text(a[i], SX, y + passo * 0.75); }
          if (b[i]) { carattere(10, 'bold'); doc.text(b[i], META, y + passo * 0.75); }
          y += passo;
        }
        doc.setDrawColor('#d9cbc9').setLineWidth(0.15).line(SX, y + 0.7, DX, y + 0.7); y += 1.7;
      }
    }
  }
  if (firma) {
    y += 8; spazio(52);
    const X = 110, L = DX - X;
    carattere(10, 'normal', '#6a5553'); doc.text(firma.dove, SX, y + 4);
    doc.setDrawColor('#231716').setLineWidth(0.5).setLineCap('round');
    for (const tratto of firma.tratti.split('M').slice(1)) {
      const p = tratto.split('L').map(c => c.split(' ').map(Number));
      for (let i = 1; i < p.length; i++) doc.line(X + p[i - 1][0] / 600 * L, y + p[i - 1][1] / 600 * L, X + p[i][0] / 600 * L, y + p[i][1] / 600 * L);
    }
    y += L / 3 + 1;
    doc.setLineWidth(0.2).line(X, y, DX, y); y += 1;
    scrivi(firma.nome, X, L, carattere(11, 'bold'));
    if (firma.ruolo) scrivi(firma.ruolo, X, L, carattere(10));
    scrivi('Firma grafica, non digitale', X, L, carattere(8, 'normal', '#6a5553'));
  }
  const pagine = doc.getNumberOfPages();
  for (let i = 1; i <= pagine; i++) {
    doc.setPage(i); carattere(9, 'normal', '#6a5553');
    doc.text(`ID ${id}, creato il ${data}`, SX, 289); doc.text(`Pagina ${i} di ${pagine}`, DX, 289, { align: 'right' });
  }
  return new Uint8Array(doc.output('arraybuffer'));
}
