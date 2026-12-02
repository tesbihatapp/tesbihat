/* == Tesbihat SW: prod + staging uyumlu ===============================
   - BASE_PATH, service worker'ın scope'undan türetilir:
       prod    → https://tesbihat.app/          (scope: /)
       staging → https://tesbihat.app/staging/  (scope: /staging/)
     Böylece alan adı ya da alt dizin değişse de önbellek yolları doğru kalır.
   - Önbellek politikası: "stale-while-revalidate". Dosya önbellekte varsa
     anında oradan verilir (zayıf bağlantıda da hızlı, çevrim dışıyken de
     çalışır) ve arka planda ağdan güncellenir; güncel sürüm bir sonraki
     açılışta görünür. CACHE_VERSION artırıldığında yeni service worker
     bütün dosyaları baştan indirir ve sayfa "yeni sürüm" bildirimi gösterir.
   - SPA/deep link için: navigate isteklerinde index.html fallback
   =================================================================== */

/* Precache'i yenilemek ve eski önbellekleri temizlemek için her sürümde artır. */
const CACHE_VERSION = 'v66';

/* Scope → BASE_PATH (her zaman / ile biter) */
const SCOPE_URL = self.registration && self.registration.scope
  ? new URL(self.registration.scope)
  : new URL('./', self.location.href);
const BASE_PATH = SCOPE_URL.pathname.endsWith('/') ? SCOPE_URL.pathname : `${SCOPE_URL.pathname}/`;
const IS_STAGING = /\/staging\/$/.test(BASE_PATH);

/* Ortam bazlı önbellek adı: prod ve staging birbirinin önbelleğini silmesin */
const CACHE_PREFIX = `tesbihat-${IS_STAGING ? 'staging' : 'prod'}-`;
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;

/* Kökteki dosyaların listelemesi — BASE_PATH ile ön eklenir */
const RAW_ASSETS = [
  '',                     // kök (dir index)
  'index.html',
  'styles.css',
  'main.js',
  'zikirmatik.js',
  'zikirmatik-worklet.js',
  'vendor/marked.min.js',
  'vendor/purify.min.js',
  'firebase-config.js',
  'manifest.webmanifest',

  // içerikler
  'sabah.md',
  'sabahCleanAR.md',
  'OgleTesbihat.md',
  'oglenCleanAR.md',
  'IkindiTesbihat.md',
  'ikindiCleanAR.md',
  'AksamTesbihat.md',
  'aksamCleanAR.md',
  'YatsiTesbihat.md',
  'yatsiCleanAR.md',
  'AksamYatsiZikirleri.md',
  'GunlukZikirler.md',
  'BirKirikDilekce.txt',
  'KuranDualari.txt',
  'HadislerdenDualar.txt',
  'HomeFeatures.md',
  'TesbihatinOnemi.txt',
  'zikir-defaults.json',
  'names.json',

  // Üç Aylar
  'uc-aylar/recep/manifest.json',
  'uc-aylar/recep/content/genel.md',
  'uc-aylar/recep/content/tesbihler.md',
  'uc-aylar/saban/manifest.json',
  'uc-aylar/saban/content/genel.md',
  'uc-aylar/saban/content/tesbihler.md',
  'uc-aylar/ramazan/manifest.json',
  'uc-aylar/ramazan/content/genel.md',
  'uc-aylar/ramazan/content/tesbihler.md',

  // ikonlar
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',

  // SPA/deeplink için tavsiye edilen fallback
  '404.html',
];

/* BASE_PATH ile tamlaştırılmış precache listesi */
const ASSETS = RAW_ASSETS.map(p => BASE_PATH + p);

/* ---------------------------------------------------- Install (precache) */
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const results = await Promise.allSettled(
      ASSETS.map((assetPath) =>
        // HTTP önbelleğini atla: yeni sürümün dosyaları eksiksiz insin.
        cache.add(new Request(assetPath, { cache: 'reload' })).catch((error) => {
          console.warn('[SW] Precache atlandı:', assetPath, error);
          throw error;
        })
      )
    );

    const failedAssets = [];
    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        failedAssets.push(ASSETS[index]);
      }
    });
    if (failedAssets.length > 0) {
      console.warn('[SW] Önbelleğe alınamayan dosyalar:', failedAssets);
    }

    await self.skipWaiting();
  })());
});

/* --------------------------------------- Activate (eski cache’leri sil) */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
          .map(k => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

/* ---------------------------------------------------------- Fetch hook */
self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Sadece GET ve aynı origin
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isNavigation = req.mode === 'navigate';

  // Arka planda ağdan güncelle (dosyalarda HTTP önbelleğini sunucuyla doğrula).
  const networkPromise = fetch(isNavigation ? req : new Request(req, { cache: 'no-cache' }));
  let cacheWrite = Promise.resolve();
  const networkUpdate = networkPromise.then((res) => {
    if (res && res.ok) {
      const copy = res.clone();
      cacheWrite = caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
    }
    return res;
  });
  // Yanıt önbellekten verilse bile güncelleme bitene kadar SW ayakta kalsın.
  event.waitUntil(networkUpdate.then(() => cacheWrite).catch(() => {}));

  event.respondWith((async () => {
    const cached = await caches.match(req, { ignoreSearch: isNavigation });
    if (cached) return cached;
    try {
      return await networkUpdate;
    } catch (error) {
      // Çevrim dışı ve önbellekte yok: sayfa istekleri için uygulama kabuğu.
      if (isNavigation) {
        const shell = (await caches.match(BASE_PATH + 'index.html')) || (await caches.match(BASE_PATH));
        if (shell) return shell;
      }
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
});
