package app.timich;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;

import androidx.core.app.NotificationManagerCompat;

/**
 * Виджет на рабочем столе: последнее дело и кнопка ▶/❚❚. Пока таймер идёт — бегущее время (его считает сам Android).
 * Кнопка работает без открытия приложения: виджет сам переключается, показывает уведомление,
 * а приложение потом забирает нажатие из очереди действий
 */
public class TimerWidget extends AppWidgetProvider {

    static final String TASK = "wTask";
    static final String TITLE = "wTitle";
    static final String TEXT = "wText";
    static final String RUNNING = "wRunning";
    static final String START = "wStart";
    static final String COLOR = "wColor";
    static final String TOGGLE = "app.timich.WIDGET_TOGGLE";

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        render(ctx, mgr, ids);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        if (!TOGGLE.equals(intent.getAction())) return;
        SharedPreferences p = TimerNotificationPlugin.prefs(ctx);
        String task = p.getString(TASK, null);
        long now = System.currentTimeMillis();
        if (p.getBoolean(RUNNING, false)) {
            TimerNotificationPlugin.pushAction(ctx, "stop", null, now);
            p.edit().putBoolean(RUNNING, false).putBoolean(TimerNotificationPlugin.N_SHOWN, false).apply();
            NotificationManagerCompat.from(ctx).cancel(TimerNotificationPlugin.NOTIFICATION_ID);
        } else if (task != null) {
            TimerNotificationPlugin.pushAction(ctx, "start", task, now);
            p.edit().putBoolean(RUNNING, true).putLong(START, now)
                .putBoolean(TimerNotificationPlugin.N_SHOWN, true).putString(TimerNotificationPlugin.N_TASK, task)
                .putString(TimerNotificationPlugin.N_TITLE, p.getString(TITLE, "Таймер")).putString(TimerNotificationPlugin.N_TEXT, p.getString(TEXT, ""))
                .putString(TimerNotificationPlugin.N_COLOR, p.getString(COLOR, "#d71921"))
                .putBoolean(TimerNotificationPlugin.N_PAUSED, false).putLong(TimerNotificationPlugin.N_BASE, now).apply();
            TimerNotificationPlugin.post(ctx);
        }
        updateAll(ctx);
        TimerNotificationPlugin.notifyApp();
    }

    static void updateAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, TimerWidget.class));
        if (ids.length > 0) render(ctx, mgr, ids);
    }

    static void render(Context ctx, AppWidgetManager mgr, int[] ids) {
        SharedPreferences p = TimerNotificationPlugin.prefs(ctx);
        boolean running = p.getBoolean(RUNNING, false);
        String task = p.getString(TASK, null);
        int color = TimerNotificationPlugin.parseColor(p.getString(COLOR, "#d71921"));

        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_timer);
        v.setTextViewText(R.id.w_title, p.getString(TITLE, "TRACKICH"));
        v.setTextViewText(R.id.w_text, p.getString(TEXT, "Открой и создай первое дело"));
        if (running) {
            long elapsed = System.currentTimeMillis() - p.getLong(START, System.currentTimeMillis());
            v.setChronometer(R.id.w_clock, SystemClock.elapsedRealtime() - elapsed, null, true);
            v.setViewVisibility(R.id.w_clock, View.VISIBLE);
            v.setTextColor(R.id.w_clock, color);
            v.setImageViewResource(R.id.w_button, R.drawable.ic_widget_pause);
            v.setInt(R.id.w_button, "setColorFilter", 0xFFFFFFFF);
            v.setInt(R.id.w_button_bg, "setColorFilter", color);
        } else {
            v.setChronometer(R.id.w_clock, SystemClock.elapsedRealtime(), null, false);
            v.setViewVisibility(R.id.w_clock, View.GONE);
            v.setImageViewResource(R.id.w_button, R.drawable.ic_widget_play);
            v.setInt(R.id.w_button, "setColorFilter", 0xFFF4F4F4);
            v.setInt(R.id.w_button_bg, "setColorFilter", 0xFF272727);
        }

        // тап по виджету — открыть приложение; по кнопке — старт/стоп (дела ещё нет — тоже открыть)
        v.setOnClickPendingIntent(R.id.w_root, TimerNotificationPlugin.openApp(ctx, 10));
        PendingIntent toggle = task == null
            ? TimerNotificationPlugin.openApp(ctx, 11)
            : PendingIntent.getBroadcast(ctx, 12, new Intent(ctx, TimerWidget.class).setAction(TOGGLE), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        v.setOnClickPendingIntent(R.id.w_toggle, toggle);

        mgr.updateAppWidget(ids, v);
    }
}
