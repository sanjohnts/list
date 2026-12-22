package app.newyearwishlist.wishlist;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/** Home screen widget: the countdown, how many wishes came true, and the next open wishes. */
public class WishlistWidget extends AppWidgetProvider {

    static final String PREFS = "wishlist_widget";
    static final String WISHES = "wishes";
    private static final int[] WISH_VIEWS = { R.id.wish_1, R.id.wish_2, R.id.wish_3 };

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] widgetIds) {
        RemoteViews views = buildViews(context);
        for (int id : widgetIds) {
            manager.updateAppWidget(id, views);
        }
    }

    /** Redraws every wishlist widget on the home screen. */
    static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, WishlistWidget.class));
        if (ids.length > 0) {
            manager.updateAppWidget(ids, buildViews(context));
        }
    }

    private static RemoteViews buildViews(Context context) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_wishlist);

        // Same rule as the app: July to December looks ahead to next year.
        LocalDate today = LocalDate.now();
        int year = today.getYear();
        String countdown;
        if (today.getMonthValue() <= 6) {
            countdown = "Happy " + year + "!";
        } else {
            year += 1;
            long days = ChronoUnit.DAYS.between(today, LocalDate.of(year, 1, 1));
            countdown = days + (days == 1 ? " day" : " days") + " to go";
        }
        views.setTextViewText(R.id.widget_title, "New Year " + year);
        views.setTextViewText(R.id.widget_countdown, countdown);

        int total = 0;
        int cameTrue = 0;
        List<String> open = new ArrayList<>();
        try {
            String saved = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(WISHES, "[]");
            JSONArray wishes = new JSONArray(saved);
            total = wishes.length();
            for (int i = 0; i < total; i++) {
                JSONObject wish = wishes.getJSONObject(i);
                if (wish.optBoolean("done")) {
                    cameTrue++;
                } else {
                    open.add(wish.optString("text"));
                }
            }
        } catch (Exception ignored) {
            // Unreadable data: show the empty widget rather than crash the home screen.
        }

        String progress;
        if (total == 0) {
            progress = "No wishes yet. Tap to write one.";
        } else if (open.isEmpty()) {
            progress = "All " + total + " wishes came true!";
        } else {
            progress = cameTrue + " of " + total + " came true";
        }
        views.setTextViewText(R.id.widget_progress, progress);

        for (int i = 0; i < WISH_VIEWS.length; i++) {
            if (i < open.size()) {
                views.setTextViewText(WISH_VIEWS[i], "\u2022 " + open.get(i));
                views.setViewVisibility(WISH_VIEWS[i], View.VISIBLE);
            } else {
                views.setViewVisibility(WISH_VIEWS[i], View.GONE);
            }
        }

        // Tapping anywhere on the widget opens the app.
        Intent launch = new Intent(context, MainActivity.class);
        PendingIntent openApp = PendingIntent.getActivity(
            context, 0, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widget_root, openApp);
        return views;
    }
}
