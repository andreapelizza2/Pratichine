// Valori da incollare una volta sola: vedi README.md, "Collegare il sito".
// Non sono password: possono stare in un repository pubblico.
// Finché mancano chiave e script il sito funziona, ma salva solo su questo dispositivo.
export const FIREBASE_API_KEY = 'AIzaSyCg9DHI-6fY8TWaClJ1iMoeMbBYh4-0RzM';
export const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycby95dcsqo81v4JQ-wh5Dh70D40SXfrl1NRzl-pYisGa1uIwwkHz-SmJvgoyHHrpVkMMYQ/exec';
// Vuoto: niente pulsante Google. Da riempire dopo aver attivato il provider Google in Firebase, con
// 200230532958-79hn0ncbog798i0uft8iccnbjde7g6lr.apps.googleusercontent.com
export const GOOGLE_CLIENT_ID = '';
// true: lo script del foglio manda l'email al 40° giorno delle integrazioni (funzione `avvisi` attivata con `prepara`).
export const AVVISI_EMAIL = true;
// Se il sito cambia indirizzo: quello nuovo. Qui compare un avviso che porta là, e il resto continua a funzionare. Vuoto: nessun avviso.
export const NUOVO_INDIRIZZO = '';
