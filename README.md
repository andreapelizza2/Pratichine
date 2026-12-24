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
3. Scegli la funzione `prepara` e premi **Esegui**. Google chiede le autorizzazioni e può avvisare che l'app non è verificata, perché lo script è personale: "Avanzate", poi continua. Nel foglio compaiono le schede **Pratiche**, **Impegni**, **Turni** e **Utenti**.
4. **Esegui il deployment > Nuovo deployment > App web**. Esegui come: **Me**. Chi ha accesso: **Chiunque**. Copia l'indirizzo che finisce con `/exec`.

"Chiunque" vuol dire che lo script riceve le richieste del sito. Risponde solo a chi è entrato, ha confermato l'email ed è abilitato nella scheda **Utenti**, e dà a ciascuno solo le proprie pratiche.

**3. Sito**

Scrivi `apiKey` e indirizzo `/exec` in [`config.js`](config.js). Per il pulsante Google, nell'[ID client](https://console.cloud.google.com/auth/clients) deve esserci l'origine `https://andreapelizza2.github.io`.

Se in futuro cambia `Codice.gs`, incolla la versione nuova e poi **Gestisci deployment > Modifica > Nuova versione**: così l'indirizzo resta lo stesso.

## Iscritti e accesso

- Ci si registra con email e password, o si entra con Google. L'email va confermata con il link ricevuto.
- Chi è nuovo resta **in attesa**. Il proprietario lo approva dall'area personale del sito, oppure cambiando lo stato in `abilitato` nella scheda **Utenti**. Per togliere un accesso, scrivi `bloccato`.
- È **proprietario** chi ha eseguito `prepara`. Se sul sito usa un'altra email, va aggiunta a mano con stato `proprietario`.
- Per far entrare tutti subito, nello script metti `APPROVAZIONE = false`. Sconsigliato: chiunque trovi il sito potrebbe scrivere nel foglio.
- Le password le gestisce Google (Firebase): non passano dal foglio, dal sito o da GitHub. L'accesso resta attivo sul dispositivo finché si preme "Esci".
- L'impronta si attiva per ogni dispositivo dall'area personale. Blocca la schermata, ma non cifra i dati.

## Uso del foglio

- Una riga per pratica, una colonna per ogni voce della scheda.
- Le righe si leggono, ordinano e filtrano, ma **le modifiche si fanno dal sito**: quello che si scrive a mano nelle celle non torna nell'app e viene sovrascritto.
- Non cancellare le prime colonne nascoste: servono alla sincronizzazione.
- Se la stessa pratica viene modificata su due dispositivi non sincronizzati, vale la modifica più recente dell'intera scheda.

## Calendario e notifiche

Gli impegni (visite, scadenze, promemoria) si programmano dal calendario dell'area personale o dalla pratica, per qualsiasi data e anche senza una pratica. Ognuno ha le sue notifiche, fino a 5, da 5 minuti a 4 settimane prima. Senza ora, l'impegno vale per le 9:00.

Ognuno sceglie il proprio turno e il proprio salto, che restano nella scheda **Turni** del foglio: il calendario mostra i giorni di servizio, le notti e i salti. Il calcolo è in `turni.js`, per qualsiasi anno.

Gli impegni stanno nella scheda **Impegni**. Le notifiche le mostra l'app Android; dal sito si vede il calendario, senza avvisi.

## File

| File | Contenuto |
| --- | --- |
| `schema.js` | Voci della scheda. Per aggiungerne una basta una riga qui: la colonna nel foglio si crea da sola |
| `app.js`, `style.css` | Pagine e aspetto |
| `store.js` | Archivio sul dispositivo |
| `turni.js` | Turni e salti dei Vigili del Fuoco |
| `accesso.js`, `blocco.js` | Accesso con Firebase e blocco con impronta |
| `foglio.js`, `google/Codice.gs` | Sincronizzazione con il foglio |
| `sw.js` | Uso senza connessione |
| `esempi.js` | Esempi inventati, usati solo nelle anteprime |
| `icons/` | Logo |

Prova in locale: `python3 -m http.server` nella cartella, poi <http://localhost:8000>.

I caratteri Barlow e Barlow Condensed sono distribuiti con licenza SIL Open Font (`fonts/LICENSE.txt`).
