// Collegamento con l'app Android (cartella android/). Nel browser `app` è falso e non succede niente.
const ponte = self.PratichineApp;
export const app = !!ponte;

const ascolti = {};
export const manda = (tipo, dati) => ponte.postMessage(JSON.stringify({ tipo, ...dati }));
export const ascolta = (tipo, fn) => { ascolti[tipo] = fn; };
if (app) ponte.onmessage = e => { const m = JSON.parse(e.data); ascolti[m.tipo]?.(m); };

// Consegna un file all'app, che chiede dove salvarlo.
export function scarica(nome, mime, testo) {
  let s = '';
  for (const b of new TextEncoder().encode(testo)) s += String.fromCharCode(b);
  manda('scarica', { nome, mime, dati: btoa(s) });
}
