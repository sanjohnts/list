package app.newyearwishlist.wishlist;

import android.content.Context;
import com.getcapacitor.JSArray;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Lets the web app hand its wishes to the home screen widget. */
@CapacitorPlugin(name = "WishlistWidget")
public class WishlistWidgetPlugin extends Plugin {

    @PluginMethod
    public void update(PluginCall call) {
        JSArray wishes = call.getArray("wishes", new JSArray());
        getContext()
            .getSharedPreferences(WishlistWidget.PREFS, Context.MODE_PRIVATE)
            .edit()
            .putString(WishlistWidget.WISHES, wishes.toString())
            .apply();
        WishlistWidget.refreshAll(getContext());
        call.resolve();
    }
}
