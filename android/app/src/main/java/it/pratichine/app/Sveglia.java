package it.pratichine.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

import org.json.JSONException;

/** Suona per il prossimo avviso, e riprogramma dopo un riavvio o un aggiornamento dell'app. */
public final class Sveglia extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        try { Avvisi.aggiorna(c); } catch (JSONException e) { Log.e("Pratichine", "Lista degli avvisi illeggibile", e); }
    }
}
