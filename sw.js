const CACHE_NAME = 'task-manager-cache-v1';
const STATIC_ASSETS = [
    './実践アプリ.html',
    './css/style.css',
    './js/app.js',
    './manifest.json'
];

// インストール時にアプリの基本ファイルをキャッシュ
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(STATIC_ASSETS);
        })
    );
    self.skipWaiting();
});

// 新しいバージョンがあればすぐにアクティブにする
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.filter(name => name !== CACHE_NAME)
                          .map(name => caches.delete(name))
            );
        })
    );
    self.clients.claim();
});

// ネットワークリクエストをフックしてオフライン対応
self.addEventListener('fetch', (event) => {
    event.respondWith(
        caches.match(event.request).then((cachedResponse) => {
            if (cachedResponse) {
                return cachedResponse; // キャッシュがあればそれを返す
            }

            // キャッシュがなければネットワークから取得
            return fetch(event.request).then((networkResponse) => {
                // Font AwesomeやGoogle Fontsなどの外部CDNリソースなら動的にキャッシュに保存
                if (event.request.url.includes('fonts.googleapis.com') ||
                    event.request.url.includes('fonts.gstatic.com') ||
                    event.request.url.includes('cdnjs.cloudflare.com')) {
                    
                    const responseClone = networkResponse.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, responseClone);
                    });
                }
                return networkResponse;
            }).catch(() => {
                // オフラインでネットワークも失敗した場合のフォールバック（HTMLの場合はメインページを返す等）
                if (event.request.mode === 'navigate') {
                    return caches.match('./実践アプリ.html');
                }
            });
        })
    );
});
