/* Leonida Map Module: Layer stack order, theme/visibility sync, feature-state found/hide sync, and styleimagemissing SDF resolver. */
(() => {
  'use strict';

  const LAYER_ORDER = [
    'ocean-bg',
    'basemap-night-layer', 'basemap-day-layer',
    'basemap-relief-night', 'basemap-relief-day',
    'detail-surfaces-fill',
    'counties-fill', 'counties-border',
    'detail-buildings-fill', 'detail-buildings-line',
    'detail-roads-minor', 'detail-roads-street', 'detail-roads-main', 'detail-roads-highway',
    'markers-heat-layer',
    'labels-tier-1', 'labels-tier-2', 'detail-building-labels',
    'markers-dots',
    'detail-camps-fill', 'detail-camps-outline',
    'interiors-clusters', 'interiors-cluster-count', 'interiors-highlight', 'interiors-unclustered',
    'spider-lines', 'spider-centers',
    'clusters-circle', 'clusters-count',
    'pins-highlight', 'pins-unclustered',
    'detail-camps-labels',
    'hunt-route-line', 'hunt-route-stop-circle', 'hunt-route-stop-num',
  ];

  function registerMissingImages(glMap) {
    glMap.on('styleimagemissing', event => {
      const id = event && event.id;
      if (!id || glMap.hasImage(id)) return;
      const size = 48;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const isSdf = id.startsWith('sdf-');
      ctx.clearRect(0, 0, size, size);
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size * 0.38, 0, Math.PI * 2);
      ctx.fillStyle = isSdf ? '#ffffff' : (id.startsWith('cl-') ? '#1f425a' : '#ff6b8b');
      ctx.fill();
      if (!isSdf) {
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#0b1824';
        ctx.stroke();
        const numMatch = /^(?:cl-|nbo-)(\d+\+?)$/.exec(id);
        if (numMatch) {
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 18px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(numMatch[1], size / 2, size / 2 + 1);
        }
      }
      const imgData = ctx.getImageData(0, 0, size, size);
      try {
        glMap.addImage(id, {width: size, height: size, data: imgData.data}, {pixelRatio: 2, sdf: isSdf});
      } catch (_) {}
    });
  }

  function syncThemeLayers(glMap, isDay, showRelief, oceanColors) {
    const vis = (id, on) => { if (glMap.getLayer(id)) glMap.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none'); };
    const setPaint = (id, prop, val) => { if (glMap.getLayer(id)) try { glMap.setPaintProperty(id, prop, val); } catch (_) {} };
    vis('basemap-night-layer', !isDay);
    vis('basemap-day-layer', isDay);
    vis('basemap-relief-night', !isDay && showRelief);
    vis('basemap-relief-day', isDay && showRelief);
    setPaint('ocean-bg', 'background-color', isDay ? (oceanColors?.day || '#025a8e') : (oceanColors?.night || '#030a1a'));
    setPaint('detail-roads-highway', 'line-color', isDay ? '#9b5d00' : '#f5d49f');
    setPaint('detail-roads-main', 'line-color', isDay ? '#334c5c' : '#d7e3eb');
    setPaint('detail-roads-street', 'line-color', isDay ? '#466173' : '#b7ccd8');
    setPaint('detail-roads-minor', 'line-color', isDay ? '#5b7485' : '#9fb5c2');
    setPaint('detail-buildings-fill', 'fill-color', isDay ? '#263f54' : '#c7dcf0');
    setPaint('detail-buildings-line', 'line-color', isDay ? '#1f384c' : '#9fc8e8');
    setPaint('detail-camps-outline', 'line-color', isDay ? '#d49a00' : '#ffd23f');
    setPaint('detail-camps-fill', 'fill-color', isDay ? '#e6a800' : '#ffd23f');
    setPaint('labels-tier-1', 'text-color', isDay ? '#071b2b' : '#e9f6ff');
    setPaint('labels-tier-1', 'text-halo-color', isDay ? '#e6f4fc' : '#06111c');
    setPaint('labels-tier-2', 'text-color', isDay ? '#122b3e' : '#bfd9ea');
    setPaint('labels-tier-2', 'text-halo-color', isDay ? '#e6f4fc' : '#06111c');
  }

  function syncLayerVisibility(glMap, f) {
    const vis = (id, on) => { if (glMap.getLayer(id)) glMap.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none'); };
    vis('basemap-relief-night', !f.isDay && f.showRelief);
    vis('basemap-relief-day', f.isDay && f.showRelief);
    vis('markers-heat-layer', f.showHeat);
    vis('labels-tier-1', f.showLbls);
    vis('labels-tier-2', f.showLbls);
    vis('detail-surfaces-fill', f.showSurfs);
    vis('detail-buildings-fill', f.showBldgs);
    vis('detail-buildings-line', f.showBldgs);
    vis('detail-building-labels', f.showBldgs && f.showLbls);
    vis('detail-roads-highway', f.showRoads);
    vis('detail-roads-main', f.showRoads);
    vis('detail-roads-street', f.showRoads);
    vis('detail-roads-minor', f.showRoads);
    vis('detail-camps-fill', f.showCamps);
    vis('detail-camps-outline', f.showCamps);
    vis('detail-camps-labels', f.showCamps && f.showLbls);
    vis('interiors-clusters', f.showInts);
    vis('interiors-cluster-count', f.showInts);
    vis('interiors-highlight', f.showInts);
    vis('interiors-unclustered', f.showInts);
  }

  function syncFeatureStates(glMap, foundSet, hideFound, idToNum, numToPlace, glFoundIds, glHiddenIds) {
    const sources = ['markers', 'markers-dots'];
    glFoundIds.forEach(nid => {
      const place = numToPlace.get(nid);
      if (!place || !foundSet.has(place.id)) {
        sources.forEach(s => { try { glMap.setFeatureState({source: s, id: nid}, {found: false, hide: false}); } catch (_) {} });
        glFoundIds.delete(nid);
        glHiddenIds.delete(nid);
      }
    });
    foundSet.forEach(id => {
      const nid = idToNum.get(id);
      if (nid) {
        sources.forEach(s => { try { glMap.setFeatureState({source: s, id: nid}, {found: true, hide: hideFound}); } catch (_) {} });
        glFoundIds.add(nid);
        if (hideFound) glHiddenIds.add(nid);
        else glHiddenIds.delete(nid);
      }
    });
  }

  const ns = (window.LeonidaMap = window.LeonidaMap || {});
  ns.layers = {LAYER_ORDER, registerMissingImages, syncThemeLayers, syncLayerVisibility, syncFeatureStates};
  window.LeonidaMapCore = Object.assign(window.LeonidaMapCore || {}, ns.layers);
})();
