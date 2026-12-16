// يعمل التطبيق دون إنترنت: صفحته ومكتباته محفوظة في الهاتف. البيانات يحفظها Firestore بنفسه.
// الصفحة من الشبكة أولاً (فيظهر كل تحديث)، وإن انقطعت أو أبطأت فمن المحفوظ.
// الأصل babaadel.github.io مشترك مع تطبيقات أخرى، لذلك لا نحذف إلا مخازن lejna.
const V = 'lejna-v2';
const FB = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-';
const CORE = ['./', 'manifest.json', 'icon-192.png', 'icon-512.png',
  FB + 'app-compat.js', FB + 'auth-compat.js', FB + 'firestore-compat.js',
  'https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700&display=swap'];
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
  if (!same && !HOSTS.includes(u.hostname)) return; // بيانات Firebase يتولاها Firestore

  const key = req.mode === 'navigate' ? './' : req;
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(key, { ignoreVary: true });
    if (!same && hit) return hit; // المكتبات والخطوط لا تتغير
    // لا نرسل ما بعد «؟» إلى الخادم: فيه القائمة المشارَكة من واتساب
    const net = (same ? fetch(u.origin + u.pathname, { cache: 'no-cache' }) : fetch(req)).then(r => {
      if (r.ok || r.type === 'opaque') c.put(key, r.clone()).catch(() => {});
      return r;
    });
    if (!hit) return net.catch(() => Response.error());
    e.waitUntil(net.catch(() => {}));
    const slow = new Promise(done => setTimeout(() => done(hit), 3000));
    return Promise.race([net.catch(() => hit), slow]);
  }));
});
