/* Full-screen gtatown-style MapLibre map (/map/):
   - Bounded static WebP tiles (z0..z6 night, z0..z4 day) + DPR-aware tileSize
   - Zoom tiers (clusters -> dots -> pins -> z8 concentric ring spiderfy)
   - Full guide deep links (?place=, ?focus=, ?preset=, ?feature=, ?theme=day, #map-*)
   - Delta-safe cross-tab progress sync (localStorage vlad-gta6-map-v1 + IDB vlad-gta6-map-db)
   - Spoiler gate support (honors saved spoilerGate: true and ?spoilers=hide)
   - Zero-WebGL / ?legacy=1 DOM map fallback + local guide image galleries (0 external image loads) */
(() => {
  'use strict';
  const BASE = '/map';
  const UNIT = 65536;
  const SPIDER_AT = 8.0;
  const LS_KEY = 'vlad-gta6-map-v1';
  const IDB_MAIN = 'vlad-gta6-map-db';
  const IDB_V2 = 'vlad-gta6-map-v1';
  const $ = s => document.querySelector(s);
  const card = $('#card'), filters = $('#filters'), q = $('#q'), results = $('#results'), ftoggle = $('#ftoggle');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const COLORS = {
    cars: '#e03e6d',
    weapons: '#d9482b',
    cash: '#e09600',
    collectibles: '#159e8a',
    stunts: '#d6339c',
    secrets: '#e8642c',
    landmarks: '#8a4fff',
    hotels: '#0f8fa6',
    food: '#df761b',
    shops: '#188f79',
    leisure: '#4da32f',
    transport: '#2b7cd3',
    public: '#5c6b7a',
    offices: '#756078',
    industrial: '#8c6747',
    residential: '#7d6b5d',
    nature: '#2e8f52',
    other: '#786670',
  };
  const PRESETS = Object.assign(Object.create(null), {
    secrets: ['guide-missions', 'easter-egg', 'random-event'],
    camps: ['gang-operation', 'gang-compound', 'kitty-litter-lab'],
    robberies: ['guide-money', 'bank', 'payday-loan', 'smash-n-grab', 'towable-atm', 'fence', 'safe', 'treasure', 'luxury-watch', 'hidden-package'],
    vehicles: ['guide-vehicles', 'standout-vehicle', 'vehicle-request', 'wyman-car', 'garage', 'pay-n-spray'],
    weapons: ['guide-weapons', 'unique-weapon', 'weapon-pickup', 'ammu-nation'],
  });
  const hasPreset = k => typeof k === 'string' && Object.prototype.hasOwnProperty.call(PRESETS, k);

  const toLL = (x, y) => [
    x / UNIT * 360 - 180,
    Math.atan(Math.sinh(Math.PI * (1 - 2 * y / UNIT))) * 180 / Math.PI,
  ];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const safeHref = u => {
    if (typeof u !== 'string' || !u.trim()) return '';
    try {
      const parsed = new URL(u, location.origin);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '';
    } catch { return ''; }
  };
  const isSameOrigin = href => {
    if (!href) return false;
    try { return new URL(href, location.origin).origin === location.origin; } catch { return false; }
  };

  let data, catBy, supBy, tilesMeta = null, found = new Set(), hideFound = false, ready = false;
  const subs = new Set(new URLSearchParams(location.search).getAll('sub').flatMap(v => v.split(',')).filter(Boolean));
  let spoilerGate = false;
  const revealed = new Set();
  let markerFeatures = [], campsList = [], basemapLoaded = false, map = null, legacyMode = false, legacyDay = true;
  const vecLayers = {rails: true, routes: true, coast: true};
  let activePlaceId = '', activePreset = '', lastSpiderKey = '', spiderRunCount = 0, lastDisplaced = 0, lastSpokes = 0;

  // Dual-store progress persistence: delta-safe across tabs, preserves newer IDB favorites & notes,
  // and runs a one-time destructive migration off legacy IDB_V2 so /complete/ never resurrects unmarks.
  const store = {
    readLS() {
      try {
        const parsed = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
      } catch { return null; }
    },
    writeLS(patch) {
      try {
        const cur = this.readLS() || {};
        localStorage.setItem(LS_KEY, JSON.stringify({...cur, ...patch}));
      } catch {}
    },
    openMainDb() {
      if (!('indexedDB' in window) || location.protocol === 'file:') return Promise.resolve(null);
      return new Promise(ok => {
        try {
          const r = indexedDB.open(IDB_MAIN, 1);
          r.onupgradeneeded = () => {
            const db = r.result;
            if (!db.objectStoreNames.contains('progress')) db.createObjectStore('progress', {keyPath: 'id'});
            if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', {keyPath: 'key'});
          };
          r.onsuccess = () => ok(r.result);
          r.onerror = () => ok(null);
        } catch { ok(null); }
      });
    },
    async migrateLegacyV2Once() {
      if (!('indexedDB' in window) || location.protocol === 'file:') return [];
      return new Promise(ok => {
        try {
          const r = indexedDB.open(IDB_V2);
          r.onupgradeneeded = () => { try { r.transaction.abort(); } catch {} };
          r.onsuccess = () => {
            const db = r.result;
            if (!db.objectStoreNames.contains('kv')) { db.close(); ok([]); return; }
            try {
              const tx = db.transaction('kv', 'readwrite');
              const kv = tx.objectStore('kv');
              const g = kv.get('found');
              let migrated = [];
              g.onsuccess = () => {
                if (Array.isArray(g.result)) migrated = g.result.filter(x => typeof x === 'string');
                try { kv.delete('found'); kv.delete('updatedAt'); } catch {}
              };
              tx.oncomplete = () => { db.close(); ok(migrated); };
              tx.onerror = () => { db.close(); ok(migrated); };
              tx.onabort = () => { db.close(); ok(migrated); };
            } catch { db.close(); ok([]); }
          };
          r.onerror = () => ok([]);
        } catch { ok([]); }
      });
    },
    async readSnapshot(allowV2Migrate = false) {
      const ls = this.readLS();
      const lsAt = Number(ls?.progressUpdatedAt) || 0;
      const lsFound = Array.isArray(ls?.found) ? ls.found.filter(x => typeof x === 'string') : [];
      const lsFavs = Array.isArray(ls?.favorites) ? ls.favorites.filter(x => typeof x === 'string') : [];
      const lsNotes = ls?.notes && typeof ls.notes === 'object' && !Array.isArray(ls.notes) ? {...ls.notes} : {};

      let mainAt = 0, mainRows = null;
      const mainDb = await this.openMainDb();
      if (mainDb) {
        try {
          const res = await new Promise(ok => {
            const tx = mainDb.transaction(['progress', 'meta'], 'readonly');
            let at = 0, rows = [];
            const rMeta = tx.objectStore('meta').get('updatedAt');
            rMeta.onsuccess = () => { at = Number(rMeta.result?.value) || 0; };
            const rProg = tx.objectStore('progress').getAll();
            rProg.onsuccess = () => { rows = Array.isArray(rProg.result) ? rProg.result : []; };
            tx.oncomplete = () => ok({at, rows});
            tx.onerror = () => ok({at: 0, rows: null});
            tx.onabort = () => ok({at: 0, rows: null});
          });
          mainAt = res.at;
          mainRows = res.rows;
        } catch {}
        mainDb.close();
      }

      const mainFound = [], mainFavs = [], mainNotes = {};
      if (Array.isArray(mainRows)) {
        mainRows.forEach(r => {
          if (!r || typeof r.id !== 'string') return;
          if (r.found) mainFound.push(r.id);
          if (r.favorite) mainFavs.push(r.id);
          if (typeof r.note === 'string' && r.note.length) mainNotes[r.id] = r.note;
        });
      }

      const hasMain = Array.isArray(mainRows) && (mainAt > 0 || mainRows.length > 0);
      let snapFound, snapFavs, snapNotes, snapAt;
      if (hasMain && mainAt > lsAt) {
        snapFound = new Set(mainFound);
        snapFavs = new Set(mainFavs);
        snapNotes = {...mainNotes};
        snapAt = mainAt;
      } else if (ls && (lsAt > mainAt || !hasMain)) {
        snapFound = new Set(lsFound);
        snapFavs = new Set(lsFavs);
        snapNotes = {...lsNotes};
        snapAt = lsAt;
      } else {
        snapFound = new Set([...lsFound, ...mainFound]);
        snapFavs = new Set([...lsFavs, ...mainFavs]);
        snapNotes = {...lsNotes, ...mainNotes};
        snapAt = Math.max(lsAt, mainAt);
      }

      let migrated = false;
      const mainWinsLs = hasMain && mainAt > lsAt;
      if (allowV2Migrate && !ls?.v2Migrated) {
        const legacyIds = await this.migrateLegacyV2Once();
        // Only merge legacy untimestamped v2 finds when no newer authoritative snapshot exists;
        // otherwise simply clear the stale legacy key without resurrecting deleted finds.
        if (legacyIds.length && snapAt === 0) {
          legacyIds.forEach(id => snapFound.add(id));
          migrated = true;
        } else if (ls && !mainWinsLs) {
          this.writeLS({v2Migrated: true});
        }
      }

      const snap = {
        found: snapFound,
        favorites: snapFavs,
        notes: snapNotes,
        at: snapAt,
        spoilerGate: typeof ls?.spoilerGate === 'boolean' ? ls.spoilerGate : false,
      };
      if (migrated) {
        snap.at = Math.max(Date.now(), snapAt + 1);
        await this.writeSnapshot(snap);
      } else if (allowV2Migrate && mainWinsLs) {
        this.writeLS({
          found: [...snapFound],
          favorites: [...snapFavs],
          notes: {...snapNotes},
          spoilerGate: snap.spoilerGate,
          progressUpdatedAt: snapAt,
          v2Migrated: true,
        });
      }
      return snap;
    },
    async writeSnapshot(snap) {
      const ids = [...snap.found];
      const favs = [...snap.favorites];
      const notesObj = snap.notes || {};
      const stamp = snap.at || Date.now();
      this.writeLS({
        found: ids,
        favorites: favs,
        notes: notesObj,
        spoilerGate: !!snap.spoilerGate,
        progressUpdatedAt: stamp,
        v2Migrated: true,
      });
      const mainDb = await this.openMainDb();
      if (mainDb) {
        try {
          await new Promise(done => {
            const tx = mainDb.transaction(['progress', 'meta'], 'readwrite');
            const ps = tx.objectStore('progress');
            ps.clear();
            const allKeys = new Set([...ids, ...favs, ...Object.keys(notesObj).filter(k => notesObj[k])]);
            allKeys.forEach(id => {
              const isF = snap.found.has(id);
              const isFav = snap.favorites.has(id);
              const note = typeof notesObj[id] === 'string' ? notesObj[id] : '';
              if (!isF && !isFav && !note) return;
              ps.put({
                id,
                found: isF,
                favorite: isFav,
                state: isF ? 'found' : isFav ? 'bookmark' : 'note',
                note,
                at: stamp,
              });
            });
            tx.objectStore('meta').put({key: 'updatedAt', value: stamp, at: stamp});
            tx.objectStore('meta').put({key: 'migratedFrom', value: LS_KEY, at: stamp});
            tx.oncomplete = done;
            tx.onerror = done;
            tx.onabort = done;
          });
        } catch {}
        mainDb.close();
      }
    },
    withLock(fn) {
      if (navigator.locks && typeof navigator.locks.request === 'function') {
        return navigator.locks.request('vlad-gta6-map-progress', fn);
      }
      return fn();
    },
    toggleFound(id, wantFound) {
      // Serialized across tabs via Web Locks + delta-safe against freshest localStorage + IDB snapshot.
      return this.withLock(async () => {
        const snap = await this.readSnapshot(false);
        if (wantFound) snap.found.add(id);
        else snap.found.delete(id);
        snap.at = Math.max(Date.now(), snap.at + 1);
        await this.writeSnapshot(snap);
        return snap.found;
      });
    },
    saveSpoilerGate(flag) {
      return this.withLock(async () => {
        const snap = await this.readSnapshot(false);
        snap.spoilerGate = !!flag;
        snap.at = Math.max(Date.now(), snap.at + 1);
        await this.writeSnapshot(snap);
      });
    },
  };

  // URL state: ?v=lng,lat,zoom&cat=...&found=hide&all=1&place=...&focus=...&preset=...&feature=...&theme=day&spoilers=hide&legacy=1 + #map-*
  const params = new URLSearchParams(location.search);
  const explicitCats = params.has('cat');
  const explicitAll = params.get('all') === '1' || params.get('preset') === 'all';
  const rawPreset = (params.get('preset') || '').toLowerCase();
  const presetParam = hasPreset(rawPreset) ? rawPreset : '';
  const featureParam = (params.get('feature') || '').trim();
  const cats = new Set((params.get('cat') || '').split(',').filter(Boolean));
  const v = (params.get('v') || '').split(',').map(Number);
  if (params.get('found') === 'hide') hideFound = true;
  const rawThemeParam = (params.get('theme') || '').trim().toLowerCase();
  const explicitDayParam = rawThemeParam === 'day';
  const initThemeDay = rawThemeParam !== 'night';
  const forceLegacy = params.get('legacy') === '1';
  const forceSpoilersHide = params.get('spoilers') === 'hide';
  const hashPlace = () => {
    const raw = (location.hash || '').replace(/^#/, '').trim();
    if (!raw) return '';
    let h = raw;
    try { h = decodeURIComponent(raw).trim(); } catch { h = raw; }
    return h.startsWith('map-') ? h.slice(4) : h;
  };
  const focusParam = params.get('place') || params.get('focus') || hashPlace();

  const isMasked = f => Boolean(spoilerGate && f && f.sp && !revealed.has(f.id));
  const displayName = f => isMasked(f) ? 'Spoiler location (Ch 5 / Post-story)' : f.n;

  function isDefaultCats() {
    if (!data) return true;
    const def = data.filters.filter(f => f.on).map(f => f.id);
    return cats.size === def.length && def.every(id => cats.has(id));
  }

  function applyPreset(name) {
    if (!data) return false;
    if (name === 'all') {
      data.filters.forEach(f => cats.add(f.id));
      subs.clear();
      activePreset = 'all';
      return true;
    }
    if (!hasPreset(name)) return false;
    cats.clear();
    subs.clear();
    PRESETS[name].forEach(id => { if (catBy.has(id)) cats.add(supBy?.get(id) || id); });
    activePreset = name;
    return true;
  }

  function isDayActive() {
    if (legacyMode) return legacyDay;
    return Boolean(map && map.getLayoutProperty('base-day', 'visibility') !== 'none');
  }

  function syncURL() {
    if (!ready) return;
    const p = new URLSearchParams();
    if (map && !legacyMode) {
      const c = map.getCenter();
      p.set('v', [c.lng.toFixed(4), c.lat.toFixed(4), map.getZoom().toFixed(2)].join(','));
    }
    if (subs.size) p.set('sub', [...subs].join(','));
    if (cats.size === data.filters.length && !subs.size) p.set('all', '1');
    else if (hasPreset(activePreset)) p.set('preset', activePreset);
    else if (!isDefaultCats()) p.set('cat', [...cats].join(','));
    if (hideFound) p.set('found', 'hide');
    if (!isDayActive()) p.set('theme', 'night');
    else if (explicitDayParam) p.set('theme', 'day');
    if (spoilerGate) p.set('spoilers', 'hide');
    if (legacyMode) p.set('legacy', '1');
    if (activePlaceId) p.set('place', activePlaceId);
    const qs = p.toString();
    history.replaceState(null, '', BASE + (qs ? '/?' + qs : '/'));
  }

  function isVisible(f) {
    const sup = supBy?.get(f.c);
    if (!cats.has(sup)) return false;
    return !subs.size || subs.has(f.c);
  }
  function colorFor(f) { return COLORS[supBy?.get(f.c)] || '#786670'; }

  function buildBaseFeatures() {
    const out = [];
    for (let i = 0; i < markerFeatures.length; i++) {
      const f = markerFeatures[i];
      if (f.unpinned) continue;
      if (!isVisible(f)) continue;
      if (hideFound && found.has(f.id)) continue;
      out.push({
        type: 'Feature',
        id: f.id,
        properties: {...f, disp: displayName(f)},
        geometry: {type: 'Point', coordinates: toLL(f.x, f.y)},
      });
    }
    return out;
  }

  // O(n) grid-bucket ring displacement + spiderfy spokes above SPIDER_AT (zoom 8)
  function layoutMarkers(force = false) {
    if (!ready) return;
    if (legacyMode) { renderLegacyPins(); return; }
    if (!map) return;
    const z = map.getZoom();
    const spiderOn = z >= SPIDER_AT;
    const bucketKey = (spiderOn ? 's:' + Math.round(z * 2) / 2 : 'n') + ':' + (spoilerGate ? '1' : '0');
    if (!force && bucketKey === lastSpiderKey) {
      applyFeatureStates();
      return;
    }
    lastSpiderKey = bucketKey;
    spiderRunCount++;

    const base = buildBaseFeatures();
    const spiderLines = [];
    const spiderCenters = [];
    let displaced = 0;

    if (spiderOn) {
      const ws = 512 * Math.pow(2, z);
      const cellPx = 20;
      const cells = new Map();
      for (let i = 0; i < base.length; i++) {
        const pr = base[i].properties;
        const px = (pr.x / UNIT) * ws;
        const py = (pr.y / UNIT) * ws;
        const k = Math.floor(px / cellPx) + ':' + Math.floor(py / cellPx);
        let list = cells.get(k);
        if (!list) { list = []; cells.set(k, list); }
        list.push({feat: base[i], px, py});
      }
      cells.forEach(list => {
        if (list.length < 2) return;
        displaced++;
        let sx = 0, sy = 0;
        for (let i = 0; i < list.length; i++) { sx += list[i].px; sy += list[i].py; }
        const cx = sx / list.length, cy = sy / list.length;
        const cll = toLL((cx / ws) * UNIT, (cy / ws) * UNIT);
        spiderCenters.push({type: 'Feature', properties: {count: list.length}, geometry: {type: 'Point', coordinates: cll}});
        const n = list.length;
        const r1 = Math.max(18, (22 * Math.min(8, n)) / (2 * Math.PI));
        for (let i = 0; i < n; i++) {
          let r = r1, ang = (2 * Math.PI * i) / Math.min(8, n) - Math.PI / 2;
          if (i >= 8) {
            const rem = i - 8;
            const ring2 = Math.max(1, n - 8);
            r = Math.max(r1 + 22, (22 * ring2) / (2 * Math.PI));
            ang = (2 * Math.PI * rem) / ring2 - Math.PI / 2 + 0.25;
          }
          const nx = Math.max(0.0001, Math.min(0.9999, (cx + r * Math.cos(ang)) / ws));
          const ny = Math.max(0.0001, Math.min(0.9999, (cy + r * Math.sin(ang)) / ws));
          const ll = toLL(nx * UNIT, ny * UNIT);
          list[i].feat.geometry.coordinates = ll;
          spiderLines.push({type: 'Feature', properties: {id: list[i].feat.id}, geometry: {type: 'LineString', coordinates: [cll, ll]}});
        }
      });
    }

    lastDisplaced = displaced;
    lastSpokes = spiderLines.length;
    const fc = {type: 'FeatureCollection', features: base};
    map.getSource('markers')?.setData(fc);
    map.getSource('markers-clusters')?.setData(fc);
    map.getSource('spider-lines')?.setData({type: 'FeatureCollection', features: spiderLines});
    map.getSource('spider-centers')?.setData({type: 'FeatureCollection', features: spiderCenters});
    applyFeatureStates();
  }

  function applyFeatureStates() {
    if (!map || !ready || legacyMode) return;
    for (let i = 0; i < markerFeatures.length; i++) {
      const m = markerFeatures[i];
      if (m.unpinned) continue;
      const id = m.id;
      const isF = found.has(id);
      if (isF || m._wasFound) {
        m._wasFound = isF;
        try {
          map.setFeatureState({source: 'markers', id}, {found: isF, hide: hideFound && isF});
        } catch {}
      }
    }
  }

  function closeCard() {
    card.hidden = true;
    activePlaceId = '';
    syncURL();
  }

  function openCard(f) {
    if (!f) return;
    activePlaceId = f.id;
    const cat = catBy.get(f.c);
    const masked = isMasked(f);

    if (masked) {
      card.hidden = false;
      card.innerHTML = `<button class="close" type="button" aria-label="Close">✕</button>
        <span class="meta">SPOILER GATE ACTIVE · ${esc(cat?.group || 'Leonida')} · ${esc(f.a || 'Leonida')}</span>
        <h2>Spoiler location (Ch 5 / Post-story)</h2>
        <p>Spoiler protection is turned on in your saved map preferences. Reveal just this pin or disable Hide spoilers in Filters.</p>
        <div class="row">
          <button type="button" id="reveal-sp">Reveal this spoiler</button>
          <button type="button" id="mark" aria-pressed="${found.has(f.id)}">${found.has(f.id) ? '✓ Found (unmark)' : 'Mark found'}</button>
        </div>`;
      card.querySelector('.close').onclick = closeCard;
      card.querySelector('#reveal-sp').onclick = () => {
        revealed.add(f.id);
        layoutMarkers(true);
        openCard(f);
      };
      card.querySelector('#mark').onclick = async e => {
        const want = !found.has(f.id);
        found = await store.toggleFound(f.id, want);
        e.target.textContent = found.has(f.id) ? '✓ Found (unmark)' : 'Mark found';
        e.target.setAttribute('aria-pressed', String(found.has(f.id)));
        if (hideFound) layoutMarkers(true);
        else applyFeatureStates();
        updateStat();
      };
      syncURL();
      return;
    }

    const srcHref = safeHref(f.s);
    const vidHref = safeHref(f.vid);
    const phHref = safeHref(f.ph);
    const localImgs = Array.isArray(f.imgs) ? f.imgs.filter(im => im && typeof im.src === 'string' && im.src.startsWith('/')) : [];
    const inlinePh = !localImgs.length && phHref && isSameOrigin(phHref) ? [{src: new URL(phHref).pathname, alt: f.n, cap: ''}] : [];
    const allLocalImgs = [...localImgs, ...inlinePh];
    const extShotLink = phHref && !isSameOrigin(phHref) ? `<a href="${esc(phHref)}" target="_blank" rel="noopener noreferrer">View external screenshot ↗</a>` : '';

    const galleryHtml = allLocalImgs.length
      ? `<div class="gallery">${allLocalImgs.map(im =>
          `<figure class="card-fig"><img src="${esc(im.src)}" alt="${esc(im.alt || f.n)}" loading="lazy">${im.cap ? `<figcaption>${esc(im.cap)}</figcaption>` : ''}</figure>`
        ).join('')}</div>`
      : '';

    const linksHtml = [
      srcHref ? `<a href="${esc(srcHref)}" target="_blank" rel="noopener noreferrer">Open source ↗</a>` : '',
      vidHref ? `<a href="${esc(vidHref)}" target="_blank" rel="noopener noreferrer">${esc(f.vl || 'Watch video')} ↗</a>` : '',
      extShotLink,
      f.pg ? `<a href="${esc(f.pg)}">Open guide section →</a>` : '',
    ].filter(Boolean).join('');

    const badge = f.unpinned
      ? `GUIDE OVERVIEW · ${esc(f.a || 'Leonida')} · NO SINGLE PIN COORDINATE`
      : `${esc(cat?.group || '')} · ${esc(f.a || 'Leonida')} · ${esc(f.ev === 'confirmed' ? 'Confirmed' : 'Likely')}`;

    card.hidden = false;
    card.innerHTML = `<button class="close" type="button" aria-label="Close">✕</button>
      <span class="meta">${badge}</span>
      <h2>${esc(f.n)}</h2>
      <p>${esc(f.d || (cat?.name || f.c || '').replace(/-/g, ' '))}</p>
      ${galleryHtml}
      ${linksHtml ? `<div class="links">${linksHtml}</div>` : ''}
      <div class="row">
        ${f.unpinned ? '' : `<button type="button" id="mark" aria-pressed="${found.has(f.id)}">${found.has(f.id) ? '✓ Found (unmark)' : 'Mark found'}</button>`}
        <button type="button" id="copy-pin">Copy pin link</button>
      </div>`;
    card.querySelector('.close').onclick = closeCard;
    const markBtn = card.querySelector('#mark');
    if (markBtn) {
      markBtn.onclick = async e => {
        const want = !found.has(f.id);
        found = await store.toggleFound(f.id, want);
        e.target.textContent = found.has(f.id) ? '✓ Found (unmark)' : 'Mark found';
        e.target.setAttribute('aria-pressed', String(found.has(f.id)));
        if (hideFound) layoutMarkers(true);
        else applyFeatureStates();
        updateStat();
      };
    }
    card.querySelector('#copy-pin').onclick = async e => {
      const u = new URL(location.origin + BASE + '/');
      u.searchParams.set('place', f.id);
      try { await navigator.clipboard.writeText(u.href); e.target.textContent = 'Copied!'; setTimeout(() => { e.target.textContent = 'Copy pin link'; }, 1200); } catch {}
    };
    syncURL();
  }

  function openCampCard(props) {
    activePlaceId = props.id || '';
    const srcHref = safeHref(props.s);
    card.hidden = false;
    card.innerHTML = `<button class="close" type="button" aria-label="Close">✕</button>
      <span class="meta">ENEMY CAMP · ${esc(props.members || 0)} MEMBER PINS</span>
      <h2>${esc(props.n)}</h2>
      <p>Gang operation proximity hull derived from nearby Open GTA 6 Map markers — not a traced territory border.</p>
      <div class="links"><a href="/camps/">All 40 enemy camps →</a>${srcHref ? `<a href="${esc(srcHref)}" target="_blank" rel="noopener noreferrer">Open source ↗</a>` : ''}</div>`;
    card.querySelector('.close').onclick = closeCard;
    syncURL();
  }

  function focusById(id, animate = false) {
    if (!id || !ready) return false;
    const hitPin = markerFeatures.find(m => m.id === id);
    if (hitPin) {
      let changed = false;
      const sup = supBy?.get(hitPin.c);
      if (sup && !cats.has(sup)) { cats.add(sup); activePreset = ''; changed = true; }
      if (subs.size && !subs.has(hitPin.c)) { subs.add(hitPin.c); activePreset = ''; changed = true; }
      if (hideFound && found.has(hitPin.id)) { hideFound = false; changed = true; }
      if (changed) drawFilters();
      layoutMarkers(true);
      if (map && !legacyMode) {
        const target = {
          center: toLL(hitPin.x, hitPin.y),
          zoom: hitPin.unpinned ? 4.8 : Math.max(map.getZoom(), 7.8),
        };
        if (animate && !reducedMotion.matches) map.flyTo({...target, duration: 400});
        else map.jumpTo(target);
      }
      openCard(hitPin);
      return true;
    }
    const hitCamp = campsList.find(c => c.id === id);
    if (hitCamp) {
      if (map && !legacyMode) {
        const target = {center: [hitCamp.cx, hitCamp.cy], zoom: 5.8};
        if (animate && !reducedMotion.matches) map.flyTo({...target, duration: 400});
        else map.jumpTo(target);
      }
      openCampCard(hitCamp);
      return true;
    }
    return false;
  }

  function updateStat() {
    const el = filters.querySelector('.stat');
    if (!el || !data) return;
    let vis = 0;
    for (let i = 0; i < markerFeatures.length; i++) {
      const m = markerFeatures[i];
      if (!m.unpinned && isVisible(m) && !(hideFound && found.has(m.id))) vis++;
    }
    const pinnedTotal = markerFeatures.filter(m => !m.unpinned).length;
    el.textContent = `${vis.toLocaleString()} of ${pinnedTotal.toLocaleString()} pins · ${found.size} found`;
  }

  function drawFilters() {
    const presetDefs = [['secrets','Secrets'],['camps','Camps'],['robberies','Robberies'],['vehicles','Cars'],['weapons','Weapons']];
    filters.innerHTML = `<div class="tools">
      <button id="defon" type="button">Default</button>
      <button id="allon" type="button">All</button>
      <button id="alloff" type="button">None</button>
      <button id="hide" type="button" aria-pressed="${hideFound}">${hideFound ? 'Show found' : 'Hide found'}</button>
      <button id="spgate" type="button" aria-pressed="${spoilerGate}">${spoilerGate ? 'Spoilers hidden' : 'Hide spoilers'}</button>
    </div>
    <div class="presets" aria-label="Quick category presets">${presetDefs.map(([k, lbl]) =>
      `<button type="button" data-preset="${k}" aria-pressed="${activePreset === k}">${lbl}</button>`).join('')}</div>
    <div class="layers-row" aria-label="Vector map overlays">
      <button type="button" data-vlayer="rails" aria-pressed="${vecLayers.rails}">Rails</button>
      <button type="button" data-vlayer="routes" aria-pressed="${vecLayers.routes}">Routes</button>
      <button type="button" data-vlayer="coast" aria-pressed="${vecLayers.coast}">Coast</button>
    </div>
    <div class="stat"></div>`;
    for (const f of data.filters) {
      const box = document.createElement('div'); box.className = 'fgroup';
      const l = document.createElement('label');
      l.innerHTML = `<input type="checkbox" ${cats.has(f.id) ? 'checked' : ''}><span>${esc(f.label)}</span><span class="cnt">${f.count}</span>`;
      const parentCb = l.querySelector('input');
      parentCb.onchange = e => {
        activePreset = '';
        if (e.target.checked) {
          cats.add(f.id);
        } else {
          cats.delete(f.id);
          for (const sb of f.subs) subs.delete(sb.id);
          box.querySelectorAll('input[data-sub]').forEach(cb => { cb.checked = false; });
        }
        layoutMarkers(true); updateStat(); syncURL();
      };
      box.append(l);
      if (f.subs.length > 1) {
        const d = document.createElement('details'); d.className = 'subs';
        if (f.subs.some(sb => subs.has(sb.id))) d.open = true;
        d.innerHTML = `<summary>${f.subs.length} types</summary>` + f.subs.map(sb =>
          `<label class="sub"><input type="checkbox" data-sub="${esc(sb.id)}" ${subs.has(sb.id) ? 'checked' : ''}><span>${esc(sb.label)}</span><span class="cnt">${sb.count}</span></label>`).join('');
        for (const i of d.querySelectorAll('input[data-sub]')) i.onchange = e => {
          const id = e.target.dataset.sub;
          activePreset = '';
          if (e.target.checked) {
            subs.add(id);
            if (!cats.has(f.id)) { cats.add(f.id); parentCb.checked = true; }
          } else {
            subs.delete(id);
          }
          layoutMarkers(true); updateStat(); syncURL();
        };
        box.append(d);
      }
      filters.append(box);
    }
    filters.querySelector('#defon').onclick = () => {
      activePreset = ''; cats.clear(); subs.clear();
      data.filters.forEach(f => { if (f.on) cats.add(f.id); });
      drawFilters(); layoutMarkers(true); syncURL();
    };
    filters.querySelector('#allon').onclick = () => {
      activePreset = 'all'; subs.clear(); data.filters.forEach(f => cats.add(f.id));
      drawFilters(); layoutMarkers(true); syncURL();
    };
    filters.querySelector('#alloff').onclick = () => { activePreset = ''; cats.clear(); subs.clear(); drawFilters(); layoutMarkers(true); syncURL(); };
    filters.querySelector('#hide').onclick = () => { hideFound = !hideFound; drawFilters(); layoutMarkers(true); syncURL(); };
    filters.querySelector('#spgate').onclick = async () => {
      spoilerGate = !spoilerGate; await store.saveSpoilerGate(spoilerGate);
      drawFilters(); layoutMarkers(true); syncURL();
      if (activePlaceId && !card.hidden) { const cur = markerFeatures.find(m => m.id === activePlaceId); if (cur) openCard(cur); }
    };
    filters.querySelectorAll('.presets button[data-preset]').forEach(btn => {
      btn.onclick = () => { applyPreset(btn.dataset.preset); drawFilters(); layoutMarkers(true); syncURL(); };
    });
    filters.querySelectorAll('.layers-row button[data-vlayer]').forEach(btn => {
      btn.onclick = () => { const k = btn.dataset.vlayer; if (!(k in vecLayers)) return; vecLayers[k] = !vecLayers[k]; btn.setAttribute('aria-pressed', String(vecLayers[k])); applyVectorLayers(); };
    });
    updateStat();
  }

  function applyVectorLayers() {
    if (!map || legacyMode) return;
    const setVis = (id, on) => { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none'); };
    setVis('rail-casing', vecLayers.rails);
    setVis('rail-ties', vecLayers.rails);
    setVis('route-lines', vecLayers.routes);
    setVis('route-shields', vecLayers.routes);
    setVis('coast-line', vecLayers.coast);
  }

  let paletteHits = [];
  let paletteIdx = -1;
  function closeResults() {
    results.hidden = true;
    q.setAttribute('aria-expanded', 'false');
    paletteHits = [];
    paletteIdx = -1;
  }
  function pickHit(hit) {
    closeResults();
    if (!hit) return;
    if (hit.isCamp) {
      q.value = hit.n;
      focusById(hit.id, true);
      return;
    }
    q.value = displayName(hit);
    focusById(hit.id, true);
  }

  function search(term) {
    const t = term.trim().toLowerCase();
    if (t.length < 2 || !data) { closeResults(); return; }
    const campHits = campsList.filter(c => c.n.toLowerCase().includes(t)).slice(0, 3).map(c => ({...c, isCamp: true}));
    const pinHits = markerFeatures.filter(m => {
      if (isMasked(m)) return (m.a && m.a.toLowerCase().includes(t)) || m.c.toLowerCase().includes(t);
      return m.n.toLowerCase().includes(t) || (m.a && m.a.toLowerCase().includes(t)) || (m.d && m.d.toLowerCase().includes(t));
    }).slice(0, 12 - campHits.length);
    paletteHits = [...campHits, ...pinHits];
    paletteIdx = -1;
    results.hidden = false;
    q.setAttribute('aria-expanded', 'true');
    results.innerHTML = paletteHits.map((m, i) =>
      `<button type="button" role="option" aria-selected="false" data-i="${i}">${esc(m.isCamp ? m.n : displayName(m))}<small>${m.isCamp ? 'Enemy camp outline' : esc((catBy.get(m.c)?.name || m.c) + (m.a ? ' · ' + m.a : ''))}</small></button>`
    ).join('') || '<button type="button" disabled>No matches</button>';
    for (const b of results.querySelectorAll('button[data-i]')) {
      b.onclick = () => pickHit(paletteHits[Number(b.dataset.i)]);
    }
  }

  function setDayTheme(day) {
    legacyDay = !!day;
    if (legacyMode) {
      const img = $('#legacy-basemap');
      if (img) img.src = day ? '/map/tiles/detailed-v2-day/0/0/0.webp' : '/map/tiles/detailed-v2/0/0/0.webp';
      const stg = $('#legacy-stage');
      if (stg) stg.style.background = day ? '#025a8e' : '#030a1a';
      document.querySelectorAll('.legacy-pin').forEach(el => {
        el.style.borderColor = day ? '#1e171b' : '#fffdf9';
      });
    } else if (map) {
      const setP = (id, prop, val) => { if (map.getLayer(id)) map.setPaintProperty(id, prop, val); };
      if (map.getLayer('base-day')) map.setLayoutProperty('base-day', 'visibility', day ? 'visible' : 'none');
      if (map.getLayer('base')) map.setLayoutProperty('base', 'visibility', day ? 'none' : 'visible');
      setP('sea', 'background-color', day ? '#025a8e' : '#030a1a');
      setP('land-fill', 'fill-color', day ? '#e8dfca' : '#0b1d2e');
      setP('coast-line', 'line-color', day ? '#0b4f6c' : '#48b8dc');
      setP('route-lines', 'line-color', day ? '#c97208' : '#f7b955');
      setP('rail-casing', 'line-color', day ? '#4a3a31' : '#081524');
      setP('rail-ties', 'line-color', day ? '#fff8ec' : '#e6d5c3');
      setP('county-line', 'line-color', day ? '#5c4738' : '#c9b39c');
      setP('camp-fill', 'fill-color', day ? '#e08a00' : '#ffd23f');
      setP('camp-fill', 'fill-opacity', day ? 0.13 : 0.09);
      setP('camp-line', 'line-color', day ? '#c96d00' : '#ffd23f');
      setP('region-labels', 'text-color', day ? '#22171d' : '#faf2e8');
      setP('region-labels', 'text-halo-color', day ? '#fffdf7' : '#140e12');
      setP('labels', 'text-color', day ? '#2b1e25' : '#efe5d8');
      setP('labels', 'text-halo-color', day ? '#fffdf7' : '#140e12');
      setP('spider-lines', 'line-color', day ? '#b51e53' : '#ff85a8');
      setP('dots', 'circle-stroke-color', day ? '#1e171b' : '#0b080a');
      setP('pins', 'circle-stroke-color', day ? '#1e171b' : '#fffdf9');
      setP('pin-labels', 'text-color', day ? '#1e171b' : '#fff4e0');
      setP('pin-labels', 'text-halo-color', day ? '#fffdf8' : '#120d10');
      setP('route-shields', 'text-color', day
        ? ['match', ['get', 'kind'], 'interstate', '#0b4a78', 'us', '#754000', 'toll', '#9e1946', '#2b1e25']
        : ['match', ['get', 'kind'], 'interstate', '#8cd6ff', 'us', '#ffe082', 'toll', '#ff9db8', '#f5ece2']);
      setP('route-shields', 'text-halo-color', day ? '#fffdf8' : '#120d10');
      setP('camp-labels', 'text-color', day ? '#522800' : '#ffe785');
      setP('camp-labels', 'text-halo-color', day ? '#fff8de' : '#140e0a');
    }
    const btn = $('#theme');
    if (btn) {
      btn.textContent = day ? 'Night' : 'Day';
      btn.setAttribute('aria-pressed', String(!day));
      btn.title = day ? 'Switch to Night basemap' : 'Switch to Day basemap';
    }
  }

  // Zero-WebGL / ?legacy=1 DOM map fallback
  function renderLegacyPins() {
    const stage = $('#legacy-stage');
    if (!stage) return;
    stage.querySelectorAll('.legacy-pin').forEach(el => el.remove());
    const visible = [];
    for (let i = 0; i < markerFeatures.length; i++) {
      const m = markerFeatures[i];
      if (m.unpinned || !isVisible(m)) continue;
      if (hideFound && found.has(m.id)) continue;
      visible.push(m);
    }
    // Keep DOM lightweight (render guide routes + active pin + evenly sampled pins up to 350)
    const picked = [];
    const seen = new Set();
    const addPin = m => { if (m && !seen.has(m.id)) { seen.add(m.id); picked.push(m); } };
    if (activePlaceId) addPin(visible.find(m => m.id === activePlaceId));
    visible.forEach(m => { if (catBy.get(m.c)?.group === 'Guide routes') addPin(m); });
    const step = Math.max(1, Math.ceil(visible.length / 350));
    for (let i = 0; i < visible.length && picked.length < 360; i += step) addPin(visible[i]);

    const frag = document.createDocumentFragment();
    picked.forEach(m => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'legacy-pin' + (found.has(m.id) ? ' is-found' : '');
      b.style.left = (m.x / UNIT * 100).toFixed(3) + '%';
      b.style.top = (m.y / UNIT * 100).toFixed(3) + '%';
      b.style.background = m.color;
      b.title = displayName(m);
      b.setAttribute('aria-label', displayName(m));
      b.onclick = () => openCard(m);
      frag.append(b);
    });
    stage.append(frag);
  }

  function initLegacyFallback(reason) {
    legacyMode = true;
    const host = $('#map');
    host.innerHTML = `<div class="legacy-wrap">
      <div class="legacy-note">DOM map fallback (${esc(reason)}) · search &amp; filters work normally</div>
      <div class="legacy-stage" id="legacy-stage">
        <img id="legacy-basemap" src="${initThemeDay ? '/map/tiles/detailed-v2-day/0/0/0.webp' : '/map/tiles/detailed-v2/0/0/0.webp'}" alt="Leonida overview map">
      </div>
    </div>`;
    const img = $('#legacy-basemap');
    const markReady = () => {
      basemapLoaded = true;
      document.body.dataset.mapReady = 'true';
    };
    if (img.complete && img.naturalWidth > 0) markReady();
    else {
      img.onload = markReady;
      img.onerror = markReady;
    }
    setDayTheme(initThemeDay);
    ready = true;
    drawFilters();
    renderLegacyPins();
    if (focusParam) focusById(focusParam, false);
    window.__gtmapDebug = () => ({
      mapReady: document.body.dataset.mapReady === 'true',
      legacyMode: true,
      tileSize: 512,
      zoom: 2,
      center: [-39.24, 8.6],
      nightMaxZoom: tilesMeta?.nightMaxZoom || 6,
      dayMaxZoom: tilesMeta?.dayMaxZoom || 4,
      tileRequests: 1,
      oobSkipped: 0,
      spiderRunCount: 0,
      displacedGroups: 0,
      spiderSpokes: 0,
      totalMarkers: markerFeatures.length,
      selectedCats: cats.size,
      activePreset,
      hideFound,
      spoilerGate,
      foundCount: found.size,
      campsCount: campsList.length,
      theme: isDayActive() ? 'day' : 'night',
      cardOpen: !card.hidden,
      cardTitle: card.hidden ? '' : (card.querySelector('h2')?.textContent || ''),
    });
  }

  // Boot sequence: load data + tiles-meta + saved progress, register bounded gtatile:// protocol, init MapLibre (or legacy fallback)
  async function boot() {
    const [dataRes, campsRes, styleRes, snap] = await Promise.all([
      fetch(BASE + '/assets/data.json'),
      fetch(BASE + '/assets/camps.geojson'),
      fetch(BASE + '/assets/style.json'),
      store.withLock(() => store.readSnapshot(true)),
    ]);
    data = await dataRes.json();
    const campsFc = await campsRes.json();
    campsList = (campsFc.features || []).map(f => f.properties);
    const styleJson = await styleRes.json();
    tilesMeta = await (await fetch(data.tilesMetaUrl || '/map/tiles/detailed-v2/tiles-meta.json')).json();

    catBy = new Map(data.categories.map(c => [c.id, c]));
    supBy = new Map(data.categories.map(c => [c.id, c.sup]));
    found = snap.found;
    spoilerGate = forceSpoilersHide || snap.spoilerGate;
    markerFeatures = data.markers.map(m => ({...m, color: colorFor(m)}));

    if (explicitAll) {
      applyPreset('all');
    } else if (presetParam && hasPreset(presetParam)) {
      applyPreset(presetParam);
    } else if (featureParam && catBy.has(featureParam)) {
      cats.clear();
      subs.clear();
      const sup = supBy.get(featureParam);
      if (sup) cats.add(sup);
      subs.add(featureParam);
    } else if (!explicitCats && subs.size) {
      subs.forEach(id => { const s = supBy.get(id); if (s) cats.add(s); });
    } else if (!explicitCats) {
      data.filters.forEach(f => { if (f.on) cats.add(f.id); });
    }

    // Wire shared UI controls (work identically in WebGL and legacy DOM fallback)
    $('#theme').onclick = () => {
      setDayTheme(!isDayActive());
      syncURL();
    };
    $('#share').onclick = async () => {
      syncURL();
      try {
        await navigator.clipboard.writeText(location.href);
        $('#share').textContent = 'Copied';
        setTimeout(() => { $('#share').textContent = 'Share'; }, 1200);
      } catch {}
    };
    if (ftoggle) {
      ftoggle.onclick = () => {
        const open = filters.classList.toggle('open');
        ftoggle.setAttribute('aria-expanded', String(open));
      };
    }
    q.addEventListener('input', e => search(e.target.value));
    q.addEventListener('keydown', e => {
      if (results.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); closeResults(); }
      else if (e.key === 'ArrowDown' && paletteHits.length) {
        e.preventDefault();
        paletteIdx = (paletteIdx + 1) % paletteHits.length;
        results.querySelectorAll('button[data-i]').forEach((b, i) => b.setAttribute('aria-selected', String(i === paletteIdx)));
      } else if (e.key === 'ArrowUp' && paletteHits.length) {
        e.preventDefault();
        paletteIdx = (paletteIdx <= 0 ? paletteHits.length - 1 : paletteIdx - 1);
        results.querySelectorAll('button[data-i]').forEach((b, i) => b.setAttribute('aria-selected', String(i === paletteIdx)));
      } else if (e.key === 'Enter' && paletteHits.length) {
        e.preventDefault();
        pickHit(paletteHits[paletteIdx >= 0 ? paletteIdx : 0]);
      }
    });
    document.addEventListener('click', e => {
      if (!results.hidden && !e.target.closest('.search-wrap')) closeResults();
    });
    window.addEventListener('hashchange', () => {
      const id = hashPlace();
      if (id) focusById(id, true);
    });
    window.addEventListener('storage', async e => {
      if (e.key !== LS_KEY || !ready) return;
      const latest = await store.readSnapshot(false);
      found = latest.found;
      spoilerGate = forceSpoilersHide || latest.spoilerGate;
      drawFilters();
      layoutMarkers(true);
      if (activePlaceId && !card.hidden) {
        const cur = markerFeatures.find(m => m.id === activePlaceId);
        if (cur) openCard(cur);
      }
    });
    document.addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key;
      if (k === '/') { e.preventDefault(); q.focus(); q.select(); }
      if (!map || legacyMode) return;
      if (k === '0') map.easeTo({center: [-39.24, 8.6], zoom: 2.6, duration: reducedMotion.matches ? 0 : 250});
      else if (k === '+' || k === '=') map.zoomIn({duration: reducedMotion.matches ? 0 : 180});
      else if (k === '-') map.zoomOut({duration: reducedMotion.matches ? 0 : 180});
      else if (k.startsWith('Arrow')) {
        e.preventDefault();
        map.panBy([k === 'ArrowLeft' ? -120 : k === 'ArrowRight' ? 120 : 0, k === 'ArrowUp' ? -120 : k === 'ArrowDown' ? 120 : 0], {duration: reducedMotion.matches ? 0 : 120});
      }
    });

    // Register site Service Worker for offline tiles/map shell
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    if (forceLegacy || typeof maplibregl === 'undefined') {
      initLegacyFallback(forceLegacy ? 'legacy mode' : 'MapLibre unavailable');
      return;
    }

    const availNight = {};
    const availDay = {};
    Object.entries(tilesMeta.available || {}).forEach(([z, arr]) => { availNight[z] = new Set(arr); });
    Object.entries(tilesMeta.availableDay || {}).forEach(([z, arr]) => { availDay[z] = new Set(arr); });
    const blankPng = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='), c => c.charCodeAt(0));
    let tileRequests = 0, oobSkipped = 0, z7TileRequests = 0;

    maplibregl.addProtocol('gtatile', async (p, abortCtrl) => {
      const rest = String(p.url || '').replace(/^gtatile:\/\//, '');
      const m = /^(detailed-v2(?:-day)?)\/(\d+)\/(\d+)\/(\d+)\.webp$/.exec(rest);
      if (!m) return {data: blankPng.buffer.slice(0)};
      const [, dir, zStr, yStr, xStr] = m;
      const isDay = dir === 'detailed-v2-day';
      const zSet = (isDay ? availDay : availNight)[zStr];
      if (zSet && !zSet.has(yStr + '/' + xStr)) {
        oobSkipped++;
        return {data: blankPng.buffer.slice(0)};
      }
      const fetchUrl = location.origin + (isDay ? tilesMeta.dayBase : tilesMeta.nightBase) + '/' + zStr + '/' + yStr + '/' + xStr + '.webp';
      const maxAttempts = navigator.onLine === false ? 1 : 4;
      let lastErr = null;
      for (let attempt = 0; attempt <= maxAttempts; attempt++) {
        if (abortCtrl?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
        try {
          tileRequests++;
          const res = await fetch(fetchUrl, {signal: abortCtrl?.signal});
          if (res.ok) {
            if (zStr === '7') z7TileRequests++;
            const buf = await res.arrayBuffer();
            if (!basemapLoaded) {
              basemapLoaded = true;
              document.body.dataset.mapReady = 'true';
            }
            return {data: buf};
          }
          if (res.status === 404) { oobSkipped++; return {data: blankPng.buffer.slice(0)}; }
          lastErr = new Error('HTTP ' + res.status);
        } catch (err) {
          if (err?.name === 'AbortError') throw err;
          lastErr = err;
        }
        if (attempt < maxAttempts) await new Promise(r => setTimeout(r, navigator.onLine === false ? 150 : 1200 * (attempt + 1)));
      }
      // Reject on network failure so MapLibre overzooms cached lower-zoom tiles instead of covering them with blank PNG
      if (lastErr) throw lastErr;
      return {data: blankPng.buffer.slice(0)};
    });

    const dprTileSize = (window.devicePixelRatio || 1) > 1.25 ? 256 : 512;
    styleJson.sources.base.tileSize = dprTileSize;
    styleJson.sources.baseDay.tileSize = dprTileSize;
    styleJson.sources.base.maxzoom = tilesMeta.nightMaxZoom || 7;
    styleJson.sources.baseDay.maxzoom = tilesMeta.dayMaxZoom || 7;
    if (tilesMeta.bounds) {
      styleJson.sources.base.bounds = tilesMeta.bounds;
      styleJson.sources.baseDay.bounds = tilesMeta.bounds;
    }
    if (Array.isArray(styleJson.layers)) {
      styleJson.layers.forEach(ly => {
        if (ly.id === 'base') ly.layout = {...(ly.layout || {}), visibility: initThemeDay ? 'none' : 'visible'};
        else if (ly.id === 'base-day') ly.layout = {...(ly.layout || {}), visibility: initThemeDay ? 'visible' : 'none'};
        else if (ly.id === 'sea') ly.paint = {...(ly.paint || {}), 'background-color': initThemeDay ? '#025a8e' : '#030a1a'};
        else if (ly.id === 'land-fill') ly.paint = {...(ly.paint || {}), 'fill-color': initThemeDay ? '#e8dfca' : '#0b1d2e'};
      });
    }
    const initBtn = $('#theme');
    if (initBtn) {
      initBtn.textContent = initThemeDay ? 'Night' : 'Day';
      initBtn.setAttribute('aria-pressed', String(!initThemeDay));
      initBtn.title = initThemeDay ? 'Switch to Night basemap' : 'Switch to Day basemap';
    }

    try {
      map = new maplibregl.Map({
        container: 'map',
        style: styleJson,
        center: v.length === 3 && v.every(Number.isFinite) ? [v[0], v[1]] : [-39.24, 8.6],
        zoom: v.length === 3 && Number.isFinite(v[2]) ? Math.max(0, Math.min(10, v[2])) : 2.6,
        minZoom: 0,
        maxZoom: tilesMeta.mapMaxZoom || 10,
        maxBounds: [[-165, -80], [110, 82]],
        dragRotate: false,
        pitchWithRotate: false,
        renderWorldCopies: false,
        attributionControl: false,
      });
    } catch {
      initLegacyFallback('WebGL unavailable');
      return;
    }

    window.gtmap = map;
    map.on('error', e => {
      if (!basemapLoaded && /webgl/i.test(String(e?.error?.message || ''))) {
        try { map.remove(); } catch {}
        map = null;
        initLegacyFallback('WebGL error');
      }
    });
    map.addControl(new maplibregl.NavigationControl({showCompass: false}), 'bottom-right');

    map.on('load', () => {
      setDayTheme(initThemeDay);

      map.getSource('regions')?.setData({
        type: 'FeatureCollection',
        features: (data.regions || []).map(l => ({type: 'Feature', properties: {n: l.n}, geometry: {type: 'Point', coordinates: toLL(l.x, l.y)}})),
      });
      map.getSource('labels')?.setData({
        type: 'FeatureCollection',
        features: (data.labels || []).map(l => ({type: 'Feature', properties: {n: l.n}, geometry: {type: 'Point', coordinates: toLL(l.x, l.y)}})),
      });

      ready = true;
      drawFilters();
      applyVectorLayers();
      layoutMarkers(true);

      if (focusParam) focusById(focusParam, false);

      const pointerLayers = ['pins', 'dots', 'clusters', 'camp-line', 'camp-labels'];
      pointerLayers.forEach(l => {
        map.on('mouseenter', l, () => { map.getCanvas().style.cursor = 'pointer'; });
        map.on('mouseleave', l, () => { map.getCanvas().style.cursor = ''; });
      });

      map.on('click', e => {
        const hits = map.queryRenderedFeatures(e.point, {layers: ['pins', 'dots', 'clusters', 'camp-labels', 'camp-line', 'camp-fill']});
        if (!hits.length) { closeCard(); return; }
        const pin = hits.find(f => f.layer.id === 'pins' || f.layer.id === 'dots');
        if (pin) {
          const rec = markerFeatures.find(m => m.id === pin.properties.id);
          if (rec) { openCard(rec); return; }
        }
        const cl = hits.find(f => f.layer.id === 'clusters');
        if (cl) {
          map.easeTo({center: cl.geometry.coordinates, zoom: Math.min(8.4, map.getZoom() + 1.8), duration: reducedMotion.matches ? 0 : 280});
          return;
        }
        const camp = hits.find(f => f.layer.id === 'camp-labels' || f.layer.id === 'camp-line' || f.layer.id === 'camp-fill');
        if (camp) openCampCard(camp.properties);
      });

      map.on('zoomend', () => { layoutMarkers(false); syncURL(); });
      map.on('moveend', () => syncURL());

      window.__gtmapDebug = () => ({
        mapReady: document.body.dataset.mapReady === 'true',
        legacyMode: false,
        tileSize: dprTileSize,
        zoom: Number(map.getZoom().toFixed(2)),
        center: [Number(map.getCenter().lng.toFixed(4)), Number(map.getCenter().lat.toFixed(4))],
        nightMaxZoom: tilesMeta.nightMaxZoom,
        dayMaxZoom: tilesMeta.dayMaxZoom,
        tileRequests,
        z7TileRequests,
        oobSkipped,
        vecLayers: {...vecLayers},
        spiderRunCount,
        displacedGroups: lastDisplaced,
        spiderSpokes: lastSpokes,
        totalMarkers: markerFeatures.length,
        selectedCats: cats.size,
        activePreset,
        hideFound,
        spoilerGate,
        foundCount: found.size,
        campsCount: campsList.length,
        theme: isDayActive() ? 'day' : 'night',
        cardOpen: !card.hidden,
        cardTitle: card.hidden ? '' : (card.querySelector('h2')?.textContent || ''),
      });
    });
  }

  boot();
})();
