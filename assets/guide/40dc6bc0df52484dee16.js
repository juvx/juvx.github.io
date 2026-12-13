(()=>{'use strict';
const $=x=>document.getElementById(x), CHECK='vlad-gta6-checks-v1', PREF='vlad-gta6-gpt-ui-v1';
const data=JSON.parse($('guide-search-index').textContent), origin=JSON.parse($('guide-state').textContent).web_url;
const url=p=>location.protocol==='file:'?origin+p:(location.pathname==='/complete/'?origin+p:p);
let toastTimer;function say(t){if(!$('toast'))return;clearTimeout(toastTimer);$('toast').textContent=t;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,4500)}
function read(k,f){try{return JSON.parse(localStorage.getItem(k))||f}catch{return f}}function write(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{say('Storage unavailable. Changes last only while this page stays open.');return false}}
let saved=read(CHECK,{}),prefs=read(PREF,{large:false,favorites:[]});if(!saved||Array.isArray(saved)||typeof saved!=='object')saved={};if(!prefs||typeof prefs!=='object')prefs={};if(!Array.isArray(prefs.favorites))prefs.favorites=[];
function progress(){document.querySelectorAll('[data-save]').forEach(x=>x.checked=saved[x.dataset.save]===true);[['sessionChecklist','checkProgress',' complete'],['chapterExitChecklist','exitProgress',' chapter-exit checks complete']].forEach(([a,b,c])=>{const x=[...document.querySelectorAll('#'+a+' [data-save]')];if($(b))$(b).textContent=x.filter(i=>i.checked).length+' of '+x.length+c});renderFocus()}
document.querySelectorAll('[data-save]').forEach(x=>x.addEventListener('change',()=>{saved[x.dataset.save]=x.checked;write(CHECK,saved);progress()}));
let focusIndex=0;const tasks=[...document.querySelectorAll('#sessionChecklist label')].map(l=>({key:l.querySelector('[data-save]').dataset.save,text:l.textContent.trim()}));
if(tasks.length){const block=document.createElement('section');block.className='gpt-focus';block.setAttribute('aria-label','Playing now checklist');block.innerHTML='<span class="num">PLAYING NOW</span><h3>One thing at a time.</h3><p class="note">Your session checklist, in a comfortable step-by-step view.</p><progress class="focus-meter" id="focusMeter" max="'+tasks.length+'" value="0" aria-label="Session checklist completion"></progress><p id="focusPosition" class="note"></p><p id="focusTask" class="focus-task" aria-live="polite"></p><div class="focus-controls"><button id="focusPrev" type="button">Previous</button><button id="focusDone" class="focus-complete" type="button">Mark complete</button><button id="focusNext" type="button">Next</button></div>';$('sessionChecklist').before(block);$('focusPrev').onclick=()=>{focusIndex=Math.max(0,focusIndex-1);renderFocus()};$('focusNext').onclick=()=>{focusIndex=Math.min(tasks.length-1,focusIndex+1);renderFocus()};$('focusDone').onclick=()=>{const k=tasks[focusIndex].key;saved[k]=!saved[k];write(CHECK,saved);progress()}}
function renderFocus(){if(!tasks.length)return;const t=tasks[focusIndex];$('focusTask').textContent=t.text;$('focusPosition').textContent='Task '+(focusIndex+1)+' of '+tasks.length+(saved[t.key]?' · Completed':'');$('focusMeter').value=tasks.filter(t=>saved[t.key]).length;$('focusDone').textContent=saved[t.key]?'Mark incomplete':'Mark complete';$('focusPrev').disabled=focusIndex===0;$('focusNext').disabled=focusIndex===tasks.length-1}progress();
function calc(){if(!$('cashInput'))return;const a=Number($('cashInput').value),b=Number($('minutesInput').value),cost=Number($('costInput').value||0);const ok=$('cashInput').value!==''&&Number.isFinite(a)&&a>=0&&Number.isFinite(b)&&b>0&&Number.isFinite(cost)&&cost>=0;$('cashOutput').textContent=ok?new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format((a-cost)*60/b):'—';$('netOutput').textContent=ok?'Net this cycle: '+new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(a-cost):'Enter a payout, non-negative costs and a duration above zero.'}['cashInput','minutesInput','costInput'].forEach(x=>{if($(x))$(x).addEventListener('input',calc)});calc();
document.querySelectorAll('[data-copy]').forEach(b=>b.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(b.dataset.copy);say('Copied '+b.dataset.copy)}catch{say('Copy unavailable here. Long-press the visible code: '+b.dataset.copy)}}));
function sources(){if(!$('sourceSearch'))return;const q=$('sourceSearch').value.toLowerCase().trim();let n=0;document.querySelectorAll('.sourcecard').forEach(c=>{c.hidden=!c.textContent.toLowerCase().includes(q);if(!c.hidden)n++});$('sourceCount').textContent=n+' source groups shown'}if($('sourceSearch'))$('sourceSearch').addEventListener('input',sources);sources();
const large=()=>{document.documentElement.classList.toggle('large-type',!!prefs.large);document.body.classList.toggle('large-type',!!prefs.large);$('largeText').setAttribute('aria-pressed',String(!!prefs.large));$('largeText').textContent=prefs.large?'Standard text':'Larger text'};large();$('largeText').onclick=()=>{prefs.large=!prefs.large;write(PREF,prefs);large()};
let page=location.protocol==='file:'?'/complete/':location.pathname;if(!page.endsWith('/'))page+='/';const current=data.pages.find(p=>p.path===page)||data.pages.find(p=>p.path==='/complete/');
function favorites(){const list=$('favoriteList');list.replaceChildren();const set=new Set(prefs.favorites);data.pages.filter(p=>set.has(p.path)).forEach(p=>{const li=document.createElement('li'),a=document.createElement('a');a.href=url(p.path);a.textContent=p.title;li.append(a);list.append(li)});if(!list.children.length){const li=document.createElement('li');li.textContent='No saved pages yet.';list.append(li)}$('favoritePage').setAttribute('aria-pressed',String(set.has(current.path)));$('favoritePage').textContent=set.has(current.path)?'Remove saved page':'Save this page'}favorites();$('favoritePage').onclick=()=>{const s=new Set(prefs.favorites);s.has(current.path)?s.delete(current.path):s.add(current.path);prefs.favorites=[...s];write(PREF,prefs);favorites()};
const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();function search(){const q=fold($('guideSearch').value.trim()),ch=$('chapterFilter').value,list=$('guideSearchResults');list.replaceChildren();if(!q){$('guideSearchStatus').textContent='Type to search the full guide — secrets, camp safe codes, robberies, cars, weapons & all chapters.';return}const words=q.split(/\s+/).filter(Boolean);const matches=data.entries.filter(e=>(ch==='all'||String(e.chapter)===ch)&&words.every(w=>fold(e.title+' '+e.text).includes(w))).sort((a,b)=>Number(words.every(w=>fold(b.title).includes(w)))-Number(words.every(w=>fold(a.title).includes(w))));$('guideSearchStatus').textContent=matches.length?matches.length+' matching sections'+(matches.length>30?' · showing the first 30':''):'No matches. Try fewer words or switch the filter to Entire guide.';matches.slice(0,30).forEach(e=>{const a=document.createElement('a');a.className='result-link';a.href=url(e.path);const small=document.createElement('small');small.textContent=e.chapter==='post'?'Post-story':e.chapter==='secrets'?'Secret Missions':e.chapter==='camps'?'Enemy Camps':e.chapter==='robberies'?'Robberies':e.chapter?'Chapter '+e.chapter:'Reference';const strong=document.createElement('strong');strong.textContent=e.title;const p=document.createElement('p');let at=fold(e.text).indexOf(words[0]);at=Math.max(0,at-45);p.textContent=(at?'…':'')+e.text.slice(at,at+220)+(e.text.length>at+220?'…':'');a.append(small,strong,p);list.append(a)})}['guideSearch','chapterFilter'].forEach(x=>{if($(x))$(x).addEventListener(x==='guideSearch'?'input':'change',search)});
const campTable=$('campsTable');if(campTable){let activeGang='all';const rows=[...campTable.querySelectorAll('tbody tr')];const updateCamps=()=>{const q=($('campSearch')?.value||'').trim().toLowerCase(),hide=!!$('campHideDone')?.checked;let shown=0,done=0;rows.forEach(tr=>{const cb=tr.querySelector('input[type=checkbox]');const isDone=!!cb?.checked;if(isDone)done++;const ok=(activeGang==='all'||tr.dataset.gang===activeGang)&&(!hide||!isDone)&&(!q||q.split(/\s+/).every(w=>(tr.dataset.campSearch||'').includes(w)));tr.hidden=!ok;if(ok)shown++});if($('campCountStatus'))$('campCountStatus').textContent='Showing '+shown+' of 39 standard (+1 Ultimate) operations · '+done+' cleared on this device.'};document.querySelectorAll('[data-gang-filter]').forEach(btn=>btn.addEventListener('click',()=>{activeGang=btn.dataset.gangFilter;document.querySelectorAll('[data-gang-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));updateCamps()}));$('campSearch')?.addEventListener('input',updateCamps);$('campHideDone')?.addEventListener('change',updateCamps);campTable.addEventListener('change',updateCamps);updateCamps();}
$('exportProgress').onclick=()=>{const safe={};data.keys.forEach(k=>{if(typeof saved[k]==='boolean')safe[k]=saved[k]});$('progressTransfer').value=JSON.stringify({format:'vlad-gta6-gpt-progress',version:1,checks:safe,favorites:prefs.favorites,large:!!prefs.large},null,2);$('transferStatus').textContent='Backup ready. Copy it to your other device.'};
$('copyProgress').onclick=async()=>{if(!$('progressTransfer').value){$('transferStatus').textContent='Create a backup first.';return}try{await navigator.clipboard.writeText($('progressTransfer').value);$('transferStatus').textContent='Backup copied.'}catch{$('progressTransfer').focus();$('progressTransfer').select();$('transferStatus').textContent='Text selected. Use your device’s Copy command.'}};
$('importProgress').onclick=()=>{try{const text=$('progressTransfer').value;if(text.length>100000)throw Error();const d=JSON.parse(text);if(d.format!=='vlad-gta6-gpt-progress'||d.version!==1||!d.checks||typeof d.checks!=='object'||Array.isArray(d.checks)||Object.entries(d.checks).some(([k,v])=>!data.keys.includes(k)||typeof v!=='boolean')||!Array.isArray(d.favorites)||d.favorites.some(p=>!data.pages.some(x=>x.path===p))||typeof d.large!=='boolean')throw Error();saved={...saved,...d.checks};prefs={...prefs,large:d.large,favorites:[...new Set([...prefs.favorites,...d.favorites])]};const a=write(CHECK,saved),b=write(PREF,prefs);progress();favorites();large();$('transferStatus').textContent=a&&b?'Progress imported and saved. Your current chapter is preserved.':'Imported for this page only; browser storage is unavailable.'}catch{$('transferStatus').textContent='Invalid backup. Nothing changed. Paste a complete GPT guide progress backup.'}};
window.addEventListener('storage',e=>{if(e.key===CHECK){saved=read(CHECK,{});progress()}if(e.key===PREF){prefs=read(PREF,{favorites:[]});favorites();large()}});
const ds=[...document.querySelectorAll('details')];let states=[];if($('printBtn'))$('printBtn').onclick=()=>window.print();window.addEventListener('beforeprint',()=>{states=ds.map(d=>d.open);ds.forEach(d=>{if(!d.closest('.gpt-tools'))d.open=true})});window.addEventListener('afterprint',()=>ds.forEach((d,i)=>d.open=!!states[i]));const navWrap=document.querySelector('.site-nav .wrap'),curTab=navWrap?.querySelector('[aria-current="page"]');if(curTab&&navWrap.scrollWidth>navWrap.clientWidth)navWrap.scrollLeft=Math.max(0,curTab.offsetLeft-(navWrap.clientWidth-curTab.offsetWidth)/2);
})();

(() => {
  if (typeof HTMLDialogElement === 'undefined') return;
  document.addEventListener('click', event => {
    const link = event.target.closest('a.loc-frame,button.media-trigger');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const dialog = document.createElement('dialog');
    if (!dialog.showModal) return;
    event.preventDefault();
    dialog.className = 'loc-light';
    const caption = link.matches('.media-trigger') ? link.querySelector('img').alt : (link.closest('figure')?.querySelector('figcaption')?.textContent || link.querySelector('img')?.alt || 'Location image');
    dialog.setAttribute('aria-label', caption);
    dialog.innerHTML = '<div class="loc-bar"><button type="button" class="loc-zoom" aria-pressed="false">Zoom in</button><button type="button" class="loc-close">Close</button></div><div class="loc-canvas"><div class="loc-frame"></div></div><p class="loc-caption"></p>';
    const frame = dialog.querySelector('.loc-frame');
    for (const child of link.children) frame.append(child.cloneNode(true));
    frame.querySelector('img').loading = 'eager';
    dialog.querySelector('.loc-caption').textContent = caption;
    const zoom = dialog.querySelector('.loc-zoom');
    zoom.onclick = () => {
      const large = frame.classList.toggle('loc-expanded');
      zoom.setAttribute('aria-pressed', String(large));
      zoom.textContent = large ? 'Fit image' : 'Zoom in';
      const canvas = frame.parentElement;
      const ring = frame.querySelector('.loc-ring');
      const fraction = ring ? parseFloat(ring.style.left) / 100 : 0.5;
      canvas.scrollLeft = frame.clientWidth * fraction - canvas.clientWidth / 2;
      const vertical = ring ? parseFloat(ring.style.top) / 100 : 0.5;
      canvas.scrollTop = frame.clientHeight * vertical - canvas.clientHeight / 2;
    };
    dialog.querySelector('.loc-close').onclick = () => dialog.close();
    dialog.addEventListener('close', () => { dialog.remove(); link.focus({preventScroll:true}); }, {once:true});
    document.body.append(dialog);
    dialog.showModal();
    dialog.querySelector('.loc-close').focus();
  });
})();


(() => {
  document.documentElement.classList.add('source-copy-enabled');
  document.addEventListener('click', async event => {
    const button = event.target.closest('.copy-source-url');
    if (!button) return;
    const input = button.parentElement.querySelector('input');
    const status = button.closest('details').querySelector('[role=status]');
    try {
      await navigator.clipboard.writeText(input.value);
      status.textContent = 'Copied. Paste the address into Safari.';
    } catch {
      input.focus();
      input.select();
      input.setSelectionRange(0, input.value.length);
      status.textContent = 'Address selected. Use Copy, then paste it into Safari.';
    }
  });
})();

(() => {
  if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
  const selectors = '.maprow img,.hunt figure img,.spot figure img,.images figure img';
  document.querySelectorAll('.atlas-layout').forEach(atlas => {
    atlas.querySelectorAll(selectors).forEach(img => {
      const link = img.closest('a');
      const parent = link || img;
      const control = document.createElement('button');
      control.className = 'media-trigger';
      control.type = 'button';
      control.setAttribute('aria-label', 'Enlarge ' + (img.alt || 'location image'));
      parent.before(control);
      control.append(img);
      if (link) {
        const row = control.closest('.maprow');
        const figure = control.closest('figure');
        const credit = row?.querySelector(':scope > div') || figure?.querySelector('figcaption');
        link.className = 'media-credit';
        link.textContent = row ? 'Open location source' : 'Original map';
        link.setAttribute('aria-label', link.textContent + ' · ' + img.alt);
        if (credit) credit.append(' ',link);
      }
    });
  });
  const tabs = document.querySelector('.fieldtabs'), cur = tabs?.querySelector('[aria-current="page"]');
  if (cur && tabs.scrollWidth > tabs.clientWidth) tabs.scrollLeft = Math.max(0, cur.offsetLeft - (tabs.clientWidth - cur.offsetWidth) / 2);
  const size = document.querySelector('.atlas-size');
  if (!size) return;
  const bar = size.closest('.fieldbar');
  if (bar && window.ResizeObserver) {
    new ResizeObserver(() => {
      document.documentElement.style.setProperty('--fieldbar-height', bar.offsetHeight + 'px');
    }).observe(bar);
  }
  const key = 'vlad-gta6-gpt-ui-v1';
  function read() { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } }
  function render(large) {
    document.documentElement.classList.toggle('large-type',large);
    size.setAttribute('aria-pressed',String(large));
    size.textContent = large ? 'Standard text' : 'Larger text';
    size.hidden = false;
  }
  render(!!read().large);
  size.onclick = () => {
    const prefs = read();
    prefs.large = !document.documentElement.classList.contains('large-type');
    try { localStorage.setItem(key,JSON.stringify(prefs)); } catch {}
    render(prefs.large);
  };
  window.addEventListener('storage', e => { if(e.key===key) render(!!read().large); });
})();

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

(async () => {
  'use strict';
  const map = document.getElementById('field-map');
  if (!map || map.classList.contains('fm-ready')) return;
  const one = selector => map.querySelector(selector);
  const view = one('.fm-viewport');
  const world = one('.fm-world');
  const pins = one('.fm-pins');
  const query = one('#fm-search');
  if (!view || !world || !pins || !query) return;

  const Core = window.LeonidaMapCore || null;
  const storageKey = 'vlad-gta6-map-v1';
  const idbName = 'vlad-gta6-map-db';
  const richCards = new Map(Array.from(map.querySelectorAll('.fm-card'), card => [card.dataset.place, card]));
  let supplied = {places: [], categories: []};
  let subtypesMap = {};
  let defaultOnSet = new Set();
  let tilesMeta = null;
  let chapter = 4;
  let defaultSpoilersUnlocked = map.dataset.spoilersUnlocked !== 'false';

  const dataNode = document.getElementById('fm-data');
  const markersSrc = map.dataset.markersSrc;
  const tilesMetaSrc = map.dataset.tilesMetaSrc;
  if (markersSrc || dataNode?.dataset.src) {
    if (!/^\/map\/?$/.test(location.pathname) && !location.hash.includes('map-') && !location.hash.includes('sel=') && !location.search.includes('focus=') && 'IntersectionObserver' in window) {
      await new Promise(resolve => {
        const observer = new IntersectionObserver(entries => {
          if (entries.some(entry => entry.isIntersecting)) {observer.disconnect(); resolve();}
        }, {rootMargin: '800px'});
        observer.observe(map);
      });
    }
    const loading = document.createElement('p');
    loading.className = 'fm-loading';
    loading.setAttribute('role', 'status');
    loading.textContent = 'Loading Leonida map…';
    one('.fm-heading')?.append(loading);
    try {
      const fetchJson = async url => {
        if (!url) return null;
        const r = await fetch(url);
        return r.ok ? await r.json() : null;
      };
      const qsInit = new URLSearchParams(location.search);
      const wantsLegacy = qsInit.get('legacy') === '1' || qsInit.get('legacy') === 'true' || qsInit.get('engine') === 'dom';
      const [compactPayload, metaPayload, legacyPayload] = await Promise.all([
        markersSrc && Core ? fetchJson(markersSrc) : Promise.resolve(null),
        tilesMetaSrc ? fetchJson(tilesMetaSrc) : Promise.resolve(null),
        (!markersSrc || wantsLegacy) && dataNode?.dataset.src
          ? fetchJson(dataNode.dataset.src)
          : Promise.resolve(null),
      ]);
      if (metaPayload) tilesMeta = metaPayload;
      if (compactPayload && Core) {
        const unpacked = Core.unpackMarkers(compactPayload);
        if (!unpacked) throw new Error('Invalid compact map markers');
        const catArr = Object.entries(unpacked.categories).map(([id, meta]) => ({id, ...meta}));
        supplied = {
          places: unpacked.places,
          categories: catArr,
          tiles: legacyPayload?.tiles || (metaPayload ? {background: metaPayload.sea} : undefined),
        };
        subtypesMap = unpacked.subtypes || {};
        catArr.forEach(c => { if (c.defaultOn) defaultOnSet.add(c.id); });
      } else if (legacyPayload) {
        supplied = legacyPayload;
      } else if (dataNode?.dataset.src) {
        const response = await fetch(dataNode.dataset.src);
        if (!response.ok) throw new Error('Map catalog unavailable');
        supplied = await response.json();
      }
      if (!Array.isArray(supplied.places) || !Array.isArray(supplied.categories)) throw new Error('Invalid map catalog');
      loading.remove();
    } catch (_) {
      loading.textContent = 'The interactive map could not load. The location guides below still work. Reload to try again.';
      return;
    }
  } else {
    try { supplied = JSON.parse(dataNode?.textContent || '{}'); } catch (_) { /* Native directory stays usable. */ }
  }

  try {
    const gs = JSON.parse(document.getElementById('guide-state')?.textContent || '{}');
    if (gs.chapter) chapter = gs.chapter;
    if (typeof gs.spoilers_unlocked === 'boolean') defaultSpoilersUnlocked = gs.spoilers_unlocked;
  } catch (_) { /* Keep defaults. */ }

  const records = new Map((supplied.places || []).map(place => [String(place.id), {...place, id: String(place.id)}]));
  richCards.forEach((card, id) => {
    const existing = records.get(id) || {};
    records.set(id, {
      id, name: card.dataset.name, category: card.dataset.category, group: card.dataset.category,
      district: card.dataset.district, x: Number(card.dataset.x), y: Number(card.dataset.y),
      description: card.querySelector('.fm-instruction')?.textContent || '',
      evidence: 'confirmed', evidenceReason: 'Illustrated guide route', origin: 'guide', checkedAt: '2026-12-06',
      ...existing, rich: card
    });
    card.querySelectorAll('[data-branch]').forEach(branch => {
      const branchId = branch.dataset.branch;
      if (!records.has(branchId) && !records.has('guide-bank-' + branchId)) {
        records.set(branchId, {
          id: branchId, name: branch.dataset.title, category: existing.category || card.dataset.category,
          group: existing.group || card.dataset.category, district: card.dataset.district,
          x: Number(branch.dataset.x), y: Number(branch.dataset.y), source: branch.href,
          description: 'Open the bank guide for prerequisites and branch details.',
          evidence: 'confirmed', evidenceReason: 'Corroborated bank branch guide', origin: 'guide',
          checkedAt: '2026-12-06', chapter: 4
        });
      }
    });
  });

  const places = Array.from(records.values());
  const idToNum = new Map();
  const numToPlace = new Map();
  places.forEach((place, index) => {
    const numId = index + 1;
    place.numId = numId;
    place._featId = numId;
    if (place.evidence !== 'confirmed' && place.evidence !== 'likely') {
      place.evidence = place.origin === 'guide' || place.rich ? 'confirmed' : 'likely';
    }
    idToNum.set(place.id, numId);
    numToPlace.set(numId, place);
  });

  const categories = new Map((supplied.categories || []).map(category => [String(category.id), category]));
  places.forEach(place => {
    if (!categories.has(place.category)) categories.set(place.category, {id: place.category, name: place.category, group: place.group || 'Places'});
  });

  const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘]/g, "'");
  const searchable = new Map(places.map(place => [place.id, normalize([
    place.name, place.district, place.group, categories.get(place.category)?.name, place.description, place.questNote?.tip, place.evidence, place.evidenceReason
  ].join(' '))]));
  const searchableSafe = new Map(places.map(place => [place.id, normalize([
    place.district, place.group, categories.get(place.category)?.name, place.evidence
  ].join(' '))]));
  const searchableNames = new Map(places.map(place => [place.id, normalize(place.name)]));
  const safeUrl = value => {
    try {
      const url = new URL(value, location.href);
      const imageData = /^data:image\/(?:webp|png|jpeg);base64,/i.test(url.href);
      return /^(https?:)$/.test(url.protocol) || imageData ? url.href : '';
    } catch (_) { return ''; }
  };
  const domainOf = url => {
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch (_) { return 'source'; }
  };

  // Coordinate conversions matching scripts/pack_map.py (Web Mercator 0..1 square <-> lng/lat)
  const xyToLngLat = (x, y) => [x * 360 - 180, (180 / Math.PI) * Math.atan(Math.sinh(Math.PI * (1 - 2 * y)))];
  const lngLatToXy = (lng, lat) => {
    const rad = Math.max(-85.0511, Math.min(85.0511, lat)) * Math.PI / 180;
    return [(lng + 180) / 360, (1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2];
  };

  // State & progress (localStorage vlad-gta6-map-v1 + IndexedDB sync with timestamp authority)
  function readStoredState() {
    try {
      const parsed = JSON.parse(localStorage.getItem(storageKey) || 'null');
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
    } catch (_) { return null; }
  }
  let state = {
    found: [], favorites: [], notes: {}, progressUpdatedAt: 0, hiddenCategories: null, subtypes: [], area: '',
    labels: true, theme: 'night', confirmedOnly: false, foundMode: 'fade', spoilerGate: !defaultSpoilersUnlocked,
    layers: {roads: true, buildings: true, interiors: true, camps: true, relief: true, heat: false, namedBuildings: false, surfaces: true}
  };
  const initialStored = readStoredState();
  if (initialStored) {
    state = {...state, ...initialStored, layers: {...state.layers, ...(initialStored.layers || {})}};
    if (typeof initialStored.spoilerGate !== 'boolean') state.spoilerGate = !defaultSpoilersUnlocked;
  }

  const interiorRecords = new Map();
  const campRecords = new Map();
  const memberToCamp = new Map();
  let detailData = {
    roads: null, buildings: null, surfaces: null, interiors: [], labels: [], camps: [],
    counties: null, mapLabels: null, heat: null, pins: null
  };
  let detailLoaded = false;
  let svgBuilt = false;
  const knownId = id => records.has(id) || interiorRecords.has(id) || campRecords.has(id);
  const validTrackId = id => typeof id === 'string' && (knownId(id) || id.startsWith('interior-') || id.startsWith('camp-'));
  const cleanIds = value => Array.isArray(value) ? value.filter(validTrackId) : [];
  const found = new Set(cleanIds(state.found));
  const favorites = new Set(cleanIds(state.favorites));
  const notes = state.notes && typeof state.notes === 'object' && !Array.isArray(state.notes) ? {...state.notes} : {};
  let progressUpdatedAt = Number.isFinite(Number(state.progressUpdatedAt)) ? Number(state.progressUpdatedAt) : 0;
  const revealed = new Set();
  const allCatIds = Array.from(categories.keys());
  const effectiveDefaultCats = defaultOnSet.size ? defaultOnSet : new Set(allCatIds);
  const selectedCategories = new Set(
    Array.isArray(state.hiddenCategories)
      ? allCatIds.filter(id => !state.hiddenCategories.includes(id))
      : Array.from(effectiveDefaultCats)
  );
  const selectedSubtypes = new Set(Array.isArray(state.subtypes) ? state.subtypes.filter(s => s in subtypesMap) : []);

  // IndexedDB progress store (opened early before initMapLibre; timestamp-authoritative so deletes stay deleted)
  let idb = null;
  function openProgressDb() {
    if (!('indexedDB' in window) || location.protocol === 'file:') return Promise.resolve(null);
    return new Promise(resolve => {
      try {
        const req = indexedDB.open(idbName, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('progress')) db.createObjectStore('progress', {keyPath: 'id'});
          if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', {keyPath: 'key'});
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_) { resolve(null); }
    });
  }
  async function syncIdbAll(stamp = progressUpdatedAt || Date.now()) {
    if (!idb) idb = await openProgressDb();
    if (!idb) return;
    return new Promise(resolve => {
      try {
        const tx = idb.transaction(['progress', 'meta'], 'readwrite');
        const store = tx.objectStore('progress');
        store.clear();
        const allIds = new Set([...found, ...favorites, ...Object.keys(notes).filter(k => notes[k])]);
        allIds.forEach(id => {
          if (!validTrackId(id)) return;
          store.put({
            id,
            found: found.has(id),
            favorite: favorites.has(id),
            state: found.has(id) ? 'found' : favorites.has(id) ? 'bookmark' : 'note',
            note: typeof notes[id] === 'string' ? notes[id] : '',
            at: stamp
          });
        });
        tx.objectStore('meta').put({key: 'updatedAt', value: stamp, at: stamp});
        tx.objectStore('meta').put({key: 'migratedFrom', value: storageKey, at: stamp});
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch (_) { resolve(); }
    });
  }
  function syncIdbRecord(id, stamp = progressUpdatedAt || Date.now()) {
    if (!idb || !validTrackId(id)) return Promise.resolve();
    return new Promise(resolve => {
      try {
        const tx = idb.transaction(['progress', 'meta'], 'readwrite');
        const store = tx.objectStore('progress');
        const hasNote = typeof notes[id] === 'string' && notes[id].length > 0;
        if (!found.has(id) && !favorites.has(id) && !hasNote) {
          store.delete(id);
        } else {
          store.put({
            id,
            found: found.has(id),
            favorite: favorites.has(id),
            state: found.has(id) ? 'found' : favorites.has(id) ? 'bookmark' : 'note',
            note: typeof notes[id] === 'string' ? notes[id] : '',
            at: stamp
          });
        }
        tx.objectStore('meta').put({key: 'updatedAt', value: stamp, at: stamp});
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch (_) { resolve(); }
    });
  }
  async function reconcileProgressDb() {
    return withProgressLock(async () => {
      const db = await openProgressDb();
      if (!db) return;
      idb = db;
      let needSyncIdb = false;
      await new Promise(resolve => {
        try {
          const tx = db.transaction(['progress', 'meta'], 'readonly');
          const rowsReq = tx.objectStore('progress').getAll();
          const metaReq = tx.objectStore('meta').get('updatedAt');
          tx.oncomplete = () => {
            const rows = rowsReq.result || [];
            const idbStamp = Number(metaReq.result?.value) || (rows.length ? Math.max(...rows.map(r => Number(r.at) || 1)) : 0);
            const hasLocalProgress = found.size > 0 || favorites.size > 0 || Object.values(notes).some(v => typeof v === 'string' && v.length > 0);
            if (idbStamp > progressUpdatedAt) {
              found.clear();
              favorites.clear();
              Object.keys(notes).forEach(k => delete notes[k]);
              rows.forEach(row => {
                if (!row?.id || !validTrackId(row.id)) return;
                if (row.found) found.add(row.id);
                if (row.favorite) favorites.add(row.id);
                if (typeof row.note === 'string' && row.note) notes[row.id] = row.note;
              });
              progressUpdatedAt = idbStamp;
              writeLocalProgress();
            } else if (progressUpdatedAt > idbStamp || (idbStamp === 0 && hasLocalProgress && !rows.length)) {
              if (!progressUpdatedAt) { progressUpdatedAt = Date.now(); writeLocalProgress(); }
              needSyncIdb = true;
            }
            resolve();
          };
          tx.onerror = () => resolve();
        } catch (_) { resolve(); }
      });
      if (needSyncIdb) await syncIdbAll(progressUpdatedAt);
      // One-time import of any legacy /map-v2 IndexedDB ('vlad-gta6-map-v1' -> kv/'found'), then clear it so unmarks never resurrect
      if (!state.v2Migrated && 'indexedDB' in window && location.protocol !== 'file:') {
        let added = false;
        await new Promise(resolve => {
          try {
            const req = indexedDB.open('vlad-gta6-map-v1');
            req.onupgradeneeded = () => { try { req.transaction.abort(); } catch (_) {} };
            req.onsuccess = () => {
              const v2db = req.result;
              if (!v2db.objectStoreNames.contains('kv')) {
                state.v2Migrated = true;
                writeLocalProgress();
                v2db.close();
                resolve();
                return;
              }
              try {
                const tx = v2db.transaction('kv', 'readwrite');
                const kv = tx.objectStore('kv');
                const g = kv.get('found');
                g.onsuccess = () => {
                  // Only import legacy untimestamped v2 finds when no newer authoritative main snapshot exists
                  if (progressUpdatedAt === 0 && Array.isArray(g.result)) {
                    g.result.forEach(id => {
                      const sid = String(id);
                      if (validTrackId(sid) && !found.has(sid)) { found.add(sid); added = true; }
                    });
                  }
                  try { kv.delete('found'); kv.delete('updatedAt'); } catch (_) {}
                  state.v2Migrated = true;
                  if (added) progressUpdatedAt = Date.now();
                  writeLocalProgress();
                };
                tx.oncomplete = () => { v2db.close(); resolve(); };
                tx.onerror = () => { v2db.close(); resolve(); };
                tx.onabort = () => { v2db.close(); resolve(); };
              } catch (_) { v2db.close(); resolve(); }
            };
            req.onerror = () => resolve();
          } catch (_) { resolve(); }
        });
        if (added) await syncIdbAll(progressUpdatedAt);
      }
    });
  }

  const hasPhoto = place => !!place.hasPhoto || !!place.photo || !!place.rich?.querySelector('img');
  const hasPosition = place => Number.isFinite(place.x) && Number.isFinite(place.y) && place.x >= 0 && place.x <= 1 && place.y >= 0 && place.y <= 1;

  let visible = [], active = null, shownResults = 100;
  let frame = 0, animation = 0, inertia = 0;
  let scale = 1, minScale = 1, tx = 0, ty = 0;
  let clusters = [], clusterScale = 0, clusterDirty = true;
  let glMap = null, glReady = false, glHover = null, glCountyHover = null, glSelected = null, glStyleLoaded = false;
  let basemapTileLoaded = false, mapReadyEmitted = false, urlHydrated = false;
  let activeSpider = null, lastLayoutTier = -1, lastLayoutZoomBucket = -1, urlSyncTimer = 0;
  let layoutRunCount = 0, lastSpiderLinesCount = 0, lastMarkersCount = 0, lastClustersCount = 0, lastDotsCount = 0;
  let strokeScale = 0, settleTimer = 0;
  const glFoundIds = new Set();
  const glHiddenIds = new Set();

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fitCenter = {x: .391, y: .476};
  const islandBounds = [xyToLngLat(0.185, 0.765), xyToLngLat(0.605, 0.205)];
  const maxBounds = [xyToLngLat(0.02, 0.94), xyToLngLat(0.85, 0.04)];
  const oceanColors = tilesMeta?.sea || supplied.tiles?.background || {night: '#030a1a', day: '#025a8e'};
  const maximumZoom = 32;
  const markerNodes = new Map();

  const area = one('#fm-area');
  const filterPanel = one('#fm-more-filters');
  const filterToggle = one('#fm-filter-toggle');
  const layersPanel = one('#fm-quick-row');
  const layersToggle = one('#fm-layers-toggle');
  const routeBar = one('#fm-route-bar');
  const resultList = one('#fm-results') || one('#fm-matches');
  const detailHost = one('#fm-detail-host');
  const nearby = one('#fm-nearby');
  const evidence = one('#fm-evidence');
  const foundModeSelect = one('#fm-found-mode');
  const quickHideFound = one('#fm-quick-hide-found');
  const searchPalette = one('#fm-search-palette');
  const confirmedToggle = one('#fm-confirmed-only');
  const spoilerGateToggle = one('#fm-spoiler-gate');
  const labels = one('#fm-labels');
  const theme = one('#fm-theme');
  const currentTheme = () => {
    if (!theme) return 'night';
    if (theme.tagName === 'SELECT') return theme.value === 'day' ? 'day' : 'night';
    return theme.dataset.theme === 'day' ? 'day' : 'night';
  };
  const setThemeValue = mode => {
    const isDay = mode === 'day';
    if (!theme) return;
    if (theme.tagName === 'SELECT') {
      theme.value = isDay ? 'day' : 'night';
    } else {
      theme.dataset.theme = isDay ? 'day' : 'night';
      theme.setAttribute('aria-pressed', String(isDay));
      theme.textContent = isDay ? 'Night' : 'Day';
      theme.title = isDay ? 'Switch to Night map' : 'Switch to Day map';
    }
  };
  const layerRoads = one('#fm-layer-roads');
  const layerBuildings = one('#fm-layer-buildings');
  const layerInteriors = one('#fm-layer-interiors');
  const layerCamps = one('#fm-layer-camps');
  const layerRelief = one('#fm-layer-relief');
  const layerHeat = one('#fm-layer-heat');
  const layerNamedBuildings = one('#fm-layer-named-buildings');
  const layerSurfaces = one('#fm-layer-surfaces');
  const shareDialog = one('#fm-share-dialog');
  const shareBtnEl = one('#fm-share-view');
  const svgVectors = one('.fm-vectors');
  const campLabelsLayer = one('.fm-camp-labels');
  const campLabelNodes = new Map();
  const interiorLayer = one('.fm-interior-pins');
  const interiorNodes = new Map();
  let interiorClusters = [], interiorClusterScale = 0, interiorClusterDirty = true;
  const basemap = one('.fm-basemap');
  const nightSource = basemap?.getAttribute('src');
  const daySource = basemap?.dataset.daySrc;
  const resolveAny = id => records.get(id) || interiorRecords.get(id) || campRecords.get(id) || null;
  let routeIds = Array.isArray(state.route) ? state.route.filter(id => typeof id === 'string').slice(0, 8) : [];

  // Hide vector layer toggles when no detail layer URLs exist (e.g. standalone file:// guide).
  const hasDetailLayers = Boolean(map.dataset.roadsSrc || map.dataset.buildingsSrc || map.dataset.surfacesSrc || map.dataset.interiorsSrc || map.dataset.campsSrc);
  if (!hasDetailLayers) {
    map.querySelectorAll('.fm-layer-pill').forEach(node => { node.hidden = true; });
    layerNamedBuildings?.closest('label')?.setAttribute('hidden', '');
    layerSurfaces?.closest('label')?.setAttribute('hidden', '');
  }

  const button = (text, action, className) => {
    const el = document.createElement('button');
    el.type = 'button'; el.textContent = text;
    if (className) el.className = className;
    if (action) el.addEventListener('click', action);
    return el;
  };
  const element = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  };

  function checked(id) { return !!one('#' + id)?.checked; }
  function isSpoilerMasked(place) {
    if (!checked('fm-spoiler-gate')) return false;
    if (revealed.has(place.id)) return false;
    const ch = Number(place.chapter);
    if (Number.isFinite(ch) && ch > chapter) return true;
    return !!place.spoiler;
  }
  function displayName(place) {
    if (!isSpoilerMasked(place)) return place.name;
    const cat = categories.get(place.category)?.name || 'Encounter';
    return 'Hidden ' + cat.toLowerCase() + ' (tap to reveal)';
  }

  function updateProgressSummary() {
    const noteCount = Object.values(notes).filter(v => typeof v === 'string' && v.trim().length > 0).length;
    const pill = one('#fm-progress-pill');
    if (pill) pill.textContent = found.size + ' found · ' + favorites.size + ' saved' + (noteCount ? ' · ' + noteCount + ' notes' : '');
    const summary = one('#fm-progress-summary');
    if (summary) summary.textContent = 'Progress backup & sync (' + found.size + ' found · ' + favorites.size + ' saved)';
  }

  function currentFoundMode() {
    if (foundModeSelect?.value) return foundModeSelect.value;
    return checked('fm-hide-found') ? 'hide' : 'fade';
  }

  function currentUiPrefs() {
    return {
      hiddenCategories: Array.from(categories.keys()).filter(id => !selectedCategories.has(id)),
      subtypes: Array.from(selectedSubtypes),
      area: area?.value || '',
      labels: labels ? labels.checked : true,
      theme: currentTheme(),
      confirmedOnly: confirmedToggle ? confirmedToggle.checked : false,
      foundMode: currentFoundMode(),
      spoilerGate: spoilerGateToggle ? spoilerGateToggle.checked : !defaultSpoilersUnlocked,
      layers: {
        roads: layerRoads ? layerRoads.checked : true,
        buildings: layerBuildings ? layerBuildings.checked : true,
        interiors: layerInteriors ? layerInteriors.checked : true,
        camps: layerCamps ? layerCamps.checked : true,
        relief: layerRelief ? layerRelief.checked : true,
        heat: layerHeat ? layerHeat.checked : false,
        namedBuildings: layerNamedBuildings ? layerNamedBuildings.checked : false,
        surfaces: layerSurfaces ? layerSurfaces.checked : true
      },
      route: routeIds
    };
  }
  function writeLocalProgress() {
    const latest = readStoredState() || state;
    state = {
      ...latest,
      ...currentUiPrefs(),
      v2Migrated: Boolean(state.v2Migrated || latest.v2Migrated),
      found: Array.from(found),
      favorites: Array.from(favorites),
      notes,
      progressUpdatedAt
    };
    updateProgressSummary();
    try { localStorage.setItem(storageKey, JSON.stringify(state)); return true; } catch (_) { return false; }
  }
  function persistPrefs() {
    // Only write UI preferences — preserve any newer progress written by another tab and never touch IndexedDB.
    const latest = readStoredState();
    const prefs = currentUiPrefs();
    const merged = latest
      ? {...latest, ...prefs}
      : {...state, ...prefs, found: Array.from(found), favorites: Array.from(favorites), notes, progressUpdatedAt};
    state = merged;
    updateProgressSummary();
    try { localStorage.setItem(storageKey, JSON.stringify(merged)); return true; } catch (_) { return false; }
  }
  function withProgressLock(fn) {
    if (navigator.locks && typeof navigator.locks.request === 'function') {
      return navigator.locks.request('vlad-gta6-map-progress', fn);
    }
    return Promise.resolve().then(fn);
  }
  function applyDelta(delta) {
    if (!delta || !delta.id) return;
    if ('found' in delta) {
      if (delta.found) found.add(delta.id); else found.delete(delta.id);
    }
    if ('fav' in delta) {
      if (delta.fav) favorites.add(delta.id); else favorites.delete(delta.id);
    }
    if ('note' in delta) {
      if (delta.note) notes[delta.id] = delta.note; else delete notes[delta.id];
    }
  }
  function mergeNewerStorage(delta = null) {
    const latest = readStoredState();
    const latestAt = latest ? Number(latest.progressUpdatedAt) || 0 : 0;
    if (!latest || latestAt <= progressUpdatedAt) {
      applyDelta(delta);
      return;
    }
    found.clear();
    cleanIds(latest.found).forEach(id => found.add(id));
    favorites.clear();
    cleanIds(latest.favorites).forEach(id => favorites.add(id));
    Object.keys(notes).forEach(k => delete notes[k]);
    if (latest.notes && typeof latest.notes === 'object' && !Array.isArray(latest.notes)) {
      Object.entries(latest.notes).forEach(([k, v]) => {
        if (validTrackId(k) && typeof v === 'string' && v.trim()) notes[k] = v;
      });
    }
    applyDelta(delta);
    progressUpdatedAt = latestAt;
  }
  async function mergeNewerIdb(delta = null) {
    if (!idb) idb = await openProgressDb();
    if (!idb) return;
    await new Promise(resolve => {
      try {
        const tx = idb.transaction(['progress', 'meta'], 'readonly');
        const rowsReq = tx.objectStore('progress').getAll();
        const metaReq = tx.objectStore('meta').get('updatedAt');
        tx.oncomplete = () => {
          const rows = rowsReq.result || [];
          const idbStamp = Number(metaReq.result?.value) || 0;
          if (idbStamp > progressUpdatedAt) {
            found.clear();
            favorites.clear();
            Object.keys(notes).forEach(k => delete notes[k]);
            rows.forEach(r => {
              if (!r || !validTrackId(r.id)) return;
              if (r.found) found.add(r.id);
              if (r.favorite) favorites.add(r.id);
              if (typeof r.note === 'string' && r.note.trim()) notes[r.id] = r.note;
            });
            applyDelta(delta);
            progressUpdatedAt = idbStamp;
          }
          resolve();
        };
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch (_) { resolve(); }
    });
  }
  function persistProgress(changedId = null, fullReplace = false, fields = null) {
    let delta = null;
    if (changedId && !fullReplace) {
      delta = {id: changedId};
      if (fields && typeof fields === 'object') {
        if ('found' in fields) delta.found = Boolean(fields.found);
        if ('fav' in fields) delta.fav = Boolean(fields.fav);
        if ('note' in fields) delta.note = typeof fields.note === 'string' ? fields.note : '';
      } else {
        delta.found = found.has(changedId);
        delta.fav = favorites.has(changedId);
        delta.note = typeof notes[changedId] === 'string' ? notes[changedId] : '';
      }
    }
    const snapshotAll = fullReplace
      ? {found: new Set(found), favorites: new Set(favorites), notes: {...notes}}
      : null;
    withProgressLock(async () => {
      if (fullReplace && snapshotAll) {
        found.clear(); snapshotAll.found.forEach(id => found.add(id));
        favorites.clear(); snapshotAll.favorites.forEach(id => favorites.add(id));
        Object.keys(notes).forEach(k => delete notes[k]);
        Object.assign(notes, snapshotAll.notes);
      } else {
        mergeNewerStorage(delta);
        await mergeNewerIdb(delta);
      }
      progressUpdatedAt = Math.max(Date.now(), progressUpdatedAt + 1);
      writeLocalProgress();
      await syncIdbAll(progressUpdatedAt);
      if (active && delta && active.id === delta.id) {
        try { renderDetail(active); } catch (_) {}
      }
    }).catch(() => {});
    return true;
  }
  window.addEventListener('storage', e => {
    if (e.key !== storageKey) return;
    mergeNewerStorage(null);
    updateProgressSummary();
    if (active) renderDetail(active);
    try { renderPins(); } catch (_) {}
    try { scheduleDraw(); } catch (_) {}
  });

  function questHint(place) {
    if (place.questNote) return place.questNote.tip;
    if (place.category === 'wyman-car') return 'Check which part of Wyman’s request is active. Use this landmark, scan the wreck with WAiNK, and check Wyman’s workshop once restored.';
    if (place.category === 'vehicle-request') return 'Check the requested model in Randy’s Wish List before collecting it. Bring the Key Cloner and drive straight to Randy’s drop-off.';
    if (place.category === 'kitty-litter-lab') return 'Look for the red smoking chimney and blue/white Spin On This laundry van outside. Shoot the smoking pink flask inside and sprint clear.';
    if (place.category === 'gang-operation' || place.category === 'gang-compound') return 'Scout guards with binoculars or Focus (L3+R3). Collect every Key Valuable (unique weapon, watch, safe, or standout car) to clear the site; Sticky Bombs open any coded safe loudly.';
    return '';
  }

  function themeFor(place) {
    const id = place.category || '';
    if (id === 'gang-operation' || id === 'gang-compound' || id === 'kitty-litter-lab') return ['⚔', '#ff7b89', 'pin-camp'];
    if (id === 'easter-egg' || id === 'random-event') return ['✦', '#d9a8ff', 'pin-secret'];
    const group = normalize([place.group, categories.get(id)?.group, id, categories.get(id)?.name].join(' '));
    if (/rob|money|stash|loot|bank|criminal|payday|atm|fence|safe/.test(group)) return ['$', '#ffd58a', 'pin-robbery'];
    if (/vehicle|transport|car|garage|mod-shop|pay-n-spray|wyman/.test(group)) return ['V', '#86f1df', 'pin-vehicle'];
    if (/weapon|ammo|ammu-nation/.test(group)) return ['W', '#ffad92', 'pin-weapon'];
    if (/collect|card|find|secret|mural|watch|treasure/.test(group)) return ['★', '#d9bdff', 'pin-collectible'];
    if (/mission|story|quest/.test(group)) return ['◆', '#ff9cca', 'pin-mission'];
    if (/shop|style|cloth|store/.test(group)) return ['S', '#9fd8ff', 'pin-shop'];
    if (/activ|sport|race|stunt/.test(group)) return ['A', '#bdeb90', 'pin-activity'];
    if (/food|drink|bar|rest/.test(group)) return ['F', '#ffcfba', 'pin-food'];
    return ['•', '#d2dce5', 'pin-place'];
  }

  function formatCount(n) {
    return n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(n);
  }

  function buildFilters() {
    const host = one('#fm-categories');
    if (!host) return;
    host.replaceChildren();
    const grouped = new Map();
    categories.forEach(category => {
      const group = category.group || 'Places';
      if (!grouped.has(group)) grouped.set(group, []);
      grouped.get(group).push(category);
    });
    const counts = new Map();
    places.forEach(place => counts.set(place.category, (counts.get(place.category) || 0) + 1));
    grouped.forEach((items, name) => {
      const details = element('details', undefined, 'fm-category-group');
      const summary = element('summary');
      summary.append(element('strong', name), element('span', String(items.reduce((n, item) => n + (counts.get(item.id) || 0), 0)), 'fm-filter-count'));
      details.append(summary);
      const actions = element('div', undefined, 'fm-group-actions');
      [['All', true], ['None', false]].forEach(([labelText, enable]) => {
        const control = button(labelText, () => {
          items.forEach(item => enable ? selectedCategories.add(item.id) : selectedCategories.delete(item.id));
          syncCategoryChecks(); applyFilters();
        });
        control.setAttribute('aria-label', labelText + ' in ' + name); actions.append(control);
      });
      details.append(actions);
      items.sort((a, b) => a.name.localeCompare(b.name)).forEach(category => {
        const row = element('div', undefined, 'fm-category-row');
        row.dataset.search = normalize(category.name + ' ' + name);
        const label = element('label');
        const check = element('input'); check.type = 'checkbox'; check.value = category.id;
        check.checked = selectedCategories.has(category.id);
        check.addEventListener('change', () => {
          check.checked ? selectedCategories.add(category.id) : selectedCategories.delete(category.id);
          applyFilters();
        });
        label.append(check, element('span', category.name), element('small', String(counts.get(category.id) || 0)));
        const only = button('Only', () => {
          selectedCategories.clear(); selectedCategories.add(category.id); syncCategoryChecks(); applyFilters();
        });
        only.setAttribute('aria-label', 'Only ' + category.name);
        row.append(label, only); details.append(row);
      });
      host.append(details);
    });
  }

  function buildSubtypes() {
    const host = one('#fm-subtypes');
    if (!host) return;
    const entries = Object.entries(subtypesMap);
    if (!entries.length) { host.hidden = true; return; }
    host.hidden = false;
    host.replaceChildren();
    const allBtn = button('All subtypes', () => {
      selectedSubtypes.clear();
      buildSubtypes();
      applyFilters();
    }, 'fm-subtype-btn');
    allBtn.setAttribute('aria-pressed', String(selectedSubtypes.size === 0));
    host.append(allBtn);
    entries.forEach(([slug, meta]) => {
      const btn = button('', () => {
        if (selectedSubtypes.has(slug)) selectedSubtypes.delete(slug);
        else selectedSubtypes.add(slug);
        buildSubtypes();
        applyFilters();
      }, 'fm-subtype-btn');
      btn.setAttribute('aria-pressed', String(selectedSubtypes.has(slug)));
      btn.dataset.subtype = slug;
      btn.append(element('span', meta.name || slug), element('small', String(meta.count || 0)));
      host.append(btn);
    });
  }

  function syncCategoryChecks() {
    one('#fm-categories')?.querySelectorAll('input[type=checkbox]').forEach(check => {check.checked = selectedCategories.has(check.value);});
  }

  function isDefaultCatSelection() {
    return selectedCategories.size === effectiveDefaultCats.size &&
      Array.from(effectiveDefaultCats).every(id => selectedCategories.has(id));
  }

  const presetTests = {
    all: () => true,
    secrets: category => ['random-event', 'easter-egg', 'guide-missions', 'waink-curiosity', 'wyman-car', 'vehicle-request'].includes(category.id),
    camps: category => ['gang-operation', 'gang-compound', 'kitty-litter-lab'].includes(category.id),
    robberies: category => ['bank', 'payday-loan', 'smash-n-grab', 'towable-atm', 'fence', 'safe', 'guide-money'].includes(category.id),
    vehicles: category => ['standout-vehicle', 'vehicle-spawn', 'vehicle-request', 'wyman-car', 'mod-shop', 'pay-n-spray', 'garage', 'guide-vehicles'].includes(category.id),
    weapons: category => ['unique-weapon', 'weapon-pickup', 'ammu-nation', 'guide-weapons'].includes(category.id),
    collectibles: category => /collect|card|hidden-package|yellow-loot-box|scoop-container|luxury-watch|treasure|1010-mural|meteorite|bottle|flamingo|magazine|comics|book-swap/.test(normalize(category.group + ' ' + category.id))
  };
  presetTests.quests = presetTests.secrets;
  presetTests.money = presetTests.robberies;

  function filterSummary() {
    map.querySelectorAll('[data-map-preset]').forEach(control => {
      const test = presetTests[control.dataset.mapPreset];
      const exact = test ? Array.from(categories.values()).every(category => selectedCategories.has(category.id) === test(category)) : false;
      control.setAttribute('aria-pressed', String(exact));
    });
    const parts = [];
    if (selectedCategories.size === categories.size) parts.push('All ' + categories.size + ' types');
    else if (!isDefaultCatSelection()) parts.push(selectedCategories.size + ' of ' + categories.size + ' types');
    if (selectedSubtypes.size) parts.push('Subtypes: ' + Array.from(selectedSubtypes).map(s => subtypesMap[s]?.name || s).join(', '));
    if (query.value.trim()) parts.push('Search: ' + query.value.trim());
    if (area?.value) parts.push(area.value);
    if (checked('fm-confirmed-only')) parts.push('Confirmed only');
    else if (evidence?.value && evidence.value !== 'all') parts.push(evidence.selectedOptions[0].textContent);
    const fm = currentFoundMode();
    if (fm === 'hide') parts.push('Hiding found');
    else if (fm === 'only') parts.push('Found only');
    if (checked('fm-favorites')) parts.push('Saved places');
    if (checked('fm-images-only')) parts.push('With photos');
    if (checked('fm-spoiler-gate')) parts.push('Spoiler-safe mode');
    if (layerRoads && !layerRoads.checked) parts.push('Roads off');
    if (layerBuildings && !layerBuildings.checked) parts.push('Buildings off');
    if (layerInteriors && !layerInteriors.checked) parts.push('Interiors off');
    if (layerCamps && !layerCamps.checked) parts.push('Camps off');
    if (layerRelief && !layerRelief.checked) parts.push('Relief off');
    if (layerHeat?.checked) parts.push('Heatmap on');
    if (layerNamedBuildings?.checked) parts.push('Named buildings on');
    const summary = one('#fm-filter-summary');
    if (summary) {
      summary.dataset.default = String(parts.length === 0);
      summary.textContent = parts.length ? parts.join(' · ') : 'Default high-signal layers · All chapters & secrets unlocked · Found pins faded';
    }
  }

  function populateAreas() {
    if (!area) return;
    area.replaceChildren(new Option('Every area', ''));
    Array.from(new Set(places.map(place => place.district).filter(Boolean))).sort().forEach(name => area.add(new Option(name, name)));
    area.value = Array.from(area.options).some(option => option.value === state.area) ? state.area : '';
  }

  function campCategoryLabel(cat) {
    if (cat === 'gang-operation') return 'Gang operation';
    if (cat === 'gang-compound') return 'Gang compound';
    if (cat === 'kitty-litter-lab') return 'Kitty Litter Lab';
    return 'Enemy camp';
  }

  function matchingExtras() {
    const tokens = normalize(query.value).trim().split(/\s+/).filter(Boolean);
    const out = [];
    const campsPresetActive = Array.from(categories.values()).every(c => selectedCategories.has(c.id) === presetTests.camps(c));
    if ((!layerCamps || layerCamps.checked) && detailData.camps.length && (tokens.length || campsPresetActive)) {
      detailData.camps.forEach(camp => {
        if (checked('fm-hide-found') && found.has(camp.id)) return;
        if (checked('fm-favorites') && !favorites.has(camp.id)) return;
        if (area?.value && camp.district !== area.value) return;
        const hay = normalize([camp.name, campCategoryLabel(camp.category), camp.district, 'enemy camp', notes[camp.id]].join(' '));
        if (!tokens.length || tokens.every(t => hay.includes(t))) out.push(camp);
      });
    }
    if (tokens.length && (!layerInteriors || layerInteriors.checked) && detailData.interiors.length) {
      const ints = visibleInteriors();
      for (let i = 0; i < ints.length; i++) {
        const it = ints[i];
        if (checked('fm-favorites') && !favorites.has(it.id)) continue;
        if (area?.value && it.district !== area.value) continue;
        const hay = isSpoilerMasked(it)
          ? normalize([it.buildingType, it.district, 'building service'].join(' '))
          : normalize([it.name, it.buildingType, it.district, it.description, notes[it.id]].join(' '));
        if (tokens.every(t => hay.includes(t))) out.push(it);
      }
    }
    return out;
  }

  function renderResults() {
    if (!resultList) return;
    resultList.replaceChildren();
    const extras = matchingExtras();
    const combined = [...extras, ...visible];
    combined.slice(0, shownResults).forEach(place => {
      const row = button('', () => select(place, {history: true, focusMap: true}), 'fm-result' + (found.has(place.id) ? ' fm-found' : ''));
      row.dataset.fmPick = place.id;
      row.setAttribute('aria-pressed', String(active?.id === place.id));
      const iconText = found.has(place.id) ? '✓' : place.isCamp ? '⚑' : place.isInterior ? '⌂' : themeFor(place)[0];
      const iconColor = found.has(place.id) ? '#2f5f56' : place.isCamp ? '#ffd23f' : place.isInterior ? '#56e6d8' : themeFor(place)[1];
      const icon = element('span', iconText, 'fm-result-icon');
      icon.style.setProperty('--pin', iconColor);
      if (found.has(place.id)) icon.style.color = '#d9f7ea';
      icon.setAttribute('aria-hidden', 'true');
      const content = element('span', undefined, 'fm-result-copy');
      const sub = place.isCamp
        ? [campCategoryLabel(place.category), place.members.length + ' member' + (place.members.length === 1 ? '' : 's'), place.district].filter(Boolean).join(' · ')
        : place.isInterior
          ? [place.buildingType, place.district].filter(Boolean).join(' · ')
          : [categories.get(place.category)?.name, place.district].filter(Boolean).join(' · ');
      content.append(element('strong', displayName(place)), element('small', sub));
      const badge = place.isCamp
        ? element('span', 'Camp', 'fm-result-badge fm-badge-camp')
        : place.isInterior
          ? element('span', 'Building', 'fm-result-badge fm-badge-building')
          : place.verificationFlags?.length
            ? element('span', 'Flagged', 'fm-result-badge fm-badge-flagged')
            : element('span', place.evidence === 'confirmed' ? 'Confirmed' : 'Likely', 'fm-result-badge fm-badge-' + (place.evidence === 'confirmed' ? 'confirmed' : 'likely'));
      row.append(icon, content, badge);
      if (favorites.has(place.id)) row.append(element('span', '★', 'fm-result-star'));
      resultList.append(row);
    });
    const more = one('#fm-more-results');
    if (more) {
      more.hidden = shownResults >= combined.length;
      more.textContent = 'Show next ' + Math.min(100, combined.length - shownResults) + ' places';
    }
  }

  function matchesEvidence(place) {
    if (checked('fm-confirmed-only')) return place.evidence === 'confirmed';
    const val = evidence?.value || 'all';
    if (val === 'all') return true;
    if (val === 'confirmed') return place.evidence === 'confirmed';
    if (val === 'likely') return place.evidence === 'likely';
    if (val === 'guide') return place.origin === 'guide' || !!place.rich;
    if (val === 'community') return place.origin !== 'guide' && !place.rich;
    return true;
  }

  function applyFilters(preferred = active, options = {}) {
    activeSpider = null;
    const tokens = normalize(query.value).trim().split(/\s+/).filter(Boolean);
    const fm = currentFoundMode();
    visible = places.filter(place => {
      if (!selectedCategories.has(place.category)) return false;
      if (selectedSubtypes.size && !selectedSubtypes.has(place.subtype || 'other')) return false;
      if (area?.value && place.district !== area.value) return false;
      if (fm === 'hide' && found.has(place.id)) return false;
      if (fm === 'only' && !found.has(place.id)) return false;
      if (checked('fm-favorites') && !favorites.has(place.id)) return false;
      if (checked('fm-images-only') && !hasPhoto(place)) return false;
      if (!matchesEvidence(place)) return false;
      if (!tokens.length) return true;
      if (isSpoilerMasked(place)) {
        const safeText = searchableSafe.get(place.id) || '';
        return tokens.every(token => safeText.includes(token));
      }
      const fullText = searchable.get(place.id) || '';
      const noteText = normalize(notes[place.id]);
      return tokens.every(token => fullText.includes(token) || noteText.includes(token));
    });

    // Sort confirmed pins ahead of likely on equal search relevance (matches leonidatlas UX)
    visible.sort((a, b) => {
      if (tokens.length) {
        const score = place => {
          if (isSpoilerMasked(place)) return 0;
          const n = searchableNames.get(place.id) || '';
          return tokens.reduce((sum, token) => sum + (n.startsWith(token) ? 2 : n.includes(token) ? 1 : 0), 0);
        };
        const diff = score(b) - score(a);
        if (diff !== 0) return diff;
      }
      const evDiff = (b.evidence === 'confirmed' ? 1 : 0) - (a.evidence === 'confirmed' ? 1 : 0);
      if (evDiff !== 0) return evDiff;
      return (b.origin === 'guide' ? 1 : 0) - (a.origin === 'guide' ? 1 : 0);
    });

    filterSummary();
    shownResults = 100;
    clusterDirty = true;
    const extras = matchingExtras();
    const total = places.length;
    const confirmedVis = visible.reduce((n, p) => n + (p.evidence === 'confirmed' ? 1 : 0), 0);
    const text = visible.length.toLocaleString() + ' of ' + total.toLocaleString() + ' places (' + confirmedVis.toLocaleString() + ' confirmed)' +
      (detailData.camps.length && (!layerCamps || layerCamps.checked) ? ' · ' + detailData.camps.length + ' camps' : '');
    if (one('#fm-status')) one('#fm-status').textContent = text;
    if (one('#fm-count')) one('#fm-count').textContent = text;
    if (one('#fm-empty')) one('#fm-empty').hidden = (visible.length + extras.length) > 0;
    const selection = (preferred?.isInterior && interiorRecords.has(preferred.id))
      ? preferred
      : (preferred?.isCamp && campRecords.has(preferred.id))
        ? preferred
        : (visible.find(place => place.id === preferred?.id) || extras[0] || visible[0]);
    select(selection || null, options);
    renderResults();
    if (!options.skipPersist) persistPrefs();
    syncGlData(true);
    syncGlInteriors();
    if (!options.skipUrlSync) scheduleUrlSync();
    interiorClusterDirty = true;
    scheduleDraw();
  }

  function restoreTrackerFocus(id, action) {
    const card = active?.rich || detailHost?.firstElementChild;
    const equivalent = active?.id === id ? card?.querySelector('[data-map-action="' + action + '"]') : null;
    const selected = one('#fm-selected');
    (equivalent || (selected && !selected.hidden ? selected : query)).focus({preventScroll: true});
  }

  function tracker(place, container) {
    const actions = element('div', undefined, 'fm-place-actions');
    const foundButton = button(found.has(place.id) ? 'Found ✓' : 'Mark found', event => {
      const wantFound = !found.has(place.id);
      if (wantFound) found.add(place.id); else found.delete(place.id);
      persistProgress(place.id, false, {found: wantFound});
      applyFilters(place, {skipPersist: true});
      if (event.detail === 0) restoreTrackerFocus(place.id, 'found');
    });
    foundButton.dataset.mapAction = 'found';
    foundButton.setAttribute('aria-pressed', String(found.has(place.id)));

    const favoriteButton = button(favorites.has(place.id) ? 'Saved ★' : 'Save place', event => {
      const wantFav = !favorites.has(place.id);
      if (wantFav) favorites.add(place.id); else favorites.delete(place.id);
      persistProgress(place.id, false, {fav: wantFav});
      applyFilters(place, {skipPersist: true});
      if (event.detail === 0) restoreTrackerFocus(place.id, 'favorite');
    });
    favoriteButton.dataset.mapAction = 'favorite';
    favoriteButton.setAttribute('aria-pressed', String(favorites.has(place.id)));

    const inRoute = routeIds.includes(place.id);
    const routeBtn = button(inRoute ? 'In route ✓' : '+ Route', event => {
      toggleRouteStop(place);
      if (event.detail === 0) restoreTrackerFocus(place.id, 'route');
    });
    routeBtn.dataset.mapAction = 'route';
    routeBtn.setAttribute('aria-pressed', String(inRoute));

    const nextBtn = button('Next unfound →', () => jumpNextNearest(place));
    nextBtn.dataset.mapAction = 'next';

    const sharePlaceBtn = button('Copy link', () => shareCurrentView(place));
    sharePlaceBtn.dataset.mapAction = 'share';

    actions.append(foundButton, favoriteButton, routeBtn, nextBtn, sharePlaceBtn);
    const label = element('label', 'My note', 'fm-note-label');
    const note = element('textarea');
    note.rows = 2; note.maxLength = 2000;
    note.value = typeof notes[place.id] === 'string' ? notes[place.id] : '';
    note.setAttribute('aria-label', 'My note for ' + displayName(place));
    const noteStatus = element('small', 'Notes save locally (IndexedDB + vlad-gta6-map-v1)', 'fm-note-status');
    noteStatus.setAttribute('role', 'status');
    const saveNote = () => {
      const nextNote = note.value || '';
      if (nextNote) notes[place.id] = nextNote;
      else delete notes[place.id];
      noteStatus.textContent = persistProgress(place.id, false, {note: nextNote}) ? 'Saved on this device' : 'Kept for this visit only. Export JSON to keep a copy.';
    };
    note.addEventListener('input', saveNote);
    note.addEventListener('change', saveNote);
    label.append(note, noteStatus);
    actions.append(label);
    container.append(actions);
  }

  function renderDetail(place) {
    richCards.forEach(card => {
      card.hidden = !place || card.dataset.place !== place.id || isSpoilerMasked(place);
      card.open = card.dataset.place === place?.id && !isSpoilerMasked(place);
      card.querySelector('.fm-place-actions')?.remove();
    });
    if (detailHost) detailHost.replaceChildren();
    if (!place) return;
    if (place.rich && !isSpoilerMasked(place)) {
      if (place.questNote && !place.rich.querySelector('.fm-quest-tip')) {
        const tip = element('p', place.questNote.tip, 'fm-quest-tip');
        tip.prepend(element('strong', 'Field guide & codes · '));
        place.rich.querySelector('.fm-instruction')?.after(tip);
        for (const [labelText, url] of place.questNote.sources || []) {
          if (safeUrl(url)) { const link = element('a', labelText); link.href = url; tip.append(' ', link); }
        }
      }
      tracker(place, place.rich.querySelector('.fm-detail') || place.rich);
      return;
    }
    if (!detailHost) return;

    const masked = isSpoilerMasked(place);
    const card = element('article', undefined, 'fm-card fm-dynamic');
    card.id = 'map-' + place.id;
    card.tabIndex = -1;
    const header = element('div', undefined, 'fm-dynamic-heading');
    const metaRow = element('div', undefined, 'fm-meta-row');
    if (place.isCamp) {
      metaRow.append(
        element('span', campCategoryLabel(place.category), 'fm-meta'),
        element('span', 'Enemy camp', 'fm-badge fm-badge-camp'),
        element('span', place.members.length + ' member' + (place.members.length === 1 ? '' : 's'), 'fm-badge fm-badge-likely')
      );
    } else if (place.isInterior) {
      metaRow.append(
        element('span', place.buildingType || place.kind || 'Building', 'fm-meta'),
        element('span', place.interior ? 'Building · Service' : 'Building', 'fm-badge fm-badge-building'),
        element('span', 'Confidence: ' + (place.confidence || 'community'), 'fm-badge fm-badge-likely')
      );
    } else {
      metaRow.append(element('span', categories.get(place.category)?.name || place.category, 'fm-meta'));
      const isConf = place.evidence === 'confirmed' && !place.verificationFlags?.length;
      metaRow.append(element('span', isConf ? 'Confirmed' : 'Likely', 'fm-badge ' + (isConf ? 'fm-badge-confirmed' : 'fm-badge-likely')));
    }
    if (place.verificationFlags?.length) {
      metaRow.append(element('span', 'Unverified · Flagged', 'fm-badge fm-badge-flagged'));
    }
    if (place.chapter) metaRow.append(element('span', 'Ch ' + place.chapter, 'fm-badge fm-badge-likely'));
    header.append(metaRow, element('h3', displayName(place)), element('p', place.district || place.area || 'Leonida', 'fm-district'));

    const body = element('div', undefined, 'fm-detail');
    if (place.isCamp) {
      body.append(element('p', 'Enemy camp proximity outline · Confidence: ' + (place.confidence || 'community') + ' · Yellow dashed hull groups nearby Open GTA 6 Map markers (proximity outline, not a traced in-game border).', 'fm-provenance-line'));
    } else if (place.isInterior) {
      const snapNote = place.interiorSnapped
        ? ' · Geometrically snapped to nearest building footprint (not re-verified in-game).'
        : place.landSnapped
          ? ' · Geometrically snapped to nearest land vertex (not re-verified in-game).'
          : ' · Derived from Open GTA 6 Map (entry not verified in-game).';
      body.append(element('p', 'Community building record · Confidence: ' + (place.confidence || 'community') + snapNote, 'fm-provenance-line'));
    } else {
      const isConf = place.evidence === 'confirmed' && !place.verificationFlags?.length;
      const provParts = [isConf ? 'Confirmed' : 'Likely'];
      if (place.evidenceReason) provParts.push(place.evidenceReason);
      if (place.checkedAt) provParts.push((place.origin === 'guide' ? 'Checked ' : 'Catalog snapshot ') + place.checkedAt);
      body.append(element('p', provParts.join(' · '), 'fm-provenance-line'));
    }

    if (place.verificationFlags?.length) {
      body.append(element('p', 'Verification flag (' + place.verificationFlags.join(', ') + '): coordinate stayed outside automated snap thresholds and is NOT verified in-game. Treat position as approximate.', 'fm-flag-note'));
    } else if (!place.isInterior && !place.isCamp && (place.interiorSnapped || place.landSnapped)) {
      const snapKind = place.interiorSnapped ? 'nearest building footprint' : 'nearest land vertex';
      body.append(element('p', 'Geometric snap: adjusted to ' + snapKind + ' during automated verification — not re-verified in-game.', 'fm-precision'));
    }

    if (masked) {
      const box = element('div', undefined, 'fm-spoiler-box');
      box.append(element('p', 'Spoiler-safe mode is active. Reveal this location individually to view its name, notes, links, and media.'));
      box.append(button('Reveal this encounter', () => {
        revealed.add(place.id);
        renderDetail(place);
        renderResults();
        syncGlData();
        scheduleDraw();
      }, 'fm-reveal-btn'));
      body.append(box);
    } else {
      if (place.isCamp) {
        const hint = questHint(place);
        if (hint) {
          const tipBox = element('div', undefined, 'fm-quest-tip');
          tipBox.append(element('strong', 'Camp tactics'), element('p', hint));
          body.append(tipBox);
        }
        const memberWrap = element('div', undefined, 'fm-camp-members');
        memberWrap.append(element('strong', 'Member pins (' + place.members.length + ')'));
        const list = element('div', undefined, 'fm-camp-member-list');
        place.members.forEach(sid => {
          const member = records.get('community-' + sid);
          const labelText = member
            ? (found.has(member.id) ? '✓ ' : '') + member.name
            : sid;
          const rowBtn = button('', () => {
            if (member) {
              selectedCategories.add(member.category);
              syncCategoryChecks();
              applyFilters(member, {history: true, focusMap: true});
            }
          }, 'fm-camp-member-btn');
          rowBtn.append(element('span', labelText), element('small', member ? (member.district || 'Open pin →') : 'Member ID'));
          list.append(rowBtn);
        });
        memberWrap.append(list);
        body.append(memberWrap);
      } else {
        const parentCamp = memberToCamp.get(place.id);
        if (parentCamp) {
          const jumpBtn = button('⚑ Enemy camp outline: ' + parentCamp.name + ' (' + parentCamp.members.length + ' member' + (parentCamp.members.length === 1 ? '' : 's') + ')', () => {
            if (layerCamps && !layerCamps.checked) { layerCamps.checked = true; syncDetailVisibility(); }
            select(parentCamp, {history: true, focusMap: true});
          }, 'fm-camp-jump');
          body.append(jumpBtn);
        }
        const hint = questHint(place);
        if (hint) {
          const tipBox = element('div', undefined, 'fm-quest-tip');
          tipBox.append(element('strong', 'Field guide & codes'), element('p', hint));
          body.append(tipBox);
        }
        if (place.description) body.append(element('p', place.description, 'fm-instruction'));
        body.append(element('p', place.precision || 'Community map position. Check the approach in-game.', 'fm-precision'));
        if (place.photo && safeUrl(place.photo)) {
          const figure = element('figure');
          const link = element('a');
          link.href = safeUrl(place.photo); link.className = 'loc-frame';
          link.setAttribute('aria-label', 'Enlarge ' + place.name);
          const photo = element('img');
          photo.src = safeUrl(place.photo); photo.alt = place.photoCaption || place.name;
          photo.loading = 'lazy'; photo.decoding = 'async';
          photo.addEventListener('error', () => {
            photo.hidden = true;
            link.append(element('span', 'Image unavailable here · Open original', 'fm-image-fallback'));
          }, {once: true});
          link.append(photo);
          figure.append(link, element('figcaption', place.photoCaption || 'Community location image · Open GTA 6 Map · loads online'));
          const gallery = element('div', undefined, 'fm-gallery');
          gallery.append(figure);
          body.append(gallery);
        }
      }

      const links = element('div', undefined, 'fm-links');
      if (place.source && safeUrl(place.source)) {
        const a = element('a', (place.origin === 'guide' ? 'Guide · ' : 'Source · ') + domainOf(place.source));
        a.href = safeUrl(place.source);
        links.append(a);
      }
      if (place.video && safeUrl(place.video)) {
        const a = element('a', place.videoLabel || 'YouTube walkthrough');
        a.href = safeUrl(place.video);
        links.append(a);
      }
      if (place.url && safeUrl(place.url)) {
        const a = element('a', 'Open guide');
        a.href = safeUrl(place.url);
        links.append(a);
      }
      (place.additionalSources || []).forEach(url => {
        if (safeUrl(url)) {
          const a = element('a', 'Citation · ' + domainOf(url));
          a.href = safeUrl(url);
          links.append(a);
        }
      });
      (place.questNote?.sources || []).forEach(([labelText, url]) => {
        if (safeUrl(url)) { const link = element('a', labelText); link.href = url; links.append(link); }
      });
      if (links.childElementCount) body.append(links);
    }

    tracker(place, body);
    card.append(header, body);
    detailHost.append(card);
  }

  function setGlState(ref, patch) {
    if (!glReady || !glMap || !glStyleLoaded || !ref) return;
    try { glMap.setFeatureState({source: ref.source, id: ref.id}, patch); } catch (_) {}
    if (ref.source === 'detail-camps') {
      try { glMap.setFeatureState({source: 'detail-camp-labels', id: ref.id}, patch); } catch (_) {}
    }
  }

  function updateGlSelection(place) {
    if (!glReady || !glMap || !glStyleLoaded) return;
    if (glSelected) setGlState(glSelected, {selected: false});
    glSelected = null;
    if (place && Number.isFinite(place.numId)) {
      const source = place.isCamp ? 'detail-camps' : place.isInterior ? 'detail-interiors' : 'markers';
      glSelected = {source, id: place.numId};
      setGlState(glSelected, {selected: true});
    }
  }

  function syncSvgCampSelection() {
    if (!svgVectors) return;
    svgVectors.querySelectorAll('.fm-v-camps polygon').forEach(poly => {
      poly.classList.toggle('fm-camp-selected', poly.dataset.campId === active?.id);
    });
  }

  function currentShowList() {
    const out = [];
    if (!layerRoads || layerRoads.checked) out.push('roads');
    if (!layerBuildings || layerBuildings.checked) out.push('buildings');
    if (!layerInteriors || layerInteriors.checked) out.push('interiors');
    if (!layerCamps || layerCamps.checked) out.push('camps');
    if (!layerRelief || layerRelief.checked) out.push('relief');
    return out;
  }

  function buildShareUrl(place = active) {
    const url = new URL(location.href);
    url.hash = '';
    url.search = '';
    let z = 3, lng = xyToLngLat(fitCenter.x, fitCenter.y)[0], lat = xyToLngLat(fitCenter.x, fitCenter.y)[1];
    if (glReady && glMap) {
      const c = glMap.getCenter();
      z = glMap.getZoom(); lng = c.lng; lat = c.lat;
    } else if (place && hasPosition(place)) {
      [lng, lat] = xyToLngLat(place.x, place.y);
      z = Math.max(2, Math.log2(Math.max(1, scale / minScale)) + 2.5);
    } else if (view.clientWidth) {
      const cx = (view.clientWidth / 2 - tx) / scale, cy = (view.clientHeight / 2 - ty) / scale;
      [lng, lat] = xyToLngLat(cx, cy);
      z = Math.max(1.5, Math.log2(Math.max(1, scale / minScale)) + 2.5);
    }
    const show = currentShowList();
    const isDefaultShow = show.length === 5 && ['roads', 'buildings', 'interiors', 'camps', 'relief'].every(k => show.includes(k));
    const allCats = selectedCategories.size === categories.size && selectedCategories.size > effectiveDefaultCats.size;
    if (Core) {
      const qs = Core.serializeUrlState({
        v: {lng, lat, zoom: z},
        cat: Array.from(selectedCategories),
        isDefaultCats: isDefaultCatSelection(),
        type: checked('fm-confirmed-only') ? 'confirmed' : (evidence?.value || 'all'),
        show,
        isDefaultShow,
        found: currentFoundMode(),
        all: allCats,
        sub: Array.from(selectedSubtypes),
        heat: !!layerHeat?.checked,
        focus: place ? place.id : '',
      });
      if (qs) url.search = '?' + qs;
      return url.href;
    }
    const parts = ['z=' + z.toFixed(2), 'lat=' + lat.toFixed(4), 'lng=' + lng.toFixed(4)];
    if (place) parts.push('sel=' + encodeURIComponent(place.id));
    url.hash = '#' + parts.join('&');
    return url.href;
  }

  function scheduleUrlSync() {
    if (!urlHydrated || location.protocol === 'file:' || !/^\/map\/?$/.test(location.pathname)) return;
    clearTimeout(urlSyncTimer);
    urlSyncTimer = setTimeout(() => {
      try {
        const nextHref = buildShareUrl(active);
        const u = new URL(nextHref);
        const target = u.pathname + u.search;
        if (target !== location.pathname + location.search) {
          history.replaceState(null, '', target);
        }
      } catch (_) {}
    }, 180);
  }

  function select(place, options = {}) {
    active = place;
    if (nearby) nearby.hidden = true;
    renderDetail(place);
    updateGlSelection(place);
    syncSvgCampSelection();
    renderRouteBar();
    syncRouteLayers();
    const selected = one('#fm-selected');
    if (selected) {
      selected.hidden = !place;
      selected.textContent = place ? displayName(place) + ' · Tap for directions, source & Mark Found ↓' : '';
      if (place) selected.setAttribute('aria-label', 'View directions for ' + displayName(place));
    }
    resultList?.querySelectorAll('button').forEach(row => row.setAttribute('aria-pressed', String(row.dataset.fmPick === place?.id)));
    if (place && options.history && !options.skipUrlSync) scheduleUrlSync();
    if (place && options.focusMap && hasPosition(place)) focusPoint(place);
    if (options.keyboard) selected?.focus({preventScroll: true});
    scheduleDraw();
  }

  // iPadOS 13+ Safari reports a "Macintosh" user agent; touch points reveal iPad (and iPhone/iPod report themselves).
  const appleTouch = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const prefersShareSheet = appleTouch || /Mobi|Android/i.test(navigator.userAgent);
  // Clipboard with a synchronous Safari/WebKit fallback (insecure origins, older iOS, or denied permission).
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
    } catch (_) { /* Fall through to execCommand. */ }
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.setAttribute('aria-hidden', 'true');
    // 16px + readonly: iOS neither zooms nor raises the keyboard; inside #field-map so the full-screen focus trap keeps it.
    area.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;padding:0;border:0;opacity:0;font-size:16px;pointer-events:none';
    map.append(area);
    let ok = false;
    try {
      area.focus({preventScroll: true});
      area.select();
      area.setSelectionRange(0, text.length);
      ok = document.execCommand('copy');
    } catch (_) { ok = false; }
    area.remove();
    return ok;
  }

  async function openShareDialog(place = active) {
    if (!shareDialog) { shareCurrentView(place); return; }
    const shareUrl = buildShareUrl(place);
    if (urlHydrated && location.protocol !== 'file:' && /^\/map\/?$/.test(location.pathname)) {
      try {
        const u = new URL(shareUrl);
        history.replaceState(null, '', u.pathname + u.search);
      } catch (_) {}
    }
    const urlInput = one('#fm-share-url');
    const qrHost = one('#fm-share-qr');
    const nativeBtn = one('#fm-share-native');
    const shareStatus = one('#fm-share-status');
    if (urlInput) urlInput.value = shareUrl;
    if (shareStatus) shareStatus.textContent = '';
    if (qrHost && Core) {
      const qrSvg = Core.renderQrSvg(shareUrl, 'QR code for ' + (place ? place.name : 'Leonida map'));
      qrHost.innerHTML = qrSvg || '<small>URL too long for QR — use Copy URL.</small>';
    }
    if (nativeBtn) nativeBtn.hidden = !(navigator.share && prefersShareSheet);
    shareDialog.hidden = false;
    shareBtnEl?.setAttribute('aria-expanded', 'true');
    one('#fm-share-copy')?.focus({preventScroll: true});
    // Also auto-copy share URL on open (matches /map-v2 one-tap Share convenience)
    if (await copyText(shareUrl)) {
      if (shareStatus) shareStatus.textContent = 'Copied map link to clipboard · QR ready.';
    }
  }

  function closeShareDialog(restoreFocus = true) {
    if (!shareDialog || shareDialog.hidden) return;
    shareDialog.hidden = true;
    shareBtnEl?.setAttribute('aria-expanded', 'false');
    if (restoreFocus) shareBtnEl?.focus({preventScroll: true});
  }

  async function shareCurrentView(place = active) {
    const shareUrl = buildShareUrl(place);
    const status = one('#fm-share-status') || one('#fm-status');
    const title = place ? place.name + ' · Leonida Map' : 'Leonida Interactive Map';
    const shareData = {title, url: shareUrl};
    if (navigator.share && prefersShareSheet && (!navigator.canShare || navigator.canShare(shareData))) {
      try {
        await navigator.share(shareData);
        if (status) status.textContent = 'Shared map link.';
        return;
      } catch (error) {
        if (error && error.name === 'AbortError') { if (status) status.textContent = 'Share cancelled.'; return; }
      }
    }
    if (await copyText(shareUrl)) {
      if (status) status.textContent = 'Copied shareable map link to clipboard.';
    } else {
      history.replaceState(null, '', new URL(shareUrl).search);
      if (status) status.textContent = 'Updated address bar with shareable map link.';
    }
  }

  // ---------------------------------------------------------------------------
  // MapLibre GL + PMTiles Engine (Primary on HTTP/HTTPS with WebGL)
  // ---------------------------------------------------------------------------
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector('script[data-fm-vendor="' + src + '"]')) { resolve(); return; }
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.dataset.fmVendor = src;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('Failed loading ' + src));
      document.head.append(s);
    });
  }
  function loadCss(href) {
    if (!href || document.querySelector('link[href="' + href + '"]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.append(link);
  }
  function hasWebGL() {
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
      if (gl) { try { gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch (_) {} }
      return !!gl;
    } catch (_) { return false; }
  }
  function resolveAbs(urlStr) {
    if (!urlStr) return urlStr;
    if (urlStr.startsWith('gtatile://') || urlStr.startsWith('pmtiles://')) return urlStr;
    return urlStr.startsWith('/') ? location.origin + urlStr : urlStr;
  }

  function markMapReady(sourceTag) {
    if (mapReadyEmitted) return;
    if (glReady && (!glStyleLoaded || !basemapTileLoaded)) return;
    mapReadyEmitted = true;
    map.dataset.mapReady = 'true';
    map.dataset.mapReadySource = sourceTag || 'basemap';
    map.classList.add('fm-map-ready');
  }

  function syncGlFeatureStates() {
    if (!glReady || !glMap || !glStyleLoaded) return;
    const hideFound = currentFoundMode() === 'hide';
    if (Core?.syncFeatureStates) {
      Core.syncFeatureStates(glMap, found, hideFound, idToNum, numToPlace, glFoundIds, glHiddenIds);
    }
    if (active) updateGlSelection(active);
  }

  function syncGlData(force = false) {
    if (!glReady || !glMap || !glStyleLoaded) return;
    const z = glMap.getZoom();
    const tier = Core ? Core.tierForZoom(z) : 2;
    const zoomBucket = tier >= 3 ? Math.round(z * 2) / 2 : tier;
    if (!force && tier === lastLayoutTier && zoomBucket === lastLayoutZoomBucket) {
      syncGlFeatureStates();
      return;
    }
    lastLayoutTier = tier;
    lastLayoutZoomBucket = zoomBucket;

    const positioned = [];
    for (let i = 0; i < visible.length; i++) {
      if (hasPosition(visible[i])) positioned.push(visible[i]);
    }

    if (Core) {
      layoutRunCount++;
      const layout = Core.layoutGridPins(positioned, z, {
        foundSet: found,
        displayName,
        iconFor: p => found.has(p.id) ? 'pin-found' : (p._icon || themeFor(p)[2]),
        colorFor: p => p._color || themeFor(p)[0],
        activeSpider,
      });
      glMap.getSource('markers-dots')?.setData(layout.dotsFc);
      glMap.getSource('markers-clusters')?.setData(layout.clustersFc);
      glMap.getSource('markers')?.setData(layout.markersFc);
      glMap.getSource('spider-lines')?.setData(layout.spiderLinesFc);
      glMap.getSource('spider-centers')?.setData(layout.spiderCentersFc);
      lastDotsCount = layout.dotsFc.features.length;
      lastClustersCount = layout.clustersFc.features.length;
      lastMarkersCount = layout.markersFc.features.length;
      lastSpiderLinesCount = layout.spiderLinesFc.features.length;
      map.dataset.zoomTier = String(layout.tier);
      map.dataset.displacedGroups = String(layout.displacedGroups);
    }
    syncGlFeatureStates();
  }

  function syncGlTheme() {
    if (!glReady || !glMap || !glStyleLoaded) return;
    const isDay = currentTheme() === 'day';
    const showRelief = layerRelief ? layerRelief.checked : true;
    if (Core?.syncThemeLayers) Core.syncThemeLayers(glMap, isDay, showRelief, oceanColors);
  }

  // ---------------------------------------------------------------------------
  // Vector Detail Layers (Roads, Buildings, Surfaces, Interiors, Building Labels, Enemy Camps)
  // ---------------------------------------------------------------------------
  function visibleInteriors() {
    if (layerInteriors && !layerInteriors.checked) return [];
    const includeNamed = !!layerNamedBuildings?.checked;
    const hideFound = checked('fm-hide-found');
    return detailData.interiors.filter(it =>
      (includeNamed || it.interior) &&
      (!hideFound || !found.has(it.id))
    );
  }

  function convertFcToLngLat(fc) {
    if (!fc || !Array.isArray(fc.features)) return {type: 'FeatureCollection', features: []};
    const features = [];
    for (let i = 0; i < fc.features.length; i++) {
      const f = fc.features[i];
      const g = f.geometry;
      if (!g) continue;
      if (g.type === 'LineString') {
        features.push({type: 'Feature', properties: f.properties, geometry: {type: 'LineString', coordinates: g.coordinates.map(([x, y]) => xyToLngLat(x, y))}});
      } else if (g.type === 'Polygon') {
        features.push({type: 'Feature', properties: f.properties, geometry: {type: 'Polygon', coordinates: g.coordinates.map(ring => ring.map(([x, y]) => xyToLngLat(x, y)))}});
      }
    }
    return {type: 'FeatureCollection', features};
  }

  function syncGlInteriors() {
    if (!glReady || !glMap || !glStyleLoaded) return;
    const src = glMap.getSource('detail-interiors');
    if (!src) return;
    const list = visibleInteriors();
    const features = list.map(it => ({
      type: 'Feature',
      id: it.numId,
      geometry: {type: 'Point', coordinates: xyToLngLat(it.x, it.y)},
      properties: {
        placeId: it.id,
        name: displayName(it),
        icon: found.has(it.id) ? 'pin-found' : (it.interior ? 'pin-interior' : 'pin-building'),
        found: found.has(it.id),
        interior: !!it.interior
      }
    }));
    src.setData({type: 'FeatureCollection', features});
    if (active?.isInterior) updateGlSelection(active);
  }

  function syncGlCamps() {
    if (!glReady || !glMap || !glStyleLoaded) return;
    const polySrc = glMap.getSource('detail-camps');
    const lblSrc = glMap.getSource('detail-camp-labels');
    if (!polySrc || !lblSrc) return;
    const polyFeatures = [];
    const lblFeatures = [];
    detailData.camps.forEach(camp => {
      if (!Array.isArray(camp.polygon) || camp.polygon.length < 3) return;
      const ring = camp.polygon.map(([x, y]) => xyToLngLat(x, y));
      const first = ring[0], last = ring[ring.length - 1];
      if (first[0] !== last[0] || first[1] !== last[1]) ring.push([first[0], first[1]]);
      polyFeatures.push({
        type: 'Feature',
        id: camp.numId,
        geometry: {type: 'Polygon', coordinates: [ring]},
        properties: {campId: camp.id, name: camp.name, category: camp.category, memberCount: camp.members.length}
      });
      lblFeatures.push({
        type: 'Feature',
        id: camp.numId,
        geometry: {type: 'Point', coordinates: xyToLngLat(camp.x, camp.y)},
        properties: {campId: camp.id, name: camp.name, category: camp.category}
      });
    });
    polySrc.setData({type: 'FeatureCollection', features: polyFeatures});
    lblSrc.setData({type: 'FeatureCollection', features: lblFeatures});
    if (active?.isCamp) updateGlSelection(active);
  }

  function syncGlDetailSources() {
    if (!glReady || !glMap || !glStyleLoaded || !detailLoaded) return;
    const set = (name, data) => { const s = glMap.getSource(name); if (s && data) s.setData(data); };
    if (detailData.counties) set('counties', detailData.counties);
    if (detailData.mapLabels) set('map-labels', detailData.mapLabels);
    if (detailData.heat) set('markers-heat', detailData.heat);
    if (detailData.surfaces) set('detail-surfaces', convertFcToLngLat(detailData.surfaces));
    if (detailData.buildings) set('detail-buildings', convertFcToLngLat(detailData.buildings));
    if (detailData.roads) set('detail-roads', convertFcToLngLat(detailData.roads));
    if (detailData.labels.length) {
      set('detail-building-labels', {
        type: 'FeatureCollection',
        features: detailData.labels.map(it => ({
          type: 'Feature',
          geometry: {type: 'Point', coordinates: xyToLngLat(it.x, it.y)},
          properties: {name: it.name, kind: it.kind}
        }))
      });
    }
    syncGlInteriors();
    syncGlCamps();
    syncDetailVisibility();
  }

  function buildSvgVectors() {
    if (!svgVectors || svgBuilt || !detailLoaded) return;
    const ns = 'http://www.w3.org/2000/svg';
    const mk = (tag, cls) => { const n = document.createElementNS(ns, tag); if (cls) n.setAttribute('class', cls); return n; };
    const frag = document.createDocumentFragment();
    const fmt = v => (v * 1024).toFixed(2);

    // 1. Surfaces (5 compound paths)
    const gSurf = mk('g', 'fm-v-surfaces');
    if (detailData.surfaces?.features) {
      const byLayer = {shallow: [], sand: [], urban: [], park: [], paved: []};
      detailData.surfaces.features.forEach(f => {
        const ring = f.geometry?.coordinates?.[0];
        if (!ring || ring.length < 4) return;
        const bucket = byLayer[f.properties?.layer];
        if (!bucket) return;
        let seg = 'M' + fmt(ring[0][0]) + ',' + fmt(ring[0][1]);
        for (let i = 1; i < ring.length; i++) seg += 'L' + fmt(ring[i][0]) + ',' + fmt(ring[i][1]);
        bucket.push(seg + 'Z');
      });
      ['shallow', 'sand', 'urban', 'park', 'paved'].forEach(layer => {
        if (!byLayer[layer].length) return;
        const p = mk('path', 'fm-s-' + layer);
        p.setAttribute('d', byLayer[layer].join(''));
        gSurf.append(p);
      });
    }
    frag.append(gSurf);

    // 2. Buildings (1 compound path, non-scaling-stroke)
    const gBldg = mk('g', 'fm-v-buildings');
    if (detailData.buildings?.features) {
      const parts = [];
      detailData.buildings.features.forEach(f => {
        const ring = f.geometry?.coordinates?.[0];
        if (!ring || ring.length < 4) return;
        let seg = 'M' + fmt(ring[0][0]) + ',' + fmt(ring[0][1]);
        for (let i = 1; i < ring.length; i++) seg += 'L' + fmt(ring[i][0]) + ',' + fmt(ring[i][1]);
        parts.push(seg + 'Z');
      });
      if (parts.length) {
        const p = mk('path');
        p.setAttribute('d', parts.join(''));
        gBldg.append(p);
      }
    }
    frag.append(gBldg);

    // 3. Roads (4 compound paths by kind, non-scaling-stroke)
    const gRoad = mk('g', 'fm-v-roads');
    if (detailData.roads?.features) {
      const byKind = {minor: [], street: [], main: [], highway: []};
      detailData.roads.features.forEach(f => {
        const coords = f.geometry?.coordinates;
        if (!coords || coords.length < 2) return;
        const bucket = byKind[f.properties?.kind];
        if (!bucket) return;
        let lx = coords[0][0] * 1024, ly = coords[0][1] * 1024;
        let seg = 'M' + lx.toFixed(1) + ',' + ly.toFixed(1);
        const last = coords.length - 1;
        for (let i = 1; i <= last; i++) {
          const cx = coords[i][0] * 1024, cy = coords[i][1] * 1024;
          if (i < last && (cx - lx) * (cx - lx) + (cy - ly) * (cy - ly) < 0.25) continue;
          seg += 'L' + cx.toFixed(1) + ',' + cy.toFixed(1);
          lx = cx; ly = cy;
        }
        bucket.push(seg);
      });
      ['minor', 'street', 'main', 'highway'].forEach(kind => {
        if (!byKind[kind].length) return;
        const p = mk('path', 'fm-r-' + kind);
        p.setAttribute('d', byKind[kind].join(''));
        gRoad.append(p);
      });
    }
    frag.append(gRoad);

    // 4. Enemy Camps (50 proximity outline hulls: #ffd23f, 2px dashed, non-scaling-stroke)
    const gCamps = mk('g', 'fm-v-camps');
    detailData.camps.forEach(camp => {
      if (!Array.isArray(camp.polygon) || camp.polygon.length < 3) return;
      const poly = mk('polygon', 'fm-camp-poly');
      poly.dataset.campId = camp.id;
      poly.setAttribute('points', camp.polygon.map(([x, y]) => fmt(x) + ',' + fmt(y)).join(' '));
      const title = mk('title');
      title.textContent = camp.name + ' (' + campCategoryLabel(camp.category) + ' · ' + camp.members.length + ' member' + (camp.members.length === 1 ? '' : 's') + ')';
      poly.append(title);
      poly.addEventListener('click', event => {
        event.stopPropagation();
        select(camp, {history: true});
      });
      gCamps.append(poly);
    });
    frag.append(gCamps);
    frag.append(mk('g', 'fm-v-route'));

    svgVectors.replaceChildren(frag);
    svgBuilt = true;
    syncSvgCampSelection();
    syncSvgZoomClasses();
    syncDetailVisibility();
    syncRouteLayers();
  }

  // ---------------------------------------------------------------------------
  // Region Jump, Next Nearest Unfound & Multi-Stop Hunting Route (up to 8 stops)
  // ---------------------------------------------------------------------------
  function currentAnchorXY(fromPlace = active) {
    if (fromPlace && hasPosition(fromPlace)) return [fromPlace.x, fromPlace.y];
    if (glReady && glMap) {
      const c = glMap.getCenter();
      return lngLatToXy(c.lng, c.lat);
    }
    if (view.clientWidth && scale) {
      return [(view.clientWidth / 2 - tx) / scale, (view.clientHeight / 2 - ty) / scale];
    }
    return [fitCenter.x, fitCenter.y];
  }

  function unfoundPool(preferCamps = false) {
    const campsPresetActive = Array.from(categories.values()).every(c => selectedCategories.has(c.id) === presetTests.camps(c));
    if ((preferCamps || campsPresetActive) && (!layerCamps || layerCamps.checked) && detailData.camps.length) {
      const openCamps = detailData.camps.filter(c => hasPosition(c) && !found.has(c.id));
      if (openCamps.length) return openCamps;
    }
    return visible.filter(p => hasPosition(p) && !found.has(p.id));
  }

  const recentNextIds = [];

  function jumpNextNearest(fromPlace = active) {
    const [ax, ay] = currentAnchorXY(fromPlace);
    const skipCampId = fromPlace ? memberToCamp.get(fromPlace.id)?.id : null;
    if (fromPlace && !recentNextIds.includes(fromPlace.id)) {
      recentNextIds.push(fromPlace.id);
      if (recentNextIds.length > 16) recentNextIds.shift();
    }
    const basePool = unfoundPool(!!fromPlace?.isCamp).filter(p => {
      if (p.id === fromPlace?.id || p.id === skipCampId) return false;
      if (fromPlace && ((p.x - ax) ** 2 + (p.y - ay) ** 2) < 1e-8) return false;
      return true;
    });
    const freshPool = basePool.filter(p => !recentNextIds.includes(p.id));
    const pool = freshPool.length ? freshPool : basePool;
    if (!freshPool.length) recentNextIds.length = 0;
    const status = one('#fm-status');
    if (!pool.length) {
      if (status) status.textContent = 'No remaining unfound places match your current filters.';
      return null;
    }
    let best = null, bestD2 = Infinity;
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const d2 = (p.x - ax) ** 2 + (p.y - ay) ** 2;
      if (d2 < bestD2) { bestD2 = d2; best = p; }
    }
    if (best) {
      recentNextIds.push(best.id);
      if (recentNextIds.length > 16) recentNextIds.shift();
      select(best, {history: true, focusMap: true});
      const units = Math.round(Math.sqrt(bestD2) * 1024);
      if (status) status.textContent = 'Next nearest unfound: ' + displayName(best) + ' (~' + units + ' map units away)';
    }
    return best;
  }

  function resolvedRouteStops() {
    return routeIds.map(resolveAny).filter(p => p && hasPosition(p));
  }

  function syncRouteLayers() {
    const stops = resolvedRouteStops();
    if (glReady && glMap && glStyleLoaded) {
      const lineSrc = glMap.getSource('hunt-route-line');
      const stopSrc = glMap.getSource('hunt-route-stops');
      if (lineSrc) {
        lineSrc.setData({
          type: 'FeatureCollection',
          features: stops.length >= 2 ? [{
            type: 'Feature',
            geometry: {type: 'LineString', coordinates: stops.map(p => xyToLngLat(p.x, p.y))},
            properties: {}
          }] : []
        });
      }
      if (stopSrc) {
        stopSrc.setData({
          type: 'FeatureCollection',
          features: stops.map((p, idx) => ({
            type: 'Feature',
            id: 300001 + idx,
            geometry: {type: 'Point', coordinates: xyToLngLat(p.x, p.y)},
            properties: {stopId: p.id, num: String(idx + 1), active: active?.id === p.id}
          }))
        });
      }
    }
    if (svgVectors) {
      const gRoute = svgVectors.querySelector('.fm-v-route');
      if (gRoute) {
        const ns = 'http://www.w3.org/2000/svg';
        gRoute.replaceChildren();
        if (stops.length >= 2) {
          const path = document.createElementNS(ns, 'path');
          path.setAttribute('d', stops.map((p, i) => (i ? 'L' : 'M') + (p.x * 1024).toFixed(1) + ',' + (p.y * 1024).toFixed(1)).join(''));
          gRoute.append(path);
        }
        stops.forEach((p, idx) => {
          const cx = (p.x * 1024).toFixed(1);
          const cy = (p.y * 1024).toFixed(1);
          const c = document.createElementNS(ns, 'circle');
          c.setAttribute('cx', cx);
          c.setAttribute('cy', cy);
          c.setAttribute('r', '4.2');
          if (active?.id === p.id) c.setAttribute('class', 'fm-route-active');
          gRoute.append(c);
          const t = document.createElementNS(ns, 'text');
          t.setAttribute('x', cx);
          t.setAttribute('y', cy);
          t.setAttribute('font-size', '5');
          t.textContent = String(idx + 1);
          gRoute.append(t);
        });
      }
    }
  }

  function renderRouteBar() {
    if (!routeBar) return;
    const stops = resolvedRouteStops();
    if (!stops.length) {
      routeBar.hidden = true;
      routeBar.replaceChildren();
      return;
    }
    routeBar.hidden = false;
    routeBar.replaceChildren();
    const head = element('div', undefined, 'fm-route-head');
    const cleared = stops.filter(p => found.has(p.id)).length;
    head.append(element('span', 'Hunting route · ' + cleared + '/' + stops.length + ' cleared'));
    const actions = element('div', undefined, 'fm-route-actions');
    const advanceBtn = button('Clear & next ✓', () => {
      const current = stops.find(p => p.id === active?.id) || stops.find(p => !found.has(p.id));
      if (current && !found.has(current.id)) {
        found.add(current.id);
        persistProgress(current.id, false, {found: true});
      }
      const nextStop = stops.find(p => !found.has(p.id) && p.id !== current?.id);
      if (nextStop) {
        applyFilters(nextStop, {skipPersist: true, focusMap: true});
      } else {
        applyFilters(current || active, {skipPersist: true});
        if (one('#fm-status')) one('#fm-status').textContent = 'Hunting route complete! Every stop is marked found.';
      }
      renderRouteBar();
      syncRouteLayers();
    }, 'fm-route-advance');
    const clearBtn = button('Clear', () => {
      routeIds = [];
      persistPrefs();
      renderRouteBar();
      syncRouteLayers();
      if (active) renderDetail(active);
    }, 'fm-route-clear');
    actions.append(advanceBtn, clearBtn);
    head.append(actions);
    const list = element('div', undefined, 'fm-route-stops');
    stops.forEach((p, idx) => {
      const chip = button('', () => select(p, {history: true, focusMap: true}), 'fm-route-stop' + (found.has(p.id) ? ' fm-found' : ''));
      if (active?.id === p.id) chip.setAttribute('aria-current', 'step');
      chip.append(element('span', found.has(p.id) ? '✓' : String(idx + 1), 'fm-route-num'), element('span', displayName(p)));
      list.append(chip);
    });
    routeBar.append(head, list);
  }

  function toggleRouteStop(place) {
    if (!place || !hasPosition(place)) return;
    const idx = routeIds.indexOf(place.id);
    if (idx >= 0) {
      routeIds.splice(idx, 1);
    } else {
      if (routeIds.length >= 8) routeIds.shift();
      routeIds.push(place.id);
    }
    persistPrefs();
    renderDetail(place);
    renderRouteBar();
    syncRouteLayers();
  }

  function buildAutoRoute(maxStops = 5) {
    const remaining = unfoundPool(!!active?.isCamp).slice();
    const status = one('#fm-status');
    if (!remaining.length) {
      if (status) status.textContent = 'No unfound targets available in the current filter for auto-route.';
      return;
    }
    let [cx, cy] = currentAnchorXY(active);
    const picked = [];
    while (picked.length < maxStops && remaining.length) {
      let bestIdx = 0, bestD2 = Infinity;
      for (let i = 0; i < remaining.length; i++) {
        const d2 = (remaining[i].x - cx) ** 2 + (remaining[i].y - cy) ** 2;
        if (d2 < bestD2) { bestD2 = d2; bestIdx = i; }
      }
      const next = remaining.splice(bestIdx, 1)[0];
      picked.push(next);
      cx = next.x; cy = next.y;
    }
    routeIds = picked.map(p => p.id);
    persistPrefs();
    select(picked[0], {history: true, focusMap: picked.length < 2});
    renderRouteBar();
    syncRouteLayers();
    if (picked.length >= 2 && glReady && glMap) {
      const coords = picked.map(p => xyToLngLat(p.x, p.y));
      let minLng = Infinity, maxLng = -Infinity, minLat = Infinity, maxLat = -Infinity;
      coords.forEach(([lng, lat]) => {
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      });
      const padLng = Math.max(0.25, (maxLng - minLng) * 0.2);
      const padLat = Math.max(0.25, (maxLat - minLat) * 0.2);
      glMap.fitBounds([[minLng - padLng, minLat - padLat], [maxLng + padLng, maxLat + padLat]], {
        padding: 72, maxZoom: 6.4, duration: reducedMotion.matches ? 0 : 420
      });
    }
    if (layersPanel && layersToggle && layersPanel.dataset.open === 'true') {
      layersPanel.dataset.open = 'false';
      layersToggle.setAttribute('aria-expanded', 'false');
    }
    if (status) status.textContent = 'Built ' + picked.length + '-stop nearest hunting route starting at ' + displayName(picked[0]) + '.';
  }

  function jumpToRegion(x, y, z, labelText) {
    if (glReady && glMap) {
      glMap.easeTo({center: xyToLngLat(x, y), zoom: z, duration: reducedMotion.matches ? 0 : 320});
    } else {
      const targetScale = Math.max(minScale, Math.min(minScale * maximumZoom, minScale * Math.pow(2, Math.max(0, z - 2.2))));
      moveTo(targetScale, view.clientWidth / 2 - x * targetScale, view.clientHeight / 2 - y * targetScale, true);
    }
    if (one('#fm-status')) one('#fm-status').textContent = 'Jumped to ' + labelText;
    if (layersPanel && layersToggle && layersPanel.dataset.open === 'true') {
      layersPanel.dataset.open = 'false';
      layersToggle.setAttribute('aria-expanded', 'false');
    }
  }

  function syncSvgZoomClasses() {
    if (!svgVectors) return;
    const effZoom = 2 + Math.log2(Math.max(0.25, scale / Math.max(1, minScale)));
    svgVectors.classList.toggle('fm-z-lt2', effZoom < 2);
    svgVectors.classList.toggle('fm-z-lt3', effZoom < 3);
    svgVectors.classList.toggle('fm-z-lt4', effZoom < 4);
    svgVectors.classList.toggle('fm-z-ge4', effZoom >= 4);
  }

  function syncDetailVisibility() {
    const showRoads = layerRoads ? layerRoads.checked : true;
    const showBldgs = layerBuildings ? layerBuildings.checked : true;
    const showInts = layerInteriors ? layerInteriors.checked : true;
    const showCamps = layerCamps ? layerCamps.checked : true;
    const showRelief = layerRelief ? layerRelief.checked : true;
    const showHeat = layerHeat ? layerHeat.checked : false;
    const showSurfs = layerSurfaces ? layerSurfaces.checked : true;
    const showLbls = labels ? labels.checked : true;
    const isDay = currentTheme() === 'day';

    if (svgVectors) {
      svgVectors.classList.toggle('fm-hide-roads', !showRoads);
      svgVectors.classList.toggle('fm-hide-buildings', !showBldgs);
      svgVectors.classList.toggle('fm-hide-surfaces', !showSurfs);
      svgVectors.classList.toggle('fm-hide-camps', !showCamps);
    }
    if (interiorLayer) interiorLayer.hidden = !showInts;
    if (campLabelsLayer) campLabelsLayer.hidden = !showCamps || !showLbls;

    if (glReady && glMap && glStyleLoaded && Core?.syncLayerVisibility) {
      Core.syncLayerVisibility(glMap, {isDay, showRelief, showHeat, showLbls, showSurfs, showBldgs, showRoads, showCamps, showInts});
    }
    interiorClusterDirty = true;
    syncGlInteriors();
    scheduleDraw();
  }

  async function loadDetailLayers() {
    const {
      roadsSrc, buildingsSrc, surfacesSrc, interiorsSrc, buildingLabelsSrc, campsSrc,
      countiesSrc, labelsSrc, heatSrc, pinsSrc
    } = map.dataset;
    if (!roadsSrc && !buildingsSrc && !surfacesSrc && !interiorsSrc && !campsSrc && !countiesSrc) return;
    const getJson = async url => {
      if (!url) return null;
      try { const r = await fetch(url); return r.ok ? await r.json() : null; } catch (_) { return null; }
    };
    const [surfaces, buildings, interiors, labelsJson, roads, campsJson, countiesJson, mapLabelsJson, heatJson, pinsJson] = await Promise.all([
      getJson(surfacesSrc), getJson(buildingsSrc), getJson(interiorsSrc), getJson(buildingLabelsSrc),
      getJson(roadsSrc), getJson(campsSrc), getJson(countiesSrc), getJson(labelsSrc), getJson(heatSrc), getJson(pinsSrc)
    ]);
    detailData.surfaces = surfaces;
    detailData.buildings = buildings;
    detailData.roads = roads;
    detailData.labels = Array.isArray(labelsJson) ? labelsJson : [];
    detailData.counties = countiesJson;
    detailData.mapLabels = mapLabelsJson;
    detailData.heat = heatJson;
    detailData.pins = pinsJson;
    detailData.interiors = (interiors?.items || []).map((item, idx) => {
      const rec = {
        id: String(item.id),
        numId: 100001 + idx,
        sourceId: String(item.sourceId || ''),
        name: item.name || item.type || 'Named building',
        buildingType: item.type || item.kind || 'Building',
        category: item.kind || 'building',
        kind: item.kind || 'building',
        group: 'Buildings & services',
        district: item.area || 'Leonida',
        area: item.area || 'Leonida',
        interior: !!item.interior,
        isInterior: true,
        x: Number(item.x),
        y: Number(item.y),
        confidence: item.confidence || 'community',
        photo: item.screenshot || '',
        source: item.source || '',
        description: typeof item.description === 'string' ? item.description.trim() : '',
        landSnapped: !!item.landSnapped,
        interiorSnapped: !!item.interiorSnapped,
        verificationFlags: Array.isArray(item.verificationFlags) ? item.verificationFlags : [],
        precision: item.interior
          ? 'Community service/building coordinate (Open GTA 6 Map · entry not verified in-game).'
          : 'Community named-building coordinate (Open GTA 6 Map · entry not verified in-game).',
        spoiler: item.kind === 'safehouse'
      };
      interiorRecords.set(rec.id, rec);
      return rec;
    });
    detailData.camps = (campsJson?.camps || []).map((c, idx) => {
      const members = Array.isArray(c.members) ? c.members.map(String) : [];
      const firstMember = members.map(sid => records.get('community-' + sid)).find(Boolean);
      const rec = {
        id: String(c.id),
        numId: 200001 + idx,
        name: c.name || 'Enemy camp',
        category: c.category || 'gang-operation',
        group: 'Enemy camps',
        district: firstMember?.district || 'Leonida',
        isCamp: true,
        x: Number(c.x),
        y: Number(c.y),
        members,
        polygon: Array.isArray(c.polygon) ? c.polygon : [],
        confidence: 'community',
        source: c.source || '',
        description: '',
        precision: 'Proximity outline derived from nearby Open GTA 6 Map markers — not a traced territory border.'
      };
      campRecords.set(rec.id, rec);
      members.forEach(sid => { memberToCamp.set('community-' + sid, rec); });
      return rec;
    });
    detailLoaded = true;
    if (!glReady) buildSvgVectors();
    syncGlDetailSources();
    syncDetailVisibility();
    syncRouteLayers();
    renderRouteBar();
    renderResults();
    // Re-check deep link if it targeted an interior-* or camp-* item
    const qsParams = new URLSearchParams(location.search);
    const qsTarget = qsParams.get('focus') || qsParams.get('place') || '';
    if (location.hash.includes('interior-') || location.hash.includes('camp-') || qsTarget.startsWith('interior-') || qsTarget.startsWith('camp-')) {
      followUrl(false);
    } else if (active && memberToCamp.has(active.id)) {
      renderDetail(active);
    }
  }

  function syncGlLabels() {
    if (!glReady || !glMap || !glStyleLoaded || !glMap.getLayer('pins-unclustered')) return;
    const show = labels ? labels.checked : true;
    glMap.setLayoutProperty('pins-unclustered', 'text-field', show ? ['get', 'name'] : '');
  }

  function showNearbyList(items, keyboard = false) {
    if (!nearby) return;
    nearby.replaceChildren(element('strong', items.length + ' nearby places'));
    items.slice(0, 80).forEach(place => {
      const label = (found.has(place.id) ? '✓ ' : '') + displayName(place) + (place.evidence === 'confirmed' ? ' · Confirmed' : '');
      nearby.append(button(label, () => select(place, {history: true, focusMap: true})));
    });
    if (items.length > 80) nearby.append(element('span', 'Zoom in or use a category to narrow this group.'));
    nearby.append(button('Close nearby places', () => { nearby.hidden = true; view.focus({preventScroll: true}); }));
    nearby.hidden = false;
    if (keyboard) nearby.querySelector('button')?.focus({preventScroll: true});
  }

  function fallbackToDom(message) {
    if (!glMap && !glReady) return;
    try { glMap?.remove(); } catch (_) {}
    glMap = null; glReady = false; glStyleLoaded = false; glHover = null; glSelected = null;
    map.classList.remove('fm-gl-active');
    map.dataset.activeEngine = 'dom';
    buildSvgVectors();
    syncDetailVisibility();
    lastWidth = 0; lastHeight = 0; clusterDirty = true;
    resize();
    scheduleDraw();
    const status = one('#fm-status');
    if (status && message) status.textContent = message;
  }

  async function initMapLibre() {
    const qsEngine = new URLSearchParams(location.search);
    const engineParam = qsEngine.get('engine');
    const legacyParam = qsEngine.get('legacy');
    if (engineParam === 'dom' || legacyParam === '1' || legacyParam === 'true' || location.protocol === 'file:') return false;
    const {styleSrc, maplibreJs, maplibreWorker, maplibreCss} = map.dataset;
    if (!styleSrc || !maplibreJs || !hasWebGL()) return false;
    const container = one('#map');
    if (!container) return false;

    try {
      loadCss(maplibreCss);
      await loadScript(maplibreJs);
      if (!window.maplibregl) return false;
      if (maplibreWorker) window.maplibregl.setWorkerUrl(new URL(maplibreWorker, location.origin).href);

      // Build bounded available-tile lookup sets from tiles-meta.json so we NEVER fetch outside bounds.
      const availNight = {};
      const availDay = {};
      if (tilesMeta?.available) {
        Object.entries(tilesMeta.available).forEach(([z, list]) => { availNight[z] = new Set(list); });
      }
      if (tilesMeta?.availableDay) {
        Object.entries(tilesMeta.availableDay).forEach(([z, list]) => { availDay[z] = new Set(list); });
      }
      const nightBase = tilesMeta?.nightBase || '/map/tiles/detailed-v2';
      const dayBase = tilesMeta?.dayBase || '/map/tiles/detailed-v2-day';
      // 1x1 transparent PNG returned synchronously for out-of-bounds sea tiles (zero network requests, sea fills gaps!)
      const blankPngBytes = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='), c => c.charCodeAt(0));
      let tileRequestsMade = 0;
      let tileRetriesMade = 0;
      let oobSkipped = 0;

      // Custom gtatile:// protocol: bounded, max 4 retries with 1.2s backoff, basemap-loaded ready gate
      if (!window.__fmGtaTileProtocol) {
        window.__fmGtaTileProtocol = {
          onTileLoaded: null,
          availNight,
          availDay,
          nightBase,
          dayBase,
          stats: () => ({tileRequestsMade, tileRetriesMade, oobSkipped}),
        };
        window.maplibregl.addProtocol('gtatile', async (params, abortController) => {
          const rest = String(params.url || '').replace(/^gtatile:\/\//, '');
          const m = /^(detailed-v2(?:-day)?)\/(\d+)\/(\d+)\/(\d+)\.webp$/.exec(rest);
          if (!m) return {data: blankPngBytes.buffer.slice(0)};
          const [, dir, zStr, yStr, xStr] = m;
          const isDayDir = dir === 'detailed-v2-day';
          const avail = isDayDir ? window.__fmGtaTileProtocol.availDay : window.__fmGtaTileProtocol.availNight;
          const zSet = avail[zStr];
          if (zSet && !zSet.has(yStr + '/' + xStr)) {
            oobSkipped++;
            return {data: blankPngBytes.buffer.slice(0)};
          }
          const baseDir = isDayDir ? window.__fmGtaTileProtocol.dayBase : window.__fmGtaTileProtocol.nightBase;
          const fetchUrl = location.origin + baseDir + '/' + zStr + '/' + yStr + '/' + xStr + '.webp';
          const maxRetries = 4;
          let lastErr = null;
          for (let attempt = 0; attempt <= maxRetries; attempt++) {
            if (abortController?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
            try {
              tileRequestsMade++;
              const res = await fetch(fetchUrl, {signal: abortController?.signal});
              if (res.ok) {
                const buf = await res.arrayBuffer();
                if (typeof window.__fmGtaTileProtocol.onTileLoaded === 'function') {
                  window.__fmGtaTileProtocol.onTileLoaded();
                }
                return {data: buf};
              }
              if (res.status === 404) {
                oobSkipped++;
                return {data: blankPngBytes.buffer.slice(0)};
              }
              lastErr = new Error('HTTP ' + res.status);
            } catch (err) {
              if (err && err.name === 'AbortError') throw err;
              lastErr = err;
            }
            if (attempt < maxRetries) {
              tileRetriesMade++;
              await new Promise((resWait, rejWait) => {
                const t = setTimeout(resWait, 1200 * (attempt + 1));
                abortController?.signal?.addEventListener('abort', () => { clearTimeout(t); rejWait(new DOMException('Aborted', 'AbortError')); }, {once: true});
              });
            }
          }
          throw lastErr || new Error('Tile fetch failed: ' + rest);
        });
      }
      window.__fmGtaTileProtocol.availNight = availNight;
      window.__fmGtaTileProtocol.availDay = availDay;
      window.__fmGtaTileProtocol.nightBase = nightBase;
      window.__fmGtaTileProtocol.dayBase = dayBase;
      window.__fmGtaTileProtocol.onTileLoaded = () => {
        if (!basemapTileLoaded) {
          basemapTileLoaded = true;
          markMapReady('basemap-tile');
        }
      };

      const styleRes = await fetch(styleSrc);
      if (!styleRes.ok) return false;
      const styleJson = await styleRes.json();
      styleJson.sprite = resolveAbs(styleJson.sprite);
      styleJson.glyphs = resolveAbs(styleJson.glyphs);
      const dprTileSize = (window.devicePixelRatio || 1) > 1.25 ? 256 : 512;
      Object.entries(styleJson.sources || {}).forEach(([srcName, src]) => {
        if (src.type === 'raster' && (srcName === 'basemap-night' || srcName === 'basemap-day')) {
          src.tileSize = dprTileSize;
          src.maxzoom = srcName === 'basemap-night' ? (tilesMeta?.nightMaxZoom || 6) : (tilesMeta?.dayMaxZoom || 4);
          if (tilesMeta?.bounds) src.bounds = tilesMeta.bounds;
        }
        if (Array.isArray(src.tiles)) src.tiles = src.tiles.map(resolveAbs);
        if (typeof src.url === 'string') src.url = resolveAbs(src.url);
      });

      map.classList.add('fm-gl-active');
      map.dataset.activeEngine = 'maplibre';
      map.dataset.tileSize = String(dprTileSize);

      glMap = new window.maplibregl.Map({
        container,
        style: styleJson,
        center: xyToLngLat(fitCenter.x, fitCenter.y),
        zoom: 2.3,
        minZoom: 0,
        maxZoom: 9,
        maxBounds,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        renderWorldCopies: false,
        attributionControl: false
      });
      try { glMap.touchZoomRotate.disableRotation(); } catch (_) {}
      if (Core) Core.registerMissingImages(glMap);

      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('MapLibre load timeout')), 14000);
        glMap.once('load', () => { clearTimeout(timer); resolve(); });
        glMap.on('error', e => {
          if (glStyleLoaded) return;
          if (e && (e.tile || e.sourceId)) return;
          const msg = String(e?.error?.message || '');
          if (/gtatile|pmtiles|tile|range|network|fetch|aborted/i.test(msg) && !/style|sprite|glyph|webgl/i.test(msg)) return;
          clearTimeout(timer);
          reject(e?.error || new Error('MapLibre error'));
        });
      });

      glStyleLoaded = true;
      glReady = true;
      glMap.fitBounds(islandBounds, {padding: 18, duration: 0});
      syncGlTheme();
      syncGlLabels();
      syncGlData(true);
      if (basemapTileLoaded) markMapReady('basemap-tile');
      glMap.on('sourcedata', ev => {
        if (!basemapTileLoaded && (ev.sourceId === 'basemap-night' || ev.sourceId === 'basemap-day') && ev.isSourceLoaded) {
          basemapTileLoaded = true;
          markMapReady('sourcedata');
        }
      });

      // Unified hit-test click handler across routes, displaced pins, clusters (zoom/spiderfy), dots, interiors, camps, and counties
      const interactiveLayers = () => [
        'hunt-route-stop-circle', 'pins-unclustered', 'clusters-circle', 'markers-dots',
        'interiors-unclustered', 'interiors-clusters',
        'detail-camps-labels', 'detail-camps-outline', 'detail-camps-fill'
      ].filter(id => glMap.getLayer(id));

      glMap.on('click', async event => {
        const hits = glMap.queryRenderedFeatures(event.point, {layers: interactiveLayers()});
        if (!hits.length) {
          if (activeSpider) { activeSpider = null; syncGlData(true); }
          return;
        }
        const routeHit = hits.find(f => f.layer.id === 'hunt-route-stop-circle');
        if (routeHit) {
          const stop = resolveAny(routeHit.properties.stopId);
          if (stop) { select(stop, {history: true}); return; }
        }
        const pinHits = [];
        const seenPins = new Set();
        const intHits = [];
        const seenInts = new Set();
        let pinCluster = null;
        let intCluster = null;
        let campHit = null;

        for (let i = 0; i < hits.length; i++) {
          const f = hits[i];
          const lid = f.layer.id;
          if (lid === 'pins-unclustered' || lid === 'markers-dots') {
            const p = records.get(f.properties.placeId);
            if (p && !(currentFoundMode() === 'hide' && found.has(p.id)) && !seenPins.has(p.id)) {
              seenPins.add(p.id); pinHits.push(p);
            }
          } else if (lid === 'clusters-circle' && !pinCluster) {
            pinCluster = f;
          } else if (lid === 'interiors-unclustered') {
            const it = interiorRecords.get(f.properties.placeId);
            if (it && !seenInts.has(it.id)) { seenInts.add(it.id); intHits.push(it); }
          } else if (lid === 'interiors-clusters' && !intCluster) {
            intCluster = f;
          } else if ((lid === 'detail-camps-labels' || lid === 'detail-camps-outline' || lid === 'detail-camps-fill') && !campHit) {
            campHit = campRecords.get(f.properties.campId) || null;
          }
        }

        const direct = [...pinHits, ...intHits];
        if (direct.length > 1) {
          showNearbyList(direct);
          return;
        }
        if (direct.length === 1) {
          select(direct[0], {history: true});
          return;
        }
        if (pinCluster) {
          const memberIds = String(pinCluster.properties.memberIds || '').split(',').filter(Boolean);
          const items = memberIds.map(id => records.get(id)).filter(Boolean);
          const coords = pinCluster.geometry.coordinates;
          const curZoom = glMap.getZoom();
          // Measure spatial spread of cluster members; if co-located or near overlapFrom, spiderfy right away!
          let minX = 1, maxX = 0, minY = 1, maxY = 0;
          items.forEach(p => { if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x; if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y; });
          const spread = Math.hypot(maxX - minX, maxY - minY);
          const overlapFrom = Core ? Core.OVERLAP_FROM : 5.6;
          if (spread < 0.0018 || curZoom >= overlapFrom - 0.3 || items.length <= 6) {
            activeSpider = {ids: items.map(p => p.id), cx: Number(pinCluster.properties.cx), cy: Number(pinCluster.properties.cy)};
            if (curZoom < overlapFrom) {
              glMap.easeTo({center: coords, zoom: Math.min(8.5, Math.max(curZoom + 1.2, overlapFrom)), duration: reducedMotion.matches ? 0 : 260});
            }
            syncGlData(true);
            if (one('#fm-status')) one('#fm-status').textContent = 'Fanned ' + items.length + ' overlapping pins — tap any pin to inspect.';
            return;
          }
          glMap.easeTo({center: coords, zoom: Math.min(8.5, Math.max(curZoom + 1.6, 4.4)), duration: reducedMotion.matches ? 0 : 280});
          return;
        }
        if (intCluster) {
          const clusterId = intCluster.properties.cluster_id;
          const src = glMap.getSource('detail-interiors');
          try {
            const expZoom = await src.getClusterExpansionZoom(clusterId);
            if (intCluster.properties.point_count > 6 && expZoom > glMap.getZoom() + 0.15 && glMap.getZoom() < 7.2) {
              glMap.easeTo({center: intCluster.geometry.coordinates, zoom: Math.min(8.5, expZoom + 0.35), duration: reducedMotion.matches ? 0 : 260});
              return;
            }
            const leaves = await src.getClusterLeaves(clusterId, 80, 0);
            const items = leaves.map(leaf => interiorRecords.get(leaf.properties.placeId)).filter(Boolean);
            if (items.length === 1) select(items[0], {history: true});
            else if (items.length > 1) showNearbyList(items);
          } catch (_) {}
          return;
        }
        if (campHit) {
          select(campHit, {history: true});
        }
      });

      // Unified hover cursor & feature-state across pins, interiors, camps, AND counties
      glMap.on('mousemove', event => {
        const hits = glMap.queryRenderedFeatures(event.point, {layers: interactiveLayers()});
        glMap.getCanvas().style.cursor = hits.length ? 'pointer' : '';
        let nextHover = null;
        for (let i = 0; i < hits.length; i++) {
          const f = hits[i];
          if (f.layer.id === 'pins-unclustered' && f.id != null) { nextHover = {source: 'markers', id: f.id}; break; }
          if (f.layer.id === 'interiors-unclustered' && f.id != null) { nextHover = {source: 'detail-interiors', id: f.id}; break; }
          if ((f.layer.id === 'detail-camps-fill' || f.layer.id === 'detail-camps-outline' || f.layer.id === 'detail-camps-labels') && f.id != null) {
            nextHover = {source: 'detail-camps', id: f.id}; break;
          }
        }
        if (glHover && (!nextHover || glHover.source !== nextHover.source || glHover.id !== nextHover.id)) {
          setGlState(glHover, {hover: false});
        }
        glHover = nextHover;
        if (glHover) setGlState(glHover, {hover: true});

        // Subtle county hover highlight (cartography)
        if (glMap.getLayer('counties-fill')) {
          const cHits = glMap.queryRenderedFeatures(event.point, {layers: ['counties-fill']});
          const nextCountyId = cHits.length && cHits[0].id != null ? cHits[0].id : null;
          if (glCountyHover !== nextCountyId) {
            if (glCountyHover != null) setGlState({source: 'counties', id: glCountyHover}, {hover: false});
            glCountyHover = nextCountyId;
            if (glCountyHover != null) setGlState({source: 'counties', id: glCountyHover}, {hover: true});
          }
        }
      });
      glMap.getCanvas().addEventListener('mouseleave', () => {
        glMap.getCanvas().style.cursor = '';
        if (glHover) { setGlState(glHover, {hover: false}); glHover = null; }
        if (glCountyHover != null) { setGlState({source: 'counties', id: glCountyHover}, {hover: false}); glCountyHover = null; }
      });

      syncGlDetailSources();
      syncDetailVisibility();
      syncRouteLayers();
      renderRouteBar();

      // Zoom-tier & grid-bucket refresh ONLY on zoomend (zero per-frame thrash while panning!)
      glMap.on('zoomend', () => {
        if (one('#fm-out')) one('#fm-out').disabled = glMap.getZoom() <= glMap.getMinZoom() + 0.05;
        if (one('#fm-in')) one('#fm-in').disabled = glMap.getZoom() >= glMap.getMaxZoom() - 0.05;
        syncGlData(false);
      });
      glMap.on('moveend', () => {
        scheduleUrlSync();
      });

      // Safari WebGL context recovery
      let contextTimer = 0;
      glMap.on('webglcontextlost', () => {
        const status = one('#fm-status');
        if (status) status.textContent = 'Map graphics paused by the browser — restoring…';
        clearTimeout(contextTimer);
        contextTimer = setTimeout(() => fallbackToDom('Graphics context was not restored; switched to the backup map engine.'), 6000);
      });
      glMap.on('webglcontextrestored', () => {
        clearTimeout(contextTimer);
        const status = one('#fm-status');
        if (status) status.textContent = 'Map graphics restored.';
        glMap.once('idle', () => {
          try { syncGlTheme(); syncGlLabels(); syncGlData(true); syncGlDetailSources(); syncDetailVisibility(); } catch (_) {}
        });
        resize();
      });
      return true;
    } catch (_) {
      map.classList.remove('fm-gl-active');
      map.dataset.activeEngine = 'dom';
      if (glMap) { try { glMap.remove(); } catch (__) {} glMap = null; }
      glReady = false;
      glStyleLoaded = false;
      return false;
    }
  }

  // ---------------------------------------------------------------------------
  // Upgraded DOM-Pin Engine (Fallback for ?engine=dom, file://, or no WebGL)
  // ---------------------------------------------------------------------------
  function clampPosition() {
    tx = Math.max(view.clientWidth - scale, Math.min(0, tx));
    ty = Math.max(view.clientHeight - scale, Math.min(0, ty));
  }
  function scheduleDraw() {
    if (glReady) return;
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function buildClusters() {
    // Fast spatial-hash greedy screen-distance clustering (splits smoothly on zoom)
    const zoom = scale / minScale;
    const radiusPx = zoom >= 14 ? 10 : zoom >= 8 ? 28 : zoom >= 3.5 ? 42 : 54;
    const cellPx = Math.max(12, radiusPx);
    const cellWorld = cellPx / scale;
    const radiusWorldSq = Math.pow(radiusPx / scale, 2);
    const grid = new Map();
    const out = [];

    for (let i = 0; i < visible.length; i++) {
      const place = visible[i];
      if (!hasPosition(place)) continue;
      const gx = Math.floor(place.x / cellWorld);
      const gy = Math.floor(place.y / cellWorld);
      let merged = null;
      let bestDist = radiusWorldSq;
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const list = grid.get((gx + ox) + ':' + (gy + oy));
          if (!list) continue;
          for (let j = 0; j < list.length; j++) {
            const c = list[j];
            const dx = place.x - c.cx, dy = place.y - c.cy;
            const d2 = dx * dx + dy * dy;
            if (d2 <= bestDist) { bestDist = d2; merged = c; }
          }
        }
      }
      if (merged) {
        merged.items.push(place);
        const n = merged.items.length;
        merged.cx += (place.x - merged.cx) / n;
        merged.cy += (place.y - merged.cy) / n;
        if (place.x < merged.minX) merged.minX = place.x;
        if (place.x > merged.maxX) merged.maxX = place.x;
        if (place.y < merged.minY) merged.minY = place.y;
        if (place.y > merged.maxY) merged.maxY = place.y;
      } else {
        const c = {
          items: [place], cx: place.x, cy: place.y,
          minX: place.x, maxX: place.x, minY: place.y, maxY: place.y
        };
        out.push(c);
        const gk = gx + ':' + gy;
        const bucket = grid.get(gk);
        if (bucket) bucket.push(c); else grid.set(gk, [c]);
      }
    }
    clusters = out.map(c => ({
      items: c.items,
      x: c.cx,
      y: c.cy,
      minX: c.minX,
      maxX: c.maxX,
      minY: c.minY,
      maxY: c.maxY,
      renderKey: c.items.length === 1 ? c.items[0].id : 'c:' + c.items[0].id + ':' + c.items.length + ':' + Math.round(c.cx * 1000) + ':' + Math.round(c.cy * 1000)
    }));
    clusterScale = scale;
    clusterDirty = false;
  }

  function openCluster(cluster, keyboard = false) {
    if (cluster.items.length === 1) { select(cluster.items[0], {history: true, keyboard}); return; }
    const spanX = cluster.maxX - cluster.minX;
    const spanY = cluster.maxY - cluster.minY;
    const maxScale = minScale * maximumZoom;
    if ((spanX > 0.0005 || spanY > 0.0005) && scale < maxScale * 0.9) {
      const targetScale = Math.min(maxScale, Math.max(scale * 2.1, Math.min(view.clientWidth / Math.max(spanX * 1.8, 0.008), view.clientHeight / Math.max(spanY * 1.8, 0.008))));
      focusPoint(cluster, targetScale);
      if (cluster.items.length > 8 && !keyboard) return;
    }
    showNearbyList(cluster.items, keyboard);
  }

  const tileLayer = one('.fm-tiles');
  const tileNodes = new Map();
  const tileLevels = supplied.tiles?.levels || (supplied.tiles?.grid ? [supplied.tiles] : []);
  function drawTiles() {
    if (!tileLayer || !tileLevels.length) return;
    const zoom = scale / minScale;
    if (zoom < 1.8) {
      tileLayer.hidden = true;
      tileNodes.forEach(node => node.remove()); tileNodes.clear();
      return;
    }
    tileLayer.hidden = false;
    const level = zoom >= 4 && tileLevels.length > 1 ? tileLevels[tileLevels.length - 1] : tileLevels[0];
    const mode = currentTheme();
    const tiles = level.themes?.[mode] || [];
    const grid = level.grid;
    const b = level.bounds;
    const margin = 1 / grid;
    const left = Math.max(0, -tx / scale - margin), right = Math.min(1, (view.clientWidth - tx) / scale + margin);
    const top = Math.max(0, -ty / scale - margin), bottom = Math.min(1, (view.clientHeight - ty) / scale + margin);
    const needed = new Set();
    if (!b || (b.minX / grid <= right && (b.maxX + 1) / grid >= left && b.minY / grid <= bottom && (b.maxY + 1) / grid >= top)) {
      tiles.forEach(tile => {
        if (b && (tile.x < b.minX || tile.x > b.maxX || tile.y < b.minY || tile.y > b.maxY)) return;
        if (tile.x / grid > right || (tile.x + 1) / grid < left || tile.y / grid > bottom || (tile.y + 1) / grid < top) return;
        const key = mode + ':' + grid + ':' + tile.x + ':' + tile.y;
        needed.add(key);
        if (tileNodes.has(key)) return;
        const image = document.createElement('img');
        image.alt = ''; image.setAttribute('aria-hidden', 'true'); image.decoding = 'async';
        image.style.left = tile.x / grid * 100 + '%'; image.style.top = tile.y / grid * 100 + '%';
        image.style.width = 100 / grid + '%'; image.style.height = 100 / grid + '%';
        image.addEventListener('load', () => image.classList.add('fm-tile-loaded'), {once: true});
        image.src = tile.src; tileLayer.append(image); tileNodes.set(key, image);
      });
    }
    tileNodes.forEach((node, key) => { if (!needed.has(key)) { node.remove(); tileNodes.delete(key); } });
  }

  function buildInteriorClusters() {
    const list = visibleInteriors();
    const zoom = scale / minScale;
    const radiusPx = zoom >= 12 ? 12 : zoom >= 6 ? 28 : 44;
    const cellWorld = Math.max(12, radiusPx) / scale;
    const r2 = Math.pow(radiusPx / scale, 2);
    const grid = new Map();
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (!hasPosition(it)) continue;
      const gx = Math.floor(it.x / cellWorld), gy = Math.floor(it.y / cellWorld);
      let merged = null, best = r2;
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const bucket = grid.get((gx + ox) + ':' + (gy + oy));
          if (!bucket) continue;
          for (let j = 0; j < bucket.length; j++) {
            const c = bucket[j];
            const d2 = (it.x - c.cx) ** 2 + (it.y - c.cy) ** 2;
            if (d2 <= best) { best = d2; merged = c; }
          }
        }
      }
      if (merged) {
        merged.items.push(it);
        const n = merged.items.length;
        merged.cx += (it.x - merged.cx) / n;
        merged.cy += (it.y - merged.cy) / n;
        if (it.x < merged.minX) merged.minX = it.x;
        if (it.x > merged.maxX) merged.maxX = it.x;
        if (it.y < merged.minY) merged.minY = it.y;
        if (it.y > merged.maxY) merged.maxY = it.y;
      } else {
        const c = {items: [it], cx: it.x, cy: it.y, minX: it.x, maxX: it.x, minY: it.y, maxY: it.y};
        out.push(c);
        const gk = gx + ':' + gy;
        const b = grid.get(gk);
        if (b) b.push(c); else grid.set(gk, [c]);
      }
    }
    interiorClusters = out.map(c => ({
      items: c.items, x: c.cx, y: c.cy, minX: c.minX, maxX: c.maxX, minY: c.minY, maxY: c.maxY,
      renderKey: c.items.length === 1 ? c.items[0].id : 'ic:' + c.items[0].id + ':' + c.items.length + ':' + Math.round(c.cx * 1000) + ':' + Math.round(c.cy * 1000)
    }));
    interiorClusterScale = scale;
    interiorClusterDirty = false;
  }

  function drawInteriors() {
    if (!interiorLayer) return;
    if (!detailLoaded || (layerInteriors && !layerInteriors.checked)) {
      interiorNodes.forEach(n => n.remove());
      interiorNodes.clear();
      return;
    }
    if (interiorClusterDirty || Math.abs(scale - interiorClusterScale) > Math.max(1, scale * .025)) buildInteriorClusters();
    const live = new Set();
    interiorClusters.forEach(cluster => {
      const x = tx + cluster.x * scale, y = ty + cluster.y * scale;
      if (x < -50 || y < -50 || x > view.clientWidth + 50 || y > view.clientHeight + 50) return;
      const key = cluster.renderKey;
      live.add(key);
      let node = interiorNodes.get(key);
      if (!node) {
        node = button('', event => openCluster(node.mapCluster, event.detail === 0), 'fm-pin fm-interior');
        const symbol = element('span'); symbol.setAttribute('aria-hidden', 'true'); node.append(symbol);
        interiorNodes.set(key, node);
        interiorLayer.append(node);
      }
      node.mapCluster = cluster;
      const grouped = cluster.items.length > 1;
      const chosen = cluster.items.find(it => it.id === active?.id);
      const item = chosen || cluster.items[0];
      node.style.transform = 'translate3d(' + (x - 22) + 'px,' + (y - 22) + 'px,0)';
      const vKey = item.id + ':' + !!chosen + ':' + found.has(item.id) + ':' + cluster.items.length;
      if (node.visualKey !== vKey) {
        node.visualKey = vKey;
        node.classList.toggle('fm-cluster', grouped);
        node.classList.toggle('fm-named-only', !grouped && !item.interior);
        node.classList.toggle('fm-found', !grouped && found.has(item.id));
        node.setAttribute('aria-pressed', String(!!chosen));
        const desc = grouped ? cluster.items.length + ' buildings' : displayName(item) + ' (' + (item.interior ? 'Service building · entry not verified' : 'Named building') + ')';
        node.setAttribute('aria-label', desc);
        node.title = desc;
        node.firstElementChild.textContent = grouped ? formatCount(cluster.items.length) : found.has(item.id) ? '✓' : '⌂';
      }
    });
    interiorNodes.forEach((node, key) => { if (!live.has(key)) { node.remove(); interiorNodes.delete(key); } });
  }

  function drawCampLabels() {
    if (!campLabelsLayer) return;
    const effZoom = 2 + Math.log2(Math.max(0.25, scale / Math.max(1, minScale)));
    if (!detailLoaded || (layerCamps && !layerCamps.checked) || (labels && !labels.checked) || effZoom < 2) {
      campLabelNodes.forEach(n => n.remove());
      campLabelNodes.clear();
      return;
    }
    const live = new Set();
    detailData.camps.forEach(camp => {
      const x = tx + camp.x * scale, y = ty + camp.y * scale;
      if (x < -90 || y < -30 || x > view.clientWidth + 90 || y > view.clientHeight + 30) return;
      live.add(camp.id);
      let node = campLabelNodes.get(camp.id);
      if (!node) {
        node = button(camp.name, event => { event.stopPropagation(); select(camp, {history: true, keyboard: event.detail === 0}); }, 'fm-camp-label');
        node.setAttribute('aria-label', camp.name + ' · ' + campCategoryLabel(camp.category) + ' (' + camp.members.length + ' members)');
        campLabelNodes.set(camp.id, node);
        campLabelsLayer.append(node);
      }
      node.setAttribute('aria-pressed', String(active?.id === camp.id));
      node.style.transform = 'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0) translate(-50%,-50%)';
    });
    campLabelNodes.forEach((node, key) => { if (!live.has(key)) { node.remove(); campLabelNodes.delete(key); } });
  }

  function draw() {
    frame = 0;
    if (glReady) return;
    clampPosition();
    world.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0) scale(' + scale / 1024 + ')';
    if (svgVectors && scale !== strokeScale) { strokeScale = scale; svgVectors.style.setProperty('--fm-sk', (1024 / scale).toFixed(4)); }
    drawTiles();
    syncSvgZoomClasses();
    drawCampLabels();
    drawInteriors();
    if (clusterDirty || Math.abs(scale - clusterScale) > Math.max(1, scale * .025)) buildClusters();
    const live = new Set();
    clusters.forEach(cluster => {
      const x = tx + cluster.x * scale, y = ty + cluster.y * scale;
      if (x < -50 || y < -50 || x > view.clientWidth + 50 || y > view.clientHeight + 50) return;
      const key = cluster.renderKey;
      live.add(key);
      let node = markerNodes.get(key);
      if (!node) {
        node = button('', event => openCluster(node.mapCluster, event.detail === 0), 'fm-pin');
        const symbol = element('span'); symbol.setAttribute('aria-hidden', 'true'); node.append(symbol);
        const label = element('small', '', 'fm-pin-label'); label.setAttribute('aria-hidden', 'true'); node.append(label);
        markerNodes.set(key, node); pins.append(node);
      }
      node.mapCluster = cluster;
      const grouped = cluster.items.length > 1;
      const chosen = cluster.items.find(place => place.id === active?.id);
      const place = chosen || cluster.items[0];
      const foundInCluster = grouped ? cluster.items.reduce((n, p) => n + (found.has(p.id) ? 1 : 0), 0) : (found.has(place.id) ? 1 : 0);
      const allFound = foundInCluster === cluster.items.length;
      const tier = cluster.items.length >= 100 ? 'lg' : cluster.items.length >= 10 ? 'md' : 'sm';
      node.style.transform = 'translate3d(' + (x - 22) + 'px,' + (y - 22) + 'px,0)';
      const visualKey = place.id + ':' + !!chosen + ':' + foundInCluster + ':' + cluster.items.length + ':' + isSpoilerMasked(place);
      if (node.visualKey !== visualKey) {
        node.visualKey = visualKey;
        node.style.setProperty('--pin', themeFor(place)[1]);
        node.classList.toggle('fm-cluster', grouped);
        node.classList.toggle('fm-found', allFound);
        if (grouped) node.dataset.tier = tier; else delete node.dataset.tier;
        node.dataset.place = place.id;
        node.setAttribute('aria-pressed', String(!!chosen));
        const desc = grouped
          ? cluster.items.length + ' nearby places' + (foundInCluster ? ' (' + foundInCluster + ' found)' : '')
          : displayName(place) + (found.has(place.id) ? ' · Found' : '');
        node.setAttribute('aria-label', desc);
        node.title = desc;
        node.firstElementChild.textContent = grouped ? formatCount(cluster.items.length) : found.has(place.id) ? '✓' : themeFor(place)[0];
        node.lastElementChild.textContent = displayName(place);
      }
      const label = node.lastElementChild;
      label.hidden = !chosen && !(labels?.checked && !grouped && scale >= minScale * 6);
      label.classList.toggle('fm-label-below', y < 50);
      label.style.setProperty('--label-shift', Math.max(8 - x, Math.min(view.clientWidth - x - 170, -80)) + 'px');
    });
    markerNodes.forEach((node, key) => { if (!live.has(key)) { node.remove(); markerNodes.delete(key); } });
    if (one('#fm-out')) one('#fm-out').disabled = scale <= minScale * 1.001;
    if (one('#fm-in')) one('#fm-in').disabled = scale >= minScale * maximumZoom;
  }

  let animTarget = null;
  function stopMotion() { cancelAnimationFrame(animation); cancelAnimationFrame(inertia); animation = 0; inertia = 0; animTarget = null; }
  function moveTo(nextScale, nextX, nextY, smooth = true) {
    stopMotion();
    if (!smooth || reducedMotion.matches) { scale = nextScale; tx = nextX; ty = nextY; scheduleDraw(); return; }
    animTarget = {scale: nextScale, tx: nextX, ty: nextY};
    const start = performance.now(); const from = {scale, tx, ty};
    const tick = now => {
      const progress = Math.min(1, (now - start) / 180);
      const ease = 1 - Math.pow(1 - progress, 3);
      scale = from.scale + (nextScale - from.scale) * ease;
      tx = from.tx + (nextX - from.tx) * ease; ty = from.ty + (nextY - from.ty) * ease;
      scheduleDraw();
      if (progress < 1) animation = requestAnimationFrame(tick); else { animation = 0; animTarget = null; }
    };
    animation = requestAnimationFrame(tick);
  }
  function zoomAt(factor, x = view.clientWidth / 2, y = view.clientHeight / 2, smooth = true) {
    if (glReady && glMap) {
      const dz = Math.log2(factor);
      glMap.easeTo({zoom: Math.max(glMap.getMinZoom(), Math.min(glMap.getMaxZoom(), glMap.getZoom() + dz)), duration: smooth && !reducedMotion.matches ? 200 : 0});
      return;
    }
    const baseScale = animTarget ? animTarget.scale : scale;
    const baseTx = animTarget ? animTarget.tx : tx;
    const baseTy = animTarget ? animTarget.ty : ty;
    const next = Math.max(minScale, Math.min(minScale * maximumZoom, baseScale * factor));
    const px = (x - baseTx) / baseScale, py = (y - baseTy) / baseScale;
    moveTo(next, x - px * next, y - py * next, smooth);
  }
  function focusPoint(place, nextScale = Math.max(scale, minScale * 5)) {
    if (!hasPosition(place)) return;
    if (glReady && glMap) {
      glMap.easeTo({center: xyToLngLat(place.x, place.y), zoom: Math.max(glMap.getZoom(), 5.4), duration: reducedMotion.matches ? 0 : 280});
      return;
    }
    moveTo(nextScale, view.clientWidth / 2 - place.x * nextScale, view.clientHeight / 2 - place.y * nextScale);
  }
  function fit(smooth = false) {
    if (glReady && glMap) {
      glMap.fitBounds(islandBounds, {padding: 18, duration: smooth && !reducedMotion.matches ? 260 : 0});
      return;
    }
    minScale = Math.min(view.clientWidth / .407, view.clientHeight / .574);
    moveTo(minScale, view.clientWidth / 2 - fitCenter.x * minScale, view.clientHeight / 2 - fitCenter.y * minScale, smooth);
  }

  // DOM gesture listeners (active only when MapLibre GL is not handling viewport gestures)
  if (campLabelsLayer) view.append(campLabelsLayer);
  if (interiorLayer) view.append(interiorLayer);
  view.append(pins);
  const gestureHint = element('p', 'Drag to pan · Pinch or scroll to zoom · Arrow keys move · +/− zoom · 0 resets', 'fm-map-hint');
  gestureHint.id = 'fm-map-hint'; view.setAttribute('aria-describedby', gestureHint.id);
  view.insertAdjacentElement('afterend', gestureHint);

  const pointers = new Map();
  let velocity = {x: 0, y: 0}, lastMove = 0, moved = false, suppressClickUntil = 0;
  view.addEventListener('pointerdown', event => {
    if (glReady || event.button !== 0) return;
    const control = event.target.closest('button,a');
    if (control && !control.classList.contains('fm-pin')) return;
    stopMotion();
    if (!pointers.size) { moved = false; suppressClickUntil = 0; velocity = {x: 0, y: 0}; lastMove = performance.now(); }
    pointers.set(event.pointerId, {x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY});
    if (!control) view.setPointerCapture(event.pointerId);
    if (pointers.size > 1) moved = true;
  });
  view.addEventListener('click', event => {
    if (glReady) return;
    if (event.detail !== 0 && performance.now() < suppressClickUntil) {
      event.preventDefault(); event.stopImmediatePropagation();
    }
  }, true);
  view.addEventListener('pointermove', event => {
    if (glReady) return;
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const before = Array.from(pointers.values());
    pointers.set(event.pointerId, {...previous, x: event.clientX, y: event.clientY});
    const after = Array.from(pointers.values());
    const distanceFromStart = Math.hypot(event.clientX - previous.startX, event.clientY - previous.startY);
    if (!moved && after.length === 1 && distanceFromStart < 6) return;
    moved = true; view.classList.add('fm-dragging');
    if (!view.hasPointerCapture(event.pointerId)) view.setPointerCapture(event.pointerId);
    if (after.length >= 2) {
      const oldDistance = Math.hypot(before[0].x - before[1].x, before[0].y - before[1].y);
      const distance = Math.hypot(after[0].x - after[1].x, after[0].y - after[1].y);
      const bounds = view.getBoundingClientRect();
      const oldX = (before[0].x + before[1].x) / 2 - bounds.left;
      const oldY = (before[0].y + before[1].y) / 2 - bounds.top;
      const x = (after[0].x + after[1].x) / 2 - bounds.left;
      const y = (after[0].y + after[1].y) / 2 - bounds.top;
      const next = Math.max(minScale, Math.min(minScale * maximumZoom, scale * distance / Math.max(1, oldDistance)));
      tx = x - (oldX - tx) * next / scale; ty = y - (oldY - ty) * next / scale; scale = next;
      moved = true;
    } else {
      const now = performance.now(), elapsed = Math.max(8, now - lastMove);
      const dx = event.clientX - previous.x, dy = event.clientY - previous.y;
      tx += dx; ty += dy; velocity = {x: dx / elapsed, y: dy / elapsed}; lastMove = now;
      moved = moved || Math.abs(dx) + Math.abs(dy) > 2;
    }
    scheduleDraw();
  });
  function endPointer(event) {
    if (glReady || !pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    if (moved) suppressClickUntil = performance.now() + 500;
    if (pointers.size) { velocity = {x: 0, y: 0}; return; }
    view.classList.remove('fm-dragging');
    if (event.type === 'pointercancel' || reducedMotion.matches || performance.now() - lastMove > 80) return;
    let last = performance.now();
    const glide = now => {
      const elapsed = Math.min(32, now - last); last = now;
      const friction = Math.pow(.91, elapsed / 16);
      velocity.x *= friction; velocity.y *= friction;
      tx += velocity.x * elapsed; ty += velocity.y * elapsed; scheduleDraw();
      if (Math.abs(velocity.x) + Math.abs(velocity.y) > .025) inertia = requestAnimationFrame(glide); else inertia = 0;
    };
    if (moved) inertia = requestAnimationFrame(glide);
  }
  view.addEventListener('pointerup', endPointer);
  view.addEventListener('pointercancel', endPointer);
  view.addEventListener('wheel', event => {
    if (glReady) return;
    event.preventDefault();
    const bounds = view.getBoundingClientRect();
    zoomAt(Math.exp(-event.deltaY * (event.deltaMode === 1 ? .04 : event.ctrlKey ? .01 : .0025)), event.clientX - bounds.left, event.clientY - bounds.top, false);
  }, {passive: false});

  // Safari (macOS trackpad, iPadOS trackpad) pinches via proprietary GestureEvents, not ctrlKey wheels.
  // Without this, pinching the map zooms the whole page in Safari. Touch pinches stay with pointer/MapLibre handlers.
  let gestureScale = 1, activeTouches = 0;
  const trackTouches = event => { activeTouches = event.touches ? event.touches.length : 0; };
  ['touchstart', 'touchend', 'touchcancel'].forEach(type => view.addEventListener(type, trackTouches, {passive: true}));
  view.addEventListener('gesturestart', event => { event.preventDefault(); gestureScale = 1; }, {passive: false});
  view.addEventListener('gesturechange', event => {
    event.preventDefault();
    if (activeTouches || !event.scale) return;
    const factor = event.scale / gestureScale;
    gestureScale = event.scale;
    if (!isFinite(factor) || factor <= 0 || Math.abs(factor - 1) < .001) return;
    const bounds = view.getBoundingClientRect();
    const x = (typeof event.clientX === 'number' ? event.clientX : bounds.left + bounds.width / 2) - bounds.left;
    const y = (typeof event.clientY === 'number' ? event.clientY : bounds.top + bounds.height / 2) - bounds.top;
    if (glReady && glMap) {
      const zoom = Math.max(glMap.getMinZoom(), Math.min(glMap.getMaxZoom(), glMap.getZoom() + Math.log2(factor)));
      glMap.easeTo({zoom, around: glMap.unproject([x, y]), duration: 0});
    } else {
      zoomAt(factor, x, y, false);
    }
  }, {passive: false});
  view.addEventListener('gestureend', event => { event.preventDefault(); gestureScale = 1; }, {passive: false});
  view.addEventListener('dblclick', event => {
    if (glReady || event.target.closest('button,a')) return;
    event.preventDefault(); const bounds = view.getBoundingClientRect();
    zoomAt(2, event.clientX - bounds.left, event.clientY - bounds.top);
  });

  // Global + viewport keyboard navigation (Arrows pan 120px, +/= zoom in, - zoom out, 0/Home fit, / focuses search)
  function handleMapKey(event) {
    const delta = {ArrowLeft: [120, 0], ArrowRight: [-120, 0], ArrowUp: [0, 120], ArrowDown: [0, -120]}[event.key];
    if (delta) {
      event.preventDefault();
      if (glReady && glMap) glMap.panBy([-delta[0], -delta[1]], {duration: reducedMotion.matches ? 0 : 120});
      else { stopMotion(); tx += delta[0]; ty += delta[1]; scheduleDraw(); }
      return true;
    }
    if (['+', '='].includes(event.key)) { event.preventDefault(); zoomAt(1.65); return true; }
    if (event.key === '-') { event.preventDefault(); zoomAt(1 / 1.65); return true; }
    if (event.key === 'Home' || event.key === '0') { event.preventDefault(); fit(true); return true; }
    if (event.key === 'Escape' && nearby && !nearby.hidden) { event.preventDefault(); nearby.hidden = true; return true; }
    return false;
  }
  view.addEventListener('keydown', event => {
    if (event.target !== view && !event.target.closest?.('#map')) return;
    handleMapKey(event);
  });
  document.addEventListener('keydown', event => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = event.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target?.isContentEditable) return;
    if (shareDialog && !shareDialog.hidden) return;
    if (event.key === '/' && /^\/map\/?$/.test(location.pathname)) {
      event.preventDefault();
      query.focus({preventScroll: true});
      query.select();
      return;
    }
    if (event.target === view || event.target?.closest?.('#map')) return; // handled by view listener
    if (/^\/map\/?$/.test(location.pathname)) handleMapKey(event);
  });

  one('#fm-in')?.addEventListener('click', () => zoomAt(1.65));
  one('#fm-out')?.addEventListener('click', () => zoomAt(1 / 1.65));
  one('#fm-fit')?.addEventListener('click', () => {
    if (nearby) nearby.hidden = true;
    map.querySelectorAll('.fm-region-btn').forEach(b => b.setAttribute('aria-pressed', 'false'));
    fit(true);
  });
  one('#fm-next-nearest')?.addEventListener('click', () => jumpNextNearest(active));
  one('#fm-auto-route')?.addEventListener('click', () => buildAutoRoute(5));
  one('#fm-share-view')?.addEventListener('click', () => {
    if (shareDialog && !shareDialog.hidden) closeShareDialog(true);
    else openShareDialog(active);
  });
  one('#fm-share-close')?.addEventListener('click', () => closeShareDialog(true));
  one('#fm-share-copy')?.addEventListener('click', async () => {
    const shareUrl = one('#fm-share-url')?.value || buildShareUrl(active);
    const st = one('#fm-share-status');
    if (await copyText(shareUrl)) {
      if (st) st.textContent = 'Copied share link to clipboard.';
    } else if (st) {
      st.textContent = 'Select the link above to copy manually.';
    }
  });
  one('#fm-share-native')?.addEventListener('click', () => shareCurrentView(active));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && shareDialog && !shareDialog.hidden) {
      event.preventDefault();
      closeShareDialog(true);
    }
  });

  map.querySelectorAll('[data-region-x]').forEach(btn => btn.addEventListener('click', () => {
    const rx = Number(btn.dataset.regionX), ry = Number(btn.dataset.regionY), rz = Number(btn.dataset.regionZ) || 4.6;
    if (!Number.isFinite(rx) || !Number.isFinite(ry)) return;
    map.querySelectorAll('[data-region-x]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    jumpToRegion(rx, ry, rz, btn.textContent.trim());
  }));

  if (layersToggle && layersPanel) layersToggle.addEventListener('click', () => {
    const open = layersToggle.getAttribute('aria-expanded') !== 'true';
    layersToggle.setAttribute('aria-expanded', String(open));
    layersPanel.dataset.open = String(open);
    if (open && filterPanel && filterToggle) {
      filterPanel.dataset.open = 'false';
      filterToggle.setAttribute('aria-expanded', 'false');
      filterToggle.textContent = 'Filters';
    }
  });

  if (filterToggle) filterToggle.addEventListener('click', () => {
    const open = filterToggle.getAttribute('aria-expanded') !== 'true';
    filterToggle.setAttribute('aria-expanded', String(open));
    filterToggle.textContent = open ? 'Close filters' : 'Filters';
    if (filterPanel) filterPanel.dataset.open = String(open);
    if (open && layersPanel && layersToggle) {
      layersPanel.dataset.open = 'false';
      layersToggle.setAttribute('aria-expanded', 'false');
    }
  });
  function filterCategories() {
    const needle = normalize(one('#fm-filter-search')?.value);
    one('#fm-categories')?.querySelectorAll('.fm-category-group').forEach(group => {
      let shown = 0;
      group.querySelectorAll('.fm-category-row').forEach(row => { row.hidden = !row.dataset.search.includes(needle); if (!row.hidden) shown++; });
      group.hidden = shown === 0;
      if (needle && shown) group.open = true;
    });
  }
  one('#fm-filter-search')?.addEventListener('input', filterCategories);
  one('#fm-default')?.addEventListener('click', () => {
    selectedCategories.clear();
    effectiveDefaultCats.forEach(id => selectedCategories.add(id));
    selectedSubtypes.clear();
    syncCategoryChecks();
    buildSubtypes();
    applyFilters();
  });
  one('#fm-all')?.addEventListener('click', () => { categories.forEach(c => selectedCategories.add(c.id)); syncCategoryChecks(); applyFilters(); });
  one('#fm-none')?.addEventListener('click', () => { selectedCategories.clear(); syncCategoryChecks(); applyFilters(); });

  // Instant floating search palette over ALL 6,720 markers + 50 yellow enemy camps (merged from /map-v2)
  let searchTimer = 0;
  let paletteItems = [];
  let paletteIdx = -1;
  function closePalette() {
    if (!searchPalette) return;
    searchPalette.hidden = true;
    searchPalette.replaceChildren();
    query.setAttribute('aria-expanded', 'false');
    paletteItems = [];
    paletteIdx = -1;
  }
  function pickPaletteItem(item) {
    closePalette();
    if (!item) return;
    query.value = '';
    if (item.isCamp) {
      if (layerCamps && !layerCamps.checked) { layerCamps.checked = true; syncDetailVisibility(); }
      applyFilters(item, {focusMap: false});
      if (glReady && glMap && hasPosition(item)) {
        glMap.flyTo({center: xyToLngLat(item.x, item.y), zoom: Math.max(glMap.getZoom(), 5.8), duration: reducedMotion.matches ? 0 : 380});
      } else {
        focusPoint(item);
      }
      select(item, {history: true});
      return;
    }
    if (!selectedCategories.has(item.category)) {
      selectedCategories.add(item.category);
      syncCategoryChecks();
    }
    if (selectedSubtypes.size && !selectedSubtypes.has(item.subtype || 'other')) {
      selectedSubtypes.clear();
      buildSubtypes();
    }
    if (area?.value && item.district !== area.value) area.value = '';
    if (currentFoundMode() === 'hide' && found.has(item.id)) syncFoundControls('fade');
    applyFilters(item, {focusMap: false});
    if (glReady && glMap && hasPosition(item)) {
      glMap.flyTo({center: xyToLngLat(item.x, item.y), zoom: 8, duration: reducedMotion.matches ? 0 : 420});
    } else {
      focusPoint(item);
    }
    select(item, {history: true});
  }
  function renderSearchPalette() {
    if (!searchPalette) return;
    const raw = normalize(query.value).trim();
    if (raw.length < 2) { closePalette(); return; }
    const tokens = raw.split(/\s+/).filter(Boolean);
    const scored = [];
    for (let i = 0; i < detailData.camps.length; i++) {
      const c = detailData.camps[i];
      const hay = normalize(c.name + ' enemy camp gang ' + (c.district || ''));
      if (!tokens.every(t => hay.includes(t))) continue;
      const n = normalize(c.name);
      const score = (n.startsWith(raw) ? 40 : n.includes(raw) ? 24 : 14);
      scored.push({item: c, score});
    }
    for (let i = 0; i < places.length; i++) {
      const p = places[i];
      const hay = isSpoilerMasked(p) ? (searchableSafe.get(p.id) || '') : (searchable.get(p.id) || '');
      if (!tokens.every(t => hay.includes(t))) continue;
      const n = isSpoilerMasked(p) ? '' : (searchableNames.get(p.id) || '');
      let score = n === raw ? 60 : n.startsWith(raw) ? 36 : n.includes(raw) ? 20 : 8;
      if (p.evidence === 'confirmed') score += 4;
      if (selectedCategories.has(p.category)) score += 3;
      scored.push({item: p, score});
    }
    scored.sort((a, b) => b.score - a.score);
    paletteItems = scored.slice(0, 12).map(x => x.item);
    paletteIdx = -1;
    searchPalette.replaceChildren();
    if (!paletteItems.length) {
      searchPalette.append(element('div', 'No matching places or camps.', 'fm-palette-empty'));
    } else {
      paletteItems.forEach((it, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'fm-palette-item';
        btn.setAttribute('role', 'option');
        btn.setAttribute('aria-selected', 'false');
        btn.dataset.paletteIdx = String(idx);
        const main = element('span', undefined, 'fm-palette-main');
        main.append(element('strong', (found.has(it.id) ? '✓ ' : '') + displayName(it)));
        const catLabel = it.isCamp ? 'Enemy camp outline' : (categories.get(it.category)?.name || it.category);
        main.append(element('small', catLabel + (it.district ? ' · ' + it.district : '')));
        btn.append(main);
        if (it.isCamp) {
          btn.append(element('span', 'Camp', 'fm-palette-badge fm-pb-camp'));
        } else if (!selectedCategories.has(it.category)) {
          btn.append(element('span', 'Show layer', 'fm-palette-badge fm-pb-hidden'));
        }
        btn.addEventListener('click', () => pickPaletteItem(it));
        searchPalette.append(btn);
      });
    }
    searchPalette.hidden = false;
    query.setAttribute('aria-expanded', 'true');
  }
  function setPaletteSelection(nextIdx) {
    if (!searchPalette || !paletteItems.length) return;
    paletteIdx = (nextIdx + paletteItems.length) % paletteItems.length;
    searchPalette.querySelectorAll('.fm-palette-item').forEach((b, i) => {
      const sel = i === paletteIdx;
      b.setAttribute('aria-selected', String(sel));
      if (sel) b.scrollIntoView({block: 'nearest'});
    });
  }
  query.addEventListener('input', () => {
    renderSearchPalette();
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => applyFilters(), 120);
  });
  query.addEventListener('keydown', event => {
    if (!searchPalette || searchPalette.hidden) return;
    if (event.key === 'ArrowDown') { event.preventDefault(); setPaletteSelection(paletteIdx + 1); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); setPaletteSelection(paletteIdx <= 0 ? paletteItems.length - 1 : paletteIdx - 1); }
    else if (event.key === 'Enter' && paletteItems.length) { event.preventDefault(); pickPaletteItem(paletteItems[paletteIdx >= 0 ? paletteIdx : 0]); }
    else if (event.key === 'Escape') { event.preventDefault(); closePalette(); }
  });
  document.addEventListener('click', event => {
    if (searchPalette && !searchPalette.hidden && !event.target.closest?.('.fm-filters')) closePalette();
  });
  map.querySelectorAll('[data-map-preset]').forEach(control => control.addEventListener('click', () => {
    const presetKey = control.dataset.mapPreset;
    const test = presetTests[presetKey];
    selectedCategories.clear();
    categories.forEach(category => { if (test(category)) selectedCategories.add(category.id); });
    if (presetKey === 'camps' && layerCamps && !layerCamps.checked) {
      layerCamps.checked = true;
      syncDetailVisibility();
    }
    buildFilters(); filterCategories(); applyFilters();
  }));

  // Sync Confirmed-only pill toggle <-> Evidence select
  if (confirmedToggle) {
    confirmedToggle.checked = !!state.confirmedOnly;
    if (confirmedToggle.checked && evidence) evidence.value = 'confirmed';
    confirmedToggle.addEventListener('change', () => {
      if (evidence) evidence.value = confirmedToggle.checked ? 'confirmed' : (evidence.value === 'confirmed' ? 'all' : evidence.value);
      applyFilters();
    });
  }
  if (evidence) {
    evidence.addEventListener('change', () => {
      if (confirmedToggle) confirmedToggle.checked = evidence.value === 'confirmed';
      applyFilters();
    });
  }
  if (spoilerGateToggle) {
    spoilerGateToggle.checked = !!state.spoilerGate;
    spoilerGateToggle.addEventListener('change', () => applyFilters());
  }

  function syncFoundControls(mode) {
    const clean = ['fade', 'hide', 'only'].includes(mode) ? mode : 'fade';
    if (foundModeSelect) foundModeSelect.value = clean;
    if (one('#fm-hide-found')) one('#fm-hide-found').checked = clean === 'hide';
    if (quickHideFound) quickHideFound.checked = clean === 'hide';
  }
  const initFoundMode = ['fade', 'hide', 'only'].includes(state.foundMode) ? state.foundMode : (checked('fm-hide-found') ? 'hide' : 'fade');
  syncFoundControls(initFoundMode);
  foundModeSelect?.addEventListener('change', () => {
    syncFoundControls(foundModeSelect.value);
    interiorClusterDirty = true;
    applyFilters();
    syncGlInteriors();
  });
  one('#fm-hide-found')?.addEventListener('change', () => {
    syncFoundControls(checked('fm-hide-found') ? 'hide' : 'fade');
    interiorClusterDirty = true;
    applyFilters();
    syncGlInteriors();
  });
  quickHideFound?.addEventListener('change', () => {
    syncFoundControls(quickHideFound.checked ? 'hide' : 'fade');
    interiorClusterDirty = true;
    applyFilters();
    syncGlInteriors();
  });
  [area, one('#fm-favorites'), one('#fm-images-only')].forEach(control => control?.addEventListener('change', () => {
    interiorClusterDirty = true;
    applyFilters();
    syncGlInteriors();
  }));
  // Layer toggles (Roads, Buildings, Interiors, Camps, Relief, Heat, Named buildings, Surfaces) persisted in vlad-gta6-map-v1
  const layerControls = [
    [layerRoads, 'roads', true],
    [layerBuildings, 'buildings', true],
    [layerInteriors, 'interiors', true],
    [layerCamps, 'camps', true],
    [layerRelief, 'relief', true],
    [layerHeat, 'heat', false],
    [layerNamedBuildings, 'namedBuildings', false],
    [layerSurfaces, 'surfaces', true]
  ];
  layerControls.forEach(([elCtrl, key, defVal]) => {
    if (!elCtrl) return;
    elCtrl.checked = typeof state.layers?.[key] === 'boolean' ? state.layers[key] : defVal;
    elCtrl.addEventListener('change', () => {
      persistPrefs();
      filterSummary();
      syncDetailVisibility();
      renderResults();
      scheduleUrlSync();
    });
  });
  if (labels) {
    labels.checked = state.labels !== false;
    labels.addEventListener('change', () => { persistPrefs(); syncGlLabels(); syncDetailVisibility(); scheduleDraw(); });
  }
  const applyTheme = (save = true) => {
    if (!theme) return;
    const isDay = currentTheme() === 'day';
    map.dataset.theme = isDay ? 'day' : 'night';
    map.style.setProperty('--fm-ocean', isDay ? (oceanColors.day || '#025a8e') : (oceanColors.night || '#030a1a'));
    if (basemap) basemap.src = isDay && daySource ? daySource : nightSource;
    syncGlTheme();
    if (save) persistPrefs();
    scheduleDraw();
  };
  if (theme) {
    setThemeValue(daySource && state.theme === 'day' ? 'day' : 'night');
    if (theme.tagName === 'SELECT') {
      theme.addEventListener('change', () => applyTheme(true));
    } else {
      theme.addEventListener('click', () => {
        setThemeValue(currentTheme() === 'day' ? 'night' : 'day');
        applyTheme(true);
      });
    }
  }
  one('#fm-more-results')?.addEventListener('click', () => { shownResults += 100; renderResults(); });
  one('#fm-reset')?.addEventListener('click', () => {
    if (one('#fm-filter-search')) one('#fm-filter-search').value = '';
    query.value = ''; closePalette(); if (area) area.value = ''; if (evidence) evidence.value = 'all';
    syncFoundControls('fade');
    if (confirmedToggle) confirmedToggle.checked = false;
    if (spoilerGateToggle) spoilerGateToggle.checked = !defaultSpoilersUnlocked;
    ['fm-favorites', 'fm-images-only'].forEach(id => { if (one('#' + id)) one('#' + id).checked = false; });
    layerControls.forEach(([elCtrl, _, defVal]) => { if (elCtrl) elCtrl.checked = defVal; });
    selectedCategories.clear();
    effectiveDefaultCats.forEach(id => selectedCategories.add(id));
    selectedSubtypes.clear();
    activeSpider = null;
    buildSubtypes();
    buildFilters();
    syncDetailVisibility();
    applyFilters(records.get('squalo'), {skipUrlSync: true});
    fit(true);
    if (/^\/map\/?$/.test(location.pathname) && (location.hash || location.search)) history.pushState(null, '', location.pathname);
  });
  one('#fm-selected')?.addEventListener('click', () => {
    if (!active) return;
    const card = active.rich || detailHost?.firstElementChild;
    if (!card) return;
    if (card.tagName === 'DETAILS') card.open = true;
    (card.querySelector('summary') || card).focus({preventScroll: true});
    card.scrollIntoView({block: 'start', behavior: reducedMotion.matches ? 'auto' : 'smooth'});
  });

  // Fullscreen expand modal
  let expandedScroll = 0;
  const fullButton = one('#fm-fullscreen');
  let outsideElements = [];
  function expand(enable) {
    if (enable) {
      expandedScroll = window.scrollY;
      document.documentElement.style.setProperty('--fm-lock-top', -expandedScroll + 'px');
      let ancestor = map;
      while (ancestor.parentElement) {
        Array.from(ancestor.parentElement.children).forEach(sibling => {
          if (sibling !== ancestor) { outsideElements.push([sibling, sibling.inert]); sibling.inert = true; }
        });
        ancestor = ancestor.parentElement;
        if (ancestor === document.body) break;
      }
      map.setAttribute('role', 'dialog'); map.setAttribute('aria-modal', 'true');
    } else {
      outsideElements.forEach(([node, wasInert]) => { node.inert = wasInert; }); outsideElements = [];
      map.removeAttribute('role'); map.removeAttribute('aria-modal');
    }
    map.classList.toggle('fm-expanded', enable);
    document.documentElement.classList.toggle('fm-map-expanded', enable);
    if (fullButton) {
      fullButton.textContent = enable ? 'Exit full screen' : 'Expand map';
      fullButton.setAttribute('aria-pressed', String(enable));
    }
    if (!enable) {
      // html has scroll-behavior:smooth; restore the reading position instantly.
      const root = document.documentElement, previous = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      window.scrollTo(0, expandedScroll);
      root.style.scrollBehavior = previous;
      root.style.removeProperty('--fm-lock-top');
    }
    fullButton?.focus({preventScroll: true});
    settleResize();
  }
  fullButton?.addEventListener('click', () => expand(!map.classList.contains('fm-expanded')));
  document.addEventListener('keydown', event => {
    if (!map.classList.contains('fm-expanded')) return;
    if (event.key === 'Escape') { event.preventDefault(); expand(false); return; }
    if (event.key !== 'Tab') return;
    const controls = Array.from(map.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]')).filter(node =>
      !node.disabled && node.tabIndex >= 0 && node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden');
    const first = controls[0], last = controls[controls.length - 1];
    if (!first) { event.preventDefault(); return; }
    if (event.shiftKey && (document.activeElement === first || !map.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && (document.activeElement === last || !map.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
  }, true);
  document.addEventListener('focusin', event => {
    if (map.classList.contains('fm-expanded') && !map.contains(event.target)) fullButton?.focus({preventScroll: true});
  });

  // Progress Export / Copy / Import (vlad-gta6-map-v1 parity + merge/replace with strict pre-validation)
  function buildBackupPayload() {
    const cleanNotes = {};
    Object.entries(notes).forEach(([id, val]) => {
      if (validTrackId(id) && typeof val === 'string' && val.length > 0) cleanNotes[id] = val;
    });
    return {
      format: storageKey,
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      counts: {found: found.size, favorites: favorites.size, notes: Object.keys(cleanNotes).length},
      found: Array.from(found),
      favorites: Array.from(favorites),
      notes: cleanNotes
    };
  }
  function importBackupText(rawText) {
    if (!rawText || rawText.length > 2000000) throw new Error('Choose a map backup under 2 MB.');
    const data = JSON.parse(rawText);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('This file is not a Vlad GTA6 map backup.');
    if ('format' in data && data.format !== storageKey) throw new Error('This file is not a Vlad GTA6 map backup.');
    const hasFound = Object.prototype.hasOwnProperty.call(data, 'found');
    const hasFavs = Object.prototype.hasOwnProperty.call(data, 'favorites');
    const hasNotes = Object.prototype.hasOwnProperty.call(data, 'notes');
    if (!hasFound && !hasFavs && !hasNotes) throw new Error('This file is not a Vlad GTA6 map backup.');
    if (hasFound && (!Array.isArray(data.found) || data.found.some(id => typeof id !== 'string'))) {
      throw new Error('The map backup contains an invalid found list.');
    }
    if (hasFavs && (!Array.isArray(data.favorites) || data.favorites.some(id => typeof id !== 'string'))) {
      throw new Error('The map backup contains an invalid favorites list.');
    }
    if (hasNotes && (!data.notes || typeof data.notes !== 'object' || Array.isArray(data.notes))) {
      throw new Error('The map backup contains an invalid notes object.');
    }
    const inFound = hasFound ? data.found : [];
    const inFavs = hasFavs ? data.favorites : [];
    const inNotes = hasNotes ? data.notes : {};
    if (Object.entries(inNotes).some(([key, value]) => typeof value !== 'string' || value.length > 2000 || ['__proto__', 'constructor', 'prototype'].includes(key))) {
      throw new Error('The map backup contains invalid entries.');
    }
    const validFound = cleanIds(inFound);
    const validFavs = cleanIds(inFavs);
    const validNoteEntries = Object.entries(inNotes).filter(([id, note]) => validTrackId(id) && note.length > 0);
    const mode = one('#fm-import-mode')?.value === 'replace' ? 'replace' : 'merge';
    if (mode === 'replace') {
      found.clear(); favorites.clear();
      Object.keys(notes).forEach(k => delete notes[k]);
    }
    validFound.forEach(id => found.add(id));
    validFavs.forEach(id => favorites.add(id));
    validNoteEntries.forEach(([id, note]) => { notes[id] = note; });
    persistProgress(null, mode === 'replace');
    applyFilters(active, {skipPersist: true});
    return {mode, found: validFound.length, favorites: validFavs.length, notes: validNoteEntries.length};
  }

  one('#fm-export')?.addEventListener('click', () => {
    const jsonText = JSON.stringify(buildBackupPayload(), null, 2);
    const file = new Blob([jsonText], {type: 'application/json'});
    const url = URL.createObjectURL(file), link = document.createElement('a');
    link.href = url; link.download = 'vlad-gta6-map-progress.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    const status = one('#fm-import-status');
    if (status) status.textContent = 'Exported vlad-gta6-map-progress.json (' + found.size + ' found, ' + favorites.size + ' saved).';
  });
  one('#fm-copy-progress')?.addEventListener('click', async () => {
    const status = one('#fm-import-status');
    const payload = JSON.stringify(buildBackupPayload());
    if (await copyText(payload)) {
      if (status) status.textContent = 'Copied backup JSON (' + found.size + ' found, ' + favorites.size + ' saved) to clipboard.';
    } else {
      const box = one('#fm-paste-progress');
      const paste = box?.closest('details');
      if (paste) paste.open = true;
      if (box) { box.value = payload; box.focus(); box.select(); box.setSelectionRange(0, payload.length); }
      if (status) status.textContent = 'Backup placed in the text box below — copy it manually.';
    }
  });
  one('#fm-import')?.addEventListener('change', async event => {
    const file = event.target.files?.[0], status = one('#fm-import-status');
    if (!file) return;
    try {
      if (file.size > 2000000) throw new Error('Choose a map backup under 2 MB.');
      const res = importBackupText(await file.text());
      if (status) status.textContent = (res.mode === 'replace' ? 'Replaced' : 'Merged') + ' progress: ' + res.found + ' found, ' + res.favorites + ' saved, ' + res.notes + ' notes.';
    } catch (error) {
      if (status) status.textContent = error.message || 'Could not read this map backup.';
    }
    event.target.value = '';
  });
  one('#fm-paste-apply')?.addEventListener('click', () => {
    const box = one('#fm-paste-progress'), status = one('#fm-import-status');
    if (!box?.value.trim()) { if (status) status.textContent = 'Paste a backup JSON first.'; return; }
    try {
      const res = importBackupText(box.value.trim());
      box.value = '';
      if (status) status.textContent = (res.mode === 'replace' ? 'Replaced' : 'Merged') + ' pasted backup: ' + res.found + ' found, ' + res.favorites + ' saved, ' + res.notes + ' notes.';
    } catch (error) {
      if (status) status.textContent = error.message || 'Could not parse pasted backup JSON.';
    }
  });

  // Rich card image tabs
  richCards.forEach(card => {
    const gallery = card.querySelector('.fm-gallery');
    if (!gallery || gallery.children.length < 2) return;
    const figures = Array.from(gallery.children);
    const tabs = element('div', undefined, 'fm-gallery-tabs');
    tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Location views');
    const show = index => {
      figures.forEach((figure, i) => { figure.hidden = i !== index; });
      Array.from(tabs.children).forEach((tab, i) => tab.setAttribute('aria-pressed', String(index === i)));
    };
    figures.forEach((figure, index) => tabs.append(button(figure.dataset.label, () => show(index))));
    gallery.prepend(tabs); show(0);
  });

  // Full gtatown URL hydration: ?v=lng,lat,zoom&cat=...&type=...&show=...&found=...&all=...&sub=...&heat=...&focus=... (+ legacy ?place=, ?preset=, #z=, #map-<id>)
  function followUrl(initial = false) {
    let rawHash = location.hash;
    try { rawHash = decodeURIComponent(rawHash); } catch (_) { /* Ignore malformed deep links. */ }
    const u = Core ? Core.parseUrlState(location.search, rawHash) : {
      hasExplicitQuery: false, v: null, cat: null, type: '', show: null, found: '', all: false, sub: null, heat: false,
      focus: new URLSearchParams(location.search).get('place') || '',
      preset: new URLSearchParams(location.search).get('preset') || '',
    };

    if (u.all) {
      categories.forEach(c => selectedCategories.add(c.id));
    } else if (Array.isArray(u.cat) && u.cat.length) {
      selectedCategories.clear();
      u.cat.forEach(cid => { if (categories.has(cid)) selectedCategories.add(cid); });
      if (!selectedCategories.size) effectiveDefaultCats.forEach(id => selectedCategories.add(id));
    } else if (u.preset && presetTests[u.preset]) {
      const test = presetTests[u.preset];
      selectedCategories.clear();
      categories.forEach(category => { if (test(category)) selectedCategories.add(category.id); });
      if (u.preset === 'camps' && layerCamps) layerCamps.checked = true;
    }

    if (Array.isArray(u.sub)) {
      selectedSubtypes.clear();
      u.sub.forEach(s => { if (s in subtypesMap) selectedSubtypes.add(s); });
    }
    if (u.type && ['all', 'confirmed', 'likely', 'guide', 'community'].includes(u.type)) {
      if (evidence) evidence.value = u.type;
      if (confirmedToggle) confirmedToggle.checked = u.type === 'confirmed';
    }
    if (u.found && ['fade', 'hide', 'only'].includes(u.found)) {
      syncFoundControls(u.found);
    } else if (u.hasExplicitQuery) {
      syncFoundControls('fade');
    }
    if (Array.isArray(u.show)) {
      const showSet = new Set(u.show);
      if (layerRoads) layerRoads.checked = showSet.has('roads');
      if (layerBuildings) layerBuildings.checked = showSet.has('buildings');
      if (layerInteriors) layerInteriors.checked = showSet.has('interiors');
      if (layerCamps) layerCamps.checked = showSet.has('camps');
      if (layerRelief) layerRelief.checked = showSet.has('relief');
    }
    if (layerHeat) {
      if (u.heat) layerHeat.checked = true;
      else if (u.hasExplicitQuery) layerHeat.checked = false;
    }

    buildSubtypes();
    buildFilters();
    filterCategories();
    syncDetailVisibility();

    const targetId = u.focus;
    const place = targetId ? (records.get(targetId) || interiorRecords.get(targetId) || campRecords.get(targetId)) : null;
    const waitingDetailFocus = !!(targetId && !place && !detailLoaded && (targetId.startsWith('camp-') || targetId.startsWith('interior-')));

    if (place) {
      if (place.isCamp) {
        if (layerCamps) layerCamps.checked = true;
        syncDetailVisibility();
        applyFilters(place, {focusMap: !u.v, skipPersist: initial, skipUrlSync: initial});
      } else if (place.isInterior) {
        if (layerInteriors) layerInteriors.checked = true;
        if (!place.interior && layerNamedBuildings) layerNamedBuildings.checked = true;
        syncDetailVisibility();
        applyFilters(place, {focusMap: !u.v, skipPersist: initial, skipUrlSync: initial});
      } else {
        selectedCategories.add(place.category);
        if (selectedSubtypes.size && !selectedSubtypes.has(place.subtype || 'other')) selectedSubtypes.add(place.subtype || 'other');
        syncCategoryChecks();
        buildSubtypes();
        applyFilters(place, {focusMap: !u.v, skipPersist: initial, skipUrlSync: initial});
      }
    } else if (initial || u.hasExplicitQuery || (!location.hash && /^\/map\/?$/.test(location.pathname))) {
      applyFilters(records.get('squalo') || places[0], {skipPersist: initial, skipUrlSync: initial || waitingDetailFocus});
    }

    if (u.v) {
      if (glReady && glMap) {
        glMap.jumpTo({center: [u.v.lng, u.v.lat], zoom: Math.max(0, Math.min(9, u.v.zoom))});
        syncGlData(true);
      } else {
        const [px, py] = lngLatToXy(u.v.lng, u.v.lat);
        const s = Math.max(minScale, Math.min(minScale * maximumZoom, minScale * Math.pow(2, Math.max(0, u.v.zoom - 2.3))));
        moveTo(s, view.clientWidth / 2 - px * s, view.clientHeight / 2 - py * s, false);
      }
    }
    if (!waitingDetailFocus) urlHydrated = true;
  }

  function settleResize() {
    requestAnimationFrame(() => resize());
    clearTimeout(settleTimer);
    settleTimer = setTimeout(resize, 350);
  }

  let lastWidth = 0, lastHeight = 0;
  function resize() {
    if (glReady && glMap) { glMap.resize(); return; }
    const width = view.clientWidth, height = view.clientHeight;
    if (!width || !height || (width === lastWidth && height === lastHeight)) return;
    stopMotion();
    const center = lastWidth ? {x: (lastWidth / 2 - tx) / scale, y: (lastHeight / 2 - ty) / scale} : fitCenter;
    const relativeZoom = lastWidth ? scale / minScale : 1;
    minScale = Math.min(width / .407, height / .574); scale = minScale * relativeZoom;
    tx = width / 2 - center.x * scale; ty = height / 2 - center.y * scale;
    lastWidth = width; lastHeight = height; clusterDirty = true; scheduleDraw();
  }

  // Restore all controls & reconcile IndexedDB BEFORE first render/persist so area & deleted progress stay intact.
  populateAreas();
  buildSubtypes();
  buildFilters();
  applyTheme(false);
  await reconcileProgressDb();
  updateProgressSummary();
  map.classList.add('fm-ready');
  resize();

  // Boot MapLibre GL + bounded static tiles if hosted & WebGL available; seamlessly keep DOM fallback otherwise
  const glStarted = await initMapLibre();
  if (!glStarted) {
    map.dataset.activeEngine = 'dom';
    if (basemap) {
      if (basemap.complete && basemap.naturalWidth > 0) markMapReady('dom-basemap');
      else basemap.addEventListener('load', () => markMapReady('dom-basemap'), {once: true});
    }
  }
  window.__fmDebug = () => ({
    engine: map.dataset.activeEngine || (glReady ? 'maplibre' : 'dom'),
    mapReady: map.dataset.mapReady === 'true',
    readySource: map.dataset.mapReadySource || '',
    tileSize: Number(map.dataset.tileSize || 0),
    zoom: glMap ? Number(glMap.getZoom().toFixed(2)) : null,
    center: glMap ? [Number(glMap.getCenter().lng.toFixed(4)), Number(glMap.getCenter().lat.toFixed(4))] : null,
    tier: Number(map.dataset.zoomTier || -1),
    layoutRunCount,
    displacedGroups: Number(map.dataset.displacedGroups || 0),
    dotsCount: lastDotsCount,
    clustersCount: lastClustersCount,
    markersCount: lastMarkersCount,
    spiderLinesCount: lastSpiderLinesCount,
    tileStats: window.__fmGtaTileProtocol?.stats?.() || null,
    visibleCount: visible.length,
    totalPlaces: places.length,
    selectedCategories: selectedCategories.size,
    selectedSubtypes: Array.from(selectedSubtypes),
    foundCount: found.size,
    foundMode: currentFoundMode(),
    theme: currentTheme(),
    nightMaxZoom: tilesMeta?.nightMaxZoom || 4,
    dayMaxZoom: tilesMeta?.dayMaxZoom || 4,
    heatOn: !!layerHeat?.checked,
    reliefOn: !!layerRelief?.checked,
    campsCount: detailData.camps.length,
    countiesCount: detailData.counties?.features?.length || 0,
    labelsCount: detailData.mapLabels?.features?.length || 0,
    activeId: active?.id || '',
    activeName: active?.name || '',
    detailLoaded,
  });
  followUrl(true);
  loadDetailLayers();

  // Register self-hosted offline Service Worker on HTTP/HTTPS origins
  if ('serviceWorker' in navigator && map.dataset.swSrc && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register(map.dataset.swSrc).catch(() => { /* Optional offline enhancement. */ });
  }

  window.addEventListener('hashchange', () => followUrl());
  window.addEventListener('popstate', () => followUrl());
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(view);
  else window.addEventListener('resize', resize);
  // iOS reports rotated sizes late and the URL bar changes the visual viewport without a layout resize.
  window.addEventListener('orientationchange', settleResize);
  screen.orientation?.addEventListener?.('change', settleResize);
  let viewportFrame = 0;
  window.visualViewport?.addEventListener('resize', () => {
    if (viewportFrame) return;
    viewportFrame = requestAnimationFrame(() => { viewportFrame = 0; resize(); });
  });
  window.addEventListener('pageshow', event => { if (event.persisted) settleResize(); });
})();
