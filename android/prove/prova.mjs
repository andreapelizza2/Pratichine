// Prova su un telefono emulato: un impegno inserito nel sito deve diventare una notifica anche ad app chiusa e dopo un riavvio.
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const APP = 'it.pratichine.app', ESITO = 'android/prove/esito';
mkdirSync(ESITO, { recursive: true });
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1e8 });
const sh = c => adb('shell', c);
const pausa = ms => new Promise(ok => setTimeout(ok, ms));
const foto = n => writeFileSync(`${ESITO}/${n}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1e8 }));
async function attendi(cosa, fn, secondi = 40) {
  const fine = Date.now() + secondi * 1000;
  for (let errore; ;) {
    try { const r = await fn(); if (r) { console.log('ok:', cosa); return r; } } catch (e) { errore = e; }
    if (Date.now() > fine) { foto('errore'); throw new Error('Non riuscito: ' + cosa + (errore ? ' (' + errore.message + ')' : '')); }
    await pausa(1000);
  }
}

let ws;
async function collega() {
  ws?.close();
  const pid = sh(`pidof ${APP}`).trim();
  adb('forward', 'tcp:9222', `localabstract:webview_devtools_remote_${pid}`);
  const [p] = await (await fetch('http://127.0.0.1:9222/json')).json();
  ws = new WebSocket(p.webSocketDebuggerUrl);
  await new Promise((ok, ko) => { ws.onopen = ok; ws.onerror = ko; });
  return true;
}
let n = 0;
const js = codice => new Promise((ok, ko) => {
  const id = ++n, t = setTimeout(() => ko(new Error('nessuna risposta')), 10000);
  ws.addEventListener('message', function f(e) {
    const m = JSON.parse(e.data);
    if (m.id !== id) return;
    clearTimeout(t); ws.removeEventListener('message', f);
    if (m.error) ko(new Error(m.error.message)); // per esempio la pagina è cambiata nel frattempo
    else m.result.exceptionDetails ? ko(new Error(m.result.exceptionDetails.exception?.description)) : ok(m.result.result.value);
  });
  ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: `(async()=>{${codice}})()`, awaitPromise: true, returnByValue: true } }));
});
async function tocca(testo) {
  sh('uiautomator dump /sdcard/v.xml');
  const nodo = sh('cat /sdcard/v.xml').match(/<node [^>]*>/g).find(x => testo.test(x));
  if (!nodo) return false;
  const [a, b, c, d] = nodo.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/).slice(1).map(Number);
  sh(`input tap ${(a + c) / 2 | 0} ${(b + d) / 2 | 0}`);
  return true;
}
// Impegno che inizia tra `minuti`, con avviso 5 minuti prima. Passa dalla finestra del sito.
const impegno = (cosa, minuti) => js(`
  location.hash = 'calendario'; await new Promise(r => setTimeout(r, 500));
  const premi = t => [...document.querySelectorAll('button')].find(b => b.textContent === t).click();
  premi('Nuovo impegno');
  const q = new Date(Date.now() + ${minuti} * 60000), z = n => String(n).padStart(2, '0'), $ = i => document.getElementById(i);
  $('i-cosa').value = ${JSON.stringify(cosa)};
  $('i-data').value = q.getFullYear() + '-' + z(q.getMonth() + 1) + '-' + z(q.getDate());
  $('i-ora').value = z(q.getHours()) + ':' + z(q.getMinutes());
  $('i-luogo').value = 'Via di prova 1';
  $('i-n').value = '5'; $('i-u').value = '1'; premi('Aggiungi'); premi('Salva');`);
const notifiche = () => sh('dumpsys notification --noredact');
const apri = () => { adb('reverse', 'tcp:8000', 'tcp:8000'); sh(`am start -W -n ${APP}/.Principale`); };

const server = spawn('python3', ['-m', 'http.server', '8000'], { stdio: 'ignore' });
try {
  adb('install', '-r', 'android/app/build/outputs/apk/debug/app-debug.apk');
  apri();
  await attendi('il sito si apre nell’app', async () => await collega() && js(`return !!document.querySelector('h1') && !!self.PratichineApp`), 90);
  await pausa(1500); foto('1-elenco');

  await attendi('lo schermo si può leggere', () => sh('uiautomator dump /sdcard/v.xml') && /android.webkit.WebView/.test(sh('cat /sdcard/v.xml')));
  const [, alto, , basso] = sh('cat /sdcard/v.xml').match(/<node [^>]*class="android.webkit.WebView"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/).slice(1).map(Number);
  const altezza = Number(sh('wm size').match(/x(\d+)/)[1]);
  if (!(alto > 40 && basso < altezza && basso > altezza * 0.8)) throw new Error(`Il sito finisce sotto le barre di sistema: ${alto}-${basso} su ${altezza}`);

  await impegno('Visita di prova', 7);
  await attendi('l’app chiede il permesso per le notifiche', () => tocca(/permission_allow_button/));
  await attendi('il sito sa che le notifiche sono attive', () => js(`return document.body.innerText.includes('Le notifiche arrivano da questa app')`));
  await impegno('Controllo dopo il riavvio', 11);
  await pausa(1000); foto('2-calendario');
  await attendi('la sveglia è esatta', () => new RegExp(`RTC_WAKEUP[^]{0,200}${APP}[^]{0,600}exactAllowReason=(permission|policy)`).test(sh('dumpsys alarm')), 5);

  ws.close(); ws = null;
  sh('input keyevent HOME');
  // Android rifiuta "am kill" finché l'app è appena passata in secondo piano: si insiste.
  await attendi('l’app è chiusa', () => { sh(`am kill ${APP}`); return !sh(`pidof ${APP} || true`).trim(); }, 60);
  if (notifiche().includes('Visita di prova')) throw new Error('Notifica arrivata troppo presto');
  await attendi('la notifica arriva ad app chiusa', () => notifiche().includes('Visita di prova'), 200);
  sh('cmd statusbar expand-notifications'); await pausa(2000); foto('3-notifica');
  await tocca(/text="Visita di prova"/);
  await attendi('toccandola si apre il calendario', async () => await collega() && js(`return location.hash === '#calendario'`));

  ws.close(); ws = null;
  adb('reboot'); await pausa(5000); adb('wait-for-device');
  await attendi('il telefono si è riavviato', () => sh('getprop sys.boot_completed').trim() === '1', 180);
  await attendi('la seconda notifica arriva dopo il riavvio, senza aprire l’app', () => notifiche().includes('Controllo dopo il riavvio'), 420);

  apri();
  await attendi('gli impegni ci sono ancora', async () => await collega() && js(`return document.body.innerText.length > 100`), 60);
  await js(`location.hash = 'area'`); await pausa(1000); foto('4-area');

  // Con un blocco schermo sul telefono l'app deve restare coperta fino allo sblocco.
  ws.close(); ws = null;
  sh('locksettings set-pin 1234'); sh(`am force-stop ${APP}`); apri();
  await attendi('l’app chiede impronta o PIN', () => { sh('uiautomator dump /sdcard/v.xml'); return /Sblocca Pratichine/.test(sh('cat /sdcard/v.xml')); });
  await pausa(1500); foto('5-blocco');
  await collega().catch(() => {});
  if (ws?.readyState === 1 && await js(`return location.href`).catch(() => '') === 'http://localhost:8000/') throw new Error('Il sito si è caricato prima dello sblocco');
  sh('input text 1234'); sh('input keyevent ENTER');
  await attendi('con il PIN giusto l’app si apre', async () => await collega() && js(`return !!document.querySelector('h1') && document.visibilityState === 'visible'`));
  await js(`location.hash = 'area'`);
  await attendi('l’area personale mostra il blocco attivo', () => js(`return document.getElementById('blocco')?.innerText.includes('chiede l’impronta')`));
  await js(`[...document.querySelectorAll('#blocco button')][0].click()`);
  await attendi('si può spegnere', () => js(`return document.getElementById('blocco').innerText.includes('senza chiedere')`));
  console.log('Tutto a posto.');
} finally {
  writeFileSync(`${ESITO}/logcat.txt`, adb('logcat', '-d', '-t', '3000'));
  server.kill(); ws?.close();
}
