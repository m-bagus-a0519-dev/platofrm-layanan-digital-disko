/**
 * Service Worker PWA Portal Layanan SPBE (aman untuk sesi Inertia/cookie):
 * - Hanya menyimpan aset statis hasil build (/build/assets/*), ikon, dan /offline.html.
 * - Tidak pernah menyimpan halaman terautentikasi, respons X-Inertia JSON, atau berkas unduhan privat.
 */
const CACHE_NAME = 'portal-spbe-static-v2';
const PRECACHE = ['/offline.html', '/favicon.svg', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (event) => {
    // Jangan skipWaiting otomatis: versi baru diaktifkan lewat tombol "Muat ulang" (docs/14 §6).
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)),
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
            .then(() => self.clients.claim()),
    );
});

self.addEventListener('message', (event) => {
    if (!event.data) return;
    if (event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
    if (event.data.type === 'CLEAR_CACHES') {
        event.waitUntil(caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))));
    }
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    // Jangan pernah cache respons Inertia atau berkas privat.
    if (req.headers.get('X-Inertia') || /^\/(lampiran|hasil|keluaran|template|admin)\//.test(url.pathname)) {
        return;
    }

    // Strategi Cache-First khusus untuk aset statis hasil build Vite dan ikon publik.
    const isStaticAsset = url.pathname.startsWith('/build/assets/')
        || url.pathname.startsWith('/icons/')
        || url.pathname === '/favicon.svg'
        || url.pathname === '/offline.html';

    if (isStaticAsset) {
        event.respondWith(
            caches.match(req).then((hit) => hit || fetch(req).then((res) => {
                if (res && res.ok && res.type === 'basic') {
                    const copy = res.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
                }
                return res;
            })),
        );
        return;
    }

    // Navigasi halaman: selalu jaringan dulu, jatuh ke /offline.html bila perangkat offline.
    if (req.mode === 'navigate') {
        event.respondWith(
            fetch(req).catch(() => caches.match('/offline.html')),
        );
    }
});
