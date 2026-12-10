/* Self-hosted offline Service Worker for Vlad's GTA VI Field Guide & Map */
const CACHE = 'leonida-guide-8c9d104c6200';
const PRECACHE_CORE = ["/", "/apple-touch-icon.png", "/assets/guide/07bbf9a3c83b5d3afcb8.css", "/assets/guide/0bd182860e27b3724fd7.js", "/assets/guide/0dff6753b99e05f6b5af.js", "/assets/guide/16d8dfc9c5c2f74c3938.css", "/assets/guide/282f8b590c5ed48c256d.js", "/assets/guide/3612f22088c78087ab68.css", "/assets/guide/3ddc1fd7a8fd60b5e9d2.js", "/assets/guide/5e9a33f0065a0f4c9fd9.css", "/assets/guide/612d5ada31d19b77bd8d.css", "/assets/guide/695167cd9883ea99bf8c.js", "/assets/guide/76853155db2b789941ee.css", "/assets/guide/80a08e8e43c038a35720.css", "/assets/guide/9cb55e009d3d441e35de.css", "/assets/guide/a441fb8eb32fd01f5545.css", "/assets/guide/a5ff08e6c702293a3425.css", "/assets/guide/a80e97b409d338bbb321.css", "/assets/guide/a9f2e1c38f2503d4864d.js", "/assets/guide/c51952c2be5d8e9abd0f.css", "/assets/guide/c8737c20aaa1a1752e20.css", "/assets/guide/cebc89cc79040fc8ad9f.js", "/assets/guide/cf5bb37b02877ac1e5fd.js", "/assets/guide/d6c84a2a5cd345a0e17c.css", "/assets/guide/db161ffb25fe34589c2d.css", "/assets/guide/e4da6167fb18ee2ef961.css", "/assets/guide/e750aad4df321339bbbb.css", "/assets/guide/e8b152fe53281c6ed08c.css", "/assets/guide/e98032cdb9a39c27ed44.js", "/assets/guide/eaf383ce6c272f409460.css", "/assets/guide/f0768157c470a09800c5.css", "/manifest.webmanifest", "/map/", "/map/assets/buildings.geojson?v=585f9c2d0b", "/map/assets/camp-labels.geojson?v=585f9c2d0b", "/map/assets/camps.geojson?v=585f9c2d0b", "/map/assets/counties.geojson?v=585f9c2d0b", "/map/assets/data.json?v=585f9c2d0b", "/map/assets/land.geojson?v=585f9c2d0b", "/map/assets/rails.geojson?v=585f9c2d0b", "/map/assets/route-shields.geojson?v=585f9c2d0b", "/map/assets/routes.geojson?v=585f9c2d0b", "/map/assets/style.json?v=585f9c2d0b", "/map/assets/surfaces.geojson?v=585f9c2d0b", "/map/gtmap.css?v=c817d30935", "/map/gtmap.js?v=f5d7db66ad", "/map/tiles/detailed-v2-day/0/0/0.webp", "/map/tiles/detailed-v2-day/1/0/0.webp", "/map/tiles/detailed-v2-day/1/0/1.webp", "/map/tiles/detailed-v2-day/1/1/0.webp", "/map/tiles/detailed-v2-day/1/1/1.webp", "/map/tiles/detailed-v2-day/2/0/0.webp", "/map/tiles/detailed-v2-day/2/0/1.webp", "/map/tiles/detailed-v2-day/2/0/2.webp", "/map/tiles/detailed-v2-day/2/0/3.webp", "/map/tiles/detailed-v2-day/2/1/0.webp", "/map/tiles/detailed-v2-day/2/1/1.webp", "/map/tiles/detailed-v2-day/2/1/2.webp", "/map/tiles/detailed-v2-day/2/1/3.webp", "/map/tiles/detailed-v2-day/2/2/0.webp", "/map/tiles/detailed-v2-day/2/2/1.webp", "/map/tiles/detailed-v2-day/2/2/2.webp", "/map/tiles/detailed-v2-day/2/2/3.webp", "/map/tiles/detailed-v2-day/2/3/0.webp", "/map/tiles/detailed-v2-day/2/3/1.webp", "/map/tiles/detailed-v2-day/2/3/2.webp", "/map/tiles/detailed-v2-day/2/3/3.webp", "/map/tiles/detailed-v2-day/3/1/2.webp", "/map/tiles/detailed-v2-day/3/1/3.webp", "/map/tiles/detailed-v2-day/3/2/1.webp", "/map/tiles/detailed-v2-day/3/2/2.webp", "/map/tiles/detailed-v2-day/3/2/3.webp", "/map/tiles/detailed-v2-day/3/2/4.webp", "/map/tiles/detailed-v2-day/3/3/1.webp", "/map/tiles/detailed-v2-day/3/3/2.webp", "/map/tiles/detailed-v2-day/3/3/3.webp", "/map/tiles/detailed-v2-day/3/3/4.webp", "/map/tiles/detailed-v2-day/3/4/1.webp", "/map/tiles/detailed-v2-day/3/4/2.webp", "/map/tiles/detailed-v2-day/3/4/3.webp", "/map/tiles/detailed-v2-day/3/4/4.webp", "/map/tiles/detailed-v2-day/3/5/1.webp", "/map/tiles/detailed-v2-day/3/5/2.webp", "/map/tiles/detailed-v2-day/3/5/3.webp", "/map/tiles/detailed-v2-day/3/6/3.webp", "/map/tiles/detailed-v2-day/4/10/3.webp", "/map/tiles/detailed-v2-day/4/10/4.webp", "/map/tiles/detailed-v2-day/4/10/5.webp", "/map/tiles/detailed-v2-day/4/10/6.webp", "/map/tiles/detailed-v2-day/4/10/7.webp", "/map/tiles/detailed-v2-day/4/11/3.webp", "/map/tiles/detailed-v2-day/4/11/4.webp", "/map/tiles/detailed-v2-day/4/11/5.webp", "/map/tiles/detailed-v2-day/4/11/6.webp", "/map/tiles/detailed-v2-day/4/11/7.webp", "/map/tiles/detailed-v2-day/4/12/6.webp", "/map/tiles/detailed-v2-day/4/3/5.webp", "/map/tiles/detailed-v2-day/4/3/6.webp", "/map/tiles/detailed-v2-day/4/3/7.webp", "/map/tiles/detailed-v2-day/4/4/4.webp", "/map/tiles/detailed-v2-day/4/4/5.webp", "/map/tiles/detailed-v2-day/4/4/6.webp", "/map/tiles/detailed-v2-day/4/4/7.webp", "/map/tiles/detailed-v2-day/4/4/8.webp", "/map/tiles/detailed-v2-day/4/5/3.webp", "/map/tiles/detailed-v2-day/4/5/4.webp", "/map/tiles/detailed-v2-day/4/5/5.webp", "/map/tiles/detailed-v2-day/4/5/6.webp", "/map/tiles/detailed-v2-day/4/5/7.webp", "/map/tiles/detailed-v2-day/4/5/8.webp", "/map/tiles/detailed-v2-day/4/6/3.webp", "/map/tiles/detailed-v2-day/4/6/4.webp", "/map/tiles/detailed-v2-day/4/6/5.webp", "/map/tiles/detailed-v2-day/4/6/6.webp", "/map/tiles/detailed-v2-day/4/6/7.webp", "/map/tiles/detailed-v2-day/4/6/8.webp", "/map/tiles/detailed-v2-day/4/6/9.webp", "/map/tiles/detailed-v2-day/4/7/3.webp", "/map/tiles/detailed-v2-day/4/7/4.webp", "/map/tiles/detailed-v2-day/4/7/5.webp", "/map/tiles/detailed-v2-day/4/7/6.webp", "/map/tiles/detailed-v2-day/4/7/7.webp", "/map/tiles/detailed-v2-day/4/7/8.webp", "/map/tiles/detailed-v2-day/4/7/9.webp", "/map/tiles/detailed-v2-day/4/8/3.webp", "/map/tiles/detailed-v2-day/4/8/4.webp", "/map/tiles/detailed-v2-day/4/8/5.webp", "/map/tiles/detailed-v2-day/4/8/6.webp", "/map/tiles/detailed-v2-day/4/8/7.webp", "/map/tiles/detailed-v2-day/4/8/8.webp", "/map/tiles/detailed-v2-day/4/8/9.webp", "/map/tiles/detailed-v2-day/4/9/4.webp", "/map/tiles/detailed-v2-day/4/9/5.webp", "/map/tiles/detailed-v2-day/4/9/6.webp", "/map/tiles/detailed-v2-day/4/9/7.webp", "/map/tiles/detailed-v2-day/4/9/8.webp", "/map/tiles/detailed-v2-day/4/9/9.webp", "/map/tiles/detailed-v2/tiles-meta.json", "/map/vendor/glyphs/Noto Sans Medium/0-255.pbf", "/map/vendor/glyphs/Noto Sans Medium/256-511.pbf", "/map/vendor/glyphs/Noto Sans Medium/8192-8447.pbf", "/map/vendor/glyphs/Noto Sans Regular/0-255.pbf", "/map/vendor/glyphs/Noto Sans Regular/256-511.pbf", "/map/vendor/glyphs/Noto Sans Regular/512-767.pbf", "/map/vendor/glyphs/Noto Sans Regular/8192-8447.pbf", "/map/vendor/maplibre/maplibre-gl.css", "/map/vendor/maplibre/maplibre-gl.js", "/map/vendor/sprites/sprite.json", "/map/vendor/sprites/sprite.png", "/map/vendor/sprites/sprite@2x.json", "/map/vendor/sprites/sprite@2x.png", "/money-now/"];
const PRECACHE_OPTIONAL = ["/assets/vendor/glyphs/Noto Sans Medium/0-255.pbf", "/assets/vendor/glyphs/Noto Sans Medium/256-511.pbf", "/assets/vendor/glyphs/Noto Sans Medium/8192-8447.pbf", "/assets/vendor/glyphs/Noto Sans Regular/0-255.pbf", "/assets/vendor/glyphs/Noto Sans Regular/256-511.pbf", "/assets/vendor/glyphs/Noto Sans Regular/512-767.pbf", "/assets/vendor/glyphs/Noto Sans Regular/8192-8447.pbf", "/assets/vendor/maplibre/maplibre-gl-ab1e70d59ec40465.css", "/assets/vendor/maplibre/maplibre-gl-csp-2835432eb59578c2.js", "/assets/vendor/maplibre/maplibre-gl-csp-worker-58534d0ebbe8535c.js", "/assets/vendor/maplibre/style-a78cfc1fa2bdd7a9.json", "/assets/vendor/sprites/sprite-90026a66560c2604.json", "/assets/vendor/sprites/sprite-90026a66560c2604.png", "/assets/vendor/sprites/sprite-90026a66560c2604.sdf.json", "/assets/vendor/sprites/sprite-90026a66560c2604.sdf.png", "/assets/vendor/sprites/sprite-90026a66560c2604@2x.json", "/assets/vendor/sprites/sprite-90026a66560c2604@2x.png", "/assets/vendor/sprites/sprite-90026a66560c2604@2x.sdf.json", "/assets/vendor/sprites/sprite-90026a66560c2604@2x.sdf.png", "/map/assets/leonida.wasm?v=585f9c2d0b", "/map/assets/streets.geojson?v=585f9c2d0b", "/map/data/counties.geojson", "/map/data/labels.geojson", "/map/data/markers.json", "/map/tiles/detailed-v2-day/relief.webp", "/map/tiles/detailed-v2/0/0/0.webp", "/map/tiles/detailed-v2/1/0/0.webp", "/map/tiles/detailed-v2/1/0/1.webp", "/map/tiles/detailed-v2/1/1/0.webp", "/map/tiles/detailed-v2/1/1/1.webp", "/map/tiles/detailed-v2/2/0/0.webp", "/map/tiles/detailed-v2/2/0/1.webp", "/map/tiles/detailed-v2/2/0/2.webp", "/map/tiles/detailed-v2/2/0/3.webp", "/map/tiles/detailed-v2/2/1/0.webp", "/map/tiles/detailed-v2/2/1/1.webp", "/map/tiles/detailed-v2/2/1/2.webp", "/map/tiles/detailed-v2/2/1/3.webp", "/map/tiles/detailed-v2/2/2/0.webp", "/map/tiles/detailed-v2/2/2/1.webp", "/map/tiles/detailed-v2/2/2/2.webp", "/map/tiles/detailed-v2/2/2/3.webp", "/map/tiles/detailed-v2/2/3/0.webp", "/map/tiles/detailed-v2/2/3/1.webp", "/map/tiles/detailed-v2/2/3/2.webp", "/map/tiles/detailed-v2/2/3/3.webp", "/map/tiles/detailed-v2/3/1/2.webp", "/map/tiles/detailed-v2/3/1/3.webp", "/map/tiles/detailed-v2/3/2/1.webp", "/map/tiles/detailed-v2/3/2/2.webp", "/map/tiles/detailed-v2/3/2/3.webp", "/map/tiles/detailed-v2/3/2/4.webp", "/map/tiles/detailed-v2/3/3/1.webp", "/map/tiles/detailed-v2/3/3/2.webp", "/map/tiles/detailed-v2/3/3/3.webp", "/map/tiles/detailed-v2/3/3/4.webp", "/map/tiles/detailed-v2/3/4/1.webp", "/map/tiles/detailed-v2/3/4/2.webp", "/map/tiles/detailed-v2/3/4/3.webp", "/map/tiles/detailed-v2/3/4/4.webp", "/map/tiles/detailed-v2/3/5/1.webp", "/map/tiles/detailed-v2/3/5/2.webp", "/map/tiles/detailed-v2/3/5/3.webp", "/map/tiles/detailed-v2/3/6/3.webp", "/map/tiles/detailed-v2/4/10/3.webp", "/map/tiles/detailed-v2/4/10/4.webp", "/map/tiles/detailed-v2/4/10/5.webp", "/map/tiles/detailed-v2/4/10/6.webp", "/map/tiles/detailed-v2/4/10/7.webp", "/map/tiles/detailed-v2/4/11/3.webp", "/map/tiles/detailed-v2/4/11/4.webp", "/map/tiles/detailed-v2/4/11/5.webp", "/map/tiles/detailed-v2/4/11/6.webp", "/map/tiles/detailed-v2/4/11/7.webp", "/map/tiles/detailed-v2/4/12/6.webp", "/map/tiles/detailed-v2/4/3/5.webp", "/map/tiles/detailed-v2/4/3/6.webp", "/map/tiles/detailed-v2/4/3/7.webp", "/map/tiles/detailed-v2/4/4/4.webp", "/map/tiles/detailed-v2/4/4/5.webp", "/map/tiles/detailed-v2/4/4/6.webp", "/map/tiles/detailed-v2/4/4/7.webp", "/map/tiles/detailed-v2/4/4/8.webp", "/map/tiles/detailed-v2/4/5/3.webp", "/map/tiles/detailed-v2/4/5/4.webp", "/map/tiles/detailed-v2/4/5/5.webp", "/map/tiles/detailed-v2/4/5/6.webp", "/map/tiles/detailed-v2/4/5/7.webp", "/map/tiles/detailed-v2/4/5/8.webp", "/map/tiles/detailed-v2/4/6/3.webp", "/map/tiles/detailed-v2/4/6/4.webp", "/map/tiles/detailed-v2/4/6/5.webp", "/map/tiles/detailed-v2/4/6/6.webp", "/map/tiles/detailed-v2/4/6/7.webp", "/map/tiles/detailed-v2/4/6/8.webp", "/map/tiles/detailed-v2/4/6/9.webp", "/map/tiles/detailed-v2/4/7/3.webp", "/map/tiles/detailed-v2/4/7/4.webp", "/map/tiles/detailed-v2/4/7/5.webp", "/map/tiles/detailed-v2/4/7/6.webp", "/map/tiles/detailed-v2/4/7/7.webp", "/map/tiles/detailed-v2/4/7/8.webp", "/map/tiles/detailed-v2/4/7/9.webp", "/map/tiles/detailed-v2/4/8/3.webp", "/map/tiles/detailed-v2/4/8/4.webp", "/map/tiles/detailed-v2/4/8/5.webp", "/map/tiles/detailed-v2/4/8/6.webp", "/map/tiles/detailed-v2/4/8/7.webp", "/map/tiles/detailed-v2/4/8/8.webp", "/map/tiles/detailed-v2/4/8/9.webp", "/map/tiles/detailed-v2/4/9/4.webp", "/map/tiles/detailed-v2/4/9/5.webp", "/map/tiles/detailed-v2/4/9/6.webp", "/map/tiles/detailed-v2/4/9/7.webp", "/map/tiles/detailed-v2/4/9/8.webp", "/map/tiles/detailed-v2/4/9/9.webp", "/map/tiles/detailed-v2/relief.webp"];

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
