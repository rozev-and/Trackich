package app.timich;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import androidx.core.app.NotificationManagerCompat;

/**
 * Кнопки уведомления — работают и при закрытом приложении:
 *  «Стоп» — пауза: уведомление остаётся, время замирает;
 *  «Старт» — продолжить тот же подход;
 *  «Завершить» — записать время и убрать уведомление.
 * Уведомление и виджет обновляются здесь же, приложение получает действие из очереди
 */
public class TimerStopReceiver extends BroadcastReceiver {
    static final String KIND = "kind";

    @Override
    public void onReceive(Context ctx, Intent intent) {
        String kind = intent.getStringExtra(KIND);
        if (kind == null) kind = "finish";
        SharedPreferences p = TimerNotificationPlugin.prefs(ctx);
        String task = p.getString(TimerNotificationPlugin.N_TASK, null);
        boolean paused = p.getBoolean(TimerNotificationPlugin.N_PAUSED, false);
        long now = System.currentTimeMillis();

        if ("pause".equals(kind) && !paused) {
            long elapsed = Math.max(0, now - p.getLong(TimerNotificationPlugin.N_BASE, now));
            p.edit().putBoolean(TimerNotificationPlugin.N_PAUSED, true).putLong(TimerNotificationPlugin.N_ELAPSED, elapsed)
                .putBoolean(TimerWidget.RUNNING, false).apply();
            TimerNotificationPlugin.pushAction(ctx, "pause", task, now);
            TimerNotificationPlugin.post(ctx);
        } else if ("resume".equals(kind) && paused) {
            long base = now - p.getLong(TimerNotificationPlugin.N_ELAPSED, 0);
            p.edit().putBoolean(TimerNotificationPlugin.N_PAUSED, false).putLong(TimerNotificationPlugin.N_BASE, base)
                .putBoolean(TimerWidget.RUNNING, true).putLong(TimerWidget.START, now).apply();
            TimerNotificationPlugin.pushAction(ctx, "start", task, now);
            TimerNotificationPlugin.post(ctx);
        } else if ("finish".equals(kind)) {
            // идёт — «stop» (закрыть отрезок и записать), на паузе — «finish» (время уже записано, закончить подход)
            TimerNotificationPlugin.pushAction(ctx, paused ? "finish" : "stop", task, now);
            NotificationManagerCompat.from(ctx).cancel(TimerNotificationPlugin.NOTIFICATION_ID);
            p.edit().putBoolean(TimerNotificationPlugin.N_SHOWN, false).putBoolean(TimerWidget.RUNNING, false).apply();
        }
        TimerWidget.updateAll(ctx);
        TimerNotificationPlugin.notifyApp();
    }
}
