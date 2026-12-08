/* Leonida Map Module: URL state codec (?v, cat, type, show, found, all, sub, heat, focus, legacy) & offline SVG QR encoder. */
(() => {
  'use strict';

  function parseUrlState(searchStr, hashStr) {
    const q = new URLSearchParams(searchStr || '');
    const state = {
      hasExplicitQuery: false,
      legacy: q.get('legacy') === '1' || q.get('legacy') === 'true' || q.get('engine') === 'dom',
      v: null,
      cat: null,
      type: q.get('type') || '',
      show: null,
      found: q.get('found') || '',
      all: q.get('all') === '1' || q.get('all') === 'true' || q.get('show') === 'all',
      sub: null,
      heat: q.get('heat') === '1' || q.get('heat') === 'true',
      focus: q.get('focus') || q.get('place') || '',
      preset: q.get('preset') || '',
    };

    const rawV = q.get('v');
    if (rawV) {
      const parts = rawV.split(',').map(Number);
      if (parts.length === 3 && parts.every(Number.isFinite)) {
        state.v = {lng: parts[0], lat: parts[1], zoom: parts[2]};
        state.hasExplicitQuery = true;
      }
    }
    if (q.has('cat')) {
      state.cat = q.get('cat').split(',').map(s => s.trim()).filter(Boolean);
      state.hasExplicitQuery = true;
    }
    if (q.has('sub')) {
      state.sub = q.get('sub').split(',').map(s => s.trim()).filter(Boolean);
      state.hasExplicitQuery = true;
    }
    if (q.has('show') && q.get('show') !== 'all') {
      state.show = q.get('show').split(',').map(s => s.trim()).filter(Boolean);
      state.hasExplicitQuery = true;
    }
    if (state.type || state.found || state.all || state.heat || state.focus || state.preset) {
      state.hasExplicitQuery = true;
    }

    // Legacy hash fallback (#z=..&lat=..&lng=..&sel=.. or #map-<id>)
    const cleanHash = String(hashStr || '').replace(/^#/, '');
    if (cleanHash) {
      if (cleanHash.includes('=')) {
        const qp = cleanHash.startsWith('read/field-map?') ? cleanHash.slice('read/field-map?'.length) : cleanHash;
        if (!cleanHash.startsWith('read/') || cleanHash.startsWith('read/field-map?')) {
          const hp = new URLSearchParams(qp);
          if (!state.v && hp.has('z') && hp.has('lat') && hp.has('lng')) {
            const lng = Number(hp.get('lng')), lat = Number(hp.get('lat')), zoom = Number(hp.get('z'));
            if (Number.isFinite(lng) && Number.isFinite(lat) && Number.isFinite(zoom)) {
              state.v = {lng, lat, zoom};
            }
          }
          if (!state.focus && (hp.get('sel') || hp.get('place'))) state.focus = hp.get('sel') || hp.get('place');
          if (!state.preset && hp.get('preset')) state.preset = hp.get('preset');
          if (!state.type && hp.get('confirmed') === '1') state.type = 'confirmed';
        }
      } else if (/^(?:read\/)?map-/.test(cleanHash) && !state.focus) {
        state.focus = cleanHash.replace(/^(?:read\/)?map-/, '');
      }
    }
    return state;
  }

  function serializeUrlState(opts) {
    const q = new URLSearchParams();
    if (opts.legacy) q.set('legacy', '1');
    if (opts.v && Number.isFinite(opts.v.lng) && Number.isFinite(opts.v.lat) && Number.isFinite(opts.v.zoom)) {
      q.set('v', opts.v.lng.toFixed(2) + ',' + opts.v.lat.toFixed(2) + ',' + opts.v.zoom.toFixed(2));
    }
    if (opts.all) {
      q.set('all', '1');
    } else if (Array.isArray(opts.cat) && opts.cat.length && !opts.isDefaultCats) {
      q.set('cat', opts.cat.join(','));
    }
    if (opts.type && opts.type !== 'all') q.set('type', opts.type);
    if (Array.isArray(opts.show) && !opts.isDefaultShow) q.set('show', opts.show.join(','));
    if (opts.found && opts.found !== 'fade') q.set('found', opts.found);
    if (Array.isArray(opts.sub) && opts.sub.length) q.set('sub', opts.sub.join(','));
    if (opts.heat) q.set('heat', '1');
    if (opts.focus) q.set('focus', opts.focus);
    return q.toString();
  }

  // Zero-dependency ISO/IEC 18004 QR Code SVG generator (Byte mode, ECC Level L, V1..V10)
  const QR_SPEC = [
    null,
    [1, 21, 19, 7, 1, 19, []],
    [2, 25, 34, 10, 1, 34, [6, 18]],
    [3, 29, 55, 15, 1, 55, [6, 22]],
    [4, 33, 80, 20, 1, 80, [6, 26]],
    [5, 37, 108, 26, 1, 108, [6, 30]],
    [6, 41, 136, 18, 2, 68, [6, 34]],
    [7, 45, 156, 20, 2, 78, [6, 22, 38]],
    [8, 49, 194, 24, 2, 97, [6, 24, 42]],
    [9, 53, 232, 30, 2, 116, [6, 26, 46]],
    [10, 57, 274, 18, 4, 68, [6, 28, 50]],
  ];

  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (() => {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();

  function gfMul(a, b) {
    return (a === 0 || b === 0) ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGenerator(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], GF_EXP[i]);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecLen) {
    const gen = rsGenerator(ecLen);
    const out = new Uint8Array(data.length + ecLen);
    out.set(data);
    for (let i = 0; i < data.length; i++) {
      const factor = out[i];
      if (factor !== 0) {
        for (let j = 0; j < gen.length; j++) out[i + j] ^= gfMul(gen[j], factor);
      }
    }
    return out.slice(data.length);
  }

  function bchFormat(bits5) {
    let d = bits5 << 10;
    for (let i = 14; i >= 10; i--) if ((d >> i) & 1) d ^= 0x537 << (i - 10);
    return ((bits5 << 10) | d) ^ 0x5412;
  }

  function bchVersion(ver) {
    let d = ver << 12;
    for (let i = 17; i >= 12; i--) if ((d >> i) & 1) d ^= 0x1f25 << (i - 12);
    return (ver << 12) | d;
  }

  function renderQrSvg(text, label = 'QR code for map share link') {
    const bytes = new TextEncoder().encode(String(text || ''));
    let ver = 0;
    for (let v = 1; v <= 10; v++) {
      const headerBytes = v < 10 ? 2 : 3;
      if (bytes.length + headerBytes <= QR_SPEC[v][2]) { ver = v; break; }
    }
    if (!ver) return '';

    const [, size, totalData, ecPerBlock, numBlocks, blockLen, align] = QR_SPEC[ver];
    const bits = [];
    const pushBits = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
    pushBits(0b0100, 4);
    pushBits(bytes.length, ver < 10 ? 8 : 16);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
    const maxBits = totalData * 8;
    pushBits(0, Math.min(4, maxBits - bits.length));
    while (bits.length % 8) bits.push(0);
    const codewords = new Uint8Array(totalData);
    let cwIdx = 0;
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      codewords[cwIdx++] = b;
    }
    const pad = [0xec, 0x11];
    let pIdx = 0;
    while (cwIdx < totalData) codewords[cwIdx++] = pad[pIdx++ & 1];

    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    const longBlocks = totalData % numBlocks;
    const shortBlocks = numBlocks - longBlocks;
    for (let b = 0; b < numBlocks; b++) {
      const len = b < shortBlocks ? blockLen : blockLen + 1;
      const slice = codewords.slice(offset, offset + len);
      offset += len;
      dataBlocks.push(slice);
      ecBlocks.push(rsEncode(slice, ecPerBlock));
    }

    const interleaved = [];
    const maxDataLen = blockLen + (longBlocks ? 1 : 0);
    for (let i = 0; i < maxDataLen; i++) {
      for (let b = 0; b < numBlocks; b++) if (i < dataBlocks[b].length) interleaved.push(dataBlocks[b][i]);
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (let b = 0; b < numBlocks; b++) interleaved.push(ecBlocks[b][i]);
    }

    const grid = Array.from({length: size}, () => new Int8Array(size).fill(-1));
    const reserved = Array.from({length: size}, () => new Uint8Array(size));
    const setMod = (r, c, v) => {
      if (r >= 0 && r < size && c >= 0 && c < size) { grid[r][c] = v ? 1 : 0; reserved[r][c] = 1; }
    };

    const drawFinder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const on = (r >= 0 && r <= 6 && c >= 0 && c <= 6) &&
            (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
          setMod(r0 + r, c0 + c, on);
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    for (let i = 0; i < align.length; i++) {
      for (let j = 0; j < align.length; j++) {
        const ar = align[i], ac = align[j];
        if (reserved[ar][ac]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            setMod(ar + dr, ac + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
          }
        }
      }
    }

    for (let i = 8; i < size - 8; i++) {
      setMod(6, i, (i & 1) === 0);
      setMod(i, 6, (i & 1) === 0);
    }
    setMod(size - 8, 8, 1);

    for (let i = 0; i < 9; i++) {
      if (!reserved[8][i]) reserved[8][i] = 1;
      if (!reserved[i][8]) reserved[i][8] = 1;
    }
    for (let i = size - 8; i < size; i++) {
      reserved[8][i] = 1;
      reserved[i][8] = 1;
    }
    if (ver >= 7) {
      const vBits = bchVersion(ver);
      for (let i = 0; i < 18; i++) {
        const bit = (vBits >> i) & 1;
        const r = Math.floor(i / 3), c = size - 11 + (i % 3);
        setMod(r, c, bit);
        setMod(c, r, bit);
      }
    }

    const msgBits = [];
    for (let i = 0; i < interleaved.length; i++) {
      for (let b = 7; b >= 0; b--) msgBits.push((interleaved[i] >> b) & 1);
    }
    let bi = 0, up = true;
    for (let col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < size; step++) {
        const r = up ? size - 1 - step : step;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (!reserved[r][c]) {
            const bit = bi < msgBits.length ? msgBits[bi++] : 0;
            grid[r][c] = bit ^ (((r + c) & 1) === 0 ? 1 : 0);
          }
        }
      }
      up = !up;
    }

    const fmt = bchFormat(0b01000);
    const fmtCoords1 = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
    for (let i = 0; i < 15; i++) {
      const bit = (fmt >> (14 - i)) & 1;
      const [r1, c1] = fmtCoords1[i];
      grid[r1][c1] = bit;
      if (i < 7) grid[size - 1 - i][8] = bit;
      else grid[8][size - 15 + i] = bit;
    }

    const qz = 3;
    const vb = size + qz * 2;
    let d = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] === 1) d += `M${c + qz},${r + qz}h1v1h-1z`;
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vb} ${vb}" width="176" height="176" role="img" aria-label="${label.replace(/"/g, '&quot;')}"><rect width="${vb}" height="${vb}" fill="#ffffff" rx="2"/><path d="${d}" fill="#0a0f14"/></svg>`;
  }

  const ns = (window.LeonidaMap = window.LeonidaMap || {});
  ns.url = {parseUrlState, serializeUrlState, renderQrSvg};
  window.LeonidaMapCore = Object.assign(window.LeonidaMapCore || {}, ns.url);
})();
