(function () {
  if (window.__cmailAndroid) return;
  window.__cmailAndroid = true;
  var N = window.CmailNative;
  if (!N) return;

  // ── notifications: the panel's own pipe, carried to Android ──
  try { if (N.wantsNotify()) localStorage.setItem('cmail_notify', '1'); } catch (e) {}
  try { if (!localStorage.getItem('cmail_lang') && N.lang()) localStorage.setItem('cmail_lang', N.lang()); } catch (e) {}
  function fire(title, o) {
    o = o || {};
    var url = (o.data && o.data.url) || o.url || '';
    try { N.notify(String(title || 'Cmail'), String(o.body || ''), String(o.tag || ''), String(url)); } catch (e) {}
  }
  function AN(title, o) {
    fire(title, o);
    this.title = title; this.body = (o && o.body) || ''; this.data = o && o.data;
    var self = this; setTimeout(function () { if (self.onshow) self.onshow(); }, 0);
  }
  AN.prototype.close = function () {};
  AN.prototype.addEventListener = function () {};
  AN.prototype.removeEventListener = function () {};
  Object.defineProperty(AN, 'permission', { get: function () { return N.permission(); } });
  AN.requestPermission = function (cb) {
    return new Promise(function (resolve) {
      window.__cmailPerm = function (v) { try { if (cb) cb(v); } catch (e) {} resolve(v); };
      N.requestPermission();
    });
  };
  try { Object.defineProperty(window, 'Notification', { value: AN, configurable: true, writable: true }); } catch (e) { window.Notification = AN; }
  if (window.ServiceWorkerRegistration) {
    ServiceWorkerRegistration.prototype.showNotification = function (t, o) { fire(t, o); return Promise.resolve(); };
    ServiceWorkerRegistration.prototype.getNotifications = function () { return Promise.resolve([]); };
  }
  if (navigator.permissions && navigator.permissions.query) {
    var q = navigator.permissions.query.bind(navigator.permissions);
    navigator.permissions.query = function (d) {
      if (d && d.name === 'notifications') return Promise.resolve({ state: N.permission() === 'granted' ? 'granted' : 'prompt', onchange: null, addEventListener: function () {} });
      return q(d);
    };
  }

  // ── downloads: blob and data links land in the phone's Downloads ──
  var blobs = new Map();
  var oc = URL.createObjectURL;
  URL.createObjectURL = function (o) { var u = oc.call(URL, o); try { if (o instanceof Blob) blobs.set(u, o); } catch (e) {} return u; };
  function send(blob, name) {
    var r = new FileReader();
    r.onload = function () { N.saveFile(String(r.result).split(',')[1] || '', name || 'file', blob.type || 'application/octet-stream'); };
    r.readAsDataURL(blob);
  }
  function grab(h, name) {
    var b = blobs.get(h);
    if (b) { send(b, name); return; }
    fetch(h).then(function (r) { return r.blob(); }).then(function (b) { send(b, name); }).catch(function () {});
  }
  var click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    var h = this.href || '';
    if ((h.indexOf('blob:') === 0 || h.indexOf('data:') === 0) && this.hasAttribute('download')) { grab(h, this.getAttribute('download')); return; }
    return click.call(this);
  };
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[download]');
    if (!a) return;
    var h = a.href || '';
    if (h.indexOf('blob:') === 0 || h.indexOf('data:') === 0) { e.preventDefault(); grab(h, a.getAttribute('download')); }
  }, true);

  // ── print / PDF: the paper studio prints through Android's own dialog ──
  function hook(w, html) { try { w.print = function () { N.print(html()); }; } catch (e) {} }
  hook(window, function () { return '<!doctype html>' + document.documentElement.outerHTML; });
  function watch(f) {
    var h = function () { try { hook(f.contentWindow, function () { return '<!doctype html>' + f.contentDocument.documentElement.outerHTML; }); } catch (e) {} };
    h(); f.addEventListener('load', h);
  }
  new MutationObserver(function (ms) {
    ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.tagName === 'IFRAME') watch(n); }); });
  }).observe(document.documentElement, { childList: true, subtree: true });

  // ── the app knows it runs inside Android ──
  try { document.documentElement.classList.add('cmail-android'); } catch (e) {}
})();
