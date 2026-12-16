// الشبكة أولاً: كل تحديث يظهر فوراً، والنسخة المحفوظة تُستعمل فقط عند انقطاع الإنترنت.
// الأصل babaadel.github.io مشترك مع تطبيقات أخرى، لذلك لا نحذف إلا مخازن lejna.
const V = 'lejna-v1';
const CORE = ['./', 'manifest.json', 'icon-192.png', 'icon-512.png'];
const HOSTS = ['www.gstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('lejna-') && k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  const same = u.origin === self.location.origin;
  if (!same && !HOSTS.includes(u.hostname)) return; // بيانات Firebase تذهب للشبكة مباشرة

  const key = req.mode === 'navigate' ? './' : req;
  e.respondWith(caches.open(V).then(async c => {
    try {
      // لا نرسل ما بعد «؟» إلى الخادم: فيه القائمة المشارَكة من واتساب
      const r = await (same ? fetch(u.origin + u.pathname, { cache: 'no-cache' }) : fetch(req));
      if (r.ok || r.type === 'opaque') c.put(key, r.clone()).catch(() => {});
      return r;
    } catch (_) {
      return (await c.match(key)) || Response.error();
    }
  }));
});
