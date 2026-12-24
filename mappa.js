// Mappa per scegliere il punto dell'impianto: si tocca, oppure si trascina il segno. Usa Leaflet, copiato in leaflet/.
let pronta;
const carica = () => pronta ??= new Promise((ok, ko) => {
  const stile = document.createElement('link'), s = document.createElement('script');
  stile.rel = 'stylesheet'; stile.href = 'leaflet/leaflet.css';
  s.src = 'leaflet/leaflet.js';
  s.onload = () => ok(self.L);
  s.onerror = () => { pronta = null; ko(new Error('La mappa non è disponibile. Controlla la connessione.')); };
  document.head.append(stile, s);
});
const FONDI = {
  mappa: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 20, maxNativeZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }],
  satellite: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 20, maxNativeZoom: 18, attribution: 'Immagini © Esri, Maxar, Earthstar Geographics' }],
};

// Restituisce [latitudine, longitudine], oppure null se si annulla.
export async function scegli({ dialogo, h, bott, avviso, titolo, punto, vicino }) {
  const L = await carica();
  const box = h('div', { class: 'mappa' }), dove = h('p', { class: 'muto', role: 'status' }), usa = bott('Usa questo punto', () => dialogo.close('si'), 'primo');
  let segno = null, fondo = 'mappa', strato, mossa = false;
  const cambia = bott('Satellite', () => {
    fondo = fondo === 'mappa' ? 'satellite' : 'mappa';
    cambia.textContent = fondo === 'mappa' ? 'Satellite' : 'Stradale';
    stendi();
  });
  dialogo.replaceChildren(h('h2', null, titolo), dove, box,
    h('div', { class: 'azioni' }, usa, bott('La mia posizione', () => trovami(true)), cambia, bott('Annulla', () => dialogo.close(''))));
  dialogo.classList.add('conmappa');
  dialogo.returnValue = '';
  const fine = new Promise(ok => { dialogo.onclose = () => ok(dialogo.returnValue); });
  dialogo.showModal();
  const mappa = L.map(box, { center: punto || vicino || [42.3, 12.5], zoom: punto ? 17 : vicino ? 14 : 5 });
  mappa.attributionControl.setPrefix(false);
  const stendi = () => { strato?.remove(); strato = L.tileLayer(...FONDI[fondo]).addTo(mappa); };
  const scrivi = () => {
    const c = segno?.getLatLng();
    usa.disabled = !c;
    dove.textContent = c ? `Punto scelto: ${c.lat.toFixed(5)}, ${c.lng.toFixed(5)}` : 'Tocca la mappa sul punto dell’impianto.';
  };
  const metti = c => {
    if (segno) segno.setLatLng(c);
    else segno = L.marker(c, { draggable: true, autoPan: true, alt: 'Punto dell’impianto', icon: L.divIcon({ className: 'segno', iconSize: [30, 30], iconAnchor: [15, 37] }) })
      .on('dragend', scrivi).addTo(mappa);
    scrivi();
  };
  function trovami(voluta) {
    if (!navigator.geolocation) return voluta && avviso('Questo dispositivo non fornisce la posizione.');
    navigator.geolocation.getCurrentPosition(({ coords: c }) => {
      if (!dialogo.open || (!voluta && (mossa || segno))) return;
      mappa.setView([c.latitude, c.longitude], 17);
      if (voluta) metti([c.latitude, c.longitude]);
    }, () => voluta && avviso('Posizione non disponibile. Controlla il permesso.'), { enableHighAccuracy: true, timeout: 20000 });
  }
  stendi(); scrivi();
  mappa.on('click', e => { mossa = true; metti(e.latlng.wrap()); }).on('dragstart zoomstart', () => { mossa = true; });
  if (punto) metti(punto); else if (!vicino) trovami(false);
  const si = await fine === 'si', c = segno?.getLatLng().wrap();
  mappa.remove();
  dialogo.classList.remove('conmappa');
  return si && c ? [c.lat, c.lng] : null;
}
