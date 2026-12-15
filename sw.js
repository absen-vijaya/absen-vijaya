// Service worker: tampilan bisa dibuka meski sinyal putus. Selalu coba internet dulu (supaya versi terbaru langsung dipakai),
// simpanan hanya cadangan. Data server (Supabase) TIDAK pernah disimpan di sini.
const CACHE = 'av-1.8.11';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE && n !== 'av-model').map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || /\.mp4$/.test(u.pathname)) return;   // video & server: langsung
  // no-cache = selalu tanya GitHub apakah file berubah (jawaban kecil bila sama), supaya versi baru langsung terpakai tanpa Ctrl+Shift+R.
  const minta = e.request.mode === 'navigate' ? e.request : new Request(e.request, { cache: 'no-cache' });
  e.respondWith(fetch(minta).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request)));
});
