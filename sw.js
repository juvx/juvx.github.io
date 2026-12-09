/* Self-hosted offline Service Worker for Vlad's GTA VI Field Guide & Map */
const CACHE = 'leonida-guide-18e0007e2dd2';
const PRECACHE_CORE = ["/", "/apple-touch-icon.png", "/assets/guide/0bd182860e27b3724fd7.js", "/assets/guide/0dff6753b99e05f6b5af.js", "/assets/guide/13e39b79bd82ee7b6f45.css", "/assets/guide/1e26f7b87afe8ba7716c.css", "/assets/guide/280d72c9a59a755b45b9.css", "/assets/guide/3612f22088c78087ab68.css", "/assets/guide/36189808c8819df368f6.css", "/assets/guide/377f85e75d6b61f8e51b.css", "/assets/guide/3ddc1fd7a8fd60b5e9d2.js", "/assets/guide/65361842fdff202c7fcb.css", "/assets/guide/6ad5467f974f6931b920.css", "/assets/guide/76853155db2b789941ee.css", "/assets/guide/7fa58376619861c208c6.css", "/assets/guide/922be1565499129e368a.css", "/assets/guide/94b6a3c85ceacfc50675.css", "/assets/guide/a2429bfebb98d447a6b3.css", "/assets/guide/a29fe9b2db878d268345.js", "/assets/guide/a5ff08e6c702293a3425.css", "/assets/guide/a80e97b409d338bbb321.css", "/assets/guide/a9f2e1c38f2503d4864d.js", "/assets/guide/aa3fbcdedf5975f3a00c.js", "/assets/guide/acabea9da37df1170cdc.css", "/assets/guide/c51952c2be5d8e9abd0f.css", "/assets/guide/cf5bb37b02877ac1e5fd.js", "/assets/guide/e4da6167fb18ee2ef961.css", "/assets/guide/e8b152fe53281c6ed08c.css", "/assets/guide/e98032cdb9a39c27ed44.js", "/assets/guide/ed73f92d11f5c5afe2cc.js", "/assets/guide/ee2ccf5025323e6699b2.css", "/manifest.webmanifest", "/map/", "/map/assets/buildings.geojson?v=55dc88f297", "/map/assets/camp-labels.geojson?v=55dc88f297", "/map/assets/camps.geojson?v=55dc88f297", "/map/assets/counties.geojson?v=55dc88f297", "/map/assets/data.json?v=55dc88f297", "/map/assets/land.geojson?v=55dc88f297", "/map/assets/rails.geojson?v=55dc88f297", "/map/assets/route-shields.geojson?v=55dc88f297", "/map/assets/routes.geojson?v=55dc88f297", "/map/assets/style.json?v=55dc88f297", "/map/assets/surfaces.geojson?v=55dc88f297", "/map/gtmap.css?v=8d28c7324d", "/map/gtmap.js?v=60651f9397", "/map/tiles/detailed-v2-day/0/0/0.webp", "/map/tiles/detailed-v2-day/1/0/0.webp", "/map/tiles/detailed-v2-day/1/0/1.webp", "/map/tiles/detailed-v2-day/1/1/0.webp", "/map/tiles/detailed-v2-day/1/1/1.webp", "/map/tiles/detailed-v2-day/2/0/0.webp", "/map/tiles/detailed-v2-day/2/0/1.webp", "/map/tiles/detailed-v2-day/2/0/2.webp", "/map/tiles/detailed-v2-day/2/0/3.webp", "/map/tiles/detailed-v2-day/2/1/0.webp", "/map/tiles/detailed-v2-day/2/1/1.webp", "/map/tiles/detailed-v2-day/2/1/2.webp", "/map/tiles/detailed-v2-day/2/1/3.webp", "/map/tiles/detailed-v2-day/2/2/0.webp", "/map/tiles/detailed-v2-day/2/2/1.webp", "/map/tiles/detailed-v2-day/2/2/2.webp", "/map/tiles/detailed-v2-day/2/2/3.webp", "/map/tiles/detailed-v2-day/2/3/0.webp", "/map/tiles/detailed-v2-day/2/3/1.webp", "/map/tiles/detailed-v2-day/2/3/2.webp", "/map/tiles/detailed-v2-day/2/3/3.webp", "/map/tiles/detailed-v2-day/3/1/2.webp", "/map/tiles/detailed-v2-day/3/1/3.webp", "/map/tiles/detailed-v2-day/3/2/1.webp", "/map/tiles/detailed-v2-day/3/2/2.webp", "/map/tiles/detailed-v2-day/3/2/3.webp", "/map/tiles/detailed-v2-day/3/2/4.webp", "/map/tiles/detailed-v2-day/3/3/1.webp", "/map/tiles/detailed-v2-day/3/3/2.webp", "/map/tiles/detailed-v2-day/3/3/3.webp", "/map/tiles/detailed-v2-day/3/3/4.webp", "/map/tiles/detailed-v2-day/3/4/1.webp", "/map/tiles/detailed-v2-day/3/4/2.webp", "/map/tiles/detailed-v2-day/3/4/3.webp", "/map/tiles/detailed-v2-day/3/4/4.webp", "/map/tiles/detailed-v2-day/3/5/1.webp", "/map/tiles/detailed-v2-day/3/5/2.webp", "/map/tiles/detailed-v2-day/3/5/3.webp", "/map/tiles/detailed-v2-day/3/6/3.webp", "/map/tiles/detailed-v2-day/4/10/3.webp", "/map/tiles/detailed-v2-day/4/10/4.webp", "/map/tiles/detailed-v2-day/4/10/5.webp", "/map/tiles/detailed-v2-day/4/10/6.webp", "/map/tiles/detailed-v2-day/4/10/7.webp", "/map/tiles/detailed-v2-day/4/11/3.webp", "/map/tiles/detailed-v2-day/4/11/4.webp", "/map/tiles/detailed-v2-day/4/11/5.webp", "/map/tiles/detailed-v2-day/4/11/6.webp", "/map/tiles/detailed-v2-day/4/11/7.webp", "/map/tiles/detailed-v2-day/4/12/6.webp", "/map/tiles/detailed-v2-day/4/3/5.webp", "/map/tiles/detailed-v2-day/4/3/6.webp", "/map/tiles/detailed-v2-day/4/3/7.webp", "/map/tiles/detailed-v2-day/4/4/4.webp", "/map/tiles/detailed-v2-day/4/4/5.webp", "/map/tiles/detailed-v2-day/4/4/6.webp", "/map/tiles/detailed-v2-day/4/4/7.webp", "/map/tiles/detailed-v2-day/4/4/8.webp", "/map/tiles/detailed-v2-day/4/5/3.webp", "/map/tiles/detailed-v2-day/4/5/4.webp", "/map/tiles/detailed-v2-day/4/5/5.webp", "/map/tiles/detailed-v2-day/4/5/6.webp", "/map/tiles/detailed-v2-day/4/5/7.webp", "/map/tiles/detailed-v2-day/4/5/8.webp", "/map/tiles/detailed-v2-day/4/6/3.webp", "/map/tiles/detailed-v2-day/4/6/4.webp", "/map/tiles/detailed-v2-day/4/6/5.webp", "/map/tiles/detailed-v2-day/4/6/6.webp", "/map/tiles/detailed-v2-day/4/6/7.webp", "/map/tiles/detailed-v2-day/4/6/8.webp", "/map/tiles/detailed-v2-day/4/6/9.webp", "/map/tiles/detailed-v2-day/4/7/3.webp", "/map/tiles/detailed-v2-day/4/7/4.webp", "/map/tiles/detailed-v2-day/4/7/5.webp", "/map/tiles/detailed-v2-day/4/7/6.webp", "/map/tiles/detailed-v2-day/4/7/7.webp", "/map/tiles/detailed-v2-day/4/7/8.webp", "/map/tiles/detailed-v2-day/4/7/9.webp", "/map/tiles/detailed-v2-day/4/8/3.webp", "/map/tiles/detailed-v2-day/4/8/4.webp", "/map/tiles/detailed-v2-day/4/8/5.webp", "/map/tiles/detailed-v2-day/4/8/6.webp", "/map/tiles/detailed-v2-day/4/8/7.webp", "/map/tiles/detailed-v2-day/4/8/8.webp", "/map/tiles/detailed-v2-day/4/8/9.webp", "/map/tiles/detailed-v2-day/4/9/4.webp", "/map/tiles/detailed-v2-day/4/9/5.webp", "/map/tiles/detailed-v2-day/4/9/6.webp", "/map/tiles/detailed-v2-day/4/9/7.webp", "/map/tiles/detailed-v2-day/4/9/8.webp", "/map/tiles/detailed-v2-day/4/9/9.webp", "/map/tiles/detailed-v2/tiles-meta.json", "/map/vendor/glyphs/Noto Sans Medium/0-255.pbf", "/map/vendor/glyphs/Noto Sans Medium/256-511.pbf", "/map/vendor/glyphs/Noto Sans Medium/8192-8447.pbf", "/map/vendor/glyphs/Noto Sans Regular/0-255.pbf", "/map/vendor/glyphs/Noto Sans Regular/256-511.pbf", "/map/vendor/glyphs/Noto Sans Regular/512-767.pbf", "/map/vendor/glyphs/Noto Sans Regular/8192-8447.pbf", "/map/vendor/maplibre/maplibre-gl.css", "/map/vendor/maplibre/maplibre-gl.js", "/map/vendor/sprites/sprite.json", "/map/vendor/sprites/sprite.png", "/map/vendor/sprites/sprite@2x.json", "/map/vendor/sprites/sprite@2x.png", "/money-now/"];
const PRECACHE_OPTIONAL = ["/assets/vendor/glyphs/Noto Sans Medium/0-255.pbf", "/assets/vendor/glyphs/Noto Sans Medium/256-511.pbf", "/assets/vendor/glyphs/Noto Sans Medium/8192-8447.pbf", "/assets/vendor/glyphs/Noto Sans Regular/0-255.pbf", "/assets/vendor/glyphs/Noto Sans Regular/256-511.pbf", "/assets/vendor/glyphs/Noto Sans Regular/512-767.pbf", "/assets/vendor/glyphs/Noto Sans Regular/8192-8447.pbf", "/assets/vendor/maplibre/maplibre-gl-ab1e70d59ec40465.css", "/assets/vendor/maplibre/maplibre-gl-csp-2835432eb59578c2.js", "/assets/vendor/maplibre/maplibre-gl-csp-worker-58534d0ebbe8535c.js", "/assets/vendor/maplibre/style-a78cfc1fa2bdd7a9.json", "/assets/vendor/sprites/sprite-90026a66560c2604.json", "/assets/vendor/sprites/sprite-90026a66560c2604.png", "/assets/vendor/sprites/sprite-90026a66560c2604.sdf.json", "/assets/vendor/sprites/sprite-90026a66560c2604.sdf.png", "/assets/vendor/sprites/sprite-90026a66560c2604@2x.json", "/assets/vendor/sprites/sprite-90026a66560c2604@2x.png", "/assets/vendor/sprites/sprite-90026a66560c2604@2x.sdf.json", "/assets/vendor/sprites/sprite-90026a66560c2604@2x.sdf.png", "/map/assets/streets.geojson?v=55dc88f297", "/map/data/counties.geojson", "/map/data/labels.geojson", "/map/data/markers.json", "/map/tiles/detailed-v2-day/relief.webp", "/map/tiles/detailed-v2/0/0/0.webp", "/map/tiles/detailed-v2/1/0/0.webp", "/map/tiles/detailed-v2/1/0/1.webp", "/map/tiles/detailed-v2/1/1/0.webp", "/map/tiles/detailed-v2/1/1/1.webp", "/map/tiles/detailed-v2/2/0/0.webp", "/map/tiles/detailed-v2/2/0/1.webp", "/map/tiles/detailed-v2/2/0/2.webp", "/map/tiles/detailed-v2/2/0/3.webp", "/map/tiles/detailed-v2/2/1/0.webp", "/map/tiles/detailed-v2/2/1/1.webp", "/map/tiles/detailed-v2/2/1/2.webp", "/map/tiles/detailed-v2/2/1/3.webp", "/map/tiles/detailed-v2/2/2/0.webp", "/map/tiles/detailed-v2/2/2/1.webp", "/map/tiles/detailed-v2/2/2/2.webp", "/map/tiles/detailed-v2/2/2/3.webp", "/map/tiles/detailed-v2/2/3/0.webp", "/map/tiles/detailed-v2/2/3/1.webp", "/map/tiles/detailed-v2/2/3/2.webp", "/map/tiles/detailed-v2/2/3/3.webp", "/map/tiles/detailed-v2/3/1/2.webp", "/map/tiles/detailed-v2/3/1/3.webp", "/map/tiles/detailed-v2/3/2/1.webp", "/map/tiles/detailed-v2/3/2/2.webp", "/map/tiles/detailed-v2/3/2/3.webp", "/map/tiles/detailed-v2/3/2/4.webp", "/map/tiles/detailed-v2/3/3/1.webp", "/map/tiles/detailed-v2/3/3/2.webp", "/map/tiles/detailed-v2/3/3/3.webp", "/map/tiles/detailed-v2/3/3/4.webp", "/map/tiles/detailed-v2/3/4/1.webp", "/map/tiles/detailed-v2/3/4/2.webp", "/map/tiles/detailed-v2/3/4/3.webp", "/map/tiles/detailed-v2/3/4/4.webp", "/map/tiles/detailed-v2/3/5/1.webp", "/map/tiles/detailed-v2/3/5/2.webp", "/map/tiles/detailed-v2/3/5/3.webp", "/map/tiles/detailed-v2/3/6/3.webp", "/map/tiles/detailed-v2/4/10/3.webp", "/map/tiles/detailed-v2/4/10/4.webp", "/map/tiles/detailed-v2/4/10/5.webp", "/map/tiles/detailed-v2/4/10/6.webp", "/map/tiles/detailed-v2/4/10/7.webp", "/map/tiles/detailed-v2/4/11/3.webp", "/map/tiles/detailed-v2/4/11/4.webp", "/map/tiles/detailed-v2/4/11/5.webp", "/map/tiles/detailed-v2/4/11/6.webp", "/map/tiles/detailed-v2/4/11/7.webp", "/map/tiles/detailed-v2/4/12/6.webp", "/map/tiles/detailed-v2/4/3/5.webp", "/map/tiles/detailed-v2/4/3/6.webp", "/map/tiles/detailed-v2/4/3/7.webp", "/map/tiles/detailed-v2/4/4/4.webp", "/map/tiles/detailed-v2/4/4/5.webp", "/map/tiles/detailed-v2/4/4/6.webp", "/map/tiles/detailed-v2/4/4/7.webp", "/map/tiles/detailed-v2/4/4/8.webp", "/map/tiles/detailed-v2/4/5/3.webp", "/map/tiles/detailed-v2/4/5/4.webp", "/map/tiles/detailed-v2/4/5/5.webp", "/map/tiles/detailed-v2/4/5/6.webp", "/map/tiles/detailed-v2/4/5/7.webp", "/map/tiles/detailed-v2/4/5/8.webp", "/map/tiles/detailed-v2/4/6/3.webp", "/map/tiles/detailed-v2/4/6/4.webp", "/map/tiles/detailed-v2/4/6/5.webp", "/map/tiles/detailed-v2/4/6/6.webp", "/map/tiles/detailed-v2/4/6/7.webp", "/map/tiles/detailed-v2/4/6/8.webp", "/map/tiles/detailed-v2/4/6/9.webp", "/map/tiles/detailed-v2/4/7/3.webp", "/map/tiles/detailed-v2/4/7/4.webp", "/map/tiles/detailed-v2/4/7/5.webp", "/map/tiles/detailed-v2/4/7/6.webp", "/map/tiles/detailed-v2/4/7/7.webp", "/map/tiles/detailed-v2/4/7/8.webp", "/map/tiles/detailed-v2/4/7/9.webp", "/map/tiles/detailed-v2/4/8/3.webp", "/map/tiles/detailed-v2/4/8/4.webp", "/map/tiles/detailed-v2/4/8/5.webp", "/map/tiles/detailed-v2/4/8/6.webp", "/map/tiles/detailed-v2/4/8/7.webp", "/map/tiles/detailed-v2/4/8/8.webp", "/map/tiles/detailed-v2/4/8/9.webp", "/map/tiles/detailed-v2/4/9/4.webp", "/map/tiles/detailed-v2/4/9/5.webp", "/map/tiles/detailed-v2/4/9/6.webp", "/map/tiles/detailed-v2/4/9/7.webp", "/map/tiles/detailed-v2/4/9/8.webp", "/map/tiles/detailed-v2/4/9/9.webp", "/map/tiles/detailed-v2/relief.webp"];

// Safari rejects navigation responses flagged as redirected ("Response served by service worker has redirections").
async function withoutRedirect(res) {
  if (!res || !res.redirected) return res;
  const body = await res.blob();
  return new Response(body, {status: res.status, statusText: res.statusText, headers: res.headers});
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Core shell/engine/catalog must succeed so a broken install never deletes the previous working cache.
    await cache.addAll(PRECACHE_CORE);
    await Promise.all(PRECACHE_OPTIONAL.map(url => cache.add(url).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys
        .filter(k => (k.startsWith('leonida-guide-') && k !== CACHE) || k.startsWith('leonida-pmtiles-'))
        .map(k => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.headers.has('range')) return;
  if (
    url.pathname === '/manifest.webmanifest' ||
    url.pathname === '/apple-touch-icon.png' ||
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/images/') ||
    url.pathname.startsWith('/data/') ||
    url.pathname === '/map/gtmap.js' ||
    url.pathname === '/map/gtmap.css' ||
    url.pathname.startsWith('/map/data/') ||
    url.pathname.startsWith('/map/tiles/') ||
    url.pathname.startsWith('/map/vendor/') ||
    url.pathname.startsWith('/map/assets/')
  ) {
    event.respondWith(
      caches.open(CACHE).then(cache => cache.match(req).then(hit => hit || fetch(req).then(res => {
        if (res.ok && res.status === 200) {
          cache.put(req, res.clone()).catch(() => {});
        }
        return res;
      })))
    );
    return;
  }
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(res => {
        if (res.ok && res.status === 200 && !res.redirected) {
          const copy = res.clone();
          caches.open(CACHE).then(cache => cache.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(req)
        .then(hit => hit || caches.match(url.pathname.startsWith('/map') ? '/map/' : '/'))
        .then(withoutRedirect))
    );
  }
});
