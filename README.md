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
2. Sostituisci tutto con il contenuto di [`google/Codice.gs`](google/Codice.gs) (l’ID client è già dentro) e salva.
3. Scegli la funzione `prepara` e premi **Esegui**. Google chiede le autorizzazioni e, dato che lo script è personale, può avvisare che l'app non è verificata: "Avanzate", poi continua. Nel foglio compaiono le schede **Pratiche**, **Impegni** e **Utenti**, e in Google Calendar il calendario **Pratichine**. Il permesso richiesto da Google vale per tutti i calendari; lo script usa solo quello che ha creato.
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

## Calendario e notifiche

Gli impegni (visite, scadenze, promemoria) si programmano dal calendario del sito o dalla pratica, per qualsiasi data e anche senza una pratica. Ognuno ha le sue notifiche, fino a 5, da 5 minuti a 4 settimane prima.

Stanno nella scheda **Impegni** del foglio e, per il proprietario del foglio, diventano eventi del calendario Google **Pratichine**. Le notifiche arrivano dall'app Google Calendar, anche a sito chiuso. Senza ora, l'evento va alle 9:00. Un impegno segnato come fatto sparisce da Google Calendar e resta nel sito.

Le date si cambiano dal sito: gli eventi spostati a mano in Google Calendar non tornano indietro. I colleghi abilitati vedono il proprio calendario nel sito, ma senza notifiche.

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
| `foglio.js`, `google/Codice.gs` | Accesso e sincronizzazione |
| `ponte.js`, `android/` | App Android |
| `sw.js` | Uso senza connessione |
| `esempi.js` | Esempi inventati, usati solo nelle anteprime |
| `icons/` | Logo |

Prova in locale: `python3 -m http.server` nella cartella, poi <http://localhost:8000>.

I caratteri Barlow e Barlow Condensed sono distribuiti con licenza SIL Open Font (`fonts/LICENSE.txt`).
