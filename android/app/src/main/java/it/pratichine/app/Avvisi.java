package it.pratichine.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Avvisi degli impegni. Si tiene la lista di quelli futuri e una sola sveglia, per il più vicino:
 * Android ne ammette un numero limitato e le perde al riavvio, la lista no.
 */
final class Avvisi {
    private static final String CANALE = "impegni";
    private static final long GIORNO = 24 * 60 * 60000L;

    private Avvisi() { }

    /** Sostituisce la lista con quella appena calcolata dal sito. */
    static synchronized void sostituisci(Context c, JSONArray nuova) throws JSONException {
        mostraDovuti(c); // quelli già scaduti della lista vecchia non devono andare persi
        long ora = System.currentTimeMillis();
        JSONArray futuri = new JSONArray();
        for (int i = 0; i < nuova.length(); i++) {
            JSONObject a = nuova.getJSONObject(i);
            if (a.getLong("quando") > ora) futuri.put(a);
        }
        salva(c, futuri);
        programma(c, futuri);
    }

    /** Mostra gli avvisi arrivati a scadenza e punta la sveglia sul prossimo. */
    static synchronized void aggiorna(Context c) throws JSONException {
        programma(c, mostraDovuti(c));
    }

    private static JSONArray mostraDovuti(Context c) throws JSONException {
        JSONArray tutti = new JSONArray(memoria(c).getString("lista", "[]")), restano = new JSONArray();
        long ora = System.currentTimeMillis();
        for (int i = 0; i < tutti.length(); i++) {
            JSONObject a = tutti.getJSONObject(i);
            long quando = a.getLong("quando");
            if (quando > ora) restano.put(a);
            // A telefono spento l'avviso arriva alla riaccensione, se serve ancora.
            else if (a.getLong("inizio") > ora || ora - quando < GIORNO)
                mostra(c, a.getString("id"), a.getString("titolo"), a.getString("testo"), a.getString("pagina"));
        }
        if (restano.length() != tutti.length()) salva(c, restano);
        return restano;
    }

    private static void programma(Context c, JSONArray lista) throws JSONException {
        AlarmManager sveglie = c.getSystemService(AlarmManager.class);
        PendingIntent suona = PendingIntent.getBroadcast(c, 0, new Intent(c, Sveglia.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        long prossima = Long.MAX_VALUE;
        for (int i = 0; i < lista.length(); i++) prossima = Math.min(prossima, lista.getJSONObject(i).getLong("quando"));
        if (prossima == Long.MAX_VALUE) sveglie.cancel(suona);
        else if (Build.VERSION.SDK_INT < 31 || sveglie.canScheduleExactAlarms())
            sveglie.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, prossima, suona);
        else sveglie.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, prossima, suona);
    }

    static void mostra(Context c, String id, String titolo, String testo, String pagina) {
        NotificationManager n = c.getSystemService(NotificationManager.class);
        creaCanale(c);
        // L'indirizzo distingue gli Intent: senza, tutte le notifiche aprirebbero la stessa pagina.
        Intent apri = new Intent(c, Principale.class).setData(Uri.parse("pratichine:" + pagina));
        n.notify(id, 1, new Notification.Builder(c, CANALE)
                .setSmallIcon(R.drawable.notifica).setColor(c.getColor(R.color.rosso))
                .setContentTitle(titolo).setContentText(testo)
                .setStyle(new Notification.BigTextStyle().bigText(testo))
                .setCategory(Notification.CATEGORY_REMINDER).setAutoCancel(true)
                .setContentIntent(PendingIntent.getActivity(c, 0, apri, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE))
                .build());
    }

    static void creaCanale(Context c) {
        c.getSystemService(NotificationManager.class).createNotificationChannel(
                new NotificationChannel(CANALE, "Avvisi degli impegni", NotificationManager.IMPORTANCE_HIGH));
    }

    static boolean permessi(Context c) {
        NotificationManager n = c.getSystemService(NotificationManager.class);
        NotificationChannel canale = n.getNotificationChannel(CANALE);
        return n.areNotificationsEnabled() && (canale == null || canale.getImportance() != NotificationManager.IMPORTANCE_NONE);
    }

    private static void salva(Context c, JSONArray lista) {
        memoria(c).edit().putString("lista", lista.toString()).commit();
    }

    static SharedPreferences memoria(Context c) {
        return c.getSharedPreferences("avvisi", Context.MODE_PRIVATE);
    }
}
