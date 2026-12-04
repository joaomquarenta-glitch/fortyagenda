// FortyAgenda service worker: opens offline, updates itself when online
const V = 'fa-v12';
const CORE = ['./', 'index.html', 'supabase.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
const IMGS = ["img/calmo.jpg", "img/dinamico.jpg", "img/futurista.jpg", "img/minimal.jpg", "img/natureza.jpg", "img/papel.jpg", "vig/agua.jpg", "vig/calmo.jpg", "vig/cinema.jpg", "vig/compras.jpg", "vig/concertos.jpg", "vig/dinamico.jpg", "vig/dourado.jpg", "vig/exercicio.jpg", "vig/futurista.jpg", "vig/jantares.jpg", "vig/livros.jpg", "vig/minimal.jpg", "vig/natureza.jpg", "vig/papel.jpg", "vig/prateado.jpg", "vig/series.jpg", "vig/viagens.jpg", "vig/vibrante.jpg"];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()).then(() => caches.open(V).then(c => Promise.all(IMGS.map(u => c.match(u).then(m => m || c.add(u).catch(() => {}))))))); });
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'FortyAgenda', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const vis = cs.find(c => c.visibilityState === 'visible' && c.focused);
    if (vis && !String(d.tag || '').startsWith('test|')) { vis.postMessage({ push: d }); }
    return self.registration.showNotification(d.title || 'FortyAgenda', { body: d.body || '', icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', ...(d.tag ? { tag: d.tag, renotify: true } : {}), data: { url: d.url || './' }, vibrate: [160, 80, 160] });
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => { const c = cs.find(x => 'focus' in x); if (c) { c.postMessage({ open: url }); return c.focus(); } return self.clients.openWindow(url); }));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const fonts = u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';
  if (u.origin !== location.origin && !fonts) return;
  if (u.pathname.endsWith('/version.json')) return;
  if (r.mode === 'navigate' || u.pathname.endsWith('/index.html') || u.pathname.endsWith('/supabase.js') || u.pathname.endsWith('.webmanifest')) {
    e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r.mode === 'navigate' ? 'index.html' : r, cp)); } return res; }).catch(() => caches.match(r.mode === 'navigate' ? 'index.html' : r).then(m => m || caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; })));
});
