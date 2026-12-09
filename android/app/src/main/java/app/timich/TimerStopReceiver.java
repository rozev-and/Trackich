package app.timich;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import androidx.core.app.NotificationManagerCompat;

/** «Стоп» в уведомлении: запомнить момент, убрать уведомление, обновить виджет и сказать приложению */
public class TimerStopReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        TimerNotificationPlugin.pushAction(ctx, "stop", null, System.currentTimeMillis());
        NotificationManagerCompat.from(ctx).cancel(TimerNotificationPlugin.NOTIFICATION_ID);
        TimerNotificationPlugin.prefs(ctx).edit().putBoolean(TimerWidget.RUNNING, false).apply();
        TimerWidget.updateAll(ctx);
        TimerNotificationPlugin.notifyApp();
    }
}
