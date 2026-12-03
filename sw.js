// Offline support: keeps the app files cached so it opens without internet.
// Bump VERSION whenever any file changes so phones pick up the update.
const VERSION = 'idiomas-v3.2.0';
const FILES = [
  './', './index.html', './app.html', './manifest.webmanifest', './icon-192.png', './icon-512.png',
  './langs.js', './vendor/pinyin-pro.js',
  './lang_zh.js', './lang_en.js', './lang_pt.js', './lang_ko.js', './lang_ru.js', './lang_ja.js', './lang_it.js', './lang_fr.js', './lang_de.js'
];
// With a weak signal a request can hang for a long time: after this many ms the saved copy is used
// (the download keeps going in the background and refreshes the cache for next time).
const NET_WAIT = 3500;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Online: fetch the latest version (and keep a copy). Offline or very slow: use the saved copy.
self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const key = req.url.split('?')[0];
    const net = fetch(req, {cache: 'no-cache'}).then(res => {
      if(res && res.ok) cache.put(key, res.clone());
      return res;
    });
    e.waitUntil(net.catch(() => {}));
    const hit = await cache.match(req, {ignoreSearch: true});
    if(!hit){
      try{ return await net; }
      catch(err){ return new Response('Sin conexión', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}}); }
    }
    const slow = new Promise(r => setTimeout(() => r(hit), NET_WAIT));
    return Promise.race([net.then(res => res.ok ? res : hit, () => hit), slow]);
  }));
});
