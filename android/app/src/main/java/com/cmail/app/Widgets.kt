package com.cmail.app

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.SystemClock
import android.webkit.CookieManager
import android.widget.RemoteViews
import android.widget.RemoteViewsService
import android.widget.Toast
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** What the home-screen widgets show, fetched from the panel with the app's own session and kept for the next draw. */
object WidgetData {
    private fun sp(c: Context) = c.getSharedPreferences("cmail_widgets", Context.MODE_PRIVATE)
    fun mail(c: Context): JSONArray = try { JSONArray(sp(c).getString("mail", "[]")) } catch (_: Throwable) { JSONArray() }
    fun codes(c: Context): JSONArray = try { JSONArray(sp(c).getString("codes", "[]")) } catch (_: Throwable) { JSONArray() }
    fun codesAt(c: Context) = sp(c).getLong("codes_at", 0L)
    fun unread(c: Context) = sp(c).getInt("unread", 0)
    fun state(c: Context) = sp(c).getString("state", "") ?: ""

    /** Pulls both lists; returns quietly when there is no session yet. */
    fun refresh(c: Context) {
        val base = Prefs.url(c)
        val cookie = try { CookieManager.getInstance().getCookie(base) } catch (_: Throwable) { null }
        val e = sp(c).edit()
        if (base.isEmpty() || cookie.isNullOrEmpty()) { e.putString("state", "signin").apply(); return }
        try {
            val (mc, mb) = Http.get("$base/api/emails?limit=12", cookie)
            if (mc == 200) {
                val arr = JSONObject(mb).optJSONArray("emails") ?: JSONArray()
                val out = JSONArray(); var unread = 0
                for (i in 0 until arr.length()) {
                    val m = arr.getJSONObject(i)
                    if (m.optInt("is_read") == 0 && m.optString("direction") != "out") unread++
                    out.put(JSONObject().put("id", m.optString("id")).put("who", m.optString("from_name").ifEmpty { m.optString("from_addr") })
                        .put("subj", m.optString("subject")).put("at", m.optLong("received_at")).put("unread", m.optInt("is_read") == 0).put("out", m.optString("direction") == "out").put("to", m.optString("to_addr")))
                }
                e.putString("mail", out.toString()).putInt("unread", unread).putString("state", "ok")
            } else if (mc == 401) e.putString("state", "signin")
            val (tc, tb) = Http.get("$base/api/totp", cookie)
            if (tc == 200) {
                val arr = JSONObject(tb).optJSONArray("entries") ?: JSONArray()
                val out = JSONArray()
                for (i in 0 until arr.length()) {
                    val t = arr.getJSONObject(i)
                    out.put(JSONObject().put("id", t.optString("id")).put("name", t.optString("issuer").ifEmpty { t.optString("name") }).put("acct", t.optString("name"))
                        .put("code", t.optString("code")).put("left", t.optInt("remaining", 30)).put("period", t.optInt("period", 30)))
                }
                e.putString("codes", out.toString()).putLong("codes_at", System.currentTimeMillis())
            }
        } catch (_: Throwable) { e.putString("state", "offline") }
        e.apply()
    }

    fun redrawAll(c: Context) {
        val m = AppWidgetManager.getInstance(c)
        val mi = m.getAppWidgetIds(ComponentName(c, MailWidget::class.java))
        if (mi.isNotEmpty()) { MailWidget.draw(c, m, mi); m.notifyAppWidgetViewDataChanged(mi, R.id.list) }
        val ti = m.getAppWidgetIds(ComponentName(c, TotpWidget::class.java))
        if (ti.isNotEmpty()) { TotpWidget.draw(c, m, ti); m.notifyAppWidgetViewDataChanged(ti, R.id.list) }
    }

    fun refreshAsync(c: Context, then: (() -> Unit)? = null) {
        val app = c.applicationContext
        Thread { refresh(app); redrawAll(app); then?.invoke() }.start()
    }

    fun ago(c: Context, at: Long): String {
        val en = Prefs.lang(c) == "en"; val zh = Prefs.lang(c) == "zh"
        val d = (System.currentTimeMillis() - at) / 60000
        val s = when {
            d < 1 -> if (zh) "刚刚" else if (en) "now" else "الان"
            d < 60 -> if (zh) "${d} 分钟" else if (en) "${d}m" else "$d دقیقه"
            d < 1440 -> SimpleDateFormat("HH:mm", Locale.US).format(Date(at))
            else -> SimpleDateFormat(if (zh) "M月d日" else if (en) "MMM d" else "MM/dd", Locale.US).format(Date(at))
        }
        return if (en || zh) s else fa(s)
    }
    fun fa(s: String) = s.map { if (it in '0'..'9') ('۰' + (it - '0')) else it }.joinToString("")
}

class MailWidget : AppWidgetProvider() {
    override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) { draw(c, m, ids); WidgetData.refreshAsync(c) }
    override fun onReceive(c: Context, i: Intent) {
        super.onReceive(c, i)
        if (i.action == ACT_REFRESH) { Toast.makeText(c, if (Prefs.lang(c) == "zh") "正在刷新…" else if (Prefs.lang(c) == "en") "Refreshing…" else "در حال تازه‌سازی…", Toast.LENGTH_SHORT).show(); WidgetData.refreshAsync(c) }
    }
    companion object {
        const val ACT_REFRESH = "com.cmail.app.W_MAIL_REFRESH"
        fun draw(c: Context, m: AppWidgetManager, ids: IntArray) {
            val en = Prefs.lang(c) == "en"; val zh = Prefs.lang(c) == "zh"
            for (id in ids) {
                val v = RemoteViews(c.packageName, R.layout.widget_mail)
                val un = WidgetData.unread(c)
                v.setTextViewText(R.id.title, "Cmail")
                v.setTextViewText(R.id.sub, when (WidgetData.state(c)) { "signin" -> if (zh) "打开应用以登录" else if (en) "Open the app to sign in" else "برای ورود، برنامه را باز کن"; "offline" -> if (zh) "离线 — 显示最近的邮件" else if (en) "Offline — showing the last mail" else "آفلاین — آخرین نامه‌ها"; else -> if (zh) "最新邮件" else if (en) "Latest mail" else "تازه‌ترین نامه‌ها" })
                v.setTextViewText(R.id.badge, if (zh) "$un 封新" else if (en) "$un new" else WidgetData.fa("$un") + " تازه")
                v.setViewVisibility(R.id.badge, if (un > 0) android.view.View.VISIBLE else android.view.View.GONE)
                v.setOnClickPendingIntent(R.id.refresh, PendingIntent.getBroadcast(c, 1, Intent(c, MailWidget::class.java).setAction(ACT_REFRESH), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
                v.setOnClickPendingIntent(R.id.compose, open(c, "#/mail/compose", 2))
                v.setOnClickPendingIntent(R.id.logo, open(c, "#/mail", 3))
                v.setOnClickPendingIntent(R.id.title, open(c, "#/mail", 3))
                val svc = Intent(c, MailWidgetService::class.java).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)
                svc.data = Uri.parse(svc.toUri(Intent.URI_INTENT_SCHEME))
                v.setRemoteAdapter(R.id.list, svc)
                v.setEmptyView(R.id.list, R.id.empty)
                v.setTextViewText(R.id.empty, if (zh) "暂无邮件" else if (en) "No mail yet" else "هنوز نامه‌ای نیست")
                val tpl = Intent(c, MainActivity::class.java).apply { flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP }
                v.setPendingIntentTemplate(R.id.list, PendingIntent.getActivity(c, 4, tpl, PendingIntent.FLAG_MUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
                m.updateAppWidget(id, v)
            }
        }
        fun open(c: Context, hash: String, rc: Int): PendingIntent {
            val i = Intent(c, MainActivity::class.java).apply { flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP; putExtra("hash", hash) }
            return PendingIntent.getActivity(c, rc, i, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        }
    }
}

class MailWidgetService : RemoteViewsService() {
    override fun onGetViewFactory(intent: Intent): RemoteViewsFactory = object : RemoteViewsFactory {
        var rows = JSONArray()
        override fun onCreate() {}
        override fun onDataSetChanged() { rows = WidgetData.mail(applicationContext) }
        override fun onDestroy() {}
        override fun getCount() = rows.length()
        override fun getViewAt(p: Int): RemoteViews {
            val c = applicationContext
            val r = rows.optJSONObject(p) ?: JSONObject()
            val v = RemoteViews(c.packageName, R.layout.widget_mail_item)
            val who = r.optString("who").ifEmpty { "?" }
            v.setTextViewText(R.id.av, who.trim().firstOrNull { it.isLetterOrDigit() }?.uppercaseChar()?.toString() ?: "✉")
            v.setTextViewText(R.id.who, (if (r.optBoolean("out")) "→ " + r.optString("to") else who))
            v.setTextViewText(R.id.subj, r.optString("subj").ifEmpty { if (Prefs.lang(c) == "zh") "（无主题）" else if (Prefs.lang(c) == "en") "(no subject)" else "(بدون موضوع)" })
            v.setTextViewText(R.id.`when`, WidgetData.ago(c, r.optLong("at")))
            v.setTextColor(R.id.who, if (r.optBoolean("unread")) 0xFFB8FFD6.toInt() else 0xFFFFFFFF.toInt())
            v.setOnClickFillInIntent(R.id.item, Intent().putExtra("hash", "#/mail/m/" + r.optString("id")))
            return v
        }
        override fun getLoadingView(): RemoteViews? = null
        override fun getViewTypeCount() = 1
        override fun getItemId(p: Int) = p.toLong()
        override fun hasStableIds() = false
    }
}

class TotpWidget : AppWidgetProvider() {
    override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) { draw(c, m, ids); WidgetData.refreshAsync(c) }
    override fun onReceive(c: Context, i: Intent) {
        super.onReceive(c, i)
        when (i.action) {
            ACT_REFRESH -> WidgetData.refreshAsync(c)
            ACT_COPY -> {
                val code = i.getStringExtra("code").orEmpty()
                if (code.isEmpty()) { WidgetData.refreshAsync(c); return }
                val cm = c.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                cm.setPrimaryClip(ClipData.newPlainText("2FA", code))
                Toast.makeText(c, if (Prefs.lang(c) == "zh") "验证码已复制" else if (Prefs.lang(c) == "en") "Code copied" else "کد کپی شد", Toast.LENGTH_SHORT).show()
                // a code that is about to expire is fetched again right away
                WidgetData.refreshAsync(c)
            }
        }
    }
    companion object {
        const val ACT_REFRESH = "com.cmail.app.W_TOTP_REFRESH"
        const val ACT_COPY = "com.cmail.app.W_TOTP_COPY"
        fun draw(c: Context, m: AppWidgetManager, ids: IntArray) {
            val en = Prefs.lang(c) == "en"; val zh = Prefs.lang(c) == "zh"
            val n = WidgetData.codes(c).length()
            for (id in ids) {
                val v = RemoteViews(c.packageName, R.layout.widget_totp)
                v.setTextViewText(R.id.title, if (zh) "2FA 验证码" else if (en) "2FA codes" else "کدهای 2FA")
                v.setTextViewText(R.id.sub, if (zh) "$n 个验证码 · 点按复制" else if (en) "$n codes · tap to copy" else WidgetData.fa("$n") + " کد · لمس برای کپی")
                v.setOnClickPendingIntent(R.id.refresh, PendingIntent.getBroadcast(c, 11, Intent(c, TotpWidget::class.java).setAction(ACT_REFRESH), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
                v.setOnClickPendingIntent(R.id.title, MailWidget.open(c, "#/vault", 12))
                val svc = Intent(c, TotpWidgetService::class.java).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)
                svc.data = Uri.parse(svc.toUri(Intent.URI_INTENT_SCHEME))
                v.setRemoteAdapter(R.id.list, svc)
                v.setEmptyView(R.id.list, R.id.empty)
                v.setTextViewText(R.id.empty, if (WidgetData.state(c) == "signin") (if (zh) "打开应用以登录" else if (en) "Open the app to sign in" else "برای ورود، برنامه را باز کن") else (if (zh) "暂无验证码" else if (en) "No codes yet" else "هنوز کدی نیست"))
                v.setPendingIntentTemplate(R.id.list, PendingIntent.getBroadcast(c, 13, Intent(c, TotpWidget::class.java).setAction(ACT_COPY), PendingIntent.FLAG_MUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
                m.updateAppWidget(id, v)
            }
        }
    }
}

class TotpWidgetService : RemoteViewsService() {
    override fun onGetViewFactory(intent: Intent): RemoteViewsFactory = object : RemoteViewsFactory {
        var rows = JSONArray(); var at = 0L
        override fun onCreate() {}
        override fun onDataSetChanged() { rows = WidgetData.codes(applicationContext); at = WidgetData.codesAt(applicationContext) }
        override fun onDestroy() {}
        override fun getCount() = rows.length()
        override fun getViewAt(p: Int): RemoteViews {
            val c = applicationContext
            val r = rows.optJSONObject(p) ?: JSONObject()
            val v = RemoteViews(c.packageName, R.layout.widget_totp_item)
            val name = r.optString("name").ifEmpty { "?" }
            v.setTextViewText(R.id.av, name.trim().firstOrNull { it.isLetterOrDigit() }?.uppercaseChar()?.toString() ?: "★")
            v.setTextViewText(R.id.name, if (r.optString("acct").isNotEmpty() && r.optString("acct") != name) "$name · ${r.optString("acct")}" else name)
            val code = r.optString("code")
            val left = r.optInt("left", 30) * 1000L - (System.currentTimeMillis() - at)
            val fresh = code.isNotEmpty() && left > 0
            v.setTextViewText(R.id.code, if (fresh) code.chunked((code.length + 1) / 2).joinToString(" ") else "••• •••")
            // the pill counts down live on the launcher, no wake-ups needed
            v.setChronometer(R.id.left, SystemClock.elapsedRealtime() + left.coerceAtLeast(0), "%s", fresh)
            v.setChronometerCountDown(R.id.left, true)
            v.setOnClickFillInIntent(R.id.item, Intent().putExtra("code", if (fresh) code else ""))
            return v
        }
        override fun getLoadingView(): RemoteViews? = null
        override fun getViewTypeCount() = 1
        override fun getItemId(p: Int) = p.toLong()
        override fun hasStableIds() = false
    }
}
