package it.pratichine.app;

import android.app.Activity;

import androidx.credentials.ClearCredentialStateRequest;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CredentialOption;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.ClearCredentialException;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.NoCredentialException;

import com.google.android.libraries.identity.googleid.GetGoogleIdOption;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

import java.util.function.Consumer;

/** Accesso con Google fatto da Android: il gettone è lo stesso che riceverebbe il sito nel browser. */
final class Accesso {
    private Accesso() { }

    static void entra(Activity a, String cliente, boolean muto, Consumer<String> gettone, Consumer<String> errore) {
        CredentialOption scelta = muto
                ? new GetGoogleIdOption.Builder().setServerClientId(cliente).setFilterByAuthorizedAccounts(true).setAutoSelectEnabled(true).build()
                : new GetSignInWithGoogleOption.Builder(cliente).build();
        CredentialManager.create(a).getCredentialAsync(a, new GetCredentialRequest.Builder().addCredentialOption(scelta).build(),
                null, a.getMainExecutor(), new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                    @Override
                    public void onResult(GetCredentialResponse r) {
                        Credential c = r.getCredential();
                        if (GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(c.getType())
                                || GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_SIWG_CREDENTIAL.equals(c.getType()))
                            gettone.accept(GoogleIdTokenCredential.createFrom(c.getData()).getIdToken());
                        else errore.accept("Google ha risposto con un accesso di tipo sconosciuto.");
                    }

                    @Override
                    public void onError(GetCredentialException e) {
                        if (muto || e instanceof GetCredentialCancellationException) return;
                        errore.accept(e instanceof NoCredentialException
                                ? "Nessun account Google disponibile su questo telefono."
                                : "Accesso con Google non riuscito: " + e.getMessage());
                    }
                });
    }

    static void esci(Activity a) {
        CredentialManager.create(a).clearCredentialStateAsync(new ClearCredentialStateRequest(), null, a.getMainExecutor(),
                new CredentialManagerCallback<Void, ClearCredentialException>() {
                    @Override public void onResult(Void v) { }
                    @Override public void onError(ClearCredentialException e) { }
                });
    }
}
