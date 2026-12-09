/* Self-hosted offline Service Worker for Vlad's GTA VI Field Guide & Map */
const CACHE = 'leonida-guide-a369abd17c3a';
const PRECACHE_CORE = ["/", "/assets/guide/0182eef0f3109c1bde43.css", "/assets/guide/0488331d8ab4396febab.css", "/assets/guide/067f9978efce221604d0.css", "/assets/guide/0bd182860e27b3724fd7.js", "/assets/guide/0c0748cec7bd53022675.js", "/assets/guide/0dff6753b99e05f6b5af.js", "/assets/guide/193bd50eb85c1f85a9f9.css", "/assets/guide/1962c80d7b81a2eb2b45.css", "/assets/guide/1d5b9f9033cfa1b6d0b6.css", "/assets/guide/37265bab16f287bc37f3.css", "/assets/guide/3ddc1fd7a8fd60b5e9d2.js", "/assets/guide/4cb8f86341d98285114e.css", "/assets/guide/4d70af850e89faffe40a.js", "/assets/guide/545bca2c99d89791abf6.css", "/assets/guide/54fd8ace6108b5b26b47.css", "/assets/guide/56f52951bab21be33af7.css", "/assets/guide/5c467d12398c1b1e355f.css", "/assets/guide/8fc5585ac11e6c622c59.css", "/assets/guide/a1c9e9f938da2127c96e.css", "/assets/guide/a29fe9b2db878d268345.js", "/assets/guide/a58d724cb762252fd6c4.css", "/assets/guide/aa3fbcdedf5975f3a00c.js", "/assets/guide/abb413a3684b085a89a7.css", "/assets/guide/ae8944d6691ffa20f7af.css", "/assets/guide/c89ade44edd33af3429f.css", "/assets/guide/ce6410abebb8ef51c7e4.css", "/assets/guide/cf5bb37b02877ac1e5fd.js", "/assets/guide/dc906152c7667962a609.css", "/assets/guide/e98032cdb9a39c27ed44.js", "/map/", "/map/assets/camp-labels.geojson", "/map/assets/camps.geojson", "/map/assets/counties.geojson", "/map/assets/data.json", "/map/assets/land.geojson", "/map/assets/rails.geojson", "/map/assets/route-shields.geojson", "/map/assets/routes.geojson", "/map/assets/style.json", "/map/gtmap.css", "/map/gtmap.js", "/map/tiles/detailed-v2/0/0/0.webp", "/map/tiles/detailed-v2/1/0/0.webp", "/map/tiles/detailed-v2/1/0/1.webp", "/map/tiles/detailed-v2/1/1/0.webp", "/map/tiles/detailed-v2/1/1/1.webp", "/map/tiles/detailed-v2/2/0/0.webp", "/map/tiles/detailed-v2/2/0/1.webp", "/map/tiles/detailed-v2/2/0/2.webp", "/map/tiles/detailed-v2/2/0/3.webp", "/map/tiles/detailed-v2/2/1/0.webp", "/map/tiles/detailed-v2/2/1/1.webp", "/map/tiles/detailed-v2/2/1/2.webp", "/map/tiles/detailed-v2/2/1/3.webp", "/map/tiles/detailed-v2/2/2/0.webp", "/map/tiles/detailed-v2/2/2/1.webp", "/map/tiles/detailed-v2/2/2/2.webp", "/map/tiles/detailed-v2/2/2/3.webp", "/map/tiles/detailed-v2/2/3/0.webp", "/map/tiles/detailed-v2/2/3/1.webp", "/map/tiles/detailed-v2/2/3/2.webp", "/map/tiles/detailed-v2/2/3/3.webp", "/map/tiles/detailed-v2/3/1/2.webp", "/map/tiles/detailed-v2/3/1/3.webp", "/map/tiles/detailed-v2/3/2/1.webp", "/map/tiles/detailed-v2/3/2/2.webp", "/map/tiles/detailed-v2/3/2/3.webp", "/map/tiles/detailed-v2/3/2/4.webp", "/map/tiles/detailed-v2/3/3/1.webp", "/map/tiles/detailed-v2/3/3/2.webp", "/map/tiles/detailed-v2/3/3/3.webp", "/map/tiles/detailed-v2/3/3/4.webp", "/map/tiles/detailed-v2/3/4/1.webp", "/map/tiles/detailed-v2/3/4/2.webp", "/map/tiles/detailed-v2/3/4/3.webp", "/map/tiles/detailed-v2/3/4/4.webp", "/map/tiles/detailed-v2/3/5/1.webp", "/map/tiles/detailed-v2/3/5/2.webp", "/map/tiles/detailed-v2/3/5/3.webp", "/map/tiles/detailed-v2/3/6/3.webp", "/map/tiles/detailed-v2/4/10/3.webp", "/map/tiles/detailed-v2/4/10/4.webp", "/map/tiles/detailed-v2/4/10/5.webp", "/map/tiles/detailed-v2/4/10/6.webp", "/map/tiles/detailed-v2/4/10/7.webp", "/map/tiles/detailed-v2/4/11/3.webp", "/map/tiles/detailed-v2/4/11/4.webp", "/map/tiles/detailed-v2/4/11/5.webp", "/map/tiles/detailed-v2/4/11/6.webp", "/map/tiles/detailed-v2/4/11/7.webp", "/map/tiles/detailed-v2/4/12/6.webp", "/map/tiles/detailed-v2/4/3/5.webp", "/map/tiles/detailed-v2/4/3/6.webp", "/map/tiles/detailed-v2/4/3/7.webp", "/map/tiles/detailed-v2/4/4/4.webp", "/map/tiles/detailed-v2/4/4/5.webp", "/map/tiles/detailed-v2/4/4/6.webp", "/map/tiles/detailed-v2/4/4/7.webp", "/map/tiles/detailed-v2/4/4/8.webp", "/map/tiles/detailed-v2/4/5/3.webp", "/map/tiles/detailed-v2/4/5/4.webp", "/map/tiles/detailed-v2/4/5/5.webp", "/map/tiles/detailed-v2/4/5/6.webp", "/map/tiles/detailed-v2/4/5/7.webp", "/map/tiles/detailed-v2/4/5/8.webp", "/map/tiles/detailed-v2/4/6/3.webp", "/map/tiles/detailed-v2/4/6/4.webp", "/map/tiles/detailed-v2/4/6/5.webp", "/map/tiles/detailed-v2/4/6/6.webp", "/map/tiles/detailed-v2/4/6/7.webp", "/map/tiles/detailed-v2/4/6/8.webp", "/map/tiles/detailed-v2/4/6/9.webp", "/map/tiles/detailed-v2/4/7/3.webp", "/map/tiles/detailed-v2/4/7/4.webp", "/map/tiles/detailed-v2/4/7/5.webp", "/map/tiles/detailed-v2/4/7/6.webp", "/map/tiles/detailed-v2/4/7/7.webp", "/map/tiles/detailed-v2/4/7/8.webp", "/map/tiles/detailed-v2/4/7/9.webp", "/map/tiles/detailed-v2/4/8/3.webp", "/map/tiles/detailed-v2/4/8/4.webp", "/map/tiles/detailed-v2/4/8/5.webp", "/map/tiles/detailed-v2/4/8/6.webp", "/map/tiles/detailed-v2/4/8/7.webp", "/map/tiles/detailed-v2/4/8/8.webp", "/map/tiles/detailed-v2/4/8/9.webp", "/map/tiles/detailed-v2/4/9/4.webp", "/map/tiles/detailed-v2/4/9/5.webp", "/map/tiles/detailed-v2/4/9/6.webp", "/map/tiles/detailed-v2/4/9/7.webp", "/map/tiles/detailed-v2/4/9/8.webp", "/map/tiles/detailed-v2/4/9/9.webp", "/map/tiles/detailed-v2/tiles-meta.json", "/map/vendor/glyphs/Noto Sans Medium/0-255.pbf", "/map/vendor/glyphs/Noto Sans Medium/256-511.pbf", "/map/vendor/glyphs/Noto Sans Medium/8192-8447.pbf", "/map/vendor/glyphs/Noto Sans Regular/0-255.pbf", "/map/vendor/glyphs/Noto Sans Regular/256-511.pbf", "/map/vendor/glyphs/Noto Sans Regular/512-767.pbf", "/map/vendor/glyphs/Noto Sans Regular/8192-8447.pbf", "/map/vendor/maplibre/maplibre-gl.css", "/map/vendor/maplibre/maplibre-gl.js", "/money-now/"];
const PRECACHE_OPTIONAL = ["/assets/vendor/glyphs/Noto Sans Medium/0-255.pbf", "/assets/vendor/glyphs/Noto Sans Medium/256-511.pbf", "/assets/vendor/glyphs/Noto Sans Medium/8192-8447.pbf", "/assets/vendor/glyphs/Noto Sans Regular/0-255.pbf", "/assets/vendor/glyphs/Noto Sans Regular/256-511.pbf", "/assets/vendor/glyphs/Noto Sans Regular/512-767.pbf", "/assets/vendor/glyphs/Noto Sans Regular/8192-8447.pbf", "/assets/vendor/maplibre/maplibre-gl-ab1e70d59ec40465.css", "/assets/vendor/maplibre/maplibre-gl-csp-2835432eb59578c2.js", "/assets/vendor/maplibre/maplibre-gl-csp-worker-58534d0ebbe8535c.js", "/assets/vendor/maplibre/style-a78cfc1fa2bdd7a9.json", "/assets/vendor/sprites/sprite-90026a66560c2604.json", "/assets/vendor/sprites/sprite-90026a66560c2604.png", "/assets/vendor/sprites/sprite-90026a66560c2604.sdf.json", "/assets/vendor/sprites/sprite-90026a66560c2604.sdf.png", "/assets/vendor/sprites/sprite-90026a66560c2604@2x.json", "/assets/vendor/sprites/sprite-90026a66560c2604@2x.png", "/assets/vendor/sprites/sprite-90026a66560c2604@2x.sdf.json", "/assets/vendor/sprites/sprite-90026a66560c2604@2x.sdf.png", "/map/data/counties.geojson", "/map/data/labels.geojson", "/map/data/markers.json", "/map/tiles/detailed-v2/relief.webp", "/map/vendor/sprites/sprite.json", "/map/vendor/sprites/sprite.png", "/map/vendor/sprites/sprite@2x.json", "/map/vendor/sprites/sprite@2x.png"];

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
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        if (res.ok && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then(cache => cache.put(req, copy)).catch(() => {});
        }
        return res;
      }))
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
