# Pratichine

Schede delle pratiche di Prevenzione Incendi per depositi GPL: la check list del sopralluogo, su telefono e computer.

Il sito è fatto di file statici, senza compilazione, e si pubblica con GitHub Pages. In questo repository c'è solo il codice: **le pratiche non passano mai da GitHub**. Restano sul dispositivo e, una volta collegato, nel foglio Google.

## Collegare il sito

Si fa una volta sola, con l'account Google che gestirà il sito e il foglio.

**1. Firebase** (registrazione e accesso, piano gratuito)

1. Apri <https://console.firebase.google.com> e crea un progetto. Google Analytics non serve.
2. **Authentication > Inizia > Metodo di accesso**: attiva **Email/password**. Il link via email senza password non serve.
3. Nella stessa pagina attiva **Google**. Se l'ID client scritto in `config.js` è di un altro progetto, aggiungilo tra gli ID client autorizzati del provider Google.
4. **Impostazioni progetto > Generali > Le tue app**: aggiungi un'app web e copia il valore `apiKey`. Non è una password: identifica il progetto e può stare nel codice pubblico.

**2. Script nel foglio**

1. Nel foglio Google apri **Estensioni > Apps Script**.
2. Sostituisci tutto con il contenuto di [`google/Codice.gs`](google/Codice.gs), metti la `apiKey` al posto di `INCOLLA_QUI_LA_CHIAVE_FIREBASE` e salva.
3. Scegli la funzione `prepara` e premi **Esegui**. Google chiede le autorizzazioni e può avvisare che l'app non è verificata, perché lo script è personale: "Avanzate", poi continua. Nel foglio compaiono le schede **Pratiche**, **Impegni**, **Turni** e **Utenti**. `prepara` accende anche il controllo di ogni mattina che manda l'email al 40° giorno delle integrazioni (funzione `avvisi`): poi in `config.js` si mette `AVVISI_EMAIL = true`.
4. **Esegui il deployment > Nuovo deployment > App web**. Esegui come: **Me**. Chi ha accesso: **Chiunque**. Copia l'indirizzo che finisce con `/exec`.

"Chiunque" vuol dire che lo script riceve le richieste del sito. Risponde solo a chi è entrato ed è abilitato nella scheda **Utenti**, e dà a ciascuno solo le proprie pratiche.

**3. Sito**

Scrivi `apiKey` e indirizzo `/exec` in [`config.js`](config.js). Per il pulsante Google, nell'[ID client](https://console.cloud.google.com/auth/clients) deve esserci l'origine `https://praticaprincevvf.github.io`.

Se in futuro cambia `Codice.gs`, incolla la versione nuova e poi **Gestisci deployment > Modifica > Nuova versione**: così l'indirizzo resta lo stesso.

## Iscritti e accesso

Finché `config.js` è vuoto il sito funziona senza account, sul solo dispositivo. Una volta collegato, senza accesso si vede solo la pagina di login: per vedere, creare e modificare le pratiche bisogna entrare. Le pratiche già inserite sul dispositivo si possono spostare nell'account al primo accesso.

- Ci si registra con email e password, o si entra con Google. L'email si conferma con il link ricevuto. Se la posta di lavoro blocca il messaggio, con `SENZA_CONFERMA = true` in `Codice.gs` basta l'approvazione del proprietario: vale solo per l'accesso approvato (colonna ID), mai per l'email del proprietario.
- Chi è nuovo resta **in attesa**. Il proprietario lo approva dall'area personale del sito, oppure cambiando lo stato in `abilitato` nella scheda **Utenti**. Per togliere un accesso, scrivi `bloccato`.
- È **proprietario** chi ha eseguito `prepara`. Se sul sito usa un'altra email, va aggiunta a mano con stato `proprietario`.
- Per far entrare tutti subito, nello script metti `APPROVAZIONE = false`. Sconsigliato: chiunque trovi il sito potrebbe scrivere nel foglio.
- Le password le gestisce Google (Firebase): non passano dal foglio, dal sito o da GitHub. L'accesso resta attivo sul dispositivo finché si preme "Esci".
- **Cambia mail** (area personale): si scrivono la nuova mail e la password. Il passaggio si completa entrando con la nuova mail dopo aver aperto il link; se il link non arriva lo approva il proprietario. Pratiche, impegni, contatti e ruolo cambiano intestazione tutti insieme. Il ruolo di proprietario passa solo a una mail confermata.
- L'impronta si attiva per ogni dispositivo dall'area personale. Blocca la schermata, ma non cifra i dati.

## Passi della pratica

1 Documenti, 2 Visita, 3 Conclusioni con l'esito. Con esito **In revisione** compaiono anche 4 Integrazioni e 5 Revisione, dove si dà l'esito finale; al passo 3 si firma il **verbale di revisione**, da scaricare in PDF o inviare. La firma che chiude la pratica sta al passo 3, oppure al 5 se c'è la revisione.

Il verbale lo invia lo script quando si preme "Invia per email". È una mail automatica: indica di contattare il referente (qualifica, cognome, nome e mail istituzionale del profilo) e non mostra la mail di accesso.

## Contatti

Ditte e persone fisiche, scheda **Contatti** del foglio. Una ditta si aggiunge dalla partita IVA (archivio europeo VIES e registro GLEIF) e la vedono tutti gli utenti abilitati, con i soli dati comuni: ragione sociale, partita IVA, sede legale e sito, se riporta quella partita IVA. I dati comuni li corregge solo il proprietario, con «Correggi per tutti». Modifiche, sedi locali, referenti, note, documenti e persone fisiche li vede solo chi li ha scritti. Lo controlla lo script.

I documenti allegati (carta d'identità, tessera) si cifrano sul dispositivo. Nella scheda nascosta **Allegati** c'è solo il testo cifrato; la chiave sta nelle proprietà dello script, quindi chi apre il foglio non li legge. Eliminando il documento o il contatto si cancella anche la chiave, e non si leggono più nemmeno dalla cronologia. Chi può modificare lo script potrebbe risalire alle chiavi.

## Uso del foglio

- Una riga per pratica, una colonna per ogni voce della scheda.
- Le righe si leggono, ordinano e filtrano, ma **le modifiche si fanno dal sito**: quello che si scrive a mano nelle celle non torna nell'app e viene sovrascritto.
- Non cancellare le prime colonne nascoste: servono alla sincronizzazione.
- Se la stessa pratica viene modificata su due dispositivi non sincronizzati, vale la modifica più recente dell'intera scheda.

## Calendario e notifiche

Gli impegni (visite, scadenze, promemoria) si programmano dal calendario dell'area personale o dalla pratica, per qualsiasi data e anche senza una pratica. Ognuno ha le sue notifiche, fino a 5, da 5 minuti a 4 settimane prima. Senza ora, l'impegno vale per le 9:00.

Ognuno ha un profilo in "Account e dati": **Comando**, **Qualifica**, **Turno** e **Salto**. Restano nella scheda **Turni** del foglio. Il calendario usa turno e salto per mostrare giorni di servizio, notti e salti: il calcolo è in `turni.js`, per qualsiasi anno. Gli elenchi di Comandi e qualifiche sono in `schema.js`.

Gli impegni stanno nella scheda **Impegni**. Le notifiche le mostra l'app Android; dal sito si vede il calendario, senza avvisi.

## App Android

La cartella `android/` contiene un'app che apre questo sito e mostra gli avvisi degli impegni come notifiche proprie, anche da chiusa e dopo un riavvio del telefono. Il sito si aggiorna da solo dentro l'app: serve un APK nuovo solo se cambia `android/`.

- **Notifiche:** a ogni modifica il sito passa all'app l'elenco degli avvisi futuri (`ponte.js`). Un impegno inserito su un altro dispositivo viene notificato solo dopo che l'app è stata aperta e si è sincronizzata.
- **Accesso Google:** Google lo blocca nelle app che mostrano un sito, quindi lo fa Android. Nello stesso progetto Google Cloud dell'ID client web serve un secondo client, di tipo **Android**, con pacchetto `it.pratichine.app` e l'impronta SHA-1 della chiave di firma. Il suo ID non va scritto da nessuna parte.
- **Impronta:** se il telefono ha un blocco schermo, l'app chiede impronta, volto o PIN all'apertura e quando si rientra dopo più di un minuto. Si spegne dall'area personale. È un blocco dell'app sul telefono: non sostituisce l'accesso con l'account.
- **APK:** GitHub Actions lo compila e lo prova su un telefono emulato a ogni modifica. Esce senza firma. Si firma a parte con `apksigner`, sempre con la stessa chiave, che **non va messa nel repository**. Prima di ogni nuova consegna aumenta `versionCode` in `android/app/build.gradle`.

## File

| File | Contenuto |
| --- | --- |
| `schema.js` | Voci della scheda. Per aggiungerne una basta una riga qui: la colonna nel foglio si crea da sola |
| `app.js`, `style.css` | Pagine e aspetto |
| `store.js` | Archivio sul dispositivo |
| `turni.js` | Turni e salti dei Vigili del Fuoco |
| `comuni.js` | I 7.894 comuni italiani (fonte ISTAT) e le province di ogni Comando |
| `mappa.js`, `leaflet/` | Scelta del punto sulla mappa, con [Leaflet](https://leafletjs.com) 1.9.4 (licenza BSD). Le immagini arrivano da OpenStreetMap ed Esri, che vedono la zona guardata ma non la pratica |
| `riepilogo.js`, `jspdf/` | Riepilogo in PDF della pratica, creato sul dispositivo con [jsPDF](https://github.com/parallax/jsPDF) 4.2.1 (licenza MIT) |
| `tema.js` | Tema chiaro, scuro o come il dispositivo |
| `sedi.js` | Nome e posizione delle sedi dei Vigili del fuoco, da FireOps. Dati di partenza © OpenStreetMap (ODbL) |
| `giro.js` | Giro dei sopralluoghi: ordine più corto o scelto a mano nella pagina Itinerario, sopralluoghi in due fasi (prima giorno, luoghi e mezza giornata, poi ordine e orari), giorni consigliati, collegamento a Google Maps. Le distanze arrivano da [OSRM](https://project-osrm.org), a cui si inviano solo coordinate arrotondate a circa 100 m |
| `ditte.js`, `ditte/` | Ditta dalla partita IVA e ricerca del suo sito. Gli elenchi, uno per regione, danno solo nome, comune e sito di ditte di impianti, gas ed edilizia. Dati: [Overture Maps](https://docs.overturemaps.org/attribution/) ([CDLA Permissive 2.0](https://cdla.dev/permissive-2-0/); Foursquare, Apache 2.0, Copyright 2024 Foursquare Labs, Inc.; AllThePlaces, CC0), versione 2026-12-16, trasformati e filtrati con `strumenti/ditte.py`. Al registro [GLEIF](https://www.gleif.org/) si invia solo la partita IVA |
| `indirizzo.js` | Comune, via e civico dal punto scelto sulla mappa, e ricerca delle ditte per nome, con [Nominatim](https://nominatim.org) (dati © OpenStreetMap), a cui si inviano solo le coordinate. Rispettare le [regole d'uso](https://operations.osmfoundation.org/policies/nominatim/): al massimo una richiesta al secondo, mai ricerche in serie |
| `contatti.js` | Rubrica di ditte e persone, con i documenti allegati |
| `regola.js` | Promemoria del DM 14 maggio 2004 (GPL) e DM 8 novembre 2019 (centrali termiche) per la capacità del deposito |
| `accesso.js`, `blocco.js` | Accesso con Firebase e blocco con impronta |
| `foglio.js`, `google/Codice.gs` | Sincronizzazione con il foglio |
| `ponte.js`, `android/` | App Android |
| `sw.js` | Uso senza connessione |
| `esempi.js` | Esempi inventati, usati solo nelle anteprime |
| `icons/` | Logo |

Prova in locale: `python3 -m http.server` nella cartella, poi <http://localhost:8000>.

I caratteri Barlow e Barlow Condensed sono distribuiti con licenza SIL Open Font (`fonts/LICENSE.txt`).

Ogni pratica ha un ID breve, ricavato dal suo identificativo casuale (`codice` in `schema.js`), stampato nei PDF con un QR. Il QR contiene solo l'indirizzo del sito con `#p-ID`: la pratica si apre dopo l'accesso, e solo se è di quell'account. Con `NUOVO_INDIRIZZO` impostato, i vecchi QR portano al nuovo sito. Il QR si disegna con `qrcode/qrcode.js` (qrcode-generator, licenza MIT).

La revisione può farla un collega: chi ha la pratica lo sceglie nel passo 5 tra gli utenti abilitati (scheda `Condivise` del foglio). Lo script gli manda solo quella pratica e accetta da lui solo i campi in `REVISIONE` di `Codice.gs`.
