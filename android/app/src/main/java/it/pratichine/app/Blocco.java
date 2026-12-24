package it.pratichine.app;

import android.app.Activity;
import android.app.KeyguardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.os.Build;
import android.os.CancellationSignal;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;

import androidx.annotation.RequiresApi;

/**
 * Copre l'app finché non arriva l'impronta (o il volto, o il PIN del telefono).
 * Attivo da subito, se il telefono ha un blocco schermo; si spegne dall'area personale.
 */
final class Blocco {
    private static final long PAUSA = 60000; // rientrando entro un minuto non si richiede

    private final Activity a;
    private final Runnable aperto;
    private final View contenuto, coperta;
    private boolean chiuso, chiedendo;
    private long uscita;

    Blocco(Activity a, FrameLayout tutto, View contenuto, Runnable aperto) {
        this.a = a;
        this.aperto = aperto;
        this.contenuto = contenuto;
        LinearLayout c = new LinearLayout(a);
        c.setOrientation(LinearLayout.VERTICAL);
        c.setGravity(Gravity.CENTER);
        c.setBackgroundColor(a.getColor(R.color.rosso));
        c.setClickable(true);
        float dp = a.getResources().getDisplayMetrics().density;
        ImageView logo = new ImageView(a);
        logo.setImageResource(R.drawable.icona_davanti);
        c.addView(logo, new LinearLayout.LayoutParams((int) (200 * dp), (int) (200 * dp)));
        Button b = new Button(a);
        b.setText("Sblocca Pratichine");
        b.setAllCaps(false);
        b.setOnClickListener(v -> chiedi());
        c.addView(b, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT));
        coperta = c;
        tutto.addView(c, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        copri(attivo());
        anteprima();
    }

    boolean possibile() { return a.getSystemService(KeyguardManager.class).isDeviceSecure(); }
    boolean attivo() { return possibile() && scelto(); }
    boolean chiuso() { return chiuso; }
    private boolean scelto() { return memoria().getBoolean("attivo", true); }

    void imposta(boolean si) {
        memoria().edit().putBoolean("attivo", si).apply();
        anteprima();
    }

    private SharedPreferences memoria() { return a.getSharedPreferences("blocco", Context.MODE_PRIVATE); }

    // Nell'elenco delle app recenti non si devono leggere le pratiche.
    private void anteprima() { if (Build.VERSION.SDK_INT >= 33) a.setRecentsScreenshotEnabled(!attivo()); }

    void esce() { if (!chiuso) uscita = SystemClock.elapsedRealtime(); }

    void torna() {
        if (!chiuso && uscita > 0 && SystemClock.elapsedRealtime() - uscita > PAUSA && attivo()) copri(true);
        if (chiuso) chiedi();
    }

    private void copri(boolean si) {
        chiuso = si;
        coperta.setVisibility(si ? View.VISIBLE : View.GONE);
        contenuto.setVisibility(si ? View.INVISIBLE : View.VISIBLE);
    }

    private void apri() {
        copri(false);
        aperto.run();
    }

    private void chiedi() {
        if (chiedendo) return;
        if (!possibile()) { apri(); return; } // blocco schermo tolto dal telefono: non c'è più niente da chiedere
        chiedendo = true;
        BiometricPrompt.Builder b = new BiometricPrompt.Builder(a).setTitle("Sblocca Pratichine");
        if (Build.VERSION.SDK_INT >= 30) b.setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL);
        else if (Build.VERSION.SDK_INT == 29) pinAndroid10(b);
        else b.setNegativeButton("Annulla", a.getMainExecutor(), (d, n) -> chiedendo = false);
        b.build().authenticate(new CancellationSignal(), a.getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
            @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) { chiedendo = false; apri(); }
            @Override public void onAuthenticationError(int codice, CharSequence testo) {
                chiedendo = false;
                // Android 9 non offre il PIN dentro la finestra: senza impronte registrate si passa dal blocco schermo.
                if (Build.VERSION.SDK_INT == 28 && codice != BiometricPrompt.BIOMETRIC_ERROR_USER_CANCELED && codice != BiometricPrompt.BIOMETRIC_ERROR_CANCELED) pinAndroid9();
            }
        });
    }

    @RequiresApi(29)
    @SuppressWarnings("deprecation")
    private static void pinAndroid10(BiometricPrompt.Builder b) { b.setDeviceCredentialAllowed(true); }

    static final int PIN = 5;
    @SuppressWarnings("deprecation")
    private void pinAndroid9() {
        Intent i = a.getSystemService(KeyguardManager.class).createConfirmDeviceCredentialIntent("Sblocca Pratichine", null);
        if (i == null) { apri(); return; }
        chiedendo = true;
        a.startActivityForResult(i, PIN);
    }

    void pin(boolean giusto) {
        chiedendo = false;
        if (giusto) apri();
    }
}
