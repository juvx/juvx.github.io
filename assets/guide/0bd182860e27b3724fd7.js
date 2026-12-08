/* Leonida Map Module: Grid-bucket clustering, concentric ring displacement, spiderfy, Mercator math, and compact marker unpacker. */
(() => {
  'use strict';

  const OVERLAP_FROM = 6.0;
  const SPIDER_TIGHT_AT = 8.0;
  const CELL_PX = 26;
  const CELL_PX_STREET = 18;
  const CLUSTER_CELL_PX = 44;
  const RING_RAD_PX = 22;

  const xyToLngLat = (x, y) => [
    x * 360 - 180,
    (180 / Math.PI) * Math.atan(Math.sinh(Math.PI * (1 - 2 * y)))
  ];

  const lngLatToXy = (lng, lat) => {
    const sin = Math.sin((lat * Math.PI) / 180);
    return [
      (lng + 180) / 360,
      0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)
    ];
  };

  function tierForZoom(z) {
    if (z < 1.8) return 0; // Counties + Tier-1 labels
    if (z < 3.8) return 1; // Counties + labels + colored dots + regional clusters
    if (z < OVERLAP_FROM) return 2; // Grid clusters + unclustered single pins
    return 3; // Full pins with O(n) grid-bucket ring displacement / spiderfy (tight street grid at z >= 8)
  }

  function tierLabel(tier) {
    if (tier === 0) return 'Counties & regions';
    if (tier === 1) return 'Overview dots';
    if (tier === 2) return 'Grid clusters';
    return 'Displaced pins';
  }

  // Unpack compact markers.json rows via its dynamic `fields` schema
  function unpackMarkers(payload) {
    if (!payload || !Array.isArray(payload.fields) || !Array.isArray(payload.rows)) return null;
    const f = payload.fields;
    const idx = {};
    for (let i = 0; i < f.length; i++) idx[f[i]] = i;
    const space = Number(payload.coordSpace) || 65536;
    const cats = payload.categories || {};
    const places = new Array(payload.rows.length);

    for (let i = 0; i < payload.rows.length; i++) {
      const r = payload.rows[i];
      const flags = Number(r[idx.flags] || 0);
      const ix = r[idx.x];
      const iy = r[idx.y];
      const catId = r[idx.cat] || 'other';
      const cm = cats[catId] || {};
      const chapter = (flags >> 6) & 7;
      const isFlagged = !!(flags & 4);
      const isConfirmed = !!(flags & 1) && !isFlagged;
      places[i] = {
        id: r[idx.id],
        slug: r[idx.slug] || r[idx.id],
        category: catId,
        group: cm.group || 'Other',
        name: r[idx.name] || r[idx.id],
        x: typeof ix === 'number' ? ix / space : undefined,
        y: typeof iy === 'number' ? iy / space : undefined,
        district: r[idx.area] || '',
        evidence: isConfirmed ? 'confirmed' : 'likely',
        spoiler: !!(flags & 2),
        verificationFlags: isFlagged ? ['flagged'] : undefined,
        interiorSnapped: !!(flags & 8),
        hasPhoto: !!(flags & 16),
        origin: (flags & 32) ? 'guide' : 'community',
        chapter: chapter || undefined,
        page: r[idx.page] || '',
        photo: r[idx.photo] || '',
        subtype: r[idx.sub] || 'other',
        video: r[idx.vid] || '',
        description: r[idx.note] || '',
        source: r[idx.go] || '',
        _color: cm.color || '#7ff6dd',
        _icon: cm.icon || 'pin-place',
      };
    }
    return {
      places,
      categories: cats,
      subtypes: payload.subtypes || {},
      coordSpace: space,
    };
  }

  function ringOffsetPx(k, n, baseR = RING_RAD_PX) {
    if (n <= 1) return [0, 0];
    if (n <= 8) {
      const a = (2 * Math.PI * k) / n - Math.PI / 2;
      const r = Math.max(baseR, (26 * n) / (2 * Math.PI));
      return [Math.cos(a) * r, Math.sin(a) * r];
    }
    const r1 = Math.max(baseR, (26 * 8) / (2 * Math.PI));
    if (k < 8) {
      const a = (2 * Math.PI * k) / 8 - Math.PI / 2;
      return [Math.cos(a) * r1, Math.sin(a) * r1];
    }
    const rem = k - 8;
    const ring2Count = Math.min(14, n - 8);
    const r2 = Math.max(r1 + 28, (26 * ring2Count) / (2 * Math.PI));
    if (rem < 14) {
      const a = (2 * Math.PI * rem) / ring2Count - Math.PI / 2 + 0.22;
      return [Math.cos(a) * r2, Math.sin(a) * r2];
    }
    const rem2 = rem - 14;
    const ring3Count = Math.max(1, n - 22);
    const r3 = Math.max(r2 + 28, (26 * ring3Count) / (2 * Math.PI));
    const a = (2 * Math.PI * rem2) / ring3Count - Math.PI / 2;
    return [Math.cos(a) * r3, Math.sin(a) * r3];
  }

  function makePinFeature(place, lng, lat, opts) {
    const isFound = opts.foundSet.has(place.id);
    return {
      type: 'Feature',
      id: place._featId,
      geometry: {type: 'Point', coordinates: [lng, lat]},
      properties: {
        placeId: place.id,
        name: opts.displayName(place),
        icon: opts.iconFor(place),
        color: opts.colorFor(place),
        found: isFound,
        evidence: place.evidence || 'likely',
        displaced: !!opts.displaced,
        groupSize: opts.groupSize || 1,
      },
    };
  }

  function layoutGridPins(items, zoom, opts) {
    const z = Math.max(0, Math.min(9, Number(zoom) || 2.3));
    const tier = tierForZoom(z);
    const ws = 512 * Math.pow(2, z);
    const dots = [];
    const clusters = [];
    const markers = [];
    const spiderLines = [];
    const spiderCenters = [];
    let displacedGroups = 0;

    const activeSpiderIds = new Set(opts.activeSpider?.ids || []);
    const activeSpiderItems = [];

    if (tier <= 1) {
      for (let i = 0; i < items.length; i++) {
        const p = items[i];
        const [lng, lat] = xyToLngLat(p.x, p.y);
        dots.push({
          type: 'Feature',
          id: p._featId,
          geometry: {type: 'Point', coordinates: [lng, lat]},
          properties: {
            placeId: p.id,
            color: opts.colorFor(p),
            found: opts.foundSet.has(p.id),
          },
        });
      }
      if (tier === 0) {
        return {
          tier,
          displacedGroups: 0,
          dotsFc: {type: 'FeatureCollection', features: dots},
          clustersFc: {type: 'FeatureCollection', features: []},
          markersFc: {type: 'FeatureCollection', features: []},
          spiderLinesFc: {type: 'FeatureCollection', features: []},
          spiderCentersFc: {type: 'FeatureCollection', features: []},
        };
      }
    }

    const normalItems = [];
    for (let i = 0; i < items.length; i++) {
      const p = items[i];
      if (activeSpiderIds.has(p.id)) activeSpiderItems.push(p);
      else normalItems.push(p);
    }

    const cellPx = tier >= 3 ? (z >= SPIDER_TIGHT_AT ? CELL_PX_STREET : CELL_PX) : (tier === 2 ? CLUSTER_CELL_PX : 56);
    const buckets = new Map();
    for (let i = 0; i < normalItems.length; i++) {
      const p = normalItems[i];
      const gx = Math.floor((p.x * ws) / cellPx);
      const gy = Math.floor((p.y * ws) / cellPx);
      const key = gx + ':' + gy;
      let list = buckets.get(key);
      if (!list) { list = []; buckets.set(key, list); }
      list.push(p);
    }

    let clusterSeq = 1;
    buckets.forEach((group, cellKey) => {
      if (group.length === 1) {
        if (tier >= 2) {
          const p = group[0];
          const [lng, lat] = xyToLngLat(p.x, p.y);
          markers.push(makePinFeature(p, lng, lat, opts));
        }
        return;
      }

      let sx = 0, sy = 0, foundCount = 0;
      for (let i = 0; i < group.length; i++) {
        sx += group[i].x;
        sy += group[i].y;
        if (opts.foundSet.has(group[i].id)) foundCount++;
      }
      const cx = sx / group.length;
      const cy = sy / group.length;
      const [clng, clat] = xyToLngLat(cx, cy);

      if (tier >= 3) {
        displacedGroups++;
        const centerPxX = cx * ws;
        const centerPxY = cy * ws;
        spiderCenters.push({
          type: 'Feature',
          geometry: {type: 'Point', coordinates: [clng, clat]},
          properties: {count: group.length, cellKey},
        });
        for (let k = 0; k < group.length; k++) {
          const p = group[k];
          const [dx, dy] = ringOffsetPx(k, group.length, RING_RAD_PX);
          const nx = Math.max(0.0001, Math.min(0.9999, (centerPxX + dx) / ws));
          const ny = Math.max(0.0001, Math.min(0.9999, (centerPxY + dy) / ws));
          const [plng, plat] = xyToLngLat(nx, ny);
          markers.push(makePinFeature(p, plng, plat, {...opts, displaced: true, groupSize: group.length}));
          spiderLines.push({
            type: 'Feature',
            geometry: {type: 'LineString', coordinates: [[clng, clat], [plng, plat]]},
            properties: {placeId: p.id},
          });
        }
      } else {
        clusters.push({
          type: 'Feature',
          id: 500000 + clusterSeq++,
          geometry: {type: 'Point', coordinates: [clng, clat]},
          properties: {
            cluster: true,
            cellKey,
            point_count: group.length,
            foundCount,
            cx,
            cy,
            memberIds: group.map(p => p.id).join(','),
          },
        });
      }
    });

    if (activeSpiderItems.length >= 2) {
      displacedGroups++;
      const cx = opts.activeSpider.cx ?? (activeSpiderItems.reduce((a, p) => a + p.x, 0) / activeSpiderItems.length);
      const cy = opts.activeSpider.cy ?? (activeSpiderItems.reduce((a, p) => a + p.y, 0) / activeSpiderItems.length);
      const [clng, clat] = xyToLngLat(cx, cy);
      const centerPxX = cx * ws;
      const centerPxY = cy * ws;
      spiderCenters.push({
        type: 'Feature',
        geometry: {type: 'Point', coordinates: [clng, clat]},
        properties: {count: activeSpiderItems.length, active: true},
      });
      for (let k = 0; k < activeSpiderItems.length; k++) {
        const p = activeSpiderItems[k];
        const [dx, dy] = ringOffsetPx(k, activeSpiderItems.length, RING_RAD_PX + 4);
        const nx = Math.max(0.0001, Math.min(0.9999, (centerPxX + dx) / ws));
        const ny = Math.max(0.0001, Math.min(0.9999, (centerPxY + dy) / ws));
        const [plng, plat] = xyToLngLat(nx, ny);
        markers.push(makePinFeature(p, plng, plat, {...opts, displaced: true, groupSize: activeSpiderItems.length}));
        spiderLines.push({
          type: 'Feature',
          geometry: {type: 'LineString', coordinates: [[clng, clat], [plng, plat]]},
          properties: {placeId: p.id, active: true},
        });
      }
    } else if (activeSpiderItems.length === 1) {
      const p = activeSpiderItems[0];
      const [lng, lat] = xyToLngLat(p.x, p.y);
      markers.push(makePinFeature(p, lng, lat, opts));
    }

    return {
      tier,
      displacedGroups,
      dotsFc: {type: 'FeatureCollection', features: dots},
      clustersFc: {type: 'FeatureCollection', features: clusters},
      markersFc: {type: 'FeatureCollection', features: markers},
      spiderLinesFc: {type: 'FeatureCollection', features: spiderLines},
      spiderCentersFc: {type: 'FeatureCollection', features: spiderCenters},
    };
  }

  const ns = (window.LeonidaMap = window.LeonidaMap || {});
  ns.cluster = {
    OVERLAP_FROM,
    SPIDER_TIGHT_AT,
    CELL_PX,
    CELL_PX_STREET,
    CLUSTER_CELL_PX,
    RING_RAD_PX,
    xyToLngLat,
    lngLatToXy,
    tierForZoom,
    tierLabel,
    unpackMarkers,
    layoutGridPins,
  };
  window.LeonidaMapCore = Object.assign(window.LeonidaMapCore || {}, ns.cluster);
})();
