/* Standalone gtatown-style MapLibre map (/map-v2): bounded WebP tiles (z0..z6 night, z0..z4 day),
   zoom tiers (clusters -> dots -> pins -> z8 ring spiderfy), promoteId feature-state found/hide,
   yellow dashed camp outlines + labels, instant search palette, URL state, IndexedDB persistence. */
(() => {
  'use strict';
  const UNIT = 65536;
  const SPIDER_AT = 8.0;
  const $ = s => document.querySelector(s);
  const card = $('#card'), filters = $('#filters'), q = $('#q'), results = $('#results'), ftoggle = $('#ftoggle');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const COLORS = {
    Robberies: '#ff7a59',
    'Loot & money': '#ffd23f',
    Collectibles: '#7ee0a6',
    'Vehicles & transport': '#66b7ff',
    Weapons: '#ff92d6',
    Places: '#c6a3ff',
    'Food & nightlife': '#ffb267',
    'Clothes & services': '#8fd8d8',
    Activities: '#b9c6d8',
  };

  const toLL = (x, y) => [
    x / UNIT * 360 - 180,
    Math.atan(Math.sinh(Math.PI * (1 - 2 * y / UNIT))) * 180 / Math.PI,
  ];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  let data, catBy, tilesMeta = null, found = new Set(), hideFound = false, ready = false;
  let markerFeatures = [], campsList = [], basemapLoaded = false, map = null;
  let lastSpiderKey = '', spiderRunCount = 0, lastDisplaced = 0, lastSpokes = 0;

  // IndexedDB persistence under vlad-gta6-map-v1
  const idb = {
    open() {
      return new Promise((ok, no) => {
        try {
          const r = indexedDB.open('vlad-gta6-map-v1', 1);
          r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('kv')) r.result.createObjectStore('kv'); };
          r.onsuccess = () => ok(r.result);
          r.onerror = () => no(r.error);
        } catch (err) { no(err); }
      });
    },
    async get(k) {
      try {
        const db = await this.open();
        return await new Promise(ok => {
          const t = db.transaction('kv').objectStore('kv').get(k);
          t.onsuccess = () => ok(t.result);
          t.onerror = () => ok(null);
        });
      } catch { return null; }
    },
    async set(k, v) {
      try {
        const db = await this.open();
        db.transaction('kv', 'readwrite').objectStore('kv').put(v, k);
      } catch {}
    },
  };

  // URL state: ?v=lng,lat,zoom&cat=...&found=hide&all=1&focus=...
  const params = new URLSearchParams(location.search);
  const explicitCats = params.has('cat');
  const explicitAll = params.get('all') === '1';
  const cats = new Set((params.get('cat') || '').split(',').filter(Boolean));
  const v = (params.get('v') || '').split(',').map(Number);
  if (params.get('found') === 'hide') hideFound = true;
  const focusParam = params.get('focus') || '';

  function isDefaultCats() {
    if (!data) return true;
    const def = data.categories.filter(c => c.on).map(c => c.id);
    return cats.size === def.length && def.every(id => cats.has(id));
  }

  function syncURL() {
    if (!map || !ready) return;
    const c = map.getCenter();
    const p = new URLSearchParams();
    p.set('v', [c.lng.toFixed(4), c.lat.toFixed(4), map.getZoom().toFixed(2)].join(','));
    if (cats.size === data.categories.length) p.set('all', '1');
    else if (!isDefaultCats()) p.set('cat', [...cats].join(','));
    if (hideFound) p.set('found', 'hide');
    history.replaceState(null, '', '/map-v2/?' + p);
  }

  function isVisible(f) { return cats.has(f.c); }
  function colorFor(f) { return COLORS[catBy.get(f.c)?.group] || '#b9c6d8'; }

  function buildBaseFeatures() {
    const out = [];
    for (let i = 0; i < markerFeatures.length; i++) {
      const f = markerFeatures[i];
      if (!isVisible(f)) continue;
      if (hideFound && found.has(f.id)) continue;
      out.push({
        type: 'Feature',
        id: f.id,
        properties: f,
        geometry: {type: 'Point', coordinates: toLL(f.x, f.y)},
      });
    }
    return out;
  }

  // O(n) grid-bucket ring displacement + spiderfy spokes above SPIDER_AT (zoom 8)
  function layoutMarkers(force = false) {
    if (!ready || !map) return;
    const z = map.getZoom();
    const spiderOn = z >= SPIDER_AT;
    const bucketKey = spiderOn ? 's:' + Math.round(z * 2) / 2 : 'n';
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
    if (!map || !ready) return;
    for (let i = 0; i < markerFeatures.length; i++) {
      const id = markerFeatures[i].id;
      const isF = found.has(id);
      if (isF || markerFeatures[i]._wasFound) {
        markerFeatures[i]._wasFound = isF;
        try {
          map.setFeatureState({source: 'markers', id}, {found: isF, hide: hideFound && isF});
        } catch {}
      }
    }
  }

  function openCard(f) {
    if (!f) return;
    const cat = catBy.get(f.c);
    card.hidden = false;
    card.innerHTML = `<button class="close" type="button" aria-label="Close">✕</button>
      <span class="meta">${esc(cat?.group || '')} · ${esc(f.a || 'Leonida')} · ${esc(f.ev === 'confirmed' ? 'Confirmed' : 'Likely')}</span>
      <h2>${esc(f.n)}</h2>
      <p>${esc(f.d || (cat?.name || f.c || '').replace(/-/g, ' '))}</p>
      ${f.ph ? `<img src="${esc(f.ph)}" alt="" loading="lazy">` : ''}
      ${f.s ? `<p><a href="${esc(f.s)}" target="_blank" rel="noopener noreferrer">Open original source ↗</a></p>` : ''}
      <div class="row">
        <button type="button" id="mark" aria-pressed="${found.has(f.id)}">${found.has(f.id) ? '✓ Found (unmark)' : 'Mark found'}</button>
        <button type="button" id="copy-pin">Copy pin link</button>
      </div>`;
    card.querySelector('.close').onclick = () => { card.hidden = true; };
    card.querySelector('#mark').onclick = e => {
      found.has(f.id) ? found.delete(f.id) : found.add(f.id);
      idb.set('found', [...found]);
      e.target.textContent = found.has(f.id) ? '✓ Found (unmark)' : 'Mark found';
      e.target.setAttribute('aria-pressed', String(found.has(f.id)));
      if (hideFound) layoutMarkers(true);
      else applyFeatureStates();
      updateStat();
    };
    card.querySelector('#copy-pin').onclick = async e => {
      const u = new URL(location.href);
      u.searchParams.set('focus', f.id);
      try { await navigator.clipboard.writeText(u.href); e.target.textContent = 'Copied!'; setTimeout(() => { e.target.textContent = 'Copy pin link'; }, 1200); } catch {}
    };
  }

  function openCampCard(props) {
    card.hidden = false;
    card.innerHTML = `<button class="close" type="button" aria-label="Close">✕</button>
      <span class="meta">ENEMY CAMP · ${esc(props.members || 0)} MEMBER PINS</span>
      <h2>${esc(props.n)}</h2>
      <p>Gang operation proximity hull derived from nearby Open GTA 6 Map markers — not a traced territory border.</p>
      ${props.s ? `<p><a href="${esc(props.s)}" target="_blank" rel="noopener noreferrer">Open source ↗</a></p>` : ''}`;
    card.querySelector('.close').onclick = () => { card.hidden = true; };
  }

  function updateStat() {
    const el = filters.querySelector('.stat');
    if (!el || !data) return;
    let vis = 0;
    for (let i = 0; i < markerFeatures.length; i++) {
      const m = markerFeatures[i];
      if (cats.has(m.c) && !(hideFound && found.has(m.id))) vis++;
    }
    el.textContent = `${vis.toLocaleString()} of ${markerFeatures.length.toLocaleString()} pins · ${found.size} found`;
  }

  function drawFilters() {
    const groups = new Map();
    for (const c of data.categories) {
      if (!groups.has(c.group)) groups.set(c.group, []);
      groups.get(c.group).push(c);
    }
    filters.innerHTML = `<div class="tools">
      <button id="defon" type="button">Default</button>
      <button id="allon" type="button">All</button>
      <button id="alloff" type="button">None</button>
      <button id="hide" type="button" aria-pressed="${hideFound}">${hideFound ? 'Show found' : 'Hide found'}</button>
    </div><div class="stat"></div>`;
    for (const [group, list] of [...groups].sort((a, b) => a[0].localeCompare(b[0]))) {
      const h = document.createElement('h2');
      h.textContent = group;
      filters.append(h);
      for (const c of list.sort((a, b) => a.id.localeCompare(b.id))) {
        const l = document.createElement('label');
        l.innerHTML = `<input type="checkbox" ${cats.has(c.id) ? 'checked' : ''}><span>${esc(c.name)}</span><span class="cnt">${c.count}</span>`;
        l.querySelector('input').onchange = e => {
          e.target.checked ? cats.add(c.id) : cats.delete(c.id);
          layoutMarkers(true);
          updateStat();
          syncURL();
        };
        filters.append(l);
      }
    }
    filters.querySelector('#defon').onclick = () => {
      cats.clear();
      data.categories.forEach(c => { if (c.on) cats.add(c.id); });
      drawFilters(); layoutMarkers(true); syncURL();
    };
    filters.querySelector('#allon').onclick = () => {
      data.categories.forEach(c => cats.add(c.id));
      drawFilters(); layoutMarkers(true); syncURL();
    };
    filters.querySelector('#alloff').onclick = () => {
      cats.clear();
      drawFilters(); layoutMarkers(true); syncURL();
    };
    filters.querySelector('#hide').onclick = () => {
      hideFound = !hideFound;
      drawFilters(); layoutMarkers(true); syncURL();
    };
    updateStat();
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
      map.flyTo({center: [hit.cx, hit.cy], zoom: 6, duration: reducedMotion.matches ? 0 : 400});
      openCampCard(hit);
      return;
    }
    if (!cats.has(hit.c)) { cats.add(hit.c); drawFilters(); }
    if (hideFound && found.has(hit.id)) { hideFound = false; drawFilters(); }
    layoutMarkers(true);
    q.value = hit.n;
    map.flyTo({center: toLL(hit.x, hit.y), zoom: 8.2, duration: reducedMotion.matches ? 0 : 400});
    openCard(hit);
  }
  function search(term) {
    const t = term.trim().toLowerCase();
    if (t.length < 2 || !data) { closeResults(); return; }
    const campHits = campsList.filter(c => c.n.toLowerCase().includes(t)).slice(0, 3).map(c => ({...c, isCamp: true}));
    const pinHits = markerFeatures.filter(m => m.n.toLowerCase().includes(t) || (m.a && m.a.toLowerCase().includes(t))).slice(0, 12 - campHits.length);
    paletteHits = [...campHits, ...pinHits];
    paletteIdx = -1;
    results.hidden = false;
    q.setAttribute('aria-expanded', 'true');
    results.innerHTML = paletteHits.map((m, i) =>
      `<button type="button" role="option" aria-selected="false" data-i="${i}">${esc(m.n)}<small>${m.isCamp ? 'Enemy camp outline' : esc((catBy.get(m.c)?.name || m.c) + (m.a ? ' · ' + m.a : ''))}</small></button>`
    ).join('') || '<button type="button" disabled>No matches</button>';
    for (const b of results.querySelectorAll('button[data-i]')) {
      b.onclick = () => pickHit(paletteHits[Number(b.dataset.i)]);
    }
  }

  // Boot sequence: load data + tiles-meta, register bounded gtatile:// protocol, init MapLibre
  async function boot() {
    const [dataRes, campsRes, styleRes] = await Promise.all([
      fetch('/map-v2/assets/data.json'),
      fetch('/map-v2/assets/camps.geojson'),
      fetch('/map-v2/assets/style.json'),
    ]);
    data = await dataRes.json();
    const campsFc = await campsRes.json();
    campsList = (campsFc.features || []).map(f => f.properties);
    const styleJson = await styleRes.json();
    tilesMeta = await (await fetch(data.tilesMetaUrl || '/map/tiles/detailed-v2/tiles-meta.json')).json();

    const availNight = {};
    const availDay = {};
    Object.entries(tilesMeta.available || {}).forEach(([z, arr]) => { availNight[z] = new Set(arr); });
    Object.entries(tilesMeta.availableDay || {}).forEach(([z, arr]) => { availDay[z] = new Set(arr); });
    const blankPng = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='), c => c.charCodeAt(0));
    let tileRequests = 0, oobSkipped = 0;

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
      for (let attempt = 0; attempt <= 4; attempt++) {
        if (abortCtrl?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
        try {
          tileRequests++;
          const res = await fetch(fetchUrl, {signal: abortCtrl?.signal});
          if (res.ok) {
            const buf = await res.arrayBuffer();
            if (!basemapLoaded) {
              basemapLoaded = true;
              document.body.dataset.mapReady = 'true';
            }
            return {data: buf};
          }
          if (res.status === 404) { oobSkipped++; return {data: blankPng.buffer.slice(0)}; }
        } catch (err) {
          if (err?.name === 'AbortError') throw err;
        }
        if (attempt < 4) await new Promise(r => setTimeout(r, 1200 * (attempt + 1)));
      }
      return {data: blankPng.buffer.slice(0)};
    });

    const dprTileSize = (window.devicePixelRatio || 1) > 1.25 ? 256 : 512;
    styleJson.sources.base.tileSize = dprTileSize;
    styleJson.sources.baseDay.tileSize = dprTileSize;
    styleJson.sources.base.maxzoom = tilesMeta.nightMaxZoom || 6;
    styleJson.sources.baseDay.maxzoom = tilesMeta.dayMaxZoom || 4;
    if (tilesMeta.bounds) {
      styleJson.sources.base.bounds = tilesMeta.bounds;
      styleJson.sources.baseDay.bounds = tilesMeta.bounds;
    }

    map = new maplibregl.Map({
      container: 'map',
      style: styleJson,
      center: v.length === 3 && v.every(Number.isFinite) ? [v[0], v[1]] : [-39.24, 8.6],
      zoom: v.length === 3 && Number.isFinite(v[2]) ? Math.max(0, Math.min(9, v[2])) : 2.6,
      minZoom: 0,
      maxZoom: 9,
      maxBounds: [[-165, -80], [110, 82]],
      dragRotate: false,
      pitchWithRotate: false,
      renderWorldCopies: false,
      attributionControl: false,
    });
    window.gtmap = map;
    map.addControl(new maplibregl.NavigationControl({showCompass: false}), 'bottom-right');

    map.on('load', async () => {
      catBy = new Map(data.categories.map(c => [c.id, c]));
      found = new Set((await idb.get('found')) || []);
      markerFeatures = data.markers.map(m => ({...m, color: colorFor(m)}));

      if (explicitAll) {
        data.categories.forEach(c => cats.add(c.id));
      } else if (!explicitCats) {
        data.categories.forEach(c => { if (c.on) cats.add(c.id); });
      }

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
      layoutMarkers(true);

      if (focusParam) {
        const hitPin = markerFeatures.find(m => m.id === focusParam);
        const hitCamp = campsList.find(c => c.id === focusParam);
        if (hitPin) {
          if (!cats.has(hitPin.c)) { cats.add(hitPin.c); drawFilters(); layoutMarkers(true); }
          map.jumpTo({center: toLL(hitPin.x, hitPin.y), zoom: Math.max(map.getZoom(), 7.5)});
          openCard(hitPin);
        } else if (hitCamp) {
          map.jumpTo({center: [hitCamp.cx, hitCamp.cy], zoom: 5.5});
          openCampCard(hitCamp);
        }
      }

      const pointerLayers = ['pins', 'dots', 'clusters', 'camp-line', 'camp-labels'];
      pointerLayers.forEach(l => {
        map.on('mouseenter', l, () => { map.getCanvas().style.cursor = 'pointer'; });
        map.on('mouseleave', l, () => { map.getCanvas().style.cursor = ''; });
      });

      map.on('click', e => {
        const hits = map.queryRenderedFeatures(e.point, {layers: ['pins', 'dots', 'clusters', 'camp-labels', 'camp-line', 'camp-fill']});
        if (!hits.length) { card.hidden = true; return; }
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
        tileSize: dprTileSize,
        zoom: Number(map.getZoom().toFixed(2)),
        center: [Number(map.getCenter().lng.toFixed(4)), Number(map.getCenter().lat.toFixed(4))],
        nightMaxZoom: tilesMeta.nightMaxZoom,
        dayMaxZoom: tilesMeta.dayMaxZoom,
        tileRequests,
        oobSkipped,
        spiderRunCount,
        displacedGroups: lastDisplaced,
        spiderSpokes: lastSpokes,
        selectedCats: cats.size,
        hideFound,
        foundCount: found.size,
        campsCount: campsList.length,
        theme: map.getLayoutProperty('base-day', 'visibility') === 'visible' ? 'day' : 'night',
      });
    });

    $('#theme').onclick = e => {
      const day = map.getLayoutProperty('base-day', 'visibility') !== 'visible';
      map.setLayoutProperty('base-day', 'visibility', day ? 'visible' : 'none');
      map.setPaintProperty('sea', 'background-color', day ? '#025a8e' : '#030a1a');
      e.target.textContent = day ? 'Night' : 'Day';
      e.target.setAttribute('aria-pressed', String(day));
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
    document.addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key;
      if (k === '/') { e.preventDefault(); q.focus(); q.select(); }
      else if (k === '0') map.easeTo({center: [-39.24, 8.6], zoom: 2.6, duration: reducedMotion.matches ? 0 : 250});
      else if (k === '+' || k === '=') map.zoomIn({duration: reducedMotion.matches ? 0 : 180});
      else if (k === '-') map.zoomOut({duration: reducedMotion.matches ? 0 : 180});
      else if (k.startsWith('Arrow')) {
        e.preventDefault();
        map.panBy([k === 'ArrowLeft' ? -120 : k === 'ArrowRight' ? 120 : 0, k === 'ArrowUp' ? -120 : k === 'ArrowDown' ? 120 : 0], {duration: reducedMotion.matches ? 0 : 120});
      }
    });
  }

  boot();
})();
