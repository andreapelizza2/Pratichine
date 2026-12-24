// Collegamento con l'app Android (cartella android/). Nel browser `app` è falso e non succede niente.
import { GOOGLE_CLIENT_ID } from './config.js';

const ponte = self.PratichineApp;
export const app = !!ponte;

const ascolti = {};
export const manda = (tipo, dati) => ponte.postMessage(JSON.stringify({ tipo, ...dati }));
export const ascolta = (tipo, fn) => { ascolti[tipo] = fn; };
if (app) {
  ponte.onmessage = e => { const m = JSON.parse(e.data); ascolti[m.tipo]?.(m); };
  // Google blocca l'accesso nelle app che mostrano un sito: l'account lo chiede Android.
  self.pratichineChiediGoogle = () => manda('accedi', { cliente: GOOGLE_CLIENT_ID });
  ascolta('gettone', m => self.pratichineGoogle(m.gettone));
}

// Consegna un file all'app, che chiede dove salvarlo.
export function scarica(nome, mime, contenuto) {
  let s = '';
  for (const b of typeof contenuto === 'string' ? new TextEncoder().encode(contenuto) : contenuto) s += String.fromCharCode(b);
  manda('scarica', { nome, mime, dati: btoa(s) });
}
