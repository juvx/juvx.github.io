/* Self-hosted offline Service Worker for Vlad's GTA VI Field Guide & Map */
const CACHE = 'leonida-guide-77104be8be60';
const PRECACHE_CORE = ["/", "/assets/guide/0182eef0f3109c1bde43.css", "/assets/guide/0488331d8ab4396febab.css", "/assets/guide/067f9978efce221604d0.css", "/assets/guide/0bd182860e27b3724fd7.js", "/assets/guide/0dff6753b99e05f6b5af.js", "/assets/guide/193bd50eb85c1f85a9f9.css", "/assets/guide/1962c80d7b81a2eb2b45.css", "/assets/guide/1d5b9f9033cfa1b6d0b6.css", "/assets/guide/37265bab16f287bc37f3.css", "/assets/guide/3ddc1fd7a8fd60b5e9d2.js", "/assets/guide/4cb8f86341d98285114e.css", "/assets/guide/4d0086d61ba9a3592bc0.js", "/assets/guide/545bca2c99d89791abf6.css", "/assets/guide/56f52951bab21be33af7.css", "/assets/guide/5c467d12398c1b1e355f.css", "/assets/guide/6c3209326efd70cbd1b0.css", "/assets/guide/8873c468cd01f571b6ac.js", "/assets/guide/8fc5585ac11e6c622c59.css", "/assets/guide/a1c9e9f938da2127c96e.css", "/assets/guide/a29fe9b2db878d268345.js", "/assets/guide/a58d724cb762252fd6c4.css", "/assets/guide/aa3fbcdedf5975f3a00c.js", "/assets/guide/abb413a3684b085a89a7.css", "/assets/guide/ae8944d6691ffa20f7af.css", "/assets/guide/c89ade44edd33af3429f.css", "/assets/guide/ce6410abebb8ef51c7e4.css", "/assets/guide/cf5bb37b02877ac1e5fd.js", "/assets/guide/dc906152c7667962a609.css", "/assets/guide/e98032cdb9a39c27ed44.js", "/assets/vendor/glyphs/Noto Sans Medium/0-255.pbf", "/assets/vendor/glyphs/Noto Sans Medium/256-511.pbf", "/assets/vendor/glyphs/Noto Sans Medium/8192-8447.pbf", "/assets/vendor/glyphs/Noto Sans Regular/0-255.pbf", "/assets/vendor/glyphs/Noto Sans Regular/256-511.pbf", "/assets/vendor/glyphs/Noto Sans Regular/512-767.pbf", "/assets/vendor/glyphs/Noto Sans Regular/8192-8447.pbf", "/assets/vendor/maplibre/maplibre-gl-ab1e70d59ec40465.css", "/assets/vendor/maplibre/maplibre-gl-csp-2835432eb59578c2.js", "/assets/vendor/maplibre/maplibre-gl-csp-worker-58534d0ebbe8535c.js", "/assets/vendor/maplibre/style-a78cfc1fa2bdd7a9.json", "/assets/vendor/sprites/sprite-90026a66560c2604.json", "/assets/vendor/sprites/sprite-90026a66560c2604.png", "/assets/vendor/sprites/sprite-90026a66560c2604.sdf.json", "/assets/vendor/sprites/sprite-90026a66560c2604.sdf.png", "/assets/vendor/sprites/sprite-90026a66560c2604@2x.json", "/assets/vendor/sprites/sprite-90026a66560c2604@2x.png", "/assets/vendor/sprites/sprite-90026a66560c2604@2x.sdf.json", "/assets/vendor/sprites/sprite-90026a66560c2604@2x.sdf.png", "/map/", "/map/data/counties.geojson", "/map/data/labels.geojson", "/map/data/markers.json", "/map/tiles/detailed-v2/0/0/0.webp", "/map/tiles/detailed-v2/tiles-meta.json", "/money-now/"];
const PRECACHE_OPTIONAL = ["/map/data/building-labels-b1c8eacf1b06f06c.json", "/map/data/buildings-79b8425c467e11d0.json", "/map/data/camps-f1fd2b8c0e59c84d.json", "/map/data/categories.json", "/map/data/heat.json", "/map/data/interiors-afe754e73806e381.json", "/map/data/pins.json", "/map/data/subtypes.json", "/map/data/surfaces-0503cf6028f41a9d.json", "/map/tiles/detailed-v2/relief.webp"];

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
    url.pathname.startsWith('/map/data/') ||
    url.pathname.startsWith('/map/tiles/') ||
    url.pathname.startsWith('/map-v2/vendor/') ||
    url.pathname.startsWith('/map-v2/assets/')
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
        .then(hit => hit || caches.match(url.pathname.startsWith('/map-v2') ? '/map-v2/' : (url.pathname.startsWith('/map') ? '/map/' : '/')))
        .then(withoutRedirect))
    );
  }
});
