package com.cmail.app

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Typeface
import android.content.BroadcastReceiver
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.style.StyleSpan
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import android.webkit.CookieManager
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.TimeUnit

object Prefs {
    fun sp(c: Context) = c.getSharedPreferences("cmail", Context.MODE_PRIVATE)
    fun url(c: Context) = sp(c).getString("url", "") ?: ""
    fun setUrl(c: Context, v: String) = sp(c).edit().putString("url", v.trimEnd('/')).apply()
    fun notify(c: Context) = sp(c).getBoolean("notify", true)
    fun setNotify(c: Context, v: Boolean) = sp(c).edit().putBoolean("notify", v).apply()
    fun interval(c: Context) = sp(c).getInt("interval", 15)
    fun setInterval(c: Context, v: Int) = sp(c).edit().putInt("interval", v).apply()
    fun instant(c: Context) = sp(c).getBoolean("instant", true)
    fun lockOn(c: Context) = sp(c).getBoolean("lockon", false)
    fun setLockOn(c: Context, v: Boolean) = sp(c).edit().putBoolean("lockon", v).apply()
    fun notified(c: Context): MutableSet<String> = HashSet(sp(c).getStringSet("notified", emptySet()) ?: emptySet())
    fun setNotified(c: Context, v: Set<String>) = sp(c).edit().putStringSet("notified", if (v.size > 300) v.toList().takeLast(200).toSet() else v).apply()
    fun setInstant(c: Context, v: Boolean) = sp(c).edit().putBoolean("instant", v).apply()
    fun theme(c: Context) = sp(c).getString("theme", "system") ?: "system"
    fun setTheme(c: Context, v: String) = sp(c).edit().putString("theme", v).apply()
    fun lang(c: Context) = sp(c).getString("lang", "") ?: ""
    fun setLang(c: Context, v: String) = sp(c).edit().putString("lang", v).apply()
    fun introDone(c: Context) = sp(c).getBoolean("introDone", false)
    fun setIntroDone(c: Context, v: Boolean) = sp(c).edit().putBoolean("introDone", v).apply()
    fun lastSeen(c: Context) = sp(c).getLong("lastSeen", 0L)
    fun setLastSeen(c: Context, v: Long) = sp(c).edit().putLong("lastSeen", v).apply()
    fun fabX(c: Context) = sp(c).getFloat("fabX", -1f)
    fun fabY(c: Context) = sp(c).getFloat("fabY", -1f)
    fun setFab(c: Context, x: Float, y: Float) = sp(c).edit().putFloat("fabX", x).putFloat("fabY", y).apply()
    fun clear(c: Context) = sp(c).edit().remove("url").remove("lastSeen").apply()
}

object Notifier {
    const val CH_MAIL = "mail"
    private var counter = 1000

    fun channels(c: Context) {
        if (Build.VERSION.SDK_INT >= 26) {
            val nm = c.getSystemService(NotificationManager::class.java)
            nm.createNotificationChannel(NotificationChannel(CH_MAIL, when (Prefs.lang(c)) { "zh" -> "新邮件"; "en" -> "New mail"; else -> "نامه‌های تازه" }, NotificationManager.IMPORTANCE_HIGH).apply {
                description = "وقتی ایمیل جدید می‌رسد"
                enableVibration(true)
            })
        }
    }

    fun granted(c: Context): Boolean {
        if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(c, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return false
        return NotificationManagerCompat.from(c).areNotificationsEnabled()
    }

    fun show(c: Context, title: String, body: String, hash: String, tag: String = "", group: Boolean = true) {
        if (!granted(c)) return
        channels(c)
        val open = Intent(c, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
            putExtra("hash", hash)
        }
        val id = if (tag.isNotEmpty() && tag != "cmail-new-mail") tag.hashCode() else counter++
        val pi = PendingIntent.getActivity(c, id, open, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val b = NotificationCompat.Builder(c, CH_MAIL)
            .setSmallIcon(R.drawable.ic_stat_mail)
            .setLargeIcon(BitmapFactory.decodeResource(c.resources, R.drawable.ic_large))
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setColor(0xFF2F6BFF.toInt())
            .setAutoCancel(true)
            .setCategory(NotificationCompat.CATEGORY_EMAIL)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setContentIntent(pi)
        if (group) b.setGroup("cmail-mail")
        try { NotificationManagerCompat.from(c).notify(id, b.build()) } catch (_: SecurityException) {}
    }

    /** A letter as a rich notification: the sender's face, subject in bold over the preview, the mailbox, and two actions. */
    fun showMail(c: Context, e: JSONObject) {
        if (!granted(c)) return
        channels(c)
        val en = Prefs.lang(c) == "en"; val zh = Prefs.lang(c) == "zh"
        val id = e.optString("id")
        val nid = id.hashCode()
        val who = e.optString("from_name").ifEmpty { e.optString("from_addr").ifEmpty { if (zh) "新邮件" else if (en) "New mail" else "نامه‌ی تازه" } }
        val subj = e.optString("subject").ifEmpty { if (zh) "（无主题）" else if (en) "(no subject)" else "(بدون موضوع)" }
        val prev = e.optString("preview").replace(Regex("\\s+"), " ").trim().take(220)
        val to = e.optString("address")
        val open = Intent(c, MainActivity::class.java).apply { flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP; putExtra("hash", "#/mail/m/$id") }
        val pi = PendingIntent.getActivity(c, nid, open, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val read = Intent(c, MailAction::class.java).apply { action = "com.cmail.app.READ"; putExtra("id", id); putExtra("nid", nid) }
        val rpi = PendingIntent.getBroadcast(c, nid + 1, read, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val big = SpannableStringBuilder().apply { append(subj); setSpan(StyleSpan(Typeface.BOLD), 0, subj.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE); if (prev.isNotEmpty()) append("\n").append(prev) }
        val line = SpannableStringBuilder().apply { append(subj); setSpan(StyleSpan(Typeface.BOLD), 0, subj.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE); if (prev.isNotEmpty()) append(" — ").append(prev) }
        val b = NotificationCompat.Builder(c, CH_MAIL)
            .setSmallIcon(R.drawable.ic_stat_mail)
            .setLargeIcon(avatar(who, e.optString("from_addr").ifEmpty { who }))
            .setContentTitle(who)
            .setContentText(line)
            .setSubText(to)
            .setStyle(NotificationCompat.BigTextStyle().bigText(big))
            .setColor(0xFF2FBF71.toInt())
            .setWhen(e.optLong("received_at", System.currentTimeMillis())).setShowWhen(true)
            .setAutoCancel(true)
            .setCategory(NotificationCompat.CATEGORY_EMAIL)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setContentIntent(pi)
            .setGroup("cmail-mail")
            .addAction(0, if (zh) "打开" else if (en) "Open" else "باز کردن", pi)
            .addAction(0, if (zh) "标为已读" else if (en) "Mark read" else "خوانده شد", rpi)
        try { NotificationManagerCompat.from(c).notify(nid, b.build()) } catch (_: SecurityException) {}
    }

    /** The app is locked: say only how many letters came, never who or what. */
    fun privateNew(c: Context, n: Int) {
        if (!granted(c)) return
        channels(c)
        val en = Prefs.lang(c) == "en"; val zh = Prefs.lang(c) == "zh"
        val total = (Prefs.sp(c).getInt("privCount", 0) + n).also { Prefs.sp(c).edit().putInt("privCount", it).apply() }
        val fa = total.toString().map { ch -> if (ch.isDigit()) "۰۱۲۳۴۵۶۷۸۹"[ch - '0'] else ch }.joinToString("")
        val open = Intent(c, MainActivity::class.java).apply { flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP; putExtra("hash", "#/mail") }
        val pi = PendingIntent.getActivity(c, 4401, open, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val b = NotificationCompat.Builder(c, CH_MAIL).setSmallIcon(R.drawable.ic_stat_mail)
            .setLargeIcon(BitmapFactory.decodeResource(c.resources, R.drawable.ic_large))
            .setContentTitle("Cmail")
            .setContentText(if (zh) "你有 $total 封新邮件" else if (en) "You have $total new message${if (total > 1) "s" else ""}" else "شما $fa پیام تازه دارید")
            .setColor(0xFF2FBF71.toInt()).setNumber(total).setAutoCancel(true).setOnlyAlertOnce(false)
            .setCategory(NotificationCompat.CATEGORY_EMAIL).setPriority(NotificationCompat.PRIORITY_HIGH).setDefaults(NotificationCompat.DEFAULT_ALL)
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE).setContentIntent(pi)
        try { NotificationManagerCompat.from(c).notify(4401, b.build()) } catch (_: SecurityException) {}
    }

    /** The bundle that holds several letters together, each listed by its sender and subject. */
    fun summary(c: Context, list: List<JSONObject>, total: Int) {
        if (!granted(c) || list.size < 2) return
        val en = Prefs.lang(c) == "en"; val zh = Prefs.lang(c) == "zh"
        val st = NotificationCompat.InboxStyle()
        list.take(6).forEach { e -> st.addLine(SpannableStringBuilder().apply { val w = e.optString("from_name").ifEmpty { e.optString("from_addr") }; append(w); setSpan(StyleSpan(Typeface.BOLD), 0, w.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE); append("  ").append(e.optString("subject")) }) }
        val title = if (zh) "$total 封新邮件" else if (en) "$total new letters" else "$total نامه‌ی تازه"
        st.setBigContentTitle(title)
        val open = Intent(c, MainActivity::class.java).apply { flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP; putExtra("hash", "#/mail") }
        val pi = PendingIntent.getActivity(c, 77, open, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val b = NotificationCompat.Builder(c, CH_MAIL).setSmallIcon(R.drawable.ic_stat_mail).setColor(0xFF2FBF71.toInt())
            .setContentTitle(title).setStyle(st).setGroup("cmail-mail").setGroupSummary(true).setAutoCancel(true).setContentIntent(pi)
        try { NotificationManagerCompat.from(c).notify(77, b.build()) } catch (_: SecurityException) {}
    }

    /** The same face the app paints: the v1.6 palette, one hue per address (FNV-1a of the lowercased address). */
    private val PALETTE = intArrayOf(0xFFE53935.toInt(), 0xFFD81B60.toInt(), 0xFFAD1457.toInt(), 0xFF8E24AA.toInt(), 0xFF5E35B1.toInt(), 0xFF3949AB.toInt(),
        0xFF1E88E5.toInt(), 0xFF0277BD.toInt(), 0xFF00838F.toInt(), 0xFF00897B.toInt(), 0xFF2E7D32.toInt(), 0xFF558B2F.toInt(),
        0xFF9E7700.toInt(), 0xFFEF6C00.toInt(), 0xFFD84315.toInt(), 0xFF6D4C41.toInt(), 0xFF546E7A.toInt(), 0xFFC2185B.toInt())
    fun colorFor(key: String): Int {
        var h = 0x811c9dc5L
        for (ch in key.trim().lowercase()) { h = h xor ch.code.toLong(); h = (h * 0x01000193L) and 0xffffffffL }
        return PALETTE[(h % PALETTE.size).toInt()]
    }
    private fun avatar(name: String, key: String = name): Bitmap {
        val n = 192
        val bm = Bitmap.createBitmap(n, n, Bitmap.Config.ARGB_8888)
        val cv = Canvas(bm)
        val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = colorFor(key) }
        cv.drawCircle(n / 2f, n / 2f, n / 2f, p)
        p.color = 0xFFFFFFFF.toInt(); p.textSize = n * 0.46f; p.typeface = Typeface.DEFAULT_BOLD; p.textAlign = Paint.Align.CENTER
        val letter = name.trim().firstOrNull { it.isLetterOrDigit() }?.uppercaseChar()?.toString() ?: "C"
        cv.drawText(letter, n / 2f, n / 2f - (p.descent() + p.ascent()) / 2, p)
        return bm
    }

    fun schedule(c: Context) {
        val wm = WorkManager.getInstance(c)
        if (!Prefs.notify(c) || Prefs.url(c).isEmpty()) { wm.cancelUniqueWork("mail-check"); wm.cancelUniqueWork("mail-quick"); return }
        val req = PeriodicWorkRequestBuilder<MailWorker>(Prefs.interval(c).coerceAtLeast(15).toLong(), TimeUnit.MINUTES)
            .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
            .build()
        wm.enqueueUniquePeriodicWork("mail-check", ExistingPeriodicWorkPolicy.UPDATE, req)
        quick(c, ExistingWorkPolicy.REPLACE)
    }

    /** Below 15 minutes, a chain of one-shot checks keeps the rhythm the user picked (1, 2 or 5 minutes). */
    fun quick(c: Context, policy: ExistingWorkPolicy = ExistingWorkPolicy.KEEP) {
        val m = Prefs.interval(c)
        val wm = WorkManager.getInstance(c)
        if (!Prefs.notify(c) || Prefs.url(c).isEmpty() || m >= 15) { wm.cancelUniqueWork("mail-quick"); return }
        val req = OneTimeWorkRequestBuilder<MailWorker>().setInitialDelay(m.toLong(), TimeUnit.MINUTES)
            .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()).addTag("quick").build()
        wm.enqueueUniqueWork("mail-quick", policy, req)
    }
}

/** “Mark read” straight from the notification. */
class MailAction : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        val id = i.getStringExtra("id")?.let { Safety.cleanId(it) } ?: return
        val nid = i.getIntExtra("nid", 0)
        NotificationManagerCompat.from(c).cancel(nid)
        val pr = goAsync()
        Thread {
            try {
                val base = Prefs.url(c)
                val cookie = CookieManager.getInstance().getCookie(base)
                Http.get("$base/api/emails/$id", cookie) // opening a letter marks it read
            } catch (_: Throwable) {} finally { pr.finish() }
        }.start()
    }
}

/** The few rules that keep the session and the phone safe. */
object Safety {
    /** The panel is always spoken to over HTTPS; nothing else is ever saved as the panel. */
    fun isPanelUrl(u: String): Boolean = try { val x = android.net.Uri.parse(u); x.scheme == "https" && !x.host.isNullOrBlank() && x.userInfo == null } catch (_: Throwable) { false }
    /** Links a letter may open outside the app. */
    private val OPEN = setOf("https", "http", "mailto", "tel", "sms", "geo", "market")
    fun isOpenable(u: String): Boolean = try { android.net.Uri.parse(u).scheme?.lowercase() in OPEN } catch (_: Throwable) { false }
    /** An id from the panel, safe to put in a path. */
    fun cleanId(id: String): String? = id.takeIf { it.isNotEmpty() && it.length <= 80 && it.all { ch -> ch.isLetterOrDigit() || ch == '-' || ch == '_' } }
}

object Http {
    /** The session cookie only ever travels over HTTPS, and never follows a redirect to somewhere else. */
    private fun guard(url: String, cookie: String?) { if (!cookie.isNullOrEmpty() && !url.startsWith("https://")) throw SecurityException("cookie over non-https") }
    fun send(method: String, url: String, cookie: String?, json: String): Int {
        guard(url, cookie)
        val con = URL(url).openConnection() as HttpURLConnection
        con.instanceFollowRedirects = false
        con.connectTimeout = 12000; con.readTimeout = 12000
        con.requestMethod = if (method == "PATCH") "POST" else method
        if (method == "PATCH") con.setRequestProperty("X-HTTP-Method-Override", "PATCH")
        con.doOutput = true
        con.setRequestProperty("Content-Type", "application/json"); con.setRequestProperty("Accept", "application/json")
        con.setRequestProperty("Origin", url.substringBefore("/api/"))
        if (!cookie.isNullOrEmpty()) con.setRequestProperty("Cookie", cookie)
        return try { con.outputStream.use { it.write(json.toByteArray()) }; con.responseCode } finally { con.disconnect() }
    }
    fun get(url: String, cookie: String? = null, timeout: Int = 12000): Pair<Int, String> {
        guard(url, cookie)
        val con = URL(url).openConnection() as HttpURLConnection
        con.connectTimeout = timeout; con.readTimeout = timeout
        con.instanceFollowRedirects = cookie.isNullOrEmpty()
        con.setRequestProperty("Accept", "application/json")
        con.setRequestProperty("User-Agent", "CmailAndroid/${BuildConfig.VERSION_NAME}")
        if (!cookie.isNullOrEmpty()) con.setRequestProperty("Cookie", cookie)
        return try {
            val code = con.responseCode
            val s = (if (code in 200..399) con.inputStream else con.errorStream)?.bufferedReader()?.use { it.readText() } ?: ""
            code to s
        } finally { con.disconnect() }
    }
}

/** One look at the inbox: notifies what arrived since the last look. Shared by the scheduled worker and the instant watcher. */
object MailCheck {
    private fun sp(c: Context) = Prefs.sp(c)
    @Synchronized fun run(c: Context): Boolean {
        val base = Prefs.url(c)
        if (base.isEmpty() || !Prefs.notify(c)) return true
        val cookie = try { CookieManager.getInstance().getCookie(base) } catch (_: Throwable) { null }
        if (cookie.isNullOrEmpty() || !cookie.contains("cmail_session")) { sp(c).edit().putLong("chkAt", System.currentTimeMillis()).putInt("chkCode", -2).apply(); return true }
        return try {
            val (code, body) = Http.get("$base/api/emails?box=unread&limit=20", cookie)
            sp(c).edit().putLong("chkAt", System.currentTimeMillis()).putInt("chkCode", code).apply()
            if (code != 200) return true
            val arr = JSONObject(body).optJSONArray("emails") ?: return true
            val last = Prefs.lastSeen(c)
            val done = Prefs.notified(c)
            var max = last
            val fresh = mutableListOf<JSONObject>()
            // a letter rings once: by its id, and only if it landed after the app last showed you your mail
            val floor = if (last > 0) last - 10 * 60_000L else 0L
            for (i in 0 until arr.length()) {
                val e = arr.getJSONObject(i)
                if (e.optString("direction") == "out") continue
                val at = e.optLong("received_at")
                if (at > max) max = at
                val id = e.optString("id")
                if (at > last && at > floor && id.isNotEmpty() && !done.contains(id)) fresh.add(e)
            }
            if (last == 0L) { Prefs.setLastSeen(c, if (max > 0) max else System.currentTimeMillis()); arr.let { for (i in 0 until it.length()) done.add(it.getJSONObject(i).optString("id")) }; Prefs.setNotified(c, done); return true }
            if (!MainActivity.visible && fresh.isNotEmpty()) {
                fresh.sortByDescending { it.optLong("received_at") }
                if (Prefs.lockOn(c)) Notifier.privateNew(c, fresh.size)
                else { fresh.take(6).forEach { Notifier.showMail(c, it) }; Notifier.summary(c, fresh, fresh.size) }
                fresh.forEach { done.add(it.optString("id")) }; Prefs.setNotified(c, done)
            }
            if (max > last) { Prefs.setLastSeen(c, max); try { WidgetData.refresh(c); WidgetData.redrawAll(c) } catch (_: Throwable) {} }
            true
        } catch (_: Throwable) { sp(c).edit().putLong("chkAt", System.currentTimeMillis()).putInt("chkCode", -1).apply(); false }
    }
}

class MailWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result = withContext(Dispatchers.IO) {
        val c = applicationContext
        if (tags.contains("quick")) Notifier.quick(c, ExistingWorkPolicy.APPEND_OR_REPLACE)
        if (Prefs.instant(c)) InstantWatch.start(c)
        if (MailCheck.run(c)) { try { WidgetData.refresh(c); WidgetData.redrawAll(c) } catch (_: Throwable) {}; Result.success() } else Result.retry()
    }
}

/** Instant alerts: a quiet foreground watcher that looks every 20 seconds, so new mail rings the moment it lands. */
class InstantWatch : android.app.Service() {
    private var th: Thread? = null
    private var wl: android.os.PowerManager.WakeLock? = null
    @Volatile private var run = true
    override fun onBind(i: android.content.Intent?) = null
    override fun onStartCommand(i: android.content.Intent?, f: Int, id: Int): Int {
        if (!Prefs.instant(this) || !Prefs.notify(this)) { stopSelf(); return START_NOT_STICKY }
        val nm = getSystemService(android.app.NotificationManager::class.java)
        nm.createNotificationChannel(android.app.NotificationChannel("watch", if (Prefs.lang(this) == "zh") "即时提醒" else if (Prefs.lang(this) == "en") "Instant alerts" else "اعلان آنی", android.app.NotificationManager.IMPORTANCE_MIN).apply { setShowBadge(false) })
        val open = android.app.PendingIntent.getActivity(this, 90, android.content.Intent(this, MainActivity::class.java), android.app.PendingIntent.FLAG_IMMUTABLE)
        val n = android.app.Notification.Builder(this, "watch").setSmallIcon(R.drawable.ic_stat_mail).setContentTitle(if (Prefs.lang(this) == "zh") "正在留意新邮件" else if (Prefs.lang(this) == "en") "Watching for new mail" else "مراقب نامه‌های تازه‌ام")
            .setContentText(if (Prefs.lang(this) == "zh") "新邮件一到即刻提醒" else if (Prefs.lang(this) == "en") "New mail rings the moment it lands" else "نامه‌ی تازه همان لحظه اعلان می‌شود").setOngoing(true).setContentIntent(open).build()
        if (android.os.Build.VERSION.SDK_INT >= 34) startForeground(77, n, android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_REMOTE_MESSAGING) else startForeground(77, n)
        running = true
        // with the screen off the CPU sleeps and a plain sleep() would stall for many minutes: the watcher keeps a
        // light partial wake lock, so the 20-second look really happens (the user chose instant alerts)
        if (wl == null) try { wl = (getSystemService(android.os.PowerManager::class.java)).newWakeLock(android.os.PowerManager.PARTIAL_WAKE_LOCK, "cmail:watch").apply { setReferenceCounted(false); acquire() } } catch (_: Throwable) {}
        if (th == null) {
            run = true
            th = Thread {
                while (run) {
                    try { MailCheck.run(applicationContext) } catch (_: Throwable) {}
                    try { Thread.sleep(20_000) } catch (_: InterruptedException) { break }
                }
            }.apply { isDaemon = true; start() }
        }
        return START_STICKY
    }
    override fun onTaskRemoved(rootIntent: android.content.Intent?) { Heartbeat.schedule(applicationContext, 3_000L); super.onTaskRemoved(rootIntent) }
    override fun onDestroy() { running = false; run = false; th?.interrupt(); th = null; try { wl?.release() } catch (_: Throwable) {}; wl = null; Heartbeat.schedule(applicationContext, 60_000L); super.onDestroy() }
    companion object {
        @Volatile var running = false
        fun start(c: Context) { try { if (Prefs.instant(c) && Prefs.notify(c) && Notifier.granted(c)) c.startForegroundService(android.content.Intent(c, InstantWatch::class.java)) } catch (_: Throwable) {} }
        fun stop(c: Context) { try { c.stopService(android.content.Intent(c, InstantWatch::class.java)) } catch (_: Throwable) {} }
    }
}

/**
 * 1.0.6 — the heartbeat, Gmail-style: even when the app is swiped away or the phone dozes, Android wakes us every few
 * minutes (Doze stretches it, never stops it). Each beat revives the instant watcher if it was killed, and checks for
 * mail itself, so alerts keep coming with the app closed.
 */
class Heartbeat : android.content.BroadcastReceiver() {
    override fun onReceive(c: Context, i: android.content.Intent) {
        schedule(c)
        if (!Prefs.notify(c) || Prefs.url(c).isEmpty()) return
        InstantWatch.start(c)
        val pr = goAsync()
        Thread { try { MailCheck.run(c.applicationContext) } catch (_: Throwable) {} finally { pr.finish() } }.start()
    }
    companion object {
        fun schedule(c: Context, inMs: Long = 4 * 60_000L) {
            try {
                val am = c.getSystemService(android.app.AlarmManager::class.java)
                val pi = android.app.PendingIntent.getBroadcast(c, 7070, android.content.Intent(c, Heartbeat::class.java), android.app.PendingIntent.FLAG_UPDATE_CURRENT or android.app.PendingIntent.FLAG_IMMUTABLE)
                if (!Prefs.notify(c)) { am.cancel(pi); return }
                val at = android.os.SystemClock.elapsedRealtime() + inMs
                // an exact beat (when Android allows it) may also restart the watcher from the background
                if (android.os.Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(android.app.AlarmManager.ELAPSED_REALTIME_WAKEUP, at, pi)
                else am.setAndAllowWhileIdle(android.app.AlarmManager.ELAPSED_REALTIME_WAKEUP, at, pi)
            } catch (_: Throwable) {}
        }
    }
}

class BootUp : android.content.BroadcastReceiver() {
    override fun onReceive(c: Context, i: android.content.Intent) { Notifier.schedule(c); InstantWatch.start(c); Heartbeat.schedule(c, 30_000L) }
}
