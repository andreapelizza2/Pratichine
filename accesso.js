// Accesso con email e password oppure Google, attraverso Firebase Authentication.
// Le password vanno solo a Google: non passano dal foglio e non vengono salvate qui.
// Sul dispositivo resta un gettone di rinnovo, che tiene aperto l'accesso.
import { FIREBASE_API_KEY, GOOGLE_CLIENT_ID } from './config.js';

export const attivo = !!FIREBASE_API_KEY;
export const nellApp = !!self.PratichineApp;

let gettone = null, scade = 0, rinnovo = null;
try { rinnovo = localStorage.getItem('pr-sessione'); } catch { /* memoria non disponibile */ }

const ERRORI = {
  EMAIL_EXISTS: 'Questa email è già registrata. Accedi, oppure usa “Password dimenticata”.',
  INVALID_EMAIL: 'L’email non è scritta bene.',
  WEAK_PASSWORD: 'La password è troppo corta.',
  PASSWORD_DOES_NOT_MEET_REQUIREMENTS: 'La password è troppo semplice.',
  INVALID_LOGIN_CREDENTIALS: 'Email o password non corrette.',
  EMAIL_NOT_FOUND: 'Email o password non corrette.',
  INVALID_PASSWORD: 'Email o password non corrette.',
  USER_DISABLED: 'Questo account è stato disattivato.',
  TOO_MANY_ATTEMPTS_TRY_LATER: 'Troppi tentativi. Riprova tra qualche minuto.',
  OPERATION_NOT_ALLOWED: 'Questo tipo di accesso non è ancora attivo.',
};
const PERSA = ['TOKEN_EXPIRED', 'USER_DISABLED', 'USER_NOT_FOUND', 'INVALID_REFRESH_TOKEN', 'INVALID_ID_TOKEN', 'CREDENTIAL_TOO_OLD_LOGIN_AGAIN'];

async function chiama(url, corpo) {
  let r, j;
  try {
    r = await fetch(url + '?key=' + encodeURIComponent(FIREBASE_API_KEY), { method: 'POST',
      headers: corpo instanceof URLSearchParams ? {} : { 'Content-Type': 'application/json', 'X-Firebase-Locale': 'it' },
      body: corpo instanceof URLSearchParams ? corpo : JSON.stringify(corpo) });
    j = await r.json();
  } catch { throw new Error('Nessuna connessione con il servizio di accesso. Riprova.'); }
  if (r.ok) return j;
  const codice = String(j.error?.message || '').split(/[ :]/)[0];
  const e = new Error(ERRORI[codice] || 'Accesso non riuscito (' + (codice || r.status) + ').');
  e.codice = codice;
  throw e;
}
const conto = (azione, corpo) => chiama('https://identitytoolkit.googleapis.com/v1/accounts:' + azione, corpo);

function leggi(t) {
  const b = atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0))));
}
function tieni(id, nuovoRinnovo, secondi) {
  gettone = id; rinnovo = nuovoRinnovo; scade = Date.now() + (Number(secondi) - 60) * 1000;
  try { localStorage.setItem('pr-sessione', rinnovo); } catch { /* vale finché la pagina è aperta */ }
  return utente();
}

// Chi è entrato, secondo l'ultimo gettone. Il controllo vero lo fa lo script del foglio.
export function utente() {
  if (!gettone) return null;
  const u = leggi(gettone);
  return { sub: String(u.user_id || u.sub), email: String(u.email || ''), nome: String(u.name || u.email || ''), verificata: u.email_verified === true };
}
export const collegato = () => !!rinnovo;

export async function registra(email, password) {
  const r = await conto('signUp', { email, password, returnSecureToken: true });
  const u = tieni(r.idToken, r.refreshToken, r.expiresIn);
  await confermaEmail().catch(() => {}); // si può rimandare dalla pagina successiva
  return u;
}
export async function entra(email, password) {
  const r = await conto('signInWithPassword', { email, password, returnSecureToken: true });
  return tieni(r.idToken, r.refreshToken, r.expiresIn);
}
export async function entraGoogle(idToken) {
  const r = await conto('signInWithIdp', { postBody: new URLSearchParams({ id_token: idToken, providerId: 'google.com' }).toString(),
    requestUri: location.origin, returnSecureToken: true, returnIdpCredential: false });
  if (!r.idToken) throw new Error('Questa email è già registrata con una password: accedi con quella.');
  return tieni(r.idToken, r.refreshToken, r.expiresIn);
}
export const confermaEmail = async () => conto('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: await prendiGettone() });
export const dimenticata = email => conto('sendOobCode', { requestType: 'PASSWORD_RESET', email })
  .catch(e => { if (e.codice !== 'EMAIL_NOT_FOUND') throw e; }); // non dice se l'email esiste

// Cambio della mail: si crea il nuovo accesso con la stessa password, senza uscire da quello di adesso.
export async function nuovoAccesso(nuova, password) {
  const io = utente().email, entra = email => conto('signInWithPassword', { email, password, returnSecureToken: true });
  const vecchio = await entra(io).catch(e => { throw e.codice ? new Error('La password non è corretta.') : e; });
  let nuovo, creato = true;
  try { nuovo = await conto('signUp', { email: nuova, password, returnSecureToken: true }); } catch (e) {
    if (e.codice !== 'EMAIL_EXISTS') throw e;
    creato = false; // un tentativo di prima si era interrotto
    nuovo = await entra(nuova).catch(x => { throw x.codice ? new Error('Questa mail è già registrata con un’altra password.') : x; });
  }
  return { vecchio: vecchio.idToken, nuovo: nuovo.idToken, conferma: () => conto('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: nuovo.idToken }),
    disfa: () => creato && conto('delete', { idToken: nuovo.idToken }).catch(() => {}) };
}
export const elimina = async () => conto('delete', { idToken: await prendiGettone() });

let inCorso = null;
export function prendiGettone(nuovo) {
  if (gettone && !nuovo && Date.now() < scade) return Promise.resolve(gettone);
  if (!rinnovo) return Promise.reject(new Error('Rientra con il tuo account.'));
  return inCorso ??= chiama('https://securetoken.googleapis.com/v1/token', new URLSearchParams({ grant_type: 'refresh_token', refresh_token: rinnovo }))
    .then(r => { tieni(r.id_token, r.refresh_token, r.expires_in); return gettone; })
    .catch(e => {
      if (!PERSA.includes(e.codice)) throw e;
      esci();
      throw new Error('Accesso scaduto: rientra con il tuo account.');
    }).finally(() => { inCorso = null; });
}

export function esci() {
  gettone = rinnovo = null; scade = 0;
  try { localStorage.removeItem('pr-sessione'); } catch { /* niente da togliere */ }
  self.google?.accounts?.id?.disableAutoSelect();
}

/* ---------- pulsante Google ---------- */
export const conGoogle = !!GOOGLE_CLIENT_ID;
let libreria;
const prepara = ricevi => libreria ??= new Promise((ok, ko) => {
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client';
  s.onload = () => { google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: r => ricevi(r.credential) }); ok(); };
  s.onerror = () => { libreria = null; s.remove(); ko(new Error('Google non è raggiungibile.')); };
  document.head.append(s);
});
export function pulsanteGoogle(box, ricevi) {
  if (nellApp) {
    // Nell'app Android l'account lo chiede l'app: ponte.js definisce questa funzione.
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'Accedi con Google';
    b.onclick = () => self.pratichineChiediGoogle?.();
    box.replaceChildren(b);
    return;
  }
  prepara(ricevi).then(() => box.isConnected && google.accounts.id.renderButton(box, { theme: 'outline', size: 'large', text: 'signin_with', locale: 'it' }))
    .catch(e => { box.textContent = e.message; });
}

// Ora di Google scritta nel gettone, vecchia al massimo di un'ora. Serve dove l'orologio del dispositivo non basta.
export function oraGoogle() {
  try { return leggi(gettone).iat * 1000 || 0; } catch { return 0; }
}
