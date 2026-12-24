# Pratichine

Schede delle pratiche di Prevenzione Incendi per depositi GPL: la check list del sopralluogo, su telefono e computer.

Il sito è fatto di file statici, senza compilazione, e si pubblica con GitHub Pages. In questo repository c'è solo il codice: **le pratiche non passano mai da GitHub**. Restano sul dispositivo e, una volta collegato, nel foglio Google.

## Collegare il foglio Google

Si fa una volta sola, dall'account proprietario del foglio.

**1. ID client Google** (serve per il pulsante "Accedi con Google")

1. Apri <https://console.cloud.google.com/auth/clients> e crea un progetto, se non c'è. Al primo accesso compila nome dell'app e email di contatto, pubblico "Esterno".
2. Crea un client di tipo **Applicazione web**.
3. In **Origini JavaScript autorizzate** aggiungi `https://andreapelizza2.github.io`, senza barra finale.
4. Copia l'ID client, che finisce con `.apps.googleusercontent.com`.
5. In **Pubblico**, pubblica l'app. Usa solo nome ed email, quindi non servono permessi speciali.

**2. Script nel foglio**

1. Nel foglio Google apri **Estensioni > Apps Script**.
2. Sostituisci tutto con il contenuto di [`google/Codice.gs`](google/Codice.gs) e metti l'ID client al posto di `INCOLLA_QUI_ID_CLIENT`. Salva.
3. Scegli la funzione `prepara` e premi **Esegui**. Google chiede le autorizzazioni e, dato che lo script è personale, può avvisare che l'app non è verificata: "Avanzate", poi continua. Nel foglio compaiono le schede **Pratiche** e **Utenti**.
4. **Esegui il deployment > Nuovo deployment > App web**. Esegui come: **Me**. Chi ha accesso: **Chiunque**. Copia l'indirizzo che finisce con `/exec`.

"Chiunque" vuol dire che lo script riceve le richieste del sito. Risponde solo a chi è entrato con Google e ha l'email nella scheda **Utenti**, e dà a ciascuno solo le proprie pratiche.

**3. Sito**

Scrivi i due valori in [`config.js`](config.js).

Se in futuro cambia `Codice.gs`, incolla la versione nuova e poi **Gestisci deployment > Modifica > Nuova versione**: così l'indirizzo resta lo stesso.

## Uso del foglio

- Una riga per pratica, una colonna per ogni voce della scheda.
- Le righe si leggono, ordinano e filtrano, ma **le modifiche si fanno dal sito**: quello che si scrive a mano nelle celle non torna nell'app e viene sovrascritto.
- Non cancellare le prime colonne nascoste: servono alla sincronizzazione.
- Per abilitare un collega, aggiungi la sua email Google nella scheda **Utenti**. Avrà la sua area, separata.
- Se la stessa pratica viene modificata su due dispositivi non sincronizzati, vale la modifica più recente dell'intera scheda.

## File

| File | Contenuto |
| --- | --- |
| `schema.js` | Voci della scheda. Per aggiungerne una basta una riga qui: la colonna nel foglio si crea da sola |
| `app.js`, `style.css` | Pagine e aspetto |
| `store.js` | Archivio sul dispositivo |
| `foglio.js`, `google/Codice.gs` | Accesso e sincronizzazione |
| `sw.js` | Uso senza connessione |
| `esempi.js` | Esempi inventati, usati solo nelle anteprime |
| `icons/` | Logo |

Prova in locale: `python3 -m http.server` nella cartella, poi <http://localhost:8000>.

I caratteri Barlow e Barlow Condensed sono distribuiti con licenza SIL Open Font (`fonts/LICENSE.txt`).
