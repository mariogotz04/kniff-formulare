/* Kniff Formulare – läuft auch ohne Netz.
   Erst im Netz nachsehen (so kommen Updates an), sonst die gemerkte Fassung nehmen. */
var NAME = 'kniff-formulare-20261214-1739';
var DATEIEN = [
  './', 'index.html', 'app.css', 'formular.css', 'manifest.webmanifest',
  'js/hilfe.js', 'js/logo.js', 'js/pdf.js', 'js/dom2pdf.js', 'js/seiten.js', 'js/vorlagen.js', 'js/speicher.js',
  'js/dokumente.js', 'js/erzeugen.js', 'js/unterschrift.js', 'js/formulare.js', 'js/app.js', 'js/start.js',
  'schrift/Outfit-Regular.ttf', 'schrift/Outfit-Medium.ttf', 'schrift/Outfit-SemiBold.ttf', 'schrift/Outfit-Bold.ttf',
  'bilder/favicon.svg', 'bilder/icon-180.png', 'bilder/icon-192.png', 'bilder/icon-512.png'
];
self.addEventListener('install', function (ev) {
  ev.waitUntil(caches.open(NAME).then(function (c) { return c.addAll(DATEIEN); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (ev) {
  ev.waitUntil(caches.keys().then(function (namen) {
    return Promise.all(namen.filter(function (n) { return n.indexOf('kniff-formulare-') === 0 && n !== NAME; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (ev) {
  var anfrage = ev.request;
  if (anfrage.method !== 'GET' || new URL(anfrage.url).origin !== self.location.origin) return;
  ev.respondWith(
    // 'no-cache': immer beim Server nachfragen, ob es eine neue Fassung gibt. Sonst liefert der Browser bis zu zehn Minuten lang alte Dateien.
    fetch(anfrage, { cache: 'no-cache' }).then(function (antwort) {
      if (antwort && antwort.ok) {
        var kopie = antwort.clone();
        caches.open(NAME).then(function (c) { c.put(anfrage, kopie); });
      }
      return antwort;
    }).catch(function () {
      return caches.match(anfrage, { ignoreSearch: true }).then(function (treffer) { return treffer || caches.match('index.html'); });
    })
  );
});
