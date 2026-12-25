'use strict';
/* =========================================================
 *  ネットがなくても開けるようにする（service worker）
 *  - ネットにつながるときは、いつも新しいファイルを取りに行き、取れたものを保存する
 *  - つながらないときだけ、保存しておいたファイルを使う
 *  ファイルを足したら PRECACHE にも足し、CACHE の数字を1つ上げる
 * ========================================================= */
const CACHE = 'kpm-21';
const PRECACHE = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/math.js', 'js/expr.js', 'js/units.js', 'js/drills.js', 'js/elem.js', 'js/elem2.js', 'js/graph.js', 'js/wordfig.js', 'js/word.js', 'js/geomfig.js', 'js/geom.js', 'js/proof.js', 'js/basic.js', 'js/data.js', 'js/func.js', 'js/draw.js',
  'js/grade.js', 'js/code.js', 'js/presets.js', 'js/steps.js', 'js/qr.js', 'js/remedy.js', 'js/b4.js', 'js/app.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then(res => {
    if (res.ok) {
      // ?v=… をはずした場所に保存する（つながらないときは、最後に取れたものを使う）
      const u = new URL(req.url); u.search = '';
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req.mode === 'navigate' ? 'index.html' : u.href, copy));
    }
    return res;
  }).catch(async () => {
    const c = await caches.open(CACHE);
    if (req.mode === 'navigate') return (await c.match('index.html')) || (await c.match('./'));
    return (await c.match(req, { ignoreSearch: true })) || Response.error();
  }));
});
