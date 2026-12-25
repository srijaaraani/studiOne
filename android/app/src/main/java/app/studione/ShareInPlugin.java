package app.studione;

import android.content.Intent;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Receives links that other apps share to studiOne (the Android share menu)
 * and hands them to the app's screens as a "shared" event.
 */
@CapacitorPlugin(name = "ShareIn")
public class ShareInPlugin extends Plugin {

    private JSObject readShare(Intent intent) {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) return null;
        String text = intent.getStringExtra(Intent.EXTRA_TEXT);
        if (text == null) return null;
        JSObject data = new JSObject();
        data.put("text", text);
        String subject = intent.getStringExtra(Intent.EXTRA_SUBJECT);
        if (subject != null) data.put("subject", subject);
        return data;
    }

    // Marks a share as handled so it doesn't open the save sheet twice
    private void consume(Intent intent) {
        intent.setAction(Intent.ACTION_MAIN);
        intent.removeExtra(Intent.EXTRA_TEXT);
        intent.removeExtra(Intent.EXTRA_SUBJECT);
    }

    @PluginMethod
    public void getShared(PluginCall call) {
        Intent intent = getActivity().getIntent();
        JSObject data = readShare(intent);
        if (data != null) consume(intent);
        call.resolve(data != null ? data : new JSObject());
    }

    // After saving, send studiOne to the background so you're back in the app you shared from
    @PluginMethod
    public void finish(PluginCall call) {
        call.resolve();
        getActivity().runOnUiThread(() -> getActivity().moveTaskToBack(true));
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        JSObject data = readShare(intent);
        if (data != null) {
            consume(intent);
            notifyListeners("shared", data, true);
        }
    }
}
