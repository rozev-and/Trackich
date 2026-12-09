package app.timich;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.pm.ShortcutInfoCompat;
import androidx.core.content.pm.ShortcutManagerCompat;
import androidx.core.graphics.drawable.IconCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * Нативная часть TRACKICH:
 *  - уведомление идущего таймера (время отсчитывает сам Android — хронометр от момента старта);
 *  - виджет на рабочем столе (TimerWidget) — сюда приложение присылает, какое дело показывать;
 *  - ярлыки на иконке (долгое нажатие) — «запустить» недавние дела.
 * Нажатия вне приложения (Стоп в уведомлении, кнопка виджета, ярлык) копятся в очереди действий,
 * приложение забирает их через consumeActions() — сразу, если открыто, или при следующем запуске
 */
@CapacitorPlugin(
    name = "TimerNotification",
    permissions = @Permission(strings = { Manifest.permission.POST_NOTIFICATIONS }, alias = "notifications")
)
public class TimerNotificationPlugin extends Plugin {

    static final String CHANNEL = "timer";
    static final int NOTIFICATION_ID = 1;
    static final String PREFS = "timich-native";
    static final String ACTIONS = "actions";
    static final String ACTION_START = "app.timich.START";
    // что сейчас в уведомлении — чтобы кнопки могли перерисовать его без приложения
    static final String N_SHOWN = "nShown";
    static final String N_TASK = "nTask";
    static final String N_TITLE = "nTitle";
    static final String N_TEXT = "nText";
    static final String N_COLOR = "nColor";
    static final String N_PAUSED = "nPaused";
    static final String N_BASE = "nBase"; // идёт: момент, от которого считает хронометр (весь подход)
    static final String N_ELAPSED = "nElapsed"; // на паузе: сколько набрано

    // живой экземпляр — чтобы нажатия вне приложения сразу доходили до открытого приложения
    static TimerNotificationPlugin instance;

    @Override
    public void load() {
        instance = this;
        handleIntent(getActivity().getIntent());
    }

    @Override
    protected void handleOnDestroy() {
        if (instance == this) instance = null;
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        handleIntent(intent);
    }

    /** Ярлык «запустить дело» с иконки приложения */
    private void handleIntent(Intent intent) {
        if (intent == null || !ACTION_START.equals(intent.getAction())) return;
        String taskId = intent.getStringExtra("taskId");
        intent.setAction(null); // при пересоздании экрана не запускать второй раз
        if (taskId == null) return;
        pushAction(getContext(), "start", taskId, System.currentTimeMillis());
        notifyApp();
    }

    // ---------- очередь действий ----------

    static synchronized void pushAction(Context ctx, String type, String taskId, long at) {
        SharedPreferences p = prefs(ctx);
        try {
            JSONArray list = new JSONArray(p.getString(ACTIONS, "[]"));
            JSONObject a = new JSONObject();
            a.put("type", type);
            if (taskId != null) a.put("taskId", taskId);
            a.put("at", at);
            list.put(a);
            p.edit().putString(ACTIONS, list.toString()).apply();
        } catch (JSONException ignored) {
        }
    }

    static void notifyApp() {
        TimerNotificationPlugin p = instance;
        if (p != null) p.notifyListeners("action", new JSObject(), true);
    }

    static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    @PluginMethod
    public void consumeActions(PluginCall call) {
        JSArray out = new JSArray();
        synchronized (TimerNotificationPlugin.class) {
            SharedPreferences p = prefs(getContext());
            try {
                JSONArray list = new JSONArray(p.getString(ACTIONS, "[]"));
                for (int i = 0; i < list.length(); i++) out.put(list.get(i));
            } catch (JSONException ignored) {
            }
            p.edit().remove(ACTIONS).apply();
        }
        JSObject r = new JSObject();
        r.put("actions", out);
        call.resolve(r);
    }

    // ---------- уведомление ----------

    @PluginMethod
    public void show(PluginCall call) {
        // Android 13+: без разрешения уведомление не покажется — спрашиваем один раз, при первом запуске таймера
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "afterPermission");
            return;
        }
        doShow(call);
    }

    @PermissionCallback
    private void afterPermission(PluginCall call) {
        if (getPermissionState("notifications") == PermissionState.GRANTED) doShow(call);
        else call.resolve(); // отказали — таймер работает и без уведомления
    }

    private void doShow(PluginCall call) {
        prefs(getContext()).edit()
            .putBoolean(N_SHOWN, true)
            .putString(N_TASK, call.getString("taskId"))
            .putString(N_TITLE, call.getString("title", "Таймер"))
            .putString(N_TEXT, call.getString("text", ""))
            .putString(N_COLOR, call.getString("color", "#d71921"))
            .putBoolean(N_PAUSED, Boolean.TRUE.equals(call.getBoolean("paused", false)))
            .putLong(N_BASE, call.getLong("start", System.currentTimeMillis()))
            .putLong(N_ELAPSED, call.getLong("elapsed", 0L))
            .apply();
        post(getContext());
        call.resolve();
    }

    static Intent button(Context ctx, String kind) {
        return new Intent(ctx, TimerStopReceiver.class).setAction("app.timich.N_" + kind).putExtra(TimerStopReceiver.KIND, kind);
    }

    static String clock(long ms) {
        long s = ms / 1000, h = s / 3600, m = s % 3600 / 60;
        return h > 0 ? String.format(java.util.Locale.US, "%d:%02d:%02d", h, m, s % 60) : String.format(java.util.Locale.US, "%02d:%02d", m, s % 60);
    }

    /** Уведомление из сохранённого состояния: идёт — хронометр и «Стоп», на паузе — замершее время и «Старт» */
    static void post(Context ctx) {
        SharedPreferences p = prefs(ctx);
        if (!p.getBoolean(N_SHOWN, false)) return;
        String title = p.getString(N_TITLE, "Таймер");
        String text = p.getString(N_TEXT, "");
        String color = p.getString(N_COLOR, "#d71921");
        boolean paused = p.getBoolean(N_PAUSED, false);
        long start = p.getLong(N_BASE, System.currentTimeMillis());
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CHANNEL) == null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Идущий таймер", NotificationManager.IMPORTANCE_LOW);
            ch.setDescription("Показывает, какое дело сейчас считается");
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }

        int f = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
        PendingIntent togglePi = PendingIntent.getBroadcast(ctx, 1, button(ctx, paused ? "resume" : "pause"), f);
        PendingIntent finishPi = PendingIntent.getBroadcast(ctx, 2, button(ctx, "finish"), f);
        String line = paused ? "На паузе · " + clock(p.getLong(N_ELAPSED, 0)) + (text.isEmpty() ? "" : " · " + text) : text;

        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_timer)
            .setContentTitle(title)
            .setContentText(line)
            .setColor(parseColor(color))
            .setWhen(start)
            .setShowWhen(!paused)
            .setUsesChronometer(!paused)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(openApp(ctx, 0))
            .addAction(0, paused ? "Старт" : "Стоп", togglePi)
            .addAction(0, "Завершить", finishPi);

        try {
            NotificationManagerCompat.from(ctx).notify(NOTIFICATION_ID, b.build());
        } catch (SecurityException e) {
            // разрешение отозвали в настройках — молча без уведомления
        }
    }

    static PendingIntent openApp(Context ctx, int code) {
        Intent open = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        if (open != null) open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(ctx, code, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    static int parseColor(String color) {
        try {
            return Color.parseColor(color);
        } catch (IllegalArgumentException | NullPointerException e) {
            return Color.parseColor("#d71921");
        }
    }

    @PluginMethod
    public void hide(PluginCall call) {
        prefs(getContext()).edit().putBoolean(N_SHOWN, false).apply();
        NotificationManagerCompat.from(getContext()).cancel(NOTIFICATION_ID);
        call.resolve();
    }

    // ---------- виджет ----------

    @PluginMethod
    public void setWidget(PluginCall call) {
        String taskId = call.getString("taskId");
        prefs(getContext()).edit()
            .putString(TimerWidget.TASK, taskId)
            .putString(TimerWidget.TITLE, call.getString("title", "TRACKICH"))
            .putString(TimerWidget.TEXT, call.getString("text", ""))
            .putBoolean(TimerWidget.RUNNING, Boolean.TRUE.equals(call.getBoolean("running", false)))
            .putLong(TimerWidget.START, call.getLong("start", 0L))
            .putString(TimerWidget.COLOR, call.getString("color", "#d71921"))
            .apply();
        TimerWidget.updateAll(getContext());
        call.resolve();
    }

    // ---------- ярлыки на иконке ----------

    @PluginMethod
    public void setShortcuts(PluginCall call) {
        Context ctx = getContext();
        List<ShortcutInfoCompat> list = new ArrayList<>();
        JSArray items = call.getArray("items", new JSArray());
        try {
            for (int i = 0; i < items.length() && i < 3; i++) {
                JSONObject it = items.getJSONObject(i);
                String id = it.getString("id");
                String title = it.getString("title");
                Intent intent = new Intent(ctx, MainActivity.class).setAction(ACTION_START).putExtra("taskId", id);
                list.add(new ShortcutInfoCompat.Builder(ctx, "task-" + id)
                    .setShortLabel(title.length() > 24 ? title.substring(0, 23) + "…" : title)
                    .setLongLabel("▶ " + title)
                    .setIcon(IconCompat.createWithResource(ctx, R.drawable.ic_shortcut_play))
                    .setIntent(intent)
                    .build());
            }
            ShortcutManagerCompat.setDynamicShortcuts(ctx, list);
        } catch (Exception ignored) {
            // лаунчер без ярлыков — не страшно
        }
        call.resolve();
    }
}
