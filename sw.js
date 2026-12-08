/* Self-hosted offline Service Worker for Vlad's GTA VI Field Guide & Map */
const CACHE = 'leonida-guide-84ad1709e195';
const PMTILES_CACHE = 'leonida-pmtiles-v1';
const PMTILES_URLS = ["/assets/map/day-5b14c2fb157f7e89.pmtiles", "/assets/map/night-56a150ffb3a2205c.pmtiles"];
const PRECACHE_CORE = ["/", "/assets/guide/0182eef0f3109c1bde43.css", "/assets/guide/03d6551ee7d3262eeca6.js", "/assets/guide/0488331d8ab4396febab.css", "/assets/guide/067f9978efce221604d0.css", "/assets/guide/0dff6753b99e05f6b5af.js", "/assets/guide/193bd50eb85c1f85a9f9.css", "/assets/guide/1962c80d7b81a2eb2b45.css", "/assets/guide/1d5b9f9033cfa1b6d0b6.css", "/assets/guide/2369f2f7eb7c0fedb66f.js", "/assets/guide/37265bab16f287bc37f3.css", "/assets/guide/3ddc1fd7a8fd60b5e9d2.js", "/assets/guide/4cb8f86341d98285114e.css", "/assets/guide/545bca2c99d89791abf6.css", "/assets/guide/56f52951bab21be33af7.css", "/assets/guide/5c467d12398c1b1e355f.css", "/assets/guide/5d813931b6a32f5f691f.css", "/assets/guide/877483403deabcde1bb3.css", "/assets/guide/8fc5585ac11e6c622c59.css", "/assets/guide/a1c9e9f938da2127c96e.css", "/assets/guide/a29fe9b2db878d268345.js", "/assets/guide/a58d724cb762252fd6c4.css", "/assets/guide/aa3fbcdedf5975f3a00c.js", "/assets/guide/abb413a3684b085a89a7.css", "/assets/guide/ae8944d6691ffa20f7af.css", "/assets/guide/ce6410abebb8ef51c7e4.css", "/assets/guide/dc906152c7667962a609.css", "/assets/map/glyphs/Noto Sans Medium/0-255.pbf", "/assets/map/glyphs/Noto Sans Medium/256-511.pbf", "/assets/map/glyphs/Noto Sans Medium/8192-8447.pbf", "/assets/map/glyphs/Noto Sans Regular/0-255.pbf", "/assets/map/glyphs/Noto Sans Regular/256-511.pbf", "/assets/map/glyphs/Noto Sans Regular/8192-8447.pbf", "/assets/map/maplibre-gl-ab1e70d59ec40465.css", "/assets/map/maplibre-gl-csp-2835432eb59578c2.js", "/assets/map/maplibre-gl-csp-worker-58534d0ebbe8535c.js", "/assets/map/pmtiles-caf981bc46f6327e.js", "/assets/map/sprite-b9037c35626a8be7.json", "/assets/map/sprite-b9037c35626a8be7.png", "/assets/map/sprite-b9037c35626a8be7@2x.json", "/assets/map/sprite-b9037c35626a8be7@2x.png", "/assets/map/style-ce145c10b708b95a.json", "/data/map-769fc7155387e3748178.json", "/map/", "/money-now/"];
const PRECACHE_OPTIONAL = ["/data/building-labels-b1c8eacf1b06f06c.json", "/data/buildings-79b8425c467e11d0.json", "/data/camps-f1fd2b8c0e59c84d.json", "/data/interiors-afe754e73806e381.json", "/data/surfaces-0503cf6028f41a9d.json"];

// PMTiles archives that are fully cached. The fetch handler must decide synchronously whether to call
// respondWith(): online requests for uncached archives are never proxied, so Safari/WebKit's own network
// stack answers HTTP Range requests with genuine 206 Partial Content responses.
const cachedArchives = new Set();
async function refreshArchiveIndex() {
  try {
    const cache = await caches.open(PMTILES_CACHE);
    for (const key of await cache.keys()) {
      const path = new URL(key.url).pathname;
      if (PMTILES_URLS.includes(path)) cachedArchives.add(path);
      else await cache.delete(key);
    }
  } catch (_) {}
}
refreshArchiveIndex();

function rangeNotSatisfiable(size) {
  return new Response(null, {status: 416, headers: {'Content-Range': 'bytes */' + size}});
}

async function serveCachedRange(req) {
  const cache = await caches.open(PMTILES_CACHE);
  const full = await cache.match(new URL(req.url).pathname);
  if (!full) return null;
  // Blob slices are lazy: no full-archive copy per tile request (matters on iPhone memory budgets).
  const blob = await full.blob();
  const size = blob.size;
  const type = 'application/octet-stream';
  const range = req.headers.get('range');
  if (!range) {
    return new Response(blob, {status: 200, headers: {'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': String(size)}});
  }
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m || (m[1] === '' && m[2] === '')) return rangeNotSatisfiable(size);
  let start, end;
  if (m[1] === '') {
    start = Math.max(0, size - Number(m[2]));
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  }
  if (start > end || start >= size) return rangeNotSatisfiable(size);
  const slice = blob.slice(start, end + 1, type);
  return new Response(slice, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': type,
      'Accept-Ranges': 'bytes',
      'Content-Range': 'bytes ' + start + '-' + end + '/' + size,
      'Content-Length': String(slice.size)
    }
  });
}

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
    caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('leonida-guide-') && k !== CACHE).map(k => caches.delete(k))))
      .then(refreshArchiveIndex)
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  const data = event.data;
  if (!data || data.type !== 'cache-pmtiles' || typeof data.url !== 'string') return;
  let path;
  try { path = new URL(data.url, self.location.origin).pathname; } catch (_) { return; }
  if (!PMTILES_URLS.includes(path)) return;
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(PMTILES_CACHE);
      if (!(await cache.match(path))) {
        // One plain GET (no Range header) of the whole content-hashed archive for offline use.
        const res = await fetch(path);
        if (res.ok && res.status === 200) await cache.put(path, res);
      }
      if (await cache.match(path)) cachedArchives.add(path);
    } catch (_) {}
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('.pmtiles')) {
    // Online and not cached yet: no respondWith, so the browser streams 206 ranges natively (WebKit-safe).
    // Cached (or offline): answer the Range from the cached archive with a constructed 206.
    if (!req.headers.has('range')) return;
    const offline = self.navigator && self.navigator.onLine === false;
    if (!cachedArchives.has(url.pathname) && !offline) return;
    event.respondWith(
      serveCachedRange(req).catch(() => null).then(hit => hit || fetch(req))
    );
    return;
  }
  if (req.headers.has('range')) return;
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/images/') || url.pathname.startsWith('/data/')) {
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
