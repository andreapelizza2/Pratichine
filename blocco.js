// Blocco con impronta (o volto, o PIN del dispositivo) quando si riapre il sito.
// Protegge da chi prende in mano il telefono sbloccato; non cifra i dati.
const CHIAVE = 'pr-blocco';
const byte = n => crypto.getRandomValues(new Uint8Array(n));
const inTesto = b => btoa(String.fromCharCode(...new Uint8Array(b)));
const daTesto = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));

export const disponibile = async () => {
  try { return !self.PratichineApp && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch { return false; }
};
export const attivo = () => { try { return !self.PratichineApp && !!localStorage.getItem(CHIAVE); } catch { return false; } };
export const disattiva = () => { try { localStorage.removeItem(CHIAVE); } catch { /* niente da togliere */ } };

export async function attiva(email) {
  const c = await navigator.credentials.create({ publicKey: {
    challenge: byte(32), rp: { name: 'Pratichine' }, user: { id: byte(16), name: email, displayName: email },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60000 } });
  localStorage.setItem(CHIAVE, inTesto(c.rawId));
}
export async function sblocca() {
  const c = await navigator.credentials.get({ publicKey: { challenge: byte(32), userVerification: 'required', timeout: 60000,
    allowCredentials: [{ type: 'public-key', id: daTesto(localStorage.getItem(CHIAVE)), transports: ['internal'] }] } });
  // Bit 2: il dispositivo ha davvero riconosciuto la persona.
  if (!(new Uint8Array(c.response.authenticatorData)[32] & 4)) throw new Error('Impronta non verificata.');
}
