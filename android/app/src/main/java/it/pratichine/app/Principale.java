package it.pratichine.app;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.Settings;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.GeolocationPermissions;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.LinearLayout;

import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.io.OutputStream;
import java.util.Collections;

/** Mostra il sito e gli presta quello che un sito da solo non può fare: avvisi, accesso Google, file e stampa. */
public final class Principale extends Activity {
    private static final String SITO = BuildConfig.SITO;
    private static final int SALVA = 1, SCEGLI = 2, NOTIFICHE = 3, POSIZIONE = 4;

    private WebView web;
    private JavaScriptReplyProxy pagina;
    private byte[] daSalvare;
    private ValueCallback<Uri[]> sceltaFile;
    private GeolocationPermissions.Callback posizione;
    private String origine, daAprire;
    private Blocco blocco;

    @Override
    protected void onCreate(Bundle stato) {
        super.onCreate(stato);
        Avvisi.creaCanale(this);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.fondo));
        impagina();
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setWebViewClient(new Navigazione());
        web.setWebChromeClient(new Richieste());
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            Uri u = Uri.parse(SITO);
            WebViewCompat.addWebMessageListener(web, "PratichineApp", Collections.singleton(u.getScheme() + "://" + u.getAuthority()),
                    (v, messaggio, da, principale, risposta) -> {
                        if (!principale) return;
                        pagina = risposta;
                        try { ricevi(new JSONObject(messaggio.getData())); }
                        catch (JSONException e) { throw new IllegalStateException(e); }
                    });
        }
        String dove = destinazione(getIntent());
        if (dove == null && stato != null) dove = stato.getString("dove");
        // A blocco chiuso il sito si carica solo dopo lo sblocco.
        daAprire = dove == null ? SITO : dove;
        if (!blocco.chiuso()) carica();
    }

    private void carica() {
        if (daAprire != null) web.loadUrl(daAprire);
        daAprire = null;
    }

    // Da Android 15 l'app disegna anche sotto le barre di sistema: qui si lascia il posto.
    private void impagina() {
        LinearLayout tutto = new LinearLayout(this);
        tutto.setOrientation(LinearLayout.VERTICAL);
        tutto.setBackgroundColor(getColor(R.color.fondo));
        View barra = new View(this);
        barra.setBackgroundColor(getColor(R.color.rosso));
        tutto.addView(barra, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0));
        tutto.addView(web, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));
        if (Build.VERSION.SDK_INT >= 35) tutto.setOnApplyWindowInsetsListener((v, w) -> {
            Insets i = w.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            barra.getLayoutParams().height = i.top;
            v.setPadding(i.left, 0, i.right, i.bottom);
            barra.requestLayout();
            return WindowInsets.CONSUMED;
        });
        FrameLayout base = new FrameLayout(this);
        base.addView(tutto);
        blocco = new Blocco(this, base, tutto, this::carica);
        setContentView(base);
    }

    /* ---------- messaggi dal sito ---------- */
    private void ricevi(JSONObject m) throws JSONException {
        switch (m.getString("tipo")) {
            case "avvisi":
                Avvisi.sostituisci(this, m.getJSONArray("lista"));
                if (m.getJSONArray("lista").length() > 0 && !Avvisi.permessi(this) && !Avvisi.memoria(this).getBoolean("chiesto", false)) chiediNotifiche();
                mandaStato();
                break;
            case "blocco": blocco.imposta(m.getBoolean("attivo")); mandaStato(); break;
            case "permesso": chiediNotifiche(); break;
            case "prova":
                Avvisi.mostra(this, "prova", "Pratichine", "Le notifiche funzionano: gli avvisi degli impegni arriveranno così.", "calendario");
                break;
            case "accedi":
                Accesso.entra(this, m.getString("cliente"), m.optBoolean("muto"),
                        g -> manda("gettone", "gettone", g), e -> manda("messaggio", "testo", e));
                break;
            case "esci": Accesso.esci(this); break;
            case "scarica":
                daSalvare = Base64.decode(m.getString("dati"), Base64.DEFAULT);
                avvia(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType(m.getString("mime")).putExtra(Intent.EXTRA_TITLE, m.getString("nome")), SALVA);
                break;
            case "stampa":
                String nome = m.getString("nome");
                getSystemService(PrintManager.class).print(nome, web.createPrintDocumentAdapter(nome),
                        new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
                break;
            default: break; // il sito può essere più nuovo dell'app
        }
    }

    private void manda(String tipo, Object... coppie) {
        if (pagina == null) return;
        try {
            JSONObject m = new JSONObject().put("tipo", tipo);
            for (int i = 0; i < coppie.length; i += 2) m.put((String) coppie[i], coppie[i + 1]);
            pagina.postMessage(m.toString());
        } catch (JSONException e) { throw new IllegalStateException(e); }
    }

    private void mandaStato() {
        manda("stato", "notifiche", Avvisi.permessi(this), "blocco", !blocco.possibile() ? "assente" : blocco.attivo() ? "attivo" : "spento");
    }

    private void chiediNotifiche() {
        boolean gia = Avvisi.memoria(this).getBoolean("chiesto", false);
        Avvisi.memoria(this).edit().putBoolean("chiesto", true).apply();
        // Dopo un rifiuto definitivo Android non mostra più la domanda: restano le impostazioni.
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                && (!gia || shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)))
            requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, NOTIFICHE);
        else if (!Avvisi.permessi(this))
            startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()));
    }

    /* ---------- navigazione ---------- */
    private final class Navigazione extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (u.toString().startsWith(SITO)) return false;
            String s = String.valueOf(u.getScheme());
            if (s.equals("tel")) avvia(new Intent(Intent.ACTION_DIAL, u), 0);
            else if (s.equals("mailto")) avvia(new Intent(Intent.ACTION_SENDTO, u), 0);
            else if (s.equals("https")) avvia(new Intent(Intent.ACTION_VIEW, u), 0);
            return true;
        }

        @Override
        public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (!r.isForMainFrame()) return;
            // Capita solo alla prima apertura: poi il sito resta disponibile anche senza rete.
            v.loadDataWithBaseURL(null, "<meta name=viewport content='width=device-width'><body style='font:18px sans-serif;padding:15vh 24px;color-scheme:light dark'>"
                    + "<h2>Connessione assente</h2><p>La prima volta serve internet. Dopo, Pratichine si apre anche senza rete.</p>"
                    + "<p><a href='" + SITO + "'>Riprova</a>", "text/html", "utf-8", null);
        }
    }

    private String destinazione(Intent i) {
        Uri u = i.getData();
        String p = u == null || !"pratichine".equals(u.getScheme()) ? "" : u.getSchemeSpecificPart();
        return p.matches("calendario|pratica-[\\w-]{8,64}") ? SITO + "#" + p : null;
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        String dove = destinazione(i);
        if (dove == null) return;
        daAprire = dove;
        if (!blocco.chiuso()) carica();
    }

    @Override
    protected void onSaveInstanceState(Bundle stato) {
        super.onSaveInstanceState(stato);
        String u = web.getUrl();
        if (u != null && u.startsWith(SITO)) stato.putString("dove", u);
    }

    @Override
    protected void onStop() {
        super.onStop();
        blocco.esce();
    }

    @Override
    protected void onResume() {
        super.onResume();
        blocco.torna();
        mandaStato(); // il permesso può essere cambiato nelle impostazioni
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    @Override
    @SuppressWarnings("deprecation") // il gesto "indietro" nuovo è disattivato nel manifest
    public void onBackPressed() {
        if (blocco.chiuso()) { super.onBackPressed(); return; }
        web.evaluateJavascript("(()=>{const d=document.querySelector('dialog[open]');if(d)d.close('');return !!d})()", chiuso -> {
            if ("true".equals(chiuso)) return;
            if (web.canGoBack()) web.goBack(); else super.onBackPressed();
        });
    }

    /* ---------- file, posizione, permessi ---------- */
    private final class Richieste extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> ok, FileChooserParams p) {
            if (sceltaFile != null) sceltaFile.onReceiveValue(null);
            sceltaFile = ok;
            // Molti gestori di file non riconoscono i .json: si mostrano tutti, il sito controlla il contenuto.
            avvia(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), SCEGLI);
            return true;
        }

        @Override
        public void onGeolocationPermissionsShowPrompt(String da, GeolocationPermissions.Callback ok) {
            if (checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) { ok.invoke(da, true, false); return; }
            posizione = ok;
            origine = da;
            requestPermissions(new String[] { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }, POSIZIONE);
        }
    }

    private void avvia(Intent i, int codice) {
        try {
            if (codice == 0) startActivity(i); else startActivityForResult(i, codice);
        } catch (ActivityNotFoundException e) {
            if (codice == SCEGLI) { sceltaFile.onReceiveValue(null); sceltaFile = null; }
            manda("messaggio", "testo", "Sul telefono manca un'app adatta.");
        }
    }

    @Override
    protected void onActivityResult(int codice, int esito, Intent dati) {
        super.onActivityResult(codice, esito, dati);
        if (codice == Blocco.PIN) { blocco.pin(esito == RESULT_OK); return; }
        Uri u = esito == RESULT_OK && dati != null ? dati.getData() : null;
        if (codice == SCEGLI && sceltaFile != null) {
            sceltaFile.onReceiveValue(u == null ? null : new Uri[] { u });
            sceltaFile = null;
        } else if (codice == SALVA && u != null) {
            if (daSalvare == null) { manda("messaggio", "testo", "File non salvato: riprova."); return; }
            try (OutputStream o = getContentResolver().openOutputStream(u, "wt")) {
                o.write(daSalvare);
                manda("messaggio", "testo", "File salvato.");
            } catch (IOException e) { manda("messaggio", "testo", "File non salvato: " + e.getMessage()); }
            daSalvare = null;
        }
    }

    @Override
    public void onRequestPermissionsResult(int codice, String[] permessi, int[] esiti) {
        super.onRequestPermissionsResult(codice, permessi, esiti);
        if (codice == NOTIFICHE) mandaStato();
        else if (codice == POSIZIONE && posizione != null) {
            boolean si = false;
            for (int e : esiti) si |= e == PackageManager.PERMISSION_GRANTED;
            posizione.invoke(origine, si, false);
            posizione = null;
        }
    }
}
