package com.cmail.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.Dialog
import android.app.DownloadManager
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.Message
import android.print.PrintAttributes
import android.print.PrintManager
import android.provider.MediaStore
import android.util.Base64
import android.util.Log
import android.view.Gravity
import android.view.HapticFeedbackConstants
import android.view.View
import android.view.animation.OvershootInterpolator
import android.view.animation.PathInterpolator
import android.webkit.*
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.ScriptHandler
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONObject
import java.io.File

class MainActivity : ComponentActivity() {
    companion object {
        @Volatile var visible = false
        const val LOCAL_HOST = "appassets.androidplatform.net"
        const val APP_PATH = "/__cmail_app/"
        const val ENTRY = "/__cmail_app/shell/index.html"
    }

    private lateinit var root: FrameLayout
    private lateinit var app: WebView
    private lateinit var classicBox: FrameLayout
    private var classic: WebView? = null
    private lateinit var closeOrb: ImageView
    private val main = Handler(Looper.getMainLooper())
    private var injectJs = ""
    private var injectHandler: ScriptHandler? = null
    private var insetTop = 0
    private var insetBottom = 0
    private var pendingHash = ""
    private var filePathCb: ValueCallback<Array<Uri>>? = null
    private var permCbId: String? = null
    private var classicPerm = false
    private var appLoaded = false
    @Volatile private var appHost = ""
    private val assetHandler by lazy { WebViewAssetLoader.AssetsPathHandler(this) }

    private val pickFiles = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { res ->
        val cb = filePathCb; filePathCb = null
        cb?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res.resultCode, res.data))
    }
    private val askPerm = registerForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        val granted = ok && Notifier.granted(this)
        permCbId?.let { id -> js(app, "window.__nativeCb && window.__nativeCb('$id', '{\"granted\":$granted}')") }
        permCbId = null
        if (classicPerm) { classicPerm = false; classic?.let { js(it, "window.__cmailPerm && window.__cmailPerm('${if (granted) "granted" else "denied"}')") } }
        if (granted) { Prefs.setNotify(this, true); Notifier.schedule(this); InstantWatch.start(this); Heartbeat.schedule(this, 5_000L) }
    }

    /** The phone's own day/night, straight from the system (the WebView's prefers-color-scheme follows the app theme, not the phone). */
    private val sysDark get() = (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
    private val dark get() = when (Prefs.theme(this)) {
        "light" -> false
        "dark" -> true
        else -> sysDark
    }

    // uiMode is in configChanges, so the activity is not recreated when the phone flips day/night: tell the page ourselves
    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        updateBars()
        val nd = (newConfig.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
        if (appLoaded) js(app, "window.__onSysDark && window.__onSysDark($nd)")
    }
    private val panelHost get() = Uri.parse(Prefs.url(this)).host ?: ""

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        @Suppress("DEPRECATION") run { window.statusBarColor = Color.TRANSPARENT; window.navigationBarColor = Color.TRANSPARENT }
        if (Build.VERSION.SDK_INT >= 29) window.isNavigationBarContrastEnforced = false
        Notifier.channels(this)
        injectJs = assets.open("panel_inject.js").bufferedReader().use { it.readText() }
        if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true)
        CookieManager.getInstance().setAcceptCookie(true)

        root = FrameLayout(this).apply { setBackgroundColor(if (dark) 0xFF020604.toInt() else 0xFFF3FAF6.toInt()) }
        app = WebView(this)
        classicBox = FrameLayout(this).apply { setBackgroundColor(if (dark) 0xFF0B0C10.toInt() else Color.WHITE); visibility = View.GONE }
        closeOrb = buildOrb()
        root.addView(app, FrameLayout.LayoutParams(-1, -1))
        root.addView(classicBox, FrameLayout.LayoutParams(-1, -1))
        root.addView(closeOrb)
        setContentView(root)

        ViewCompat.setOnApplyWindowInsetsListener(root) { _, ins ->
            val bars = ins.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val ime = ins.getInsets(WindowInsetsCompat.Type.ime())
            insetTop = bars.top; insetBottom = bars.bottom
            classicBox.setPadding(bars.left, bars.top, bars.right, maxOf(bars.bottom, ime.bottom))
            app.setPadding(0, 0, 0, 0)
            val kb = if (ime.bottom > bars.bottom) ime.bottom - bars.bottom else 0
            if (kb != insetKb || bars.top != lastTop || bars.bottom != lastBottom) { insetKb = kb; lastTop = bars.top; lastBottom = bars.bottom; pushInsets() }
            (closeOrb.layoutParams as FrameLayout.LayoutParams).apply { topMargin = bars.top + dp(10); marginStart = dp(12) }
            ins
        }

        setupApp()
        updateBars()
        pendingHash = hashFrom(intent)
        loadApp()

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val c = classic
                when {
                    classicBox.visibility == View.VISIBLE && c != null && c.canGoBack() -> c.goBack()
                    classicBox.visibility == View.VISIBLE -> hideClassic()
                    else -> js(app, "window.__onNative ? window.__onNative('back') : null")
                }
            }
        })
        Notifier.schedule(this); InstantWatch.start(this); Heartbeat.schedule(this)
    }

    // ───────────────────────── the app ─────────────────────────
    private fun entryUrl(): String {
        val host = panelHost
        return if (Prefs.url(this).isNotEmpty() && host.isNotEmpty()) "https://$host$ENTRY" else "https://$LOCAL_HOST$ENTRY"
    }

    private fun loadApp() { appLoaded = false; app.loadUrl(entryUrl()) }

    private fun serveAsset(url: Uri): WebResourceResponse? {
        val host = url.host ?: return null
        val path = url.path ?: return null
        if (!path.startsWith(APP_PATH)) return null
        if (host != LOCAL_HOST && host != panelHost) return null
        val res = assetHandler.handle(path.removePrefix(APP_PATH)) ?: return null
        res.responseHeaders = mapOf("Cache-Control" to "no-cache", "Access-Control-Allow-Origin" to "*")
        return res
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupApp() {
        app.setBackgroundColor(if (dark) 0xFF020604.toInt() else 0xFFF3FAF6.toInt())
        app.overScrollMode = View.OVER_SCROLL_NEVER
        app.settings.apply {
            javaScriptEnabled = true; domStorageEnabled = true
            allowFileAccess = false; allowContentAccess = false
            mediaPlaybackRequiresUserGesture = false
            setSupportMultipleWindows(false)
            textZoom = 100
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            userAgentString = "$userAgentString CmailAndroid/${BuildConfig.VERSION_NAME}"
        }
        CookieManager.getInstance().setAcceptThirdPartyCookies(app, false)
        app.addJavascriptInterface(AppBridge(), "Native")
        app.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                if (request.isForMainFrame) appHost = request.url.host ?: ""
                return serveAsset(request.url)
            }
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val u = request.url
                if ((u.host == LOCAL_HOST || u.host == panelHost) && (u.path ?: "").startsWith(APP_PATH)) return false
                if (u.scheme == "about" || u.scheme == "blob" || u.scheme == "data") return false
                external(u.toString()); return true
            }
            override fun onPageFinished(view: WebView, url: String?) { appLoaded = true; pushInsets(); CookieManager.getInstance().flush() }
            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                if (BuildConfig.DEBUG) Log.w("Cmail", "app error ${request.url} ${error.description}")
            }
        }
        app.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(view: WebView, cb: ValueCallback<Array<Uri>>, params: FileChooserParams) = chooseFiles(cb, params)
            override fun onConsoleMessage(m: ConsoleMessage): Boolean { if (BuildConfig.DEBUG) Log.d("CmailJS", "${m.message()} @${m.sourceId()}:${m.lineNumber()}"); return true }
        }
        app.setDownloadListener { url, ua, cd, mime, _ -> download(url, URLUtil.guessFileName(url, cd, mime), ua, mime) }
    }

    private var insetKb = 0
    private var lastTop = -1
    private var lastBottom = -1
    private fun pushInsets() {
        val d = resources.displayMetrics.density
        js(app, "(function(s){s.setProperty('--sat','${(insetTop / d).toInt()}px');s.setProperty('--sab','${(insetBottom / d).toInt()}px');s.setProperty('--kb','${(insetKb / d).toInt()}px');var a=document.activeElement;if(a&&${insetKb}>0&&a.scrollIntoView){setTimeout(function(){a.scrollIntoView({block:'nearest'})},60)}})(document.documentElement.style)")
    }

    /** A phone that will struggle with blur and moving light: little memory, few cores, or an old Android. */
    private val lowEnd: Boolean by lazy {
        try {
            val am = getSystemService(android.app.ActivityManager::class.java)
            val mi = android.app.ActivityManager.MemoryInfo().also { am.getMemoryInfo(it) }
            am.isLowRamDevice || mi.totalMem < 4L * 1024 * 1024 * 1024 || Runtime.getRuntime().availableProcessors() <= 4 || Build.VERSION.SDK_INT < 29
        } catch (_: Throwable) { false }
    }
    private fun stateJson(): String = JSONObject().apply {
        val c = this@MainActivity
        put("url", Prefs.url(c)); put("notify", Prefs.notify(c)); put("instant", Prefs.instant(c)); put("interval", Prefs.interval(c))
        put("theme", Prefs.theme(c)); put("sysDark", sysDark); put("lang", Prefs.lang(c)); put("introDone", Prefs.introDone(c))
        put("version", BuildConfig.VERSION_NAME); put("notifGranted", Notifier.granted(c)); put("batteryOk", try { getSystemService(android.os.PowerManager::class.java).isIgnoringBatteryOptimizations(packageName) } catch (_: Throwable) { true })
        put("onPanelHost", appHost.isNotEmpty() && appHost == panelHost)
        put("lowEnd", lowEnd)
        if (pendingHash.isNotEmpty()) put("hash", pendingHash)
    }.toString()

    inner class AppBridge {
        private val c get() = this@MainActivity
        @JavascriptInterface fun getState(): String { val s = stateJson(); pendingHash = ""; return s }
        @JavascriptInterface fun set(key: String, json: String) {
            val v = try { JSONObject("{\"v\":$json}").get("v") } catch (_: Throwable) { return }
            when (key) {
                "url" -> { val u = v.toString(); if (!Safety.isPanelUrl(u)) return; Prefs.setUrl(c, u); Prefs.setLastSeen(c, 0); main.post { Notifier.schedule(c) } }
                "notify" -> { Prefs.setNotify(c, v == true); main.post { Notifier.schedule(c); if (v == true) InstantWatch.start(c) else InstantWatch.stop(c) } }
                "lockon" -> Prefs.setLockOn(c, v == true)
                "instant" -> { Prefs.setInstant(c, v == true); main.post { if (v == true) InstantWatch.start(c) else InstantWatch.stop(c) } }
                "interval" -> { Prefs.setInterval(c, (v as? Number)?.toInt() ?: 15); main.post { Notifier.schedule(c) } }
                "theme" -> { Prefs.setTheme(c, v.toString()); main.post { updateBars() } }
                "lang" -> Prefs.setLang(c, v.toString())
                "introDone" -> Prefs.setIntroDone(c, v == true)
            }
        }
        @JavascriptInterface fun probe(raw: String, id0: String) {
            val id = id0.filter { it.isLetterOrDigit() || it == '_' || it == '-' }.take(40)
            Thread {
                val res = JSONObject()
                try {
                    var base = raw.trim().trimEnd('/')
                    // the panel is only ever reached over HTTPS, whatever was typed
                    base = "https://" + base.removePrefix("https://").removePrefix("http://")
                    if (!Safety.isPanelUrl(base)) throw java.net.UnknownHostException()
                    val (hc, hb) = Http.get("$base/api/health")
                    val health = try { JSONObject(hb) } catch (_: Throwable) { null }
                    // a real Cmail answers its liveness probe with service "cmail", a clock, and a setup status of its own shape
                    val healthOk = hc == 200 && health?.optBoolean("ok") == true && health.optString("service") == "cmail" && health.optLong("time", 0L) > 0L
                    val setup = if (healthOk) try { val (sc, sb) = Http.get("$base/api/setup/status"); if (sc == 200) JSONObject(sb) else null } catch (_: Throwable) { null } else null
                    if (!healthOk || setup == null || !(setup.has("tables") || setup.has("ready") || setup.has("admin_created"))) {
                        res.put("ok", false).put("error", if (hc in 200..499 || healthOk) "not_cmail" else "HTTP $hc")
                    } else {
                        res.put("ok", true).put("url", base).put("setup", setup)
                    }
                } catch (e: java.net.UnknownHostException) { res.put("ok", false).put("error", "DNS")
                } catch (e: java.net.SocketTimeoutException) { res.put("ok", false).put("error", "timeout")
                } catch (e: javax.net.ssl.SSLException) { res.put("ok", false).put("error", "SSL")
                } catch (e: Throwable) { res.put("ok", false).put("error", e.javaClass.simpleName) }
                val q = JSONObject.quote(res.toString())
                main.post { js(app, "window.__nativeCb && window.__nativeCb('$id', $q)") }
            }.start()
        }
        @JavascriptInterface fun askNotify(id: String) { main.post {
            if (Notifier.granted(c)) { js(app, "window.__nativeCb('$id','{\"granted\":true}')"); return@post }
            if (Build.VERSION.SDK_INT >= 33) { permCbId = id.filter { it.isLetterOrDigit() || it == '_' || it == '-' }.take(40); askPerm.launch(Manifest.permission.POST_NOTIFICATIONS) }
            else { openNotifSettings(); js(app, "window.__nativeCb('$id','{\"granted\":false}')") }
        } }
        @JavascriptInterface fun enterPanel(hash: String) { main.post {
            if (hash.isNotEmpty()) pendingHash = hash
            app.animate().alpha(0f).setDuration(220).withEndAction { loadApp(); app.animate().alpha(1f).setDuration(380).start() }.start()
        } }
        @JavascriptInterface fun leavePanel() { main.post { app.loadUrl("https://$LOCAL_HOST$ENTRY") } }
        @JavascriptInterface fun classic(path: String) { main.post { showClassic(path) } }
        @JavascriptInterface fun external(url: String) { main.post { c.external(url) } }
        @JavascriptInterface fun download(url: String, name: String) { main.post { c.download(url, name, app.settings.userAgentString, null) } }
        @JavascriptInterface fun print(html: String) { main.post { printHtml(html) } }
        @JavascriptInterface fun notify(title: String, body: String, hash: String) {
            if (Prefs.notify(c) && !visible) Notifier.show(c, title, body, hash, "cmail-new-mail")
        }
        /** v1.6 — a letter that landed while the app is open but not in front: the rich native notification. */
        @JavascriptInterface fun notifyMail(json: String) {
            if (!Prefs.notify(c) || visible) return
            try {
                val e = JSONObject(json)
                val done = Prefs.notified(c); val id = e.optString("id")
                if (id.isNotEmpty() && done.contains(id)) return
                if (Prefs.lockOn(c)) Notifier.privateNew(c, 1) else Notifier.showMail(c, e)
                if (id.isNotEmpty()) { done.add(id); Prefs.setNotified(c, done) }
                val at = e.optLong("received_at", 0L)
                if (at > Prefs.lastSeen(c)) Prefs.setLastSeen(c, at)
            } catch (_: Throwable) {}
        }
        /** 1.0.6 — the alert health report the setup sheet shows: every link of the chain, live. */
        @JavascriptInterface fun notifReport(): String = JSONObject().apply {
            put("granted", Notifier.granted(c)); put("notify", Prefs.notify(c)); put("instant", Prefs.instant(c)); put("watching", InstantWatch.running)
            put("batteryOk", try { getSystemService(android.os.PowerManager::class.java).isIgnoringBatteryOptimizations(packageName) } catch (_: Throwable) { true })
            val ck = try { CookieManager.getInstance().getCookie(Prefs.url(c)) ?: "" } catch (_: Throwable) { "" }
            put("session", ck.contains("cmail_session")); put("chkAt", Prefs.sp(c).getLong("chkAt", 0)); put("chkCode", Prefs.sp(c).getInt("chkCode", 0))
            put("channel", try { if (Build.VERSION.SDK_INT >= 26) (getSystemService(android.app.NotificationManager::class.java).getNotificationChannel(Notifier.CH_MAIL)?.importance ?: 4) >= 3 else true } catch (_: Throwable) { true })
            put("lockon", Prefs.lockOn(c))
        }.toString()
        @JavascriptInterface fun checkNow() { Thread { try { MailCheck.run(applicationContext) } catch (_: Throwable) {} }.start() }
        @JavascriptInterface fun askBattery() { main.post {
            try { startActivity(Intent(android.provider.Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, android.net.Uri.parse("package:$packageName"))) }
            catch (_: Throwable) { try { startActivity(Intent(android.provider.Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)) } catch (_: Throwable) {} }
        } }
        @JavascriptInterface fun setLastSeen(ms: String) { if (!visible) return; ms.toLongOrNull()?.let { if (it > Prefs.lastSeen(c)) Prefs.setLastSeen(c, it) } }
        @JavascriptInterface fun testNotify() { main.post {
            if (!Notifier.granted(c)) { if (Build.VERSION.SDK_INT >= 33) askPerm.launch(Manifest.permission.POST_NOTIFICATIONS) else openNotifSettings(); return@post }
            Notifier.show(c, "Cmail", if (Prefs.lang(c) == "zh") "通知工作正常 ✨" else if (Prefs.lang(c) == "en") "Notifications work ✨" else "اعلان‌ها درست کار می‌کنند ✨", "#/mail", "cmail-test")
        } }
        @JavascriptInterface fun haptic(kind: String) { main.post {
            val f = when (kind) {
                "ok" -> if (Build.VERSION.SDK_INT >= 30) HapticFeedbackConstants.CONFIRM else HapticFeedbackConstants.VIRTUAL_KEY
                "heavy" -> if (Build.VERSION.SDK_INT >= 30) HapticFeedbackConstants.REJECT else HapticFeedbackConstants.LONG_PRESS
                else -> if (Build.VERSION.SDK_INT >= 27) HapticFeedbackConstants.KEYBOARD_TAP else HapticFeedbackConstants.VIRTUAL_KEY
            }
            app.performHapticFeedback(f)
        } }
        @JavascriptInterface fun copy(text: String) { main.post {
            (getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager).setPrimaryClip(ClipData.newPlainText("Cmail", text))
        } }
        @JavascriptInterface fun clearData() { main.post {
            Prefs.clear(c); CookieManager.getInstance().removeAllCookies(null); CookieManager.getInstance().flush()
            WebStorage.getInstance().deleteAllData(); Notifier.schedule(c)
        } }
        @JavascriptInterface fun exit() { main.post { moveTaskToBack(true) } }
        @JavascriptInterface fun log(s: String) { if (BuildConfig.DEBUG) Log.e("CmailJS", s) }
    }

    // ───────────────────────── classic panel ─────────────────────────
    @SuppressLint("SetJavaScriptEnabled")
    private fun ensureClassic(): WebView {
        classic?.let { return it }
        val w = WebView(this)
        w.setBackgroundColor(if (dark) 0xFF0B0C10.toInt() else Color.WHITE)
        w.settings.apply {
            javaScriptEnabled = true; domStorageEnabled = true
            setSupportMultipleWindows(true); javaScriptCanOpenWindowsAutomatically = true
            allowFileAccess = false; allowContentAccess = false
            useWideViewPort = true; loadWithOverviewMode = true; textZoom = 100
            userAgentString = "$userAgentString CmailAndroid/${BuildConfig.VERSION_NAME}"
        }
        w.addJavascriptInterface(PanelBridge(), "CmailNative")
        w.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val u = request.url
                if (u.scheme == "https" && u.host == panelHost) return false
                if (u.scheme == "blob" || u.scheme == "data" || u.scheme == "about") return false
                external(u.toString()); return true
            }
            override fun onPageStarted(view: WebView, url: String?, favicon: android.graphics.Bitmap?) {
                if (!WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) view.evaluateJavascript(injectJs, null)
            }
            override fun onPageFinished(view: WebView, url: String?) {
                if (!WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) view.evaluateJavascript(injectJs, null)
                CookieManager.getInstance().flush()
            }
        }
        w.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(view: WebView, cb: ValueCallback<Array<Uri>>, params: FileChooserParams) = chooseFiles(cb, params)
            override fun onCreateWindow(view: WebView, isDialog: Boolean, isUserGesture: Boolean, resultMsg: Message): Boolean { popup(resultMsg); return true }
        }
        w.setDownloadListener { url, ua, cd, mime, _ -> download(url, URLUtil.guessFileName(url, cd, mime), ua, mime) }
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            val origin = "https://$panelHost"
            injectHandler = try { WebViewCompat.addDocumentStartJavaScript(w, injectJs, setOf(origin)) } catch (_: Throwable) { null }
        }
        classicBox.addView(w, FrameLayout.LayoutParams(-1, -1))
        classic = w
        return w
    }

    private fun showClassic(path: String) {
        val base = Prefs.url(this)
        if (base.isEmpty()) return
        val w = ensureClassic()
        w.loadUrl(base + (if (path.startsWith("/")) path else "/$path"))
        classicBox.visibility = View.VISIBLE
        classicBox.alpha = 0f; classicBox.translationY = dp(40).toFloat()
        classicBox.animate().alpha(1f).translationY(0f).setDuration(380).setInterpolator(PathInterpolator(0.23f, 1f, 0.32f, 1f)).start()
        closeOrb.visibility = View.VISIBLE; closeOrb.scaleX = 0f; closeOrb.scaleY = 0f
        closeOrb.animate().scaleX(1f).scaleY(1f).setStartDelay(200).setDuration(360).setInterpolator(OvershootInterpolator(2.5f)).start()
    }

    private fun hideClassic() {
        classicBox.animate().alpha(0f).translationY(dp(40).toFloat()).setDuration(280).withEndAction { classicBox.visibility = View.GONE }.start()
        closeOrb.animate().scaleX(0f).scaleY(0f).setStartDelay(0).setDuration(200).withEndAction { closeOrb.visibility = View.GONE }.start()
        js(app, "window.dispatchEvent(new CustomEvent('cmail:resume'))")
    }

    private fun buildOrb(): ImageView = ImageView(this).apply {
        setImageResource(R.drawable.ic_close)
        background = GradientDrawable(GradientDrawable.Orientation.TL_BR, intArrayOf(0xE62F6BFF.toInt(), 0xE67A3DFF.toInt())).apply { shape = GradientDrawable.OVAL; setStroke(dp(1), 0x66FFFFFF) }
        val p = dp(12); setPadding(p, p, p, p)
        elevation = dp(10).toFloat()
        visibility = View.GONE
        layoutParams = FrameLayout.LayoutParams(dp(46), dp(46), Gravity.TOP or Gravity.START)
        setOnClickListener { performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY); hideClassic() }
    }

    inner class PanelBridge {
        @JavascriptInterface fun wantsNotify(): Boolean = Prefs.notify(this@MainActivity)
        @JavascriptInterface fun lang(): String = Prefs.lang(this@MainActivity)
        @JavascriptInterface fun permission(): String = if (Notifier.granted(this@MainActivity) && Prefs.notify(this@MainActivity)) "granted" else "default"
        @JavascriptInterface fun requestPermission() { main.post {
            Prefs.setNotify(this@MainActivity, true)
            if (Notifier.granted(this@MainActivity)) { classic?.let { js(it, "window.__cmailPerm && window.__cmailPerm('granted')") }; return@post }
            if (Build.VERSION.SDK_INT >= 33) { classicPerm = true; askPerm.launch(Manifest.permission.POST_NOTIFICATIONS) } else openNotifSettings()
        } }
        @JavascriptInterface fun notify(title: String, body: String, tag: String, url: String) {
            if (!Prefs.notify(this@MainActivity) || visible) return
            Notifier.show(this@MainActivity, title, body, url, tag)
        }
        @JavascriptInterface fun saveFile(b64: String, name: String, mime: String) { saveBytes(b64, name, mime) }
        @JavascriptInterface fun print(html: String) { main.post { printHtml(html) } }
    }

    // ───────────────────────── shared plumbing ─────────────────────────
    private fun chooseFiles(cb: ValueCallback<Array<Uri>>, params: WebChromeClient.FileChooserParams): Boolean {
        filePathCb?.onReceiveValue(null)
        filePathCb = cb
        return try {
            val i = params.createIntent().apply {
                if (params.mode == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE) putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                if (params.acceptTypes.all { it.isBlank() }) type = "*/*"
            }
            pickFiles.launch(Intent.createChooser(i, null)); true
        } catch (_: Throwable) { filePathCb = null; false }
    }

    private fun download(url: String, name: String, ua: String?, mime: String?) {
        if (url.startsWith("blob:") || url.startsWith("data:")) return
        val target = Uri.parse(url)
        if (target.scheme != "https") { external(url); return }
        try {
            val safe = name.replace(Regex("[\\\\/:*?\"<>|]"), "_").ifBlank { "file" }
            val req = DownloadManager.Request(Uri.parse(url)).apply {
                // the session cookie goes only to your own panel, never to a link inside a letter
                if (target.host == panelHost) CookieManager.getInstance().getCookie(url)?.let { addRequestHeader("Cookie", it) }
                if (ua != null) addRequestHeader("User-Agent", ua)
                if (mime != null) setMimeType(mime)
                setTitle(safe)
                setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, "Cmail/$safe")
            }
            (getSystemService(DOWNLOAD_SERVICE) as DownloadManager).enqueue(req)
            toast((if (Prefs.lang(this) == "zh") "正在下载 " else if (Prefs.lang(this) == "en") "Downloading " else "در حال دانلود ") + safe)
        } catch (_: Throwable) { external(url) }
    }

    private fun saveBytes(b64: String, name: String, mime: String) {
        Thread {
            try {
                val bytes = Base64.decode(b64, Base64.DEFAULT)
                val safe = name.replace(Regex("[\\\\/:*?\"<>|]"), "_").ifBlank { "file" }
                if (Build.VERSION.SDK_INT >= 29) {
                    val cv = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, safe); put(MediaStore.Downloads.MIME_TYPE, mime)
                        put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Cmail")
                    }
                    val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv) ?: throw IllegalStateException()
                    contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
                } else {
                    val dir = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "Cmail").apply { mkdirs() }
                    File(dir, safe).writeBytes(bytes)
                }
                main.post { toast("Downloads/Cmail/$safe") }
            } catch (_: Throwable) { main.post { toast("✗") } }
        }.start()
    }

    private var printView: WebView? = null
    private fun printHtml(html: String) {
        val w = WebView(this)
        printView = w
        w.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView, url: String?) {
                main.postDelayed({
                    val pm = getSystemService(Context.PRINT_SERVICE) as PrintManager
                    val name = "Cmail-${System.currentTimeMillis()}"
                    pm.print(name, view.createPrintDocumentAdapter(name), PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build())
                }, 600)
            }
        }
        w.loadDataWithBaseURL(Prefs.url(this) + "/", html, "text/html", "utf-8", null)
    }

    private fun popup(msg: Message) {
        val d = Dialog(this, android.R.style.Theme_DeviceDefault_NoActionBar)
        val box = FrameLayout(this).apply { setBackgroundColor(if (dark) 0xFF0B0C10.toInt() else Color.WHITE) }
        val w = WebView(this)
        w.settings.javaScriptEnabled = true; w.settings.domStorageEnabled = true
        w.settings.allowFileAccess = false; w.settings.allowContentAccess = false
        // a pop-up may only show your own panel; anything else opens in the browser instead of inside Cmail
        w.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val u = request.url
                if (u.scheme == "https" && u.host == panelHost) return false
                if (u.scheme == "about" || u.scheme == "blob") return false
                external(u.toString()); d.dismiss(); return true
            }
        }
        w.webChromeClient = object : WebChromeClient() { override fun onCloseWindow(window: WebView) { d.dismiss() } }
        box.addView(w, FrameLayout.LayoutParams(-1, -1).apply { topMargin = insetTop })
        val close = ImageView(this).apply {
            setImageResource(R.drawable.ic_close)
            background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(0xCC2F6BFF.toInt()) }
            val p = dp(10); setPadding(p, p, p, p)
            setOnClickListener { d.dismiss() }
        }
        box.addView(close, FrameLayout.LayoutParams(dp(44), dp(44), Gravity.TOP or Gravity.END).apply { topMargin = insetTop + dp(12); marginEnd = dp(12) })
        d.setContentView(box)
        d.setOnDismissListener { w.destroy() }
        d.show()
        (msg.obj as WebView.WebViewTransport).webView = w
        msg.sendToTarget()
    }

    private fun hashFrom(i: Intent?): String = i?.getStringExtra("hash")?.let { if (it.startsWith("#")) it else "#$it" } ?: ""

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        val h = hashFrom(intent)
        if (h.isEmpty()) return
        if (classicBox.visibility == View.VISIBLE) hideClassic()
        if (appLoaded) js(app, "window.__onNative && window.__onNative('open', ${JSONObject.quote(h)})") else pendingHash = h
    }

    private fun updateBars() {
        WindowCompat.getInsetsController(window, window.decorView).apply {
            isAppearanceLightStatusBars = !dark; isAppearanceLightNavigationBars = !dark
        }
    }

    private fun openNotifSettings() {
        try { startActivity(Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, packageName)) } catch (_: Throwable) {}
    }

    private fun external(url: String) {
        // only ordinary links leave the app: no file:, content:, intent: or javascript: tricks from a letter
        if (!Safety.isOpenable(url)) { toast("✗"); return }
        try { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
        catch (_: Throwable) { toast("✗") }
    }

    private fun js(w: WebView, code: String) { try { w.evaluateJavascript(code, null) } catch (_: Throwable) {} }
    private fun toast(s: String) = Toast.makeText(this, s, Toast.LENGTH_SHORT).show()
    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()

    // v1.6 — while the app is alive but not in front (another app on top, screen off), the phone keeps looking for
    // new mail itself every 20 seconds and rings for each new letter. WorkManager's 15-minute floor no longer
    // decides how late an alert can be in this state; the watcher stops the moment the app comes back to the front.
    @Volatile private var bgBusy = false
    private val bgWatch = object : Runnable {
        override fun run() {
            if (visible) return
            if (!bgBusy && Prefs.notify(this@MainActivity)) {
                bgBusy = true
                Thread { try { MailCheck.run(applicationContext) } catch (_: Throwable) {} finally { bgBusy = false } }.start()
            }
            main.postDelayed(this, 20_000)
        }
    }
    override fun onResume() { super.onResume(); visible = true; Prefs.sp(this).edit().putInt("privCount", 0).apply(); try { androidx.core.app.NotificationManagerCompat.from(this).cancel(4401) } catch (_: Throwable) {}; main.removeCallbacks(bgWatch); updateBars(); js(app, "window.__onSysDark && window.__onSysDark($sysDark); window.dispatchEvent(new CustomEvent('cmail:resume'))") }
    override fun onPause() {
        super.onPause(); visible = false; js(app, "window.dispatchEvent(new CustomEvent('cmail:pause'))"); CookieManager.getInstance().flush(); Notifier.quick(this); WidgetData.refreshAsync(this)
        main.removeCallbacks(bgWatch); main.postDelayed(bgWatch, 8_000)
    }
    override fun onDestroy() { visible = false; main.removeCallbacks(bgWatch); super.onDestroy() }
}
