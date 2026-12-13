/* Full-screen gtatown-inspired MapLibre map (/map/):
   - Crisp 2D-canvas + SVG category/subtype pointer shield badges (48 vector glyphs x 22 hues + found checkmark)
   - "Nothing hides" default (non-overlapping top-tier badges over hue dots -> full badges -> z>=7.2 spiderfy spokes), plus optional Group pins clustering
   - Floating quick-layer dock, slide-out Map layers drawer (All | To find | Places, inline filter, 14 groups, 126 subtypes, saved views, vector overlays, backup/import)
   - Command-palette grouped search (layers + enemy camps + spots with photo/badge thumbnails)
   - Rich hero spot detail card (photo lightbox, Save/Bookmark, +Route, Share, Mark found [F], set stepper [ / ], Closest of this kind, quest tips, real-world facts, personal notes)
   - Interactive Route Planner [R] (nearest-neighbor + 2-opt shortest path + floating Route HUD [N])
   - Couch Second-Screen mode (?mode=second-screen + WakeLock + offline SVG QR code), Tap-to-mark mode, Crosshair/DualSense mode [M], Custom dropped pins, Controls sheet [H]
   - Field-granular Web-Locked cross-tab/cross-route progress sync (vlad-gta6-map-v1 + vlad-gta6-map-db), spoiler gate, and ?legacy=1 / zero-WebGL DOM fallback */
(() => {
  'use strict';
  const BASE = '/map';
  const ASSET_Q = document.body.dataset.assetV ? '?v=' + document.body.dataset.assetV : '';
  const UNIT = 65536;
  const OVERLAP_AT = 4.2;
  const SPIDER_AT = 7.2;
  const LS_KEY = 'vlad-gta6-map-v1';
  const IDB_MAIN = 'vlad-gta6-map-db';
  const IDB_V2 = 'vlad-gta6-map-v1';

  const $ = s => document.querySelector(s);
  const card = $('#card');
  const filters = $('#filters');
  const routePanel = $('#route-panel');
  const routeHud = $('#route-hud');
  const dock = $('#dock');
  const mobStrip = $('#mob-strip');
  const chipsEl = $('#chips');
  const progPill = $('#prog-pill');
  const progRing = $('#prog-ring');
  const progText = $('#prog-text');
  const q = $('#q');
  const results = $('#results');
  const ftoggle = $('#ftoggle');
  const optBtn = $('#opt-btn');
  const optMenu = $('#opt-menu');
  const reticleEl = $('#reticle');
  const retLabel = $('#ret-label');
  const ssBar = $('#ss-bar');
  const toastEl = $('#toast');
  const modalBackdrop = $('#modal-backdrop');
  const modalBox = $('#modal-box');
  const lightbox = $('#lightbox');
  const lbImg = $('#lb-img');
  const lbCap = $('#lb-cap');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Phone layout: narrow screens, plus phones held sideways (wide but very short). Keep in
  // step with the matching @media rule in gtmap.css.
  const compactMq = window.matchMedia('(max-width: 760px), (max-height: 500px) and (pointer: coarse)');
  const isCompact = () => compactMq.matches;

  // 256x256 crisp vector icon paths for canvas Path2D & inline SVG pin badges
  const ICONS = {
    all: 'M40,40h72v72H40ZM144,40h72v72H144ZM40,144h72v72H40ZM144,144h72v72H144Z',
    layers: 'M128,24,24,80l104,56,104-56Zm0,136L45,115,24,128l104,56,104-56-21-13Zm0,48L45,163,24,176l104,56,104-56-21-13Z',
    route: 'M64,192a24,24,0,1,1,24-24A24,24,0,0,1,64,192ZM192,88a24,24,0,1,1,24-24A24,24,0,0,1,192,88ZM88,176h52a36,36,0,0,0,0-72H116a20,20,0,0,1,0-40h52v16H116a4,4,0,0,0,0,8h24a52,52,0,0,1,0,104H88Z',
    sparkle: 'M240,128a15.8,15.8,0,0,1-10.5,15l-63.4,23.1L143,229.5a16,16,0,0,1-30,0L89.9,166.1,26.5,143a16,16,0,0,1,0-30l63.4-23.1L113,26.5a16,16,0,0,1,30,0l23.1,63.4L229.5,113A15.8,15.8,0,0,1,240,128Z',
    star: 'M128,20l31,66,73,9-54,50,14,72-64-36-64,36,14-72L24,95l73-9Z',
    car: 'M240,112H211.3L168,68.7A16,16,0,0,0,156.7,64H44.3A16,16,0,0,0,31,71.1L3,115.6V168a16,16,0,0,0,16,16H34a32,32,0,0,0,62,0h64a32,32,0,0,0,62,0h16a16,16,0,0,0,16-16V124A12,12,0,0,0,240,112ZM46,82H155l30,30H26Zm19,106a16,16,0,1,1,16-16A16,16,0,0,1,65,188Zm126,0a16,16,0,1,1,16-16A16,16,0,0,1,191,188Z',
    steering: 'M128,24A104,104,0,1,0,232,128,104.1,104.1,0,0,0,128,24Zm0,24a80,80,0,0,1,77.4,60H50.6A80,80,0,0,1,128,48ZM48,136h52l16,70.2A80.1,80.1,0,0,1,48,136Zm92,70.2L156,136h52A80.1,80.1,0,0,1,140,206.2Z',
    engine: 'M224,96H200V72a16,16,0,0,0-16-16H144V36h20V20H92V36h20V56H72A16,16,0,0,0,56,72V96H32v64H56v24a16,16,0,0,0,16,16H184a16,16,0,0,0,16-16V160h24Zm-48,72H80V88h96Z',
    phone: 'M176,24H80A24,24,0,0,0,56,48V208a24,24,0,0,0,24,24h96a24,24,0,0,0,24-24V48A24,24,0,0,0,176,24Zm-48,188a14,14,0,1,1,14-14A14,14,0,0,1,128,212Zm48-40H80V52h96Z',
    garage: 'M224,96,128,36,32,96V216H60V124H196v92h28ZM76,140H180v22H76Zm0,36H180v24H76Z',
    key: 'M160,32a64,64,0,0,0-57.8,91.6L28,197.8V228H64V204H88V180h20l16.4-16.4A64,64,0,1,0,160,32Zm16,68a20,20,0,1,1,20-20A20,20,0,0,1,176,100Z',
    rifle: 'M16,108H176V90a8,8,0,0,1,8-8h16a8,8,0,0,1,8,8v18h32v28H200l-32,20v44a12,12,0,0,1-12,12H132a12,12,0,0,1-12-12V156H96L72,204H38l22-54H16Z',
    pistol: 'M44,64H208a16,16,0,0,1,16,16v32a8,8,0,0,1-8,8H152l-7,20H118l-16,52H52l22-72H44a12,12,0,0,1-12-12V76A12,12,0,0,1,44,64Z',
    sword: 'M216,32H172L68,136,48,116,32,132l32,32L28,200l28,28,36-36,32,32,16-16-20-20L224,84V40A8,8,0,0,0,216,32Z',
    crosshair: 'M232,120h-9A96,96,0,0,0,136,33V24H120v9A96,96,0,0,0,33,120H24v16h9a96,96,0,0,0,87,87v9h16v-9a96,96,0,0,0,87-87h9Zm-104,76a68,68,0,1,1,68-68A68,68,0,0,1,128,196Zm0-104a36,36,0,1,0,36,36A36,36,0,0,0,128,92Z',
    cube: 'M128,20,32,72V184l96,52,96-52V72Zm0,26,66,36-66,36L62,82ZM52,98l66,36v70L52,168Zm152,70-66,36V134l66-36Z',
    container: 'M24,64H232V192H24ZM48,88v80H72V88Zm44,0v80h24V88Zm44,0v80h24V88Zm44,0v80h28V88Z',
    lock: 'M192,104H176V76a48,48,0,0,0-96,0v28H64a16,16,0,0,0-16,16v88a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V120A16,16,0,0,0,192,104Zm-88-28a24,24,0,0,1,48,0v28H104Zm24,108a20,20,0,1,1,20-20A20,20,0,0,1,128,184Z',
    vault: 'M40,40H216a16,16,0,0,1,16,16V200a16,16,0,0,1-16,16H40a16,16,0,0,1-16-16V56A16,16,0,0,1,40,40Zm96,140a52,52,0,1,0-52-52A52,52,0,0,0,136,180Zm0-80a28,28,0,1,1-28,28A28,28,0,0,1,136,100ZM56,80H72v36H56Zm0,60H72v36H56Z',
    cash: 'M16,64H240V192H16Zm112,96a32,32,0,1,0-32-32A32,32,0,0,0,128,160ZM40,88v80H216V88Z',
    diamond: 'M72,36H184l48,64L128,224,24,100Z',
    trailer: 'M16,72H160v88h16V104h36l28,36v44H216a24,24,0,0,1-48,0H96a24,24,0,0,1-48,0H16Z',
    skull: 'M128,24c-53,0-92,38-92,88,0,31,15,58,38,73v35h24V196h16v24h28V196h16v24h24V185c23-15,38-42,38-73C220,62,181,24,128,24ZM92,136a20,20,0,1,1,20-20A20,20,0,0,1,92,136Zm72,0a20,20,0,1,1,20-20A20,20,0,0,1,164,136Z',
    flask: 'M160,32H96V52h12V94L46,196a20,20,0,0,0,17,30H193a20,20,0,0,0,17-30L148,94V52h12ZM86,168l22-36h40l22,36Z',
    chest: 'M32,64H224a16,16,0,0,1,16,16v32H16V80A16,16,0,0,1,32,64ZM16,128h96v28h32V128h96v68a16,16,0,0,1-16,16H32a16,16,0,0,1-16-16Z',
    handshake: 'M232,96,184,48l-44,32L96,48,24,112l44,44,60,52,84-72ZM128,176,84,138l44-34,44,34Z',
    card: 'M24,64H232a12,12,0,0,1,12,12V180a12,12,0,0,1-12,12H24a12,12,0,0,1-12-12V76A12,12,0,0,1,24,64Zm12,44H220V88H36Zm0,48h64V136H36Z',
    cards: 'M64,32H184a16,16,0,0,1,16,16V184a16,16,0,0,1-16,16H64a16,16,0,0,1-16-16V48A16,16,0,0,1,64,32Zm60,44L92,116l32,40,32-40Z',
    package: 'M32,68,128,24l96,44V188l-96,44L32,188Zm96,44,68-31-68-31L60,81Z',
    bird: 'M184,40a36,36,0,0,0-36,36c0,14,8,25,8,44H92a56,56,0,0,0-56,56h76l16,48h24l-12-48h28a44,44,0,0,0,44-44V76h20L216,52A36,36,0,0,0,184,40Z',
    book: 'M40,48H116a24,24,0,0,1,12,3.3A24,24,0,0,1,140,48h76V204H140a24,24,0,0,0-12,3.3A24,24,0,0,0,116,204H40Zm24,24v108h48V72Zm80,0v108h48V72Z',
    meteor: 'M224,32,128,96l32,32ZM116,84a72,72,0,1,0,56,56L232,64,192,24Zm-8,108a36,36,0,1,1,36-36A36,36,0,0,1,108,192Z',
    spraycan: 'M92,92h72a16,16,0,0,1,16,16V212a16,16,0,0,1-16,16H92a16,16,0,0,1-16-16V108A16,16,0,0,1,92,92Zm12-36h48V84H104Zm12-28h24V52H116Zm80,20a14,14,0,1,1-14,14A14,14,0,0,1,196,48Z',
    camera: 'M208,64H176L160,40H96L80,64H48A24,24,0,0,0,24,88V192a24,24,0,0,0,24,24H208a24,24,0,0,0,24-24V88A24,24,0,0,0,208,64Zm-80,116a44,44,0,1,1,44-44A44,44,0,0,1,128,180Z',
    bottle: 'M108,24h40V60l28,36V212a20,20,0,0,1-20,20H100a20,20,0,0,1-20-20V96l28-36Z',
    watch: 'M96,24h64l8,38a72,72,0,0,1,0,132l-8,38H96l-8-38a72,72,0,0,1,0-132Zm32,152a48,48,0,1,0-48-48A48,48,0,0,0,128,176Z',
    music: 'M208,32,96,60V164a32,32,0,1,0,20,30V98l72-18v68a32,32,0,1,0,20,30Z',
    ramp: 'M24,204,216,96V204Z',
    bridge: 'M16,96H240v28H216v76H188V148a60,60,0,0,0-120,0v52H40V124H16Z',
    plane: 'M232,136v24l-84-26v54l24,18v18l-44-12L84,224V206l24-18V134L24,160V136l84-52V40a20,20,0,0,1,40,0V84Z',
    parachute: 'M128,28C68,28,24,72,24,124H232C232,72,188,28,128,28ZM56,136l56,64v28h32V200l56-64H172l-44,52L84,136Z',
    flag: 'M56,28H76V44H208l-28,44,28,44H76v96H56Z',
    drone: 'M64,88a32,32,0,1,1,32-32H80a16,16,0,1,0-16,16Zm128,0V72a16,16,0,1,0-16-16H160a32,32,0,1,1,32,32ZM64,200a32,32,0,1,1,32-32H80a16,16,0,1,0-16,16Zm128,0a32,32,0,1,1-32-32h16a16,16,0,1,0,16,16ZM96,96h64v64H96Z',
    ball: 'M128,24A104,104,0,1,0,232,128,104,104,0,0,0,128,24Zm76,92H140V52A80,80,0,0,1,204,116ZM116,52v64H52A80,80,0,0,1,116,52ZM52,140h64v64A80,80,0,0,1,52,140Zm88,64V140h64A80,80,0,0,1,140,204Z',
    lotus: 'M128,40c-22,28-32,62-24,96-28-20-56-20-80-8,12,44,52,76,104,76s92-32,104-76c-24-12-52-12-80,8C160,102,150,68,128,40Z',
    barbell: 'M24,112H48V72H76v40H180V72h28v40h24v32H208v40H180V144H76v40H48V144H24Z',
    fish: 'M232,128c-28-44-72-64-116-56L88,44,76,78C52,90,32,108,16,128c16,20,36,38,60,50l12,34,28-28C160,192,204,172,232,128Zm-44-12a12,12,0,1,1-12,12A12,12,0,0,1,188,116Z',
    paw: 'M72,112a24,24,0,1,1,24-24A24,24,0,0,1,72,112Zm112,0a24,24,0,1,1,24-24A24,24,0,0,1,184,112ZM104,68a22,22,0,1,1,22-22A22,22,0,0,1,104,68Zm52,0a22,22,0,1,1,22-22A22,22,0,0,1,156,68Zm30,100c0,24-20,40-58,40s-58-16-58-40c0-26,26-52,58-52S186,142,186,168Z',
    gamepad: 'M192,64H64A48,48,0,0,0,18,125l12,60a28,28,0,0,0,48,13l22-26h56l22,26a28,28,0,0,0,48-13l12-60A48,48,0,0,0,192,64ZM96,128H80v16H64V128H48V112H64V96H80v16H96Zm76,12a14,14,0,1,1,14-14A14,14,0,0,1,172,140Z',
    film: 'M32,48H224V208H32ZM56,72V96H80V72Zm120,0V96h24V72ZM56,160v24H80V160Zm120,0v24h24V160Z',
    question: 'M128,24A104,104,0,1,0,232,128,104,104,0,0,0,128,24Zm12,164H116V164h24Zm20-58-14,10v12H122V132l20-14a16,16,0,1,0-26-12H92a40,40,0,1,1,68,24Z',
    landmark: 'M128,24,24,80v20H232V80ZM48,116v72H76V116Zm66,0v72h28V116Zm66,0v72h28V116ZM24,204v24H232V204Z',
    home: 'M128,28,24,116H52v96h56V152h40v60h56V116h28Z',
    bed: 'M24,72H48v64H208V104a24,24,0,0,0-24-24H112v44H60V72ZM24,156H232v48H208V180H48v24H24Z',
    martini: 'M32,40H224L140,136v60h44v20H72V196h44V136Z',
    fork: 'M72,28V104H88V28h20v84a28,28,0,0,1-20,27v89H68V139A28,28,0,0,1,48,112V28ZM188,28V228H168V148H144V76A48,48,0,0,1,188,28Z',
    coffee: 'M40,64H184v24h20a32,32,0,0,1,0,64H184v12a40,40,0,0,1-40,40H80a40,40,0,0,1-40-40Zm144,68h16a12,12,0,0,0,0-24H184ZM32,216H192v16H32Z',
    burger: 'M32,104c0-40,40-64,96-64s96,24,96,64ZM24,124H232v24H24Zm12,44H220v20a24,24,0,0,1-24,24H60a24,24,0,0,1-24-24Z',
    wine: 'M88,24h80l12,76a52,52,0,0,1-40,58v46h36v20H80V204h36V158A52,52,0,0,1,76,100Z',
    shirt: 'M168,36l56,36-24,44-28-16V216H84V100L56,116,32,72,88,36a40,40,0,0,0,80,0Z',
    shoe: 'M32,148l48-56,32,28,76,16a36,36,0,0,1,36,36v32H24V168Z',
    scissors: 'M76,108a36,36,0,1,1,28-14l24,20,76-66h24L144,128l84,80H204l-76-66-24,20a36,36,0,1,1-28-54Z',
    pen: 'M192,28l36,36L96,196,36,220,60,160Z',
    wrench: 'M224,76a56,56,0,0,1-74,53L72,208a24,24,0,0,1-34-34l79-78A56,56,0,0,1,180,32l-32,32,28,28,32-32A55,55,0,0,1,224,76Z',
    paint: 'M48,36H192v56H48Zm144,28h24v56H128v32h12v72H108V152h12V104h76V80H192Z',
    fuel: 'M48,36H152a16,16,0,0,1,16,16v68h16l20-20V60l-16-16,14-14,26,26v136a20,20,0,0,1-40,0V140H168v80H48ZM72,60v44h72V60Z',
    bag: 'M216,64H176a48,48,0,0,0-96,0H40V208a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16ZM104,64a24,24,0,0,1,48,0Z',
    tv: 'M32,64H224a16,16,0,0,1,16,16V180a16,16,0,0,1-16,16H144v20h36v16H76V216h36V196H32a16,16,0,0,1-16-16V80A16,16,0,0,1,32,64Z',
    trophy: 'M64,32H192V56h32v36a48,48,0,0,1-40,47,64,64,0,0,1-44,36v29h40v20H76V204h40V175a64,64,0,0,1-44-36A48,48,0,0,1,32,92V56H64Z',
    anchor: 'M140,82V196c32-6,54-28,58-56h-22l32-36,32,36H222c-6,46-44,82-94,82S40,186,34,140H16l32-36,32,36H58c4,28,26,50,58,56V82a28,28,0,1,1,24,0Z',
    heli: 'M32,48H224V68H140V96h24c36,0,64,22,64,52s-28,52-64,52H96c-32,0-56-22-56-52S64,96,96,96h20V68H32Z',
    train: 'M64,28H192a24,24,0,0,1,24,24V176a24,24,0,0,1-24,24l24,28H184l-20-28H92L72,228H40l24-28a24,24,0,0,1-24-24V52A24,24,0,0,1,64,28Zm0,32v56H192V60Zm20,104a16,16,0,1,0-16-16A16,16,0,0,0,84,164Zm88,0a16,16,0,1,0-16-16A16,16,0,0,0,172,164Z',
    bus: 'M56,32H200a24,24,0,0,1,24,24V192h-16v24H180V192H76v24H48V192H32V56A24,24,0,0,1,56,32Zm0,32v56H200V64Zm20,100a14,14,0,1,0-14-14A14,14,0,0,0,76,164Zm104,0a14,14,0,1,0-14-14A14,14,0,0,0,180,164Z',
    shield: 'M128,24,40,60v60c0,56,38,98,88,112,50-14,88-56,88-112V60Z',
    hospital: 'M40,40H216V216H40Zm72,36v36H76v32h36v36h32V144h36V112H144V76Z',
    fire: 'M136,24c12,38-20,58-12,92,16-12,24-30,24-48,40,24,60,62,60,96a80,80,0,0,1-160,0C48,112,84,64,136,24Z',
    tree: 'M128,24,64,104H96L52,164h62v64h28V164h62l-44-60h32Z',
    building: 'M48,32H160V96h48V224H48ZM76,60V84h24V60Zm40,0V84h24V60ZM76,108v24h24V108Zm40,0v24h24V108ZM76,156v24h24V156Zm88-24v24h24V132Z',
    custom: 'M128,20a76,76,0,0,0-76,76c0,54,76,136,76,136s76-82,76-136A76,76,0,0,0,128,20Zm0,104a28,28,0,1,1,28-28A28,28,0,0,1,128,124Z',
  };

  let HUES = {
    yellow: '#FFD21F', amber: '#FF9F1A', orange: '#FF621F', red: '#E5283C',
    rose: '#FF68A8', magenta: '#CC38EB', violet: '#7658FA', indigo: '#3E3CCB',
    blue: '#2668F0', sky: '#2FBDF7', cyan: '#15D6D6', teal: '#0FA38A',
    mint: '#6EE7B7', green: '#22AD4B', lime: '#AEE835', peach: '#FF9E80',
    tan: '#C79258', brown: '#8A5829', berry: '#A31D58', pine: '#297373',
    slate: '#7D879B', white: '#F4F6FA',
  };

  const SUPER_ICONS = {
    cars: 'car', weapons: 'crosshair', cash: 'cash', collectibles: 'sparkle',
    stunts: 'ramp', secrets: 'question', landmarks: 'landmark', hotels: 'bed',
    food: 'fork', shops: 'bag', leisure: 'trophy', transport: 'bus',
    public: 'shield', offices: 'building', industrial: 'building',
    residential: 'home', nature: 'tree', other: 'building',
  };

  const PRESETS = Object.assign(Object.create(null), {
    gangs: [],
    bankjewel: [],
    'secret-missions': [],
    puzzles: [],
    'rare-cars': [],
    'unique-weapons': [],
    secrets: ['guide-missions', 'easter-egg', 'random-event'],
    camps: ['gang-operation', 'gang-compound', 'kitty-litter-lab'],
    robberies: ['guide-money', 'bank', 'payday-loan', 'smash-n-grab', 'towable-atm', 'fence', 'safe', 'treasure', 'luxury-watch', 'hidden-package'],
    vehicles: ['guide-vehicles', 'standout-vehicle', 'vehicle-request', 'wyman-car', 'garage', 'pay-n-spray'],
    weapons: ['guide-weapons', 'unique-weapon', 'weapon-pickup', 'ammu-nation'],
  });
  const SECRET_MISSION_PINS = new Set(["community-L2490", "community-L996", "community-easter-egg-005", "community-easter-egg-006", "community-easter-egg-010", "community-easter-egg-011", "community-easter-egg-019", "community-easter-egg-022", "community-easter-egg-026", "community-easter-egg-036", "community-easter-egg-096", "community-easter-egg-127", "community-easter-egg-151", "community-easter-egg-171", "community-easter-egg-185", "community-gang-operation-041", "community-hidden-package-091", "community-hidden-package-123", "community-hidden-package-129", "community-landmark-008", "community-landmark-019", "community-landmark-040", "community-playlist-001", "community-random-event-004", "community-random-event-012", "community-random-event-016", "community-random-event-065", "community-random-event-093", "community-random-event-319", "community-random-event-345", "community-side-mission-042", "community-standout-vehicle-165", "community-strangers-012", "community-unique-weapon-006", "community-unique-weapon-012", "community-unique-weapon-014", "community-unique-weapon-018", "community-unique-weapon-040", "community-unique-weapon-071", "community-unique-weapon-072", "community-unique-weapon-073", "community-weapon-spawn-028", "community-weapon-spawn-051"]);
  const PUZZLE_PINS = new Set(["community-easter-egg-010", "community-easter-egg-011", "community-easter-egg-019", "community-easter-egg-022", "community-easter-egg-036", "community-easter-egg-127", "community-easter-egg-151", "community-easter-egg-171", "community-easter-egg-185", "community-landmark-008", "community-playlist-001", "community-random-event-016", "community-side-mission-042", "community-strangers-012", "community-unique-weapon-012", "community-unique-weapon-018", "community-unique-weapon-040", "community-unique-weapon-071"]);
  const RARE_CAR_PINS = new Set(["community-garage-001", "community-garage-002", "community-garage-003", "community-garage-004", "community-garage-005", "community-garage-006", "community-garage-007", "community-garage-008", "community-garage-009", "community-garage-010", "community-garage-011", "community-garage-012", "community-garage-013", "community-garage-014", "community-garage-015", "community-garage-016", "community-garage-017", "community-garage-018", "community-garage-019", "community-garage-020", "community-garage-021", "community-standout-vehicle-001", "community-standout-vehicle-006", "community-standout-vehicle-011", "community-standout-vehicle-019", "community-standout-vehicle-027", "community-standout-vehicle-029", "community-standout-vehicle-031", "community-standout-vehicle-036", "community-standout-vehicle-040", "community-standout-vehicle-041", "community-standout-vehicle-044", "community-standout-vehicle-048", "community-standout-vehicle-050", "community-standout-vehicle-051", "community-standout-vehicle-053", "community-standout-vehicle-062", "community-standout-vehicle-071", "community-standout-vehicle-084", "community-standout-vehicle-086", "community-standout-vehicle-088", "community-standout-vehicle-098", "community-standout-vehicle-107", "community-standout-vehicle-110", "community-standout-vehicle-130", "community-standout-vehicle-140", "community-standout-vehicle-141", "community-standout-vehicle-160", "community-standout-vehicle-170", "community-standout-vehicle-172", "community-standout-vehicle-173", "community-standout-vehicle-196", "community-standout-vehicle-204", "community-standout-vehicle-210", "community-standout-vehicle-229", "community-standout-vehicle-236", "community-standout-vehicle-241", "community-standout-vehicle-242", "community-standout-vehicle-248", "community-standout-vehicle-263", "community-standout-vehicle-272", "community-standout-vehicle-282", "community-standout-vehicle-290", "community-standout-vehicle-292", "community-standout-vehicle-294", "community-standout-vehicle-296", "community-standout-vehicle-298", "community-standout-vehicle-305", "community-standout-vehicle-309", "community-unique-weapon-012", "community-vehicle-spawn-040", "community-vehicle-spawn-100", "community-vehicle-spawn-143", "community-vehicle-spawn-237", "community-vehicle-spawn-326", "community-vehicle-spawn-334", "thrax"]);
  const UNIQUE_WEAPON_PINS = new Set(["apollo", "community-gang-operation-001", "community-gang-operation-002", "community-gang-operation-003", "community-gang-operation-004", "community-gang-operation-005", "community-gang-operation-006", "community-gang-operation-007", "community-gang-operation-008", "community-gang-operation-009", "community-gang-operation-010", "community-gang-operation-011", "community-gang-operation-012", "community-gang-operation-013", "community-gang-operation-014", "community-gang-operation-015", "community-gang-operation-016", "community-gang-operation-018", "community-gang-operation-019", "community-gang-operation-020", "community-gang-operation-022", "community-gang-operation-023", "community-gang-operation-024", "community-gang-operation-027", "community-gang-operation-028", "community-gang-operation-034", "community-gang-operation-036", "community-gang-operation-037", "community-gang-operation-038", "community-gang-operation-039", "community-gang-operation-041", "community-gang-operation-042", "community-random-event-065", "community-random-event-319", "community-unique-weapon-001", "community-unique-weapon-002", "community-unique-weapon-003", "community-unique-weapon-004", "community-unique-weapon-005", "community-unique-weapon-006", "community-unique-weapon-007", "community-unique-weapon-012", "community-unique-weapon-014", "community-unique-weapon-018", "community-unique-weapon-022", "community-unique-weapon-023", "community-unique-weapon-024", "community-unique-weapon-027", "community-unique-weapon-028", "community-unique-weapon-029", "community-unique-weapon-030", "community-unique-weapon-031", "community-unique-weapon-032", "community-unique-weapon-033", "community-unique-weapon-034", "community-unique-weapon-035", "community-unique-weapon-037", "community-unique-weapon-040", "community-unique-weapon-043", "community-unique-weapon-044", "community-unique-weapon-045", "community-unique-weapon-046", "community-unique-weapon-055", "community-unique-weapon-062", "community-unique-weapon-068", "community-unique-weapon-071", "community-unique-weapon-072", "community-unique-weapon-073", "community-unique-weapon-079", "community-unique-weapon-083", "community-unique-weapon-096", "community-weapon-spawn-020", "community-weapon-spawn-024", "community-weapon-spawn-028", "community-weapon-spawn-039", "community-weapon-spawn-051", "community-weapon-spawn-057", "community-weapon-spawn-059", "community-weapon-spawn-060", "community-weapon-spawn-062", "community-weapon-spawn-063", "community-weapon-spawn-067", "community-weapon-spawn-069", "community-weapon-spawn-070", "community-weapon-spawn-073", "community-weapon-spawn-075", "community-weapon-spawn-076", "community-weapon-spawn-105"]);
  const ONLY_PRESET_MATCH = Object.assign(Object.create(null), {
    'secret-missions': m => m.c === 'side-mission' || m.c === 'guide-missions' || SECRET_MISSION_PINS.has(m.id),
    puzzles: m => m.c === 'vice-city-portal' || m.c === '1010-mural' || PUZZLE_PINS.has(m.id) || /puzzle|bunker|tenebrae|cipher|horsemen|rumba|mural|ufo|serial killer/i.test(m.n || ''),
    'rare-cars': m => m.c === 'standout-vehicle' || m.c === 'wyman-car' || m.c === 'guide-vehicles' || RARE_CAR_PINS.has(m.id),
    'unique-weapons': m => m.c === 'unique-weapon' || UNIQUE_WEAPON_PINS.has(m.id),
  });
  const isOnlyPreset = k => k === 'gangs' || k === 'bankjewel' || Boolean(ONLY_PRESET_MATCH[k]);
  const hasPreset = k => typeof k === 'string' && Object.prototype.hasOwnProperty.call(PRESETS, k);

  // Left floating dock groups (each maps directly onto 1+ supercategory IDs so URL ?cat= stays 100% unified)
  const DOCK_ITEMS = [
    {id: 'all', label: 'All spots', ic: 'all', sups: null},
    {id: 'collectibles', label: 'Collectibles', ic: 'sparkle', sups: ['collectibles']},
    {id: 'cars', label: 'Free cars', ic: 'car', sups: ['cars']},
    {id: 'weapons', label: 'Weapons', ic: 'crosshair', sups: ['weapons']},
    {id: 'cash', label: 'Cash & safes', ic: 'cash', sups: ['cash']},
    {id: 'stunts', label: 'Activities', ic: 'ramp', sups: ['stunts']},
    {id: 'secrets', label: 'Secrets', ic: 'question', sups: ['secrets']},
    {id: 'shops', label: 'Shops & food', ic: 'bag', sups: ['shops', 'food']},
    {id: 'travel', label: 'Travel', ic: 'bus', sups: ['transport', 'hotels']},
    {id: 'world', label: 'World', ic: 'landmark', sups: ['landmarks', 'leisure', 'public']},
    {id: 'other', label: 'Buildings', ic: 'building', sups: ['other']},
  ];

  const toLL = (x, y) => [
    x / UNIT * 360 - 180,
    Math.atan(Math.sinh(Math.PI * (1 - 2 * y / UNIT))) * 180 / Math.PI,
  ];
  const fromLL = (lng, lat) => {
    const x = Math.round(((lng + 180) / 360) * UNIT);
    const rad = lat * Math.PI / 180;
    const mercY = (1 - Math.log(Math.tan(Math.PI / 4 + rad / 2)) / Math.PI) / 2;
    return [Math.max(0, Math.min(UNIT, x)), Math.max(0, Math.min(UNIT, Math.round(mercY * UNIT)))];
  };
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

  // Auto-contrast glyph ink (#18131a vs #ffffff) from background hex luminance
  function inkForHex(hex) {
    const h = (hex || '#7D879B').replace('#', '');
    const rgb = [0, 2, 4].map(i => {
      const c = parseInt(h.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    const lum = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    return (lum + 0.05) / 0.058 >= 1.05 / (lum + 0.05) ? '#18131a' : '#FFFFFF';
  }

  function shieldPath(x, y, sz = 26, tail = 6, rad = 8, th = 5) {
    const cx = x + sz / 2;
    const bot = y + sz;
    return `M${x + rad},${y}H${x + sz - rad}Q${x + sz},${y} ${x + sz},${y + rad}V${bot - rad}Q${x + sz},${bot} ${x + sz - rad},${bot}H${cx + th}L${cx},${bot + tail}L${cx - th},${bot}H${x + rad}Q${x},${bot} ${x},${bot - rad}V${y + rad}Q${x},${y} ${x + rad},${y}Z`;
  }

  function pinSvgHtml(ic, hueKey, isFound = false) {
    const col = HUES[hueKey] || HUES.slate;
    const ink = inkForHex(col);
    const pathD = ICONS[ic] || ICONS.building;
    const sh = shieldPath(3, 3, 26, 6, 8, 5);
    const tick = isFound
      ? `<circle cx="26" cy="6" r="5.5" fill="#117a6f" stroke="#ffffff" stroke-width="1.2"/><path d="M23.5,6l1.8,1.8l3.3,-3.5" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
      : '';
    return `<svg class="pin-mini" viewBox="0 0 32 38" aria-hidden="true"><g opacity="${isFound ? '0.56' : '1'}"><path d="${sh}" fill="${col}" stroke="rgba(20,17,25,.55)" stroke-width="2.6" stroke-linejoin="round"/><path d="${sh}" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linejoin="round"/><path d="${pathD}" transform="translate(8.2 8.2) scale(0.061)" fill="${ink}"/></g>${tick}</svg>`;
  }

  // Dynamic 2D Canvas MapLibre Pin Badge Generator (supports found checkmark & route stop number pill)
  const PIN_DPR = Math.max(2, Math.min(3, Math.ceil(window.devicePixelRatio || 1)));
  let pinCanvas = null;
  function renderPinImageData(key) {
    // key format: "p:{ic}:{hue}:{0|1}" or "p:{ic}:{hue}:{0|1}:{routeNum}"
    const parts = key.split(':');
    if (parts[0] !== 'p' || parts.length < 4) return null;
    const [, ic, hueKey, fStr, rStr] = parts;
    const isFound = fStr === '1';
    const rNum = rStr ? Number(rStr) : 0;
    const col = HUES[hueKey] || HUES.slate;
    const ink = inkForHex(col);
    const sz = 26, tail = 6, padL = rNum ? 10 : 3, padT = rNum ? 7 : 3, padR = 4, padB = 2;
    const w = sz + padL + padR;
    const h = sz + tail + padT + padB;

    if (!pinCanvas) pinCanvas = document.createElement('canvas');
    pinCanvas.width = w * PIN_DPR;
    pinCanvas.height = h * PIN_DPR;
    const ctx = pinCanvas.getContext('2d', {willReadFrequently: true});
    ctx.setTransform(PIN_DPR, 0, 0, PIN_DPR, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const x = padL, y = padT;
    const sh = new Path2D(shieldPath(x, y, sz, tail, 8, 5));
    ctx.save();
    ctx.globalAlpha = isFound ? 0.48 : 1.0;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(20, 17, 25, 0.62)';
    ctx.lineWidth = 3.0;
    ctx.stroke(sh);
    ctx.fillStyle = col;
    ctx.fill(sh);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke(sh);

    const gSize = sz * 0.6;
    ctx.translate(x + (sz - gSize) / 2, y + (sz - gSize) / 2);
    ctx.scale(gSize / 256, gSize / 256);
    ctx.fillStyle = ink;
    ctx.fill(new Path2D(ICONS[ic] || ICONS.building));
    ctx.restore();

    if (isFound) {
      const cx = x + sz - 2.5, cy = y + 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 5.6, 0, Math.PI * 2);
      ctx.fillStyle = '#117a6f';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 2.4, cy + 0.1);
      ctx.lineTo(cx - 0.6, cy + 1.9);
      ctx.lineTo(cx + 2.7, cy - 1.8);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    if (rNum > 0) {
      const txt = String(rNum);
      const pw = Math.max(16, txt.length * 6.5 + 7);
      const ph = 15;
      const px = Math.max(1, x + 5 - pw * 0.65);
      const py = Math.max(1, y + 4 - ph * 0.65);
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(px, py, pw, ph, ph / 2);
      else ctx.rect(px, py, pw, ph);
      ctx.fillStyle = '#d6336c';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 10.5px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, px + pw / 2, py + ph / 2 + 0.5);
    }

    return {
      data: ctx.getImageData(0, 0, w * PIN_DPR, h * PIN_DPR),
      pixelRatio: PIN_DPR,
    };
  }

  function ensurePinImage(mMap, key) {
    if (!mMap || !key || mMap.hasImage(key)) return;
    const built = renderPinImageData(key);
    if (built) {
      try { mMap.addImage(key, built.data, {pixelRatio: built.pixelRatio}); } catch {}
    }
  }

  // Self-contained pure-JS Byte-Mode QR Code (Versions 1..10, Level L) -> SVG string for offline "Open on phone"
  function makeQrSvg(text) {
    const bytes = Array.from(new TextEncoder().encode(text));
    const CAPS = [0, 17, 32, 53, 78, 106, 134, 154, 192, 230, 271];
    const TOTAL_CW = [0, 26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
    const EC_PER_BLK = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18];
    const NUM_BLKS = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4];
    const ALIGN = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
    let ver = 1;
    while (ver <= 10 && bytes.length > CAPS[ver]) ver++;
    if (ver > 10) return makeQrSvg(location.origin + BASE + '/?mode=second-screen');

    const totalCw = TOTAL_CW[ver], ecLen = EC_PER_BLK[ver], blks = NUM_BLKS[ver];
    const dataTotal = totalCw - ecLen * blks;
    const bits = [];
    const pushBits = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
    pushBits(0b0100, 4);
    pushBits(bytes.length, ver < 10 ? 8 : 16);
    bytes.forEach(b => pushBits(b, 8));
    pushBits(0, Math.min(4, dataTotal * 8 - bits.length));
    while (bits.length % 8 !== 0) bits.push(0);
    const dataCw = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      dataCw.push(b);
    }
    let padToggle = 0;
    while (dataCw.length < dataTotal) dataCw.push((padToggle++ % 2 === 0) ? 0xEC : 0x11);

    // GF(256) Reed-Solomon
    const exp = new Uint8Array(512), log = new Uint8Array(256);
    let x = 1;
    for (let i = 0; i < 255; i++) {
      exp[i] = x; log[x] = i;
      x <<= 1; if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) exp[i] = exp[i - 255];
    const mul = (a, b) => (a && b) ? exp[log[a] + log[b]] : 0;
    let gen = [1];
    for (let i = 0; i < ecLen; i++) {
      const next = new Array(gen.length + 1).fill(0);
      for (let j = 0; j < gen.length; j++) {
        next[j] ^= gen[j];
        next[j + 1] ^= mul(gen[j], exp[i]);
      }
      gen = next;
    }
    const baseBlkLen = Math.floor(dataTotal / blks);
    const extraBlks = dataTotal % blks;
    const dBlocks = [], eBlocks = [];
    let off = 0;
    for (let b = 0; b < blks; b++) {
      const len = baseBlkLen + (b >= blks - extraBlks ? 1 : 0);
      const blk = dataCw.slice(off, off + len);
      off += len;
      dBlocks.push(blk);
      const rem = new Array(ecLen).fill(0);
      for (const byte of blk) {
        const factor = byte ^ rem.shift();
        rem.push(0);
        if (factor) for (let j = 0; j < ecLen; j++) rem[j] ^= mul(gen[j + 1], factor);
      }
      eBlocks.push(rem);
    }
    const finalCw = [];
    const maxDLen = baseBlkLen + (extraBlks ? 1 : 0);
    for (let i = 0; i < maxDLen; i++) for (let b = 0; b < blks; b++) if (i < dBlocks[b].length) finalCw.push(dBlocks[b][i]);
    for (let i = 0; i < ecLen; i++) for (let b = 0; b < blks; b++) finalCw.push(eBlocks[b][i]);

    const size = ver * 4 + 17;
    const mat = Array.from({length: size}, () => new Int8Array(size));
    const used = Array.from({length: size}, () => new Uint8Array(size));
    const setMod = (r, c, dark) => {
      if (r >= 0 && r < size && c >= 0 && c < size) { mat[r][c] = dark ? 1 : 0; used[r][c] = 1; }
    };
    const finder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
        const dark = r >= 0 && r <= 6 && c >= 0 && c <= 6 && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setMod(r0 + r, c0 + c, dark);
      }
    };
    finder(0, 0); finder(0, size - 7); finder(size - 7, 0);
    for (let i = 8; i < size - 8; i++) { setMod(6, i, i % 2 === 0); setMod(i, 6, i % 2 === 0); }
    const ac = ALIGN[ver];
    for (const r of ac) for (const c of ac) {
      if (used[r][c]) continue;
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
        setMod(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
      }
    }
    setMod(4 * ver + 9, 8, true);
    for (let i = 0; i < 9; i++) { if (!used[8][i]) used[8][i] = 1; if (!used[i][8]) used[i][8] = 1; }
    for (let i = 0; i < 8; i++) { used[8][size - 1 - i] = 1; used[size - 1 - i][8] = 1; }
    if (ver >= 7) {
      let vInfo = ver << 12;
      for (let i = 5; i >= 0; i--) if (vInfo & (1 << (i + 12))) vInfo ^= 0x1f25 << i;
      const vBits = (ver << 12) | vInfo;
      for (let i = 0; i < 18; i++) {
        const bit = ((vBits >> i) & 1) === 1;
        setMod(Math.floor(i / 3), size - 11 + (i % 3), bit);
        setMod(size - 11 + (i % 3), Math.floor(i / 3), bit);
      }
    }

    let bitIdx = 0;
    const totalBits = finalCw.length * 8;
    let up = true;
    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < size; step++) {
        const row = up ? (size - 1 - step) : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = col - dx;
          if (!used[row][c]) {
            const dark = bitIdx < totalBits ? (((finalCw[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1) === 1) : false;
            bitIdx++;
            mat[row][c] = (dark !== ((row + c) % 2 === 0)) ? 1 : 0; // mask 0
          }
        }
      }
      up = !up;
    }
    // Level L + mask 0 precomputed 15-bit format string: (01 << 3 | 000) -> BCH ^ 0x5412 = 0x77c4
    const fmt = 0x77c4;
    for (let i = 0; i < 15; i++) {
      const b = ((fmt >> i) & 1) === 1 ? 1 : 0;
      if (i < 6) mat[i][8] = b;
      else if (i < 8) mat[i + 1][8] = b;
      else mat[size - 15 + i][8] = b;
      if (i < 8) mat[8][size - 1 - i] = b;
      else if (i < 9) mat[8][15 - i] = b;
      else mat[8][14 - i] = b;
    }

    let d = '';
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (mat[r][c]) d += `M${c},${r}h1v1h-1z`;
    return `<svg viewBox="-2 -2 ${size + 4} ${size + 4}" role="img" aria-label="QR code to open this map view on your phone" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${size + 4}" height="${size + 4}" fill="#ffffff"/><path d="${d}" fill="#1e171b"/></svg>`;
  }

  // Runtime state
  let data = null, catBy = null, supBy = null, tilesMeta = null;
  let found = new Set(), favorites = new Set(), notes = {};
  let customPins = [], savedViews = [];
  let routePlan = {ids: [], idx: 0, title: ''};
  let hideFound = false, groupPins = false, spoilerGate = false, ready = false;
  let famMode = 'all'; // 'all' | 'find' | 'places'
  let confirmedOnly = false, mediaOnly = false, savedOnly = false, interiorsOnly = false, heatOn = false;
  let tapMark = false, secondScreen = false, ssNight = false, consoleMode = false, dropPinMode = false;
  let railFilterText = '';
  const revealed = new Set();
  const subs = new Set(new URLSearchParams(location.search).getAll('sub').flatMap(v => v.split(',')).filter(Boolean));
  let markerFeatures = [], campsList = [], basemapLoaded = false, map = null, legacyMode = false, legacyDay = true;
  const vecLayers = {camps: true, counties: true, labels: true};
  let layoutDataVersion = 0;
  let wasmCore = null;
  let activePlaceId = '', activePreset = '', lastLayoutKey = '', spiderRunCount = 0, lastDisplaced = 0, lastSpokes = 0;
  let hoveredCountyId = null, snappedPinId = '', wakeLockSent = null, toastTimer = 0;
  let lbItems = [], lbIdx = 0;

  // Dual-store progress persistence (field-granular Web-Locked cross-tab & cross-route sync)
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
        customPins: Array.isArray(ls?.customPins) ? ls.customPins : [],
        savedViews: Array.isArray(ls?.savedViews) ? ls.savedViews : [],
        gtRoute: ls?.gtRoute && Array.isArray(ls.gtRoute.ids) ? ls.gtRoute : {ids: [], idx: 0, title: ''},
        groupPins: typeof ls?.groupPins === 'boolean' ? ls.groupPins : false,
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
    async writeSnapshot(snap, patchSpoilerGate = false) {
      const ids = [...snap.found];
      const favs = [...snap.favorites];
      const notesObj = snap.notes || {};
      const stamp = snap.at || Date.now();
      const lsPatch = {
        found: ids,
        favorites: favs,
        notes: notesObj,
        progressUpdatedAt: stamp,
        v2Migrated: true,
      };
      if (patchSpoilerGate) lsPatch.spoilerGate = !!snap.spoilerGate;
      this.writeLS(lsPatch);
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
      return this.withLock(async () => {
        const snap = await this.readSnapshot(false);
        if (wantFound) snap.found.add(id);
        else snap.found.delete(id);
        snap.at = Math.max(Date.now(), snap.at + 1);
        await this.writeSnapshot(snap, false);
        return snap;
      });
    },
    toggleFavorite(id, wantFav) {
      return this.withLock(async () => {
        const snap = await this.readSnapshot(false);
        if (wantFav) snap.favorites.add(id);
        else snap.favorites.delete(id);
        snap.at = Math.max(Date.now(), snap.at + 1);
        await this.writeSnapshot(snap, false);
        return snap;
      });
    },
    saveNote(id, noteVal) {
      return this.withLock(async () => {
        const snap = await this.readSnapshot(false);
        const trimmed = String(noteVal || '').trim();
        if (trimmed) snap.notes[id] = trimmed.slice(0, 600);
        else delete snap.notes[id];
        snap.at = Math.max(Date.now(), snap.at + 1);
        await this.writeSnapshot(snap, false);
        return snap;
      });
    },
    saveSpoilerGate(flag) {
      return this.withLock(async () => {
        const snap = await this.readSnapshot(false);
        snap.spoilerGate = !!flag;
        snap.at = Math.max(Date.now(), snap.at + 1);
        await this.writeSnapshot(snap, true);
      });
    },
    importBackup(rawObj, replaceMode) {
      if (!rawObj || typeof rawObj !== 'object' || Array.isArray(rawObj)) {
        throw new Error('Backup must be a JSON object.');
      }
      const hasAnyField = 'found' in rawObj || 'favorites' in rawObj || 'notes' in rawObj || 'customPins' in rawObj;
      if (!hasAnyField) throw new Error('Backup must contain found, favorites, notes, or customPins.');
      if ('found' in rawObj && (!Array.isArray(rawObj.found) || !rawObj.found.every(x => typeof x === 'string'))) {
        throw new Error('Invalid "found" array in backup.');
      }
      if ('favorites' in rawObj && (!Array.isArray(rawObj.favorites) || !rawObj.favorites.every(x => typeof x === 'string'))) {
        throw new Error('Invalid "favorites" array in backup.');
      }
      if ('notes' in rawObj && (!rawObj.notes || typeof rawObj.notes !== 'object' || Array.isArray(rawObj.notes) || !Object.values(rawObj.notes).every(v => typeof v === 'string'))) {
        throw new Error('Invalid "notes" map in backup.');
      }
      return this.withLock(async () => {
        const snap = await this.readSnapshot(false);
        if (replaceMode) {
          snap.found = new Set(rawObj.found || []);
          snap.favorites = new Set(rawObj.favorites || []);
          snap.notes = {};
          Object.entries(rawObj.notes || {}).forEach(([k, v]) => { if (v.trim()) snap.notes[k] = v.trim(); });
          if (Array.isArray(rawObj.customPins)) customPins = rawObj.customPins;
        } else {
          (rawObj.found || []).forEach(id => snap.found.add(id));
          (rawObj.favorites || []).forEach(id => snap.favorites.add(id));
          Object.entries(rawObj.notes || {}).forEach(([k, v]) => { if (v.trim()) snap.notes[k] = v.trim(); });
          if (Array.isArray(rawObj.customPins)) {
            const seen = new Set(customPins.map(p => p.id));
            rawObj.customPins.forEach(p => { if (p && p.id && !seen.has(p.id)) customPins.push(p); });
          }
        }
        snap.at = Math.max(Date.now(), snap.at + 1);
        await this.writeSnapshot(snap, false);
        this.writeLS({customPins});
        return snap;
      });
    },
  };

  // URL hydration
  const params = new URLSearchParams(location.search);
  const explicitCats = params.has('cat');
  const explicitAll = params.get('all') === '1' || params.get('preset') === 'all';
  const rawPreset = (params.get('preset') || '').toLowerCase();
  const presetParam = hasPreset(rawPreset) ? rawPreset : '';
  const featureParam = (params.get('feature') || '').trim();
  const cats = new Set((params.get('cat') || '').split(',').filter(Boolean));
  const v = (params.get('v') || '').split(',').map(Number);
  const hasExplicitView = v.length === 3 && v.every(Number.isFinite);
  if (params.get('found') === 'hide') hideFound = true;
  if (params.get('group') === '1') groupPins = true;
  if (params.get('confirmed') === '1') confirmedOnly = true;
  if (params.get('saved') === '1') savedOnly = true;
  if (params.get('interiors') === '1') interiorsOnly = true;
  if (params.get('heat') === '1') heatOn = true;
  if (params.get('fam') === 'find' || params.get('fam') === 'places') famMode = params.get('fam');
  if (params.get('mode') === 'second-screen') secondScreen = true;
  const stopsParam = (params.get('stops') || '').split(',').map(s => s.trim()).filter(Boolean);
  const openLayersParam = params.get('layers') === '1';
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
  const isTrackable = f => (catBy?.get(f.c)?.fam || 'place') !== 'place';

  function isDefaultCats() {
    if (!data) return true;
    const def = data.filters.filter(f => f.on).map(f => f.id);
    return cats.size === def.length && def.every(id => cats.has(id));
  }

  function resetDefaultCats() {
    activePreset = '';
    cats.clear();
    subs.clear();
    famMode = 'all';
    confirmedOnly = false;
    mediaOnly = false;
    savedOnly = false;
    interiorsOnly = false;
    data.filters.forEach(f => { if (f.on) cats.add(f.id); });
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
    if (name === 'gangs') {
      cats.add('cash');
      ['gang-operation', 'gang-compound', 'kitty-litter-lab'].forEach(id => subs.add(id));
      activePreset = name;
      return true;
    }
    if (name === 'bankjewel') {
      cats.add('cash');
      ['bank', 'smash-n-grab'].forEach(id => subs.add(id));
      activePreset = name;
      return true;
    }
    if (ONLY_PRESET_MATCH[name]) {
      const pred = ONLY_PRESET_MATCH[name];
      for (let i = 0; i < markerFeatures.length; i++) {
        const m = markerFeatures[i];
        if (pred(m)) {
          const sup = supBy?.get(m.c);
          if (sup) cats.add(sup);
        }
      }
      if (!cats.size) data.filters.forEach(f => cats.add(f.id));
      activePreset = name;
      return true;
    }
    PRESETS[name].forEach(id => { if (catBy.has(id)) cats.add(supBy?.get(id) || id); });
    activePreset = name;
    return true;
  }

  function isDayActive() {
    if (legacyMode) return legacyDay;
    return Boolean(map && map.getLayoutProperty('base-day', 'visibility') !== 'none');
  }

  function currentFilterQuery() {
    const p = new URLSearchParams();
    if (subs.size) p.set('sub', [...subs].join(','));
    if (cats.size === data.filters.length && !subs.size && !ONLY_PRESET_MATCH[activePreset]) p.set('all', '1');
    else if (hasPreset(activePreset)) p.set('preset', activePreset);
    else if (!isDefaultCats()) p.set('cat', [...cats].join(','));
    if (famMode !== 'all') p.set('fam', famMode);
    if (confirmedOnly) p.set('confirmed', '1');
    if (interiorsOnly) p.set('interiors', '1');
    if (savedOnly) p.set('saved', '1');
    if (hideFound) p.set('found', 'hide');
    if (groupPins) p.set('group', '1');
    if (heatOn) p.set('heat', '1');
    return p;
  }

  // Safari throws SecurityError after 100 history.replaceState() calls in 10 s. An exception
  // inside a MapLibre zoomend/moveend listener leaves its render queue stuck, which froze the
  // map for good. So URL writes are coalesced (at most one every URL_SYNC_MS), skipped when
  // nothing changed, and can never throw into the caller.
  const URL_SYNC_MS = 450;
  let urlSyncTimer = 0, urlSyncLast = 0;
  function writeURL(next) {
    if (next === location.pathname + location.search + location.hash) return;
    try {
      history.replaceState(null, '', next);
    } catch {
      // Over the browser's history budget: keep the current URL, the next sync retries.
    }
  }
  function syncURL(immediate = false) {
    if (!ready) return;
    const wait = immediate ? 0 : Math.max(0, URL_SYNC_MS - (performance.now() - urlSyncLast));
    clearTimeout(urlSyncTimer);
    if (wait <= 0) { syncURLNow(); return; }
    urlSyncTimer = setTimeout(syncURLNow, wait);
  }
  function syncURLNow() {
    clearTimeout(urlSyncTimer);
    urlSyncTimer = 0;
    if (!ready) return;
    urlSyncLast = performance.now();
    const p = currentFilterQuery();
    if (map && !legacyMode) {
      const c = map.getCenter();
      const ordered = new URLSearchParams();
      ordered.set('v', [c.lng.toFixed(4), c.lat.toFixed(4), map.getZoom().toFixed(2)].join(','));
      p.forEach((val, key) => ordered.set(key, val));
      if (!isDayActive()) ordered.set('theme', 'night');
      else if (explicitDayParam) ordered.set('theme', 'day');
      if (spoilerGate) ordered.set('spoilers', 'hide');
      if (secondScreen) ordered.set('mode', 'second-screen');
      if (legacyMode) ordered.set('legacy', '1');
      if (activePlaceId) ordered.set('place', activePlaceId);
      const qs = ordered.toString();
      writeURL(BASE + (qs ? '/?' + qs : '/'));
      return;
    }
    if (!isDayActive()) p.set('theme', 'night');
    else if (explicitDayParam) p.set('theme', 'day');
    if (spoilerGate) p.set('spoilers', 'hide');
    if (secondScreen) p.set('mode', 'second-screen');
    if (legacyMode) p.set('legacy', '1');
    if (activePlaceId) p.set('place', activePlaceId);
    const qs = p.toString();
    writeURL(BASE + (qs ? '/?' + qs : '/'));
  }

  function isVisible(f) {
    if (savedOnly && !favorites.has(f.id)) return false;
    if (ONLY_PRESET_MATCH[activePreset] && !ONLY_PRESET_MATCH[activePreset](f)) return false;
    const sup = supBy?.get(f.c);
    if (!cats.has(sup)) return false;
    if (subs.size && !subs.has(f.c)) return false;
    if (famMode === 'find' && !isTrackable(f)) return false;
    if (famMode === 'places' && isTrackable(f)) return false;
    if (confirmedOnly && f.ev !== 'confirmed') return false;
    if (interiorsOnly && !f.int) return false;
    if (mediaOnly && !f.ph && !f.vid && !(Array.isArray(f.imgs) && f.imgs.length)) return false;
    return true;
  }

  function showToast(msg, undoFn = null) {
    clearTimeout(toastTimer);
    toastEl.hidden = false;
    toastEl.innerHTML = `<span>${esc(msg)}</span>${undoFn ? '<button type="button" id="toast-undo">Undo</button>' : ''}`;
    if (undoFn) {
      const btn = toastEl.querySelector('#toast-undo');
      if (btn) btn.onclick = () => { toastEl.hidden = true; undoFn(); };
    }
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, undoFn ? 3600 : 2200);
  }

  function recenterMap(animate = true) {
    if (!map || legacyMode || !data) return;
    const ib = data.islandBounds || [-115.2, -55.4, -36.0, 56.2];
    const mob = isCompact();
    const leftOpen = !mob && (filters.classList.contains('open') || !routePanel.hidden);
    const pad = mob
      ? {top: 50, bottom: 46, left: 10, right: 12}
      : {top: 22, bottom: 34, left: leftOpen ? 368 : 198, right: 34};
    map.fitBounds([[ib[0], ib[1]], [ib[2], ib[3]]], {
      padding: pad,
      maxZoom: 4.5,
      duration: animate && !reducedMotion.matches ? 320 : 0,
    });
  }

  function routeStopMap() {
    const m = new Map();
    if (Array.isArray(routePlan.ids)) {
      routePlan.ids.forEach((id, idx) => m.set(id, idx + 1));
    }
    return m;
  }

  function buildBaseFeatures() {
    const rMap = routeStopMap();
    const out = [];
    for (let i = 0; i < markerFeatures.length; i++) {
      const f = markerFeatures[i];
      if (f.unpinned) continue;
      if (!isVisible(f)) continue;
      const isF = found.has(f.id);
      if (hideFound && isF) continue;
      const rNum = rMap.get(f.id) || 0;
      const imgKey = rNum
        ? `p:${f.ic}:${f.hue}:${isF ? 1 : 0}:${rNum}`
        : `p:${f.ic}:${f.hue}:${isF ? 1 : 0}`;
      const sk = rNum ? -1000 + rNum : (f.id === activePlaceId ? -500 : (favorites.has(f.id) ? -100 : f.tier * 100));
      out.push({
        type: 'Feature',
        id: f.id,
        properties: {
          id: f.id,
          c: f.c,
          n: f.n,
          disp: displayName(f),
          x: f.x,
          y: f.y,
          color: f.color,
          img: imgKey,
          sk,
        },
        geometry: {type: 'Point', coordinates: toLL(f.x, f.y)},
      });
    }
    return out;
  }

  function renderSelectedRing() {
    if (!map || legacyMode) return;
    const src = map.getSource('selected-pin');
    if (!src) return;
    if (!activePlaceId) {
      src.setData({type: 'FeatureCollection', features: []});
      return;
    }
    const pin = markerFeatures.find(m => m.id === activePlaceId && !m.unpinned) || customPins.find(p => p.id === activePlaceId);
    if (!pin) {
      src.setData({type: 'FeatureCollection', features: []});
      return;
    }
    src.setData({
      type: 'FeatureCollection',
      features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: toLL(pin.x, pin.y)}}],
    });
  }

  function renderCustomPinsLayer() {
    if (!map || legacyMode) return;
    const src = map.getSource('custom-pins');
    if (!src) return;
    const feats = customPins.map(cp => {
      const img = `p:custom:${cp.hue || 'rose'}:${cp.found ? 1 : 0}`;
      ensurePinImage(map, img);
      return {
        type: 'Feature',
        id: cp.id,
        properties: {...cp, img},
        geometry: {type: 'Point', coordinates: toLL(cp.x, cp.y)},
      };
    });
    src.setData({type: 'FeatureCollection', features: feats});
  }

  function renderSavedRing() {
    if (!map || legacyMode) return;
    const src = map.getSource('saved-pins');
    if (!src) return;
    const feats = [];
    favorites.forEach(id => {
      const m = markerFeatures.find(x => x.id === id && !x.unpinned);
      if (m) feats.push({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: toLL(m.x, m.y)}});
    });
    src.setData({type: 'FeatureCollection', features: feats});
  }

  function renderHeatLayer(baseFeats) {
    if (!map || legacyMode) return;
    if (map.getLayer('markers-heat')) {
      map.setLayoutProperty('markers-heat', 'visibility', heatOn ? 'visible' : 'none');
    }
    const hb = $('#heat-btn');
    if (hb) hb.setAttribute('aria-pressed', String(heatOn));
    const src = map.getSource('heat-points');
    if (!src) return;
    if (!heatOn) {
      src.setData({type: 'FeatureCollection', features: []});
      return;
    }
    const pts = (baseFeats || buildBaseFeatures()).map(ft => ({
      type: 'Feature',
      properties: {},
      geometry: ft.geometry,
    }));
    src.setData({type: 'FeatureCollection', features: pts});
  }

  function toggleHeatmap(forceVal) {
    heatOn = typeof forceVal === 'boolean' ? forceVal : !heatOn;
    renderHeatLayer();
    renderChips();
    syncURL();
  }

  function renderRouteLine() {
    if (!map || legacyMode) return;
    const src = map.getSource('route-plan');
    if (!src) return;
    if (!routePlan.ids || routePlan.ids.length < 2) {
      src.setData({type: 'FeatureCollection', features: []});
      return;
    }
    const coords = [];
    routePlan.ids.forEach(id => {
      const m = markerFeatures.find(x => x.id === id && !x.unpinned);
      if (m) coords.push(toLL(m.x, m.y));
    });
    src.setData({
      type: 'FeatureCollection',
      features: coords.length >= 2
        ? [{type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: coords}}]
        : [],
    });
  }

  // Rust core (rust/leonida -> assets/leonida.wasm): ranked catalog search and pin fan-out.
  // It is optional: every caller keeps a JS path, so a blocked or failed download only costs
  // a little speed and never breaks the map.
  async function loadWasmCore() {
    if (typeof WebAssembly !== 'object' || typeof TextEncoder !== 'function') return null;
    try {
      const res = await fetch(BASE + '/assets/leonida.wasm' + ASSET_Q);
      if (!res.ok) return null;
      const {instance} = await WebAssembly.instantiate(await res.arrayBuffer(), {});
      const x = instance.exports;
      if (typeof x.lc_version !== 'function' || x.lc_version() !== 1) return null;
      const enc = new TextEncoder();
      const put = bytes => {
        const ptr = x.lc_alloc(bytes.length);
        new Uint8Array(x.memory.buffer, ptr, bytes.length).set(bytes);
        return ptr;
      };
      return {
        // lines[i] = lower-cased "name\tother text" for catalog record i
        loadSearch(lines) {
          const bytes = enc.encode(lines.join('\n'));
          const ptr = put(bytes);
          const count = x.search_load(ptr, bytes.length);
          x.lc_free(ptr, bytes.length);
          return count === lines.length;
        },
        search(term, limit) {
          const qb = enc.encode(term);
          const qp = put(qb);
          const op = x.lc_alloc(limit * 4);
          const n = x.search_query(qp, qb.length, limit, op);
          const out = Array.from(new Uint32Array(x.memory.buffer, op, n));
          x.lc_free(qp, qb.length);
          x.lc_free(op, limit * 4);
          return out;
        },
        layout(base, worldPx, cellPx, spread) {
          const n = base.length;
          if (!n) return {ll: new Float64Array(0), groupOf: new Uint32Array(0), centres: []};
          const maxGroups = Math.max(1, n >> 1);
          const inP = x.lc_alloc(n * 16), llP = x.lc_alloc(n * 16), gP = x.lc_alloc(n * 4), cP = x.lc_alloc(maxGroups * 24);
          const xy = new Float64Array(x.memory.buffer, inP, n * 2);
          for (let i = 0; i < n; i++) {
            const pr = base[i].properties;
            xy[i * 2] = pr.x / UNIT;
            xy[i * 2 + 1] = pr.y / UNIT;
          }
          const groups = x.pins_layout(inP, n, worldPx, cellPx, spread ? 1 : 0, llP, gP, cP);
          // Views are created after the call: growing wasm memory detaches older ones.
          const ll = new Float64Array(x.memory.buffer, llP, n * 2).slice();
          const groupOf = new Uint32Array(x.memory.buffer, gP, n).slice();
          const cv = new Float64Array(x.memory.buffer, cP, groups * 3);
          const centres = [];
          for (let g = 0; g < groups; g++) centres.push([cv[g * 3], cv[g * 3 + 1], cv[g * 3 + 2]]);
          x.lc_free(inP, n * 16); x.lc_free(llP, n * 16); x.lc_free(gP, n * 4); x.lc_free(cP, maxGroups * 24);
          return {ll, groupOf, centres};
        },
      };
    } catch {
      return null;
    }
  }

  // Everything about the pin layout that depends on zoom or global toggles. When this key is
  // unchanged, a zoom needs no marker work at all.
  function layoutKeyFor(z) {
    const allowOverlap = !groupPins && z >= OVERLAP_AT;
    const spiderOn = !groupPins && z >= SPIDER_AT;
    return [
      groupPins ? 'g1' : 'g0',
      allowOverlap ? 'o1' : 'o0',
      spiderOn ? 's:' + Math.round(z * 2) / 2 : 's0',
      spoilerGate ? 'sp1' : 'sp0',
    ].join('|');
  }

  // Fan-out positions for pins sharing a 24 px screen cell. Rust (leonida.wasm) when loaded,
  // otherwise the same algorithm in JS. Returns lng/lat per feature plus group centres.
  const SPIDER_CELL_PX = 24;
  function computePinLayout(base, z, spiderOn) {
    const n = base.length;
    const ws = 512 * Math.pow(2, z);
    if (wasmCore) {
      try { return wasmCore.layout(base, ws, SPIDER_CELL_PX, spiderOn); } catch { wasmCore = null; }
    }

    const ll = new Float64Array(n * 2);
    const groupOf = new Uint32Array(n);
    const centres = [];
    for (let i = 0; i < n; i++) {
      const pr = base[i].properties;
      const c = toLL(pr.x, pr.y);
      ll[i * 2] = c[0];
      ll[i * 2 + 1] = c[1];
    }
    if (!spiderOn) return {ll, groupOf, centres};
    const cells = new Map();
    for (let i = 0; i < n; i++) {
      const pr = base[i].properties;
      const px = (pr.x / UNIT) * ws;
      const py = (pr.y / UNIT) * ws;
      const k = Math.floor(px / SPIDER_CELL_PX) + ':' + Math.floor(py / SPIDER_CELL_PX);
      let list = cells.get(k);
      if (!list) { list = []; cells.set(k, list); }
      list.push({i, px, py});
    }
    cells.forEach(list => {
      const m = list.length;
      if (m < 2) return;
      let sx = 0, sy = 0;
      for (let j = 0; j < m; j++) { sx += list[j].px; sy += list[j].py; }
      const cx = sx / m, cy = sy / m;
      const cll = toLL((cx / ws) * UNIT, (cy / ws) * UNIT);
      centres.push([cll[0], cll[1], m]);
      const gid = centres.length;
      const inner = Math.min(8, m);
      const r1 = Math.max(20, (SPIDER_CELL_PX * inner) / (2 * Math.PI));
      for (let j = 0; j < m; j++) {
        let r = r1, ang = (2 * Math.PI * j) / inner - Math.PI / 2;
        if (j >= 8) {
          const ring2 = Math.max(1, m - 8);
          r = Math.max(r1 + SPIDER_CELL_PX, (SPIDER_CELL_PX * ring2) / (2 * Math.PI));
          ang = (2 * Math.PI * (j - 8)) / ring2 - Math.PI / 2 + 0.25;
        }
        const nx = Math.max(0.0001, Math.min(0.9999, (cx + r * Math.cos(ang)) / ws));
        const ny = Math.max(0.0001, Math.min(0.9999, (cy + r * Math.sin(ang)) / ws));
        const out = toLL(nx * UNIT, ny * UNIT);
        ll[list[j].i * 2] = out[0];
        ll[list[j].i * 2 + 1] = out[1];
        groupOf[list[j].i] = gid;
      }
    });
    return {ll, groupOf, centres};
  }

  // Pin positions currently held by the 'markers' source, by feature id. Lets a zoom-only
  // relayout send just the pins that moved instead of re-uploading the whole catalog.
  let shownPins = new Map();
  let shownPinsSig = '';

  // Grid-bucket ring displacement + spiderfy spokes above SPIDER_AT (zoom 7.2) + tiered overlap rules
  function layoutMarkers(force = false) {
    if (!ready) return;
    if (legacyMode) { updateProgressUI(); renderChips(); syncDockActive(); renderLegacyPins(); return; }
    if (!map) return;

    const z = map.getZoom();
    const allowOverlap = !groupPins && z >= OVERLAP_AT;
    const spiderOn = !groupPins && z >= SPIDER_AT;
    const bucketKey = layoutKeyFor(z);

    // Sync Group Pins vs "Nothing Hides" layer visibility cleanly (zero double-rendering!)
    if (map.getLayer('clusters')) map.setLayoutProperty('clusters', 'visibility', groupPins ? 'visible' : 'none');
    if (map.getLayer('cluster-num')) map.setLayoutProperty('cluster-num', 'visibility', groupPins ? 'visible' : 'none');
    if (map.getLayer('dots')) map.setLayoutProperty('dots', 'visibility', groupPins ? 'none' : 'visible');
    if (map.getLayer('pins')) {
      map.setLayerZoomRange('pins', groupPins ? 6.6 : 0, 24);
      map.setLayoutProperty('pins', 'icon-allow-overlap', groupPins ? true : allowOverlap);
    }

    if (!force && bucketKey === lastLayoutKey) return;
    lastLayoutKey = bucketKey;
    spiderRunCount++;

    if (force) {
      updateProgressUI();
      renderChips();
      syncDockActive();
    }

    const base = buildBaseFeatures();
    const {ll, groupOf, centres} = computePinLayout(base, z, spiderOn);

    const spiderLines = [];
    const moved = [];
    const nextShown = new Map();
    for (let i = 0; i < base.length; i++) {
      const ft = base[i];
      const lng = ll[i * 2], lat = ll[i * 2 + 1];
      ft.geometry.coordinates = [lng, lat];
      const prev = shownPins.get(ft.id);
      if (!prev || prev[0] !== lng || prev[1] !== lat) moved.push(ft);
      nextShown.set(ft.id, ft.geometry.coordinates);
      if (groupOf[i]) {
        const c = centres[groupOf[i] - 1];
        spiderLines.push({type: 'Feature', properties: {id: ft.id}, geometry: {type: 'LineString', coordinates: [[c[0], c[1]], [lng, lat]]}});
      }
    }
    const spiderCenters = centres.map(c => ({type: 'Feature', properties: {count: c[2]}, geometry: {type: 'Point', coordinates: [c[0], c[1]]}}));

    lastDisplaced = centres.length;
    lastSpokes = spiderLines.length;

    // A zoom-only relayout keeps the same pins with the same properties; only fanned-out pins
    // move. Send those as a diff. Anything else (filters, found state, route) replaces the data.
    const markersSrc = map.getSource('markers');
    const sig = (force ? ++layoutDataVersion : layoutDataVersion) + '|' + base.length;
    const sameSet = !force && sig === shownPinsSig && nextShown.size === shownPins.size;
    let diffed = false;
    if (sameSet && markersSrc && typeof markersSrc.updateData === 'function') {
      if (!moved.length) {
        diffed = true;
      } else {
        try {
          markersSrc.updateData({update: moved.map(ft => ({id: ft.id, newGeometry: ft.geometry}))});
          diffed = true;
        } catch { diffed = false; }
      }
    }
    if (!diffed) {
      // Preload the pin badge sprites this data needs so MapLibre paints them in one frame
      for (let i = 0; i < base.length; i++) ensurePinImage(map, base[i].properties.img);
      const fc = {type: 'FeatureCollection', features: base};
      markersSrc?.setData(fc);
      if (groupPins) map.getSource('markers-clusters')?.setData(fc);
      renderHeatLayer(base);
    }
    shownPins = nextShown;
    shownPinsSig = sig;

    map.getSource('spider-lines')?.setData({type: 'FeatureCollection', features: spiderLines});
    map.getSource('spider-centers')?.setData({type: 'FeatureCollection', features: spiderCenters});
    if (!diffed) {
      renderRouteLine();
      renderCustomPinsLayer();
    }
    renderSavedRing();
    renderSelectedRing();
    if (force) {
      applyFeatureStates();
      updateSecondScreenBar();
    }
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

  function updateProgressUI() {
    if (!data) return;
    let visTotal = 0, trackTotal = 0, trackFound = 0;
    for (let i = 0; i < markerFeatures.length; i++) {
      const m = markerFeatures[i];
      if (m.unpinned || !isVisible(m)) continue;
      const isF = found.has(m.id);
      if (!(hideFound && isF)) visTotal++;
      if (isTrackable(m)) {
        trackTotal++;
        if (isF) trackFound++;
      }
    }
    const circ = 56.55;
    if (trackTotal > 0) {
      const frac = Math.min(1, trackFound / trackTotal);
      if (progRing) progRing.setAttribute('stroke-dashoffset', (circ * (1 - frac)).toFixed(2));
      if (progText) progText.innerHTML = `${trackFound.toLocaleString()} / ${trackTotal.toLocaleString()} <span class="mut">found</span>`;
    } else {
      if (progRing) progRing.setAttribute('stroke-dashoffset', String(circ));
      if (progText) progText.innerHTML = `${visTotal.toLocaleString()} <span class="mut">places</span>`;
    }

    const statEl = filters.querySelector('.stat');
    if (statEl) {
      const pinnedTotal = markerFeatures.filter(m => !m.unpinned).length;
      statEl.textContent = `${visTotal.toLocaleString()} of ${pinnedTotal.toLocaleString()} pins · ${found.size.toLocaleString()} found${favorites.size ? ` · ${favorites.size} saved` : ''}`;
    }
    if (filters.classList.contains('open')) updateInViewPanel();
  }

  function renderDockAndMobileStrip() {
    if (!dock || !mobStrip || !data) return;
    dock.innerHTML = `
      <button type="button" id="dock-layers" class="dock-btn dock-top" aria-controls="filters" aria-expanded="${filters.classList.contains('open')}">
        <span class="dock-ic"><svg viewBox="0 0 256 256" width="17" height="17" fill="currentColor"><path d="${ICONS.layers}"/></svg></span>
        <span class="dock-lbl">Map layers</span>
        <span class="dock-kbd">L</span>
      </button>
      <div class="dock-sep"></div>
      ${DOCK_ITEMS.map(item => `
        <button type="button" class="dock-btn" data-dock="${item.id}" aria-pressed="false">
          <span class="dock-ic"><svg viewBox="0 0 256 256" width="17" height="17" fill="currentColor"><path d="${ICONS[item.ic] || ICONS.all}"/></svg></span>
          <span class="dock-lbl">${esc(item.label)}</span>
        </button>`).join('')}
      <div class="dock-sep"></div>
      <button type="button" id="dock-route" class="dock-btn dock-bot" aria-controls="route-panel" aria-expanded="${!routePanel.hidden}">
        <span class="dock-ic"><svg viewBox="0 0 256 256" width="17" height="17" fill="currentColor"><path d="${ICONS.route}"/></svg></span>
        <span class="dock-lbl">Plan route</span>
        <span class="dock-kbd">R</span>
      </button>`;

    dock.querySelector('#dock-layers').onclick = () => toggleFiltersDrawer();
    dock.querySelector('#dock-route').onclick = () => toggleRouteDrawer();
    dock.querySelectorAll('button[data-dock]').forEach(btn => {
      btn.onclick = e => handleDockClick(btn.dataset.dock, e.shiftKey);
    });

    mobStrip.innerHTML = `
      <button type="button" data-mob="layers">Layers</button>
      <button type="button" data-mob="route">Plan route</button>
      <button type="button" data-mob-dock="all">All</button>
      <button type="button" data-mob="tofind">To find</button>
      <button type="button" data-mob-dock="collectibles">Collectibles</button>
      <button type="button" data-mob-dock="cars">Free cars</button>
      <button type="button" data-mob-dock="weapons">Weapons</button>
      <button type="button" data-mob-dock="cash">Cash</button>
      <button type="button" data-mob-dock="secrets">Secrets</button>
      <button type="button" data-mob="camps">Camps</button>`;

    mobStrip.querySelector('[data-mob="layers"]').onclick = () => toggleFiltersDrawer();
    mobStrip.querySelector('[data-mob="route"]').onclick = () => toggleRouteDrawer();
    mobStrip.querySelector('[data-mob="tofind"]').onclick = () => {
      famMode = famMode === 'find' ? 'all' : 'find';
      drawFilters(); layoutMarkers(true); syncURL();
    };
    mobStrip.querySelector('[data-mob="camps"]').onclick = () => {
      if (activePreset === 'camps') resetDefaultCats();
      else applyPreset('camps');
      drawFilters(); layoutMarkers(true); syncURL();
    };
    mobStrip.querySelectorAll('[data-mob-dock]').forEach(btn => {
      btn.onclick = () => handleDockClick(btn.dataset.mobDock, false);
    });
    syncDockActive();
  }

  function handleDockClick(dockId, shiftKey) {
    if (!data) return;
    if (dockId === 'all') {
      resetDefaultCats();
      drawFilters(); layoutMarkers(true); syncURL();
      return;
    }
    const item = DOCK_ITEMS.find(d => d.id === dockId);
    if (!item || !item.sups) return;
    activePreset = '';
    subs.clear();
    const validSups = item.sups.filter(s => data.filters.some(f => f.id === s));
    const exactMatch = cats.size === validSups.length && validSups.every(s => cats.has(s));
    if (shiftKey) {
      const anyOn = validSups.some(s => cats.has(s));
      validSups.forEach(s => { if (anyOn) cats.delete(s); else cats.add(s); });
    } else if (exactMatch) {
      resetDefaultCats();
    } else {
      cats.clear();
      validSups.forEach(s => cats.add(s));
    }
    drawFilters(); layoutMarkers(true); syncURL();
  }

  function syncDockActive() {
    if (!data || !dock) return;
    const isDef = isDefaultCats() && !subs.size && !activePreset && famMode === 'all' && !savedOnly;
    dock.querySelectorAll('button[data-dock]').forEach(btn => {
      const id = btn.dataset.dock;
      if (id === 'all') {
        btn.setAttribute('aria-pressed', String(isDef));
        return;
      }
      const item = DOCK_ITEMS.find(d => d.id === id);
      const validSups = (item?.sups || []).filter(s => data.filters.some(f => f.id === s));
      const active = !subs.size && !savedOnly && validSups.length > 0 && cats.size === validSups.length && validSups.every(s => cats.has(s));
      btn.setAttribute('aria-pressed', String(active));
    });
    const dl = dock.querySelector('#dock-layers');
    if (dl) dl.setAttribute('aria-expanded', String(filters.classList.contains('open')));
    const dr = dock.querySelector('#dock-route');
    if (dr) dr.setAttribute('aria-expanded', String(!routePanel.hidden));

    if (mobStrip) {
      const mAll = mobStrip.querySelector('[data-mob-dock="all"]');
      if (mAll) mAll.setAttribute('aria-pressed', String(isDef));
      const mFind = mobStrip.querySelector('[data-mob="tofind"]');
      if (mFind) mFind.setAttribute('aria-pressed', String(famMode === 'find'));
      const mCamps = mobStrip.querySelector('[data-mob="camps"]');
      if (mCamps) mCamps.setAttribute('aria-pressed', String(activePreset === 'camps'));
      mobStrip.querySelectorAll('[data-mob-dock]').forEach(btn => {
        const id = btn.dataset.mobDock;
        if (id === 'all') return;
        const item = DOCK_ITEMS.find(d => d.id === id);
        const validSups = (item?.sups || []).filter(s => data.filters.some(f => f.id === s));
        const active = !subs.size && !savedOnly && validSups.length > 0 && cats.size === validSups.length && validSups.every(s => cats.has(s));
        btn.setAttribute('aria-pressed', String(active));
      });
    }
  }

  function syncLeftDrawerState() {
    document.body.classList.toggle('left-drawer-open', filters.classList.contains('open') || !routePanel.hidden);
  }

  function renderChips() {
    if (!chipsEl || !data) return;
    const chips = [];
    if (dropPinMode) chips.push({k: 'drop', lbl: 'Tap map to drop custom pin'});
    if (tapMark) chips.push({k: 'tap', lbl: 'Tap mode: mark found'});
    if (heatOn) chips.push({k: 'heat', lbl: '🔥 Density heatmap'});
    if (savedOnly) chips.push({k: 'saved', lbl: `Saved spots (${favorites.size})`});
    if (famMode === 'find') chips.push({k: 'fam', lbl: 'To find only'});
    else if (famMode === 'places') chips.push({k: 'fam', lbl: 'Places only'});
    if (confirmedOnly) chips.push({k: 'conf', lbl: 'Confirmed only'});
    if (interiorsOnly) chips.push({k: 'int', lbl: 'Enterable interiors'});
    if (mediaOnly) chips.push({k: 'media', lbl: 'With photo/video'});
    if (subs.size) {
      const names = [...subs].slice(0, 2).map(id => catBy.get(id)?.name || id);
      const extra = subs.size > 2 ? ` +${subs.size - 2}` : '';
      chips.push({k: 'subs', lbl: `Showing: ${names.join(', ')}${extra}`});
    } else if (hasPreset(activePreset)) {
      const pNames = {
        secrets: 'Secrets',
        camps: 'Enemy camps',
        robberies: 'Robberies & safes',
        vehicles: 'Cars',
        weapons: 'Weapons',
        gangs: 'Only gang hideouts',
        bankjewel: 'Only banks & jewelry',
        'secret-missions': 'Only secret missions',
        puzzles: 'Only puzzles',
        'rare-cars': 'Only rare cars',
        'unique-weapons': 'Only unique weapons',
      };
      chips.push({k: 'preset', lbl: `Preset: ${pNames[activePreset] || activePreset}`});
    } else if (!isDefaultCats()) {
      if (cats.size === 0) chips.push({k: 'cats', lbl: 'No layers shown'});
      else if (cats.size <= 3) {
        const lbls = [...cats].map(id => data.filters.find(f => f.id === id)?.label || id);
        chips.push({k: 'cats', lbl: `Showing: ${lbls.join(', ')}`});
      }
    }

    if (!chips.length || filters.classList.contains('open') || !routePanel.hidden) {
      chipsEl.hidden = true;
      chipsEl.innerHTML = '';
      return;
    }
    chipsEl.hidden = false;
    chipsEl.innerHTML = chips.map(ch =>
      `<button type="button" class="chip-pill" data-chip="${ch.k}">${esc(ch.lbl)}<span class="chip-x" aria-hidden="true">✕</span></button>`
    ).join('');
    chipsEl.querySelectorAll('button[data-chip]').forEach(b => {
      b.onclick = () => {
        const k = b.dataset.chip;
        if (k === 'drop') dropPinMode = false;
        else if (k === 'tap') { tapMark = false; $('#tap-fab')?.setAttribute('aria-pressed', 'false'); renderOptMenu(); }
        else if (k === 'heat') { toggleHeatmap(false); return; }
        else if (k === 'saved') savedOnly = false;
        else if (k === 'fam') famMode = 'all';
        else if (k === 'conf') confirmedOnly = false;
        else if (k === 'int') interiorsOnly = false;
        else if (k === 'media') mediaOnly = false;
        else if (k === 'subs') subs.clear();
        else if (k === 'preset' || k === 'cats') resetDefaultCats();
        drawFilters(); layoutMarkers(true); syncURL();
      };
    });
  }

  function toggleFiltersDrawer(forceOpen) {
    const open = typeof forceOpen === 'boolean' ? forceOpen : !filters.classList.contains('open');
    if (open) routePanel.hidden = true;
    filters.classList.toggle('open', open);
    if (ftoggle) ftoggle.setAttribute('aria-expanded', String(open));
    syncLeftDrawerState();
    syncDockActive();
    renderChips();
  }

  function closeCard() {
    card.hidden = true;
    document.body.classList.remove('card-open');
    activePlaceId = '';
    renderSelectedRing();
    updateSecondScreenBar();
    syncURL();
  }

  function formatDistCompass(fromPin, toPin) {
    const dx = toPin.x - fromPin.x, dy = toPin.y - fromPin.y;
    // 65,536 grid ~ 16.5 km Leonida span (~0.252 m per grid unit)
    const meters = Math.max(10, Math.round(Math.hypot(dx, dy) * 0.252 / 10) * 10);
    const dirs = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
    const ang = ((Math.atan2(dy, dx) * 180 / Math.PI) + 360) % 360;
    const dir = dirs[Math.round(ang / 45) % 8];
    const distStr = meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${meters}m`;
    return `${distStr} ${dir}`;
  }

  function closestNeighbor(f) {
    let best = null, bestD2 = Infinity;
    let bestAny = null, bestAnyD2 = Infinity;
    for (let i = 0; i < markerFeatures.length; i++) {
      const m = markerFeatures[i];
      if (m.unpinned || m.id === f.id || m.c !== f.c || isMasked(m)) continue;
      const dx = m.x - f.x, dy = m.y - f.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestAnyD2) { bestAnyD2 = d2; bestAny = m; }
      if (!found.has(m.id) && d2 < bestD2) { bestD2 = d2; best = m; }
    }
    return best || bestAny;
  }

  function stepInSet(f, delta) {
    const siblings = markerFeatures
      .filter(m => !m.unpinned && m.c === f.c && !isMasked(m))
      .sort((a, b) => (a.y - b.y) || (a.x - b.x) || a.id.localeCompare(b.id));
    if (siblings.length < 2) return;
    const curIdx = siblings.findIndex(m => m.id === f.id);
    // Prefer unfound when stepping forward if any unfound remain
    const unfoundSibs = siblings.filter(m => !found.has(m.id) && m.id !== f.id);
    if (delta > 0 && unfoundSibs.length) {
      const after = siblings.slice(curIdx + 1).concat(siblings.slice(0, curIdx)).find(m => !found.has(m.id));
      if (after) { focusById(after.id, true); return; }
    }
    const nextIdx = (curIdx + delta + siblings.length) % siblings.length;
    focusById(siblings[nextIdx].id, true);
  }

  function openLightbox(items, startIdx = 0) {
    if (!items || !items.length) return;
    lbItems = items;
    lbIdx = Math.max(0, Math.min(items.length - 1, startIdx));
    const paint = () => {
      const cur = lbItems[lbIdx];
      lbImg.src = cur.src;
      lbImg.alt = cur.alt || '';
      lbCap.textContent = cur.cap || cur.alt || '';
      $('#lb-prev').hidden = lbItems.length < 2;
      $('#lb-next').hidden = lbItems.length < 2;
    };
    paint();
    lightbox.hidden = false;
    $('#lb-prev').onclick = () => { lbIdx = (lbIdx - 1 + lbItems.length) % lbItems.length; paint(); };
    $('#lb-next').onclick = () => { lbIdx = (lbIdx + 1) % lbItems.length; paint(); };
    $('#lb-close').onclick = () => { lightbox.hidden = true; };
    lightbox.onclick = e => { if (e.target === lightbox) lightbox.hidden = true; };
  }

  function openCard(f) {
    if (!f) return;
    activePlaceId = f.id;
    document.body.classList.add('card-open');
    renderSelectedRing();
    updateSecondScreenBar();

    const cat = catBy.get(f.c);
    const masked = isMasked(f);
    const isF = found.has(f.id);
    const isFav = favorites.has(f.id);
    const inRoute = routePlan.ids.includes(f.id);

    if (masked) {
      card.hidden = false;
      card.classList.remove('has-hero');
      card.innerHTML = `
        <div class="card-topbar">
          <button class="card-tool close" type="button" aria-label="Close">✕</button>
        </div>
        <div class="card-body">
          <div class="card-type-row"><span class="meta">SPOILER GATE ACTIVE · ${esc(cat?.group || 'Leonida')} · ${esc(f.a || 'Leonida')}</span></div>
          <h2>Spoiler location (Ch 5 / Post-story)</h2>
          <p>Spoiler protection is active in your map preferences. Reveal just this location or switch Spoilers on in the top bar.</p>
          <div class="row">
            <button type="button" id="reveal-sp">Reveal this spoiler</button>
            <button type="button" id="mark" aria-pressed="${isF}">${isF ? '✓ Found (unmark)' : 'Mark found'}</button>
          </div>
        </div>`;
      card.querySelector('.close').onclick = closeCard;
      card.querySelector('#reveal-sp').onclick = () => {
        revealed.add(f.id);
        layoutMarkers(true);
        openCard(f);
      };
      card.querySelector('#mark').onclick = async () => {
        const snap = await store.toggleFound(f.id, !found.has(f.id));
        found = snap.found;
        layoutMarkers(true);
        openCard(f);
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

    const multiHero = allLocalImgs.length > 1;
    const heroHtml = allLocalImgs.length
      ? `<div class="card-hero">
          ${multiHero ? `<span class="hero-count" id="hero-cnt">1 / ${allLocalImgs.length}</span><button type="button" class="hero-nav hero-prev" id="hero-prev" aria-label="Previous photo">‹</button><button type="button" class="hero-nav hero-next" id="hero-next" aria-label="Next photo">›</button>` : ''}
          <div class="gallery" id="card-gal">${allLocalImgs.map((im, idx) =>
            `<figure class="card-fig"><img data-lb-idx="${idx}" src="${esc(im.src)}" alt="${esc(im.alt || f.n)}" loading="eager">${im.cap ? `<figcaption>${esc(im.cap)}</figcaption>` : ''}</figure>`
          ).join('')}</div>
        </div>`
      : '';

    const extraSrcHtml = Array.isArray(f.xsrc)
      ? f.xsrc.map(([lbl, u]) => {
          const hu = safeHref(u);
          return hu ? `<a href="${esc(hu)}" target="_blank" rel="noopener noreferrer">${esc(lbl)} ↗</a>` : '';
        }).join('')
      : '';

    const linksHtml = [
      f.pg ? `<a href="${esc(f.pg)}">Open guide section →</a>` : '',
      vidHref ? `<a href="${esc(vidHref)}" target="_blank" rel="noopener noreferrer">${esc(f.vl || 'Watch video')} ↗</a>` : '',
      srcHref ? `<a href="${esc(srcHref)}" target="_blank" rel="noopener noreferrer">Open source ↗</a>` : '',
      extraSrcHtml,
      extShotLink,
    ].filter(Boolean).join('');

    const evChip = f.unpinned
      ? '<span class="ev-badge ev-likely">Guide overview</span>'
      : f.ev === 'flagged'
        ? `<span class="ev-badge ev-flagged" title="${esc((f.vf || []).join(', '))}">Unverified · Flagged</span>`
        : f.ev === 'confirmed'
          ? '<span class="ev-badge ev-confirmed">Confirmed</span>'
          : '<span class="ev-badge ev-likely">Community</span>';
    const intChip = f.int ? '<span class="ev-badge ev-interior">🚪 Interior</span>' : '';

    const metaLine = f.unpinned
      ? `GUIDE OVERVIEW · ${esc(f.a || 'Leonida')} · NO SINGLE PIN COORDINATE`
      : `${esc(cat?.name || f.c)} · ${esc(f.a || 'Leonida')}${f.ch ? ` · Ch. ${f.ch}` : ''}`;

    // Set progress & closest neighbor
    const siblings = f.unpinned ? [] : markerFeatures.filter(m => !m.unpinned && m.c === f.c && !isMasked(m));
    const sibFound = siblings.reduce((acc, m) => acc + (found.has(m.id) ? 1 : 0), 0);
    const stepperHtml = siblings.length > 1
      ? `<div class="set-stepper">
          <button type="button" id="step-prev" title="Previous in set ([)">‹ Prev</button>
          <span>${sibFound.toLocaleString()} / ${siblings.length.toLocaleString()} ${esc((cat?.name || 'in set').toLowerCase())} found</span>
          <button type="button" id="step-next" title="Next unfound in set (])">Next ›</button>
        </div>`
      : '';

    const near = f.unpinned ? null : closestNeighbor(f);
    const nearDist = near ? formatDistCompass(f, near) : '';
    const nearHtml = near
      ? `<button type="button" class="near-strip" id="jump-near">
          <div><small>${found.has(near.id) ? 'Closest of this kind' : 'Closest unfound of this kind'} · ${nearDist}</small><b>${esc(near.n)}${near.a ? ` · ${esc(near.a)}` : ''}</b></div>
          <span aria-hidden="true">›</span>
        </button>`
      : '';

    const parentCamp = f.camp ? campsList.find(c => c.id === f.camp) : null;
    const codeVal = f.cd || parentCamp?.cd || '';
    const codeNote = f.cdn || parentCamp?.cdn || '';
    const codeHtml = codeVal
      ? `<div class="code-banner">
          <div class="code-banner-main">
            <small>🔐 Fixed Safe / Keypad Code</small>
            <b>${esc(codeVal)}</b>
            ${codeNote ? `<span class="code-banner-note">${esc(codeNote)}</span>` : ''}
          </div>
          <button type="button" class="code-copy-btn" data-copy-code="${esc(codeVal)}">Copy</button>
        </div>`
      : '';

    const campJumpHtml = parentCamp
      ? `<button type="button" class="near-strip" id="jump-camp">
          <div><small>Part of enemy camp outline</small><b>${esc(parentCamp.n)} (${parentCamp.members} pins)</b></div>
          <span aria-hidden="true">›</span>
        </button>`
      : '';

    const curNote = notes[f.id] || '';
    card.hidden = false;
    card.classList.toggle('has-hero', allLocalImgs.length > 0);
    card.innerHTML = `
      <div class="card-topbar">
        ${f.unpinned ? '' : `<button type="button" class="card-tool" id="fav-btn" aria-pressed="${isFav}" title="Save / bookmark this spot">${isFav ? '★ Saved' : '☆ Save'}</button>`}
        ${f.unpinned ? '' : `<button type="button" class="card-tool" id="add-route-btn" aria-pressed="${inRoute}" title="Add or remove from active route">${inRoute ? '✓ In route' : '+ Route'}</button>`}
        <button type="button" class="card-tool" id="copy-pin" title="Copy direct link to this spot">Share</button>
        <button class="card-tool close" type="button" aria-label="Close">✕</button>
      </div>
      ${heroHtml}
      <div class="card-body">
        <div class="card-type-row">
          ${pinSvgHtml(f.ic, f.hue, isF)}
          <span class="meta">${metaLine}</span>
          ${evChip}${intChip}
        </div>
        <h2>${esc(f.n)}</h2>
        ${codeHtml}
        <p>${esc(f.d || (cat?.name || f.c || '').replace(/-/g, ' '))}</p>
        ${f.tip ? `<div class="card-tip"><strong>Field Guide Tactic</strong>${esc(f.tip)}</div>` : ''}
        ${f.pr ? `<div class="card-fact"><b>Placement:</b> ${esc(f.pr)}</div>` : ''}
        ${f.rw ? `<div class="card-fact"><b>Based on:</b> ${esc(f.rw)}</div>` : ''}
        ${f.unpinned ? (f.pg ? `<div class="card-primary"><a class="guide-cta" style="flex:1" href="${esc(f.pg)}">📖 Open in Field Guide</a></div>` : '') : `<div class="card-primary">
          <button type="button" id="mark" aria-pressed="${isF}">
            <span>${isF ? '✓ Found (unmark)' : 'Mark found'}</span>
            <span class="kbd-tag">F</span>
          </button>
          ${f.pg ? `<a class="guide-cta" href="${esc(f.pg)}" title="Open matching Field Guide chapter/section">📖 Guide</a>` : ''}
        </div>`}
        ${stepperHtml}
        ${nearHtml}
        ${campJumpHtml}
        ${linksHtml ? `<div class="links">${linksHtml}</div>` : ''}
        ${f.unpinned ? '' : `<div class="note-box">
          <textarea id="pin-note" placeholder="Add a personal note for this spot (synced across guide)…" aria-label="Personal note">${esc(curNote)}</textarea>
        </div>`}
      </div>`;

    card.querySelector('.close').onclick = closeCard;
    card.querySelectorAll('img[data-lb-idx]').forEach(img => {
      img.onclick = () => openLightbox(allLocalImgs, Number(img.dataset.lbIdx) || 0);
    });
    if (multiHero) {
      const gal = card.querySelector('#card-gal');
      const cnt = card.querySelector('#hero-cnt');
      let hIdx = 0;
      const goHero = next => {
        hIdx = (next + allLocalImgs.length) % allLocalImgs.length;
        if (gal) gal.scrollTo({left: hIdx * gal.clientWidth, behavior: reducedMotion.matches ? 'auto' : 'smooth'});
        if (cnt) cnt.textContent = `${hIdx + 1} / ${allLocalImgs.length}`;
      };
      card.querySelector('#hero-prev').onclick = () => goHero(hIdx - 1);
      card.querySelector('#hero-next').onclick = () => goHero(hIdx + 1);
      gal?.addEventListener('scroll', () => {
        if (!gal.clientWidth) return;
        const cur = Math.round(gal.scrollLeft / gal.clientWidth);
        if (cur !== hIdx && cur >= 0 && cur < allLocalImgs.length) {
          hIdx = cur;
          if (cnt) cnt.textContent = `${hIdx + 1} / ${allLocalImgs.length}`;
        }
      }, {passive: true});
    }

    const markBtn = card.querySelector('#mark');
    if (markBtn) {
      markBtn.onclick = async () => {
        const want = !found.has(f.id);
        const snap = await store.toggleFound(f.id, want);
        found = snap.found;
        layoutMarkers(true);
        openCard(f);
      };
    }

    const favBtn = card.querySelector('#fav-btn');
    if (favBtn) {
      favBtn.onclick = async () => {
        const want = !favorites.has(f.id);
        const snap = await store.toggleFavorite(f.id, want);
        favorites = snap.favorites;
        layoutMarkers(true);
        openCard(f);
      };
    }

    const routeBtn = card.querySelector('#add-route-btn');
    if (routeBtn) {
      routeBtn.onclick = () => {
        const idx = routePlan.ids.indexOf(f.id);
        if (idx >= 0) routePlan.ids.splice(idx, 1);
        else routePlan.ids.push(f.id);
        if (!routePlan.title) routePlan.title = 'Custom route';
        routePlan.idx = Math.min(routePlan.idx, Math.max(0, routePlan.ids.length - 1));
        store.writeLS({gtRoute: routePlan});
        renderRouteHud();
        if (!routePanel.hidden) drawRoutePanel();
        layoutMarkers(true);
        openCard(f);
      };
    }

    card.querySelector('#copy-pin').onclick = async e => {
      const u = new URL(location.origin + BASE + '/');
      u.searchParams.set('place', f.id);
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        try { await navigator.share({title: f.n, url: u.href}); return; } catch {}
      }
      try {
        await navigator.clipboard.writeText(u.href);
        e.currentTarget.textContent = 'Copied!';
        setTimeout(() => { if (card.contains(e.currentTarget)) e.currentTarget.textContent = 'Share'; }, 1200);
      } catch {}
    };

    const prevB = card.querySelector('#step-prev');
    if (prevB) prevB.onclick = () => stepInSet(f, -1);
    const nextB = card.querySelector('#step-next');
    if (nextB) nextB.onclick = () => stepInSet(f, 1);
    const nearB = card.querySelector('#jump-near');
    if (nearB && near) nearB.onclick = () => focusById(near.id, true);
    const campB = card.querySelector('#jump-camp');
    if (campB && parentCamp) campB.onclick = () => focusById(parentCamp.id, true);
    card.querySelectorAll('button[data-copy-code]').forEach(btn => {
      btn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(btn.dataset.copyCode);
          btn.textContent = 'Copied!';
          setTimeout(() => { if (card.contains(btn)) btn.textContent = 'Copy'; }, 1200);
        } catch {}
      };
    });

    const noteEl = card.querySelector('#pin-note');
    if (noteEl) {
      let noteT = 0;
      const flushNote = async () => {
        clearTimeout(noteT);
        const snap = await store.saveNote(f.id, noteEl.value);
        notes = snap.notes;
      };
      noteEl.oninput = () => { clearTimeout(noteT); noteT = setTimeout(flushNote, 420); };
      noteEl.onblur = flushNote;
    }

    syncURL();
  }

  function openCampCard(props) {
    activePlaceId = props.id || '';
    document.body.classList.add('card-open');
    renderSelectedRing();
    const srcHref = safeHref(props.s);
    const memberIds = String(props.mids || '').split(',').filter(Boolean);
    const memberPins = memberIds.map(id => markerFeatures.find(m => m.id === id)).filter(Boolean);
    const membersHtml = memberPins.length
      ? `<div class="camp-members">${memberPins.map(mp =>
          `<button type="button" data-camp-pin="${esc(mp.id)}">${found.has(mp.id) ? '✓ ' : ''}${esc(mp.n)}</button>`
        ).join('')}</div>`
      : '';
    const codeHtml = props.cd
      ? `<div class="code-banner">
          <div class="code-banner-main">
            <small>🔐 Fixed Camp Safe / Door Code</small>
            <b>${esc(props.cd)}</b>
            ${props.cdn ? `<span class="code-banner-note">${esc(props.cdn)}</span>` : ''}
          </div>
          <button type="button" class="code-copy-btn" data-copy-code="${esc(props.cd)}">Copy</button>
        </div>`
      : '';

    card.hidden = false;
    card.classList.remove('has-hero');
    card.innerHTML = `
      <div class="card-topbar">
        <button class="card-tool close" type="button" aria-label="Close">✕</button>
      </div>
      <div class="card-body">
        <div class="card-type-row">
          ${pinSvgHtml('skull', 'amber', false)}
          <span class="meta">ENEMY CAMP · ${esc(memberPins.length || props.members || 0)} MEMBER PINS</span>
        </div>
        <h2>${esc(props.n)}</h2>
        ${codeHtml}
        <p>Gang operation proximity hull derived from nearby Open GTA 6 Map markers — not a traced territory border.</p>
        ${membersHtml}
        <div class="card-primary">
          <a class="guide-cta" style="flex:1" href="/camps/">📖 Open Enemy Camps &amp; Codes Guide</a>
        </div>
        <div class="links">
          ${srcHref ? `<a href="${esc(srcHref)}" target="_blank" rel="noopener noreferrer">Open source ↗</a>` : ''}
        </div>
      </div>`;
    card.querySelector('.close').onclick = closeCard;
    card.querySelectorAll('button[data-camp-pin]').forEach(btn => {
      btn.onclick = () => focusById(btn.dataset.campPin, true);
    });
    card.querySelectorAll('button[data-copy-code]').forEach(btn => {
      btn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(btn.dataset.copyCode);
          btn.textContent = 'Copied!';
          setTimeout(() => { if (card.contains(btn)) btn.textContent = 'Copy'; }, 1200);
        } catch {}
      };
    });
    syncURL();
  }

  function openCustomPinCard(cp) {
    activePlaceId = cp.id;
    document.body.classList.add('card-open');
    renderSelectedRing();
    card.hidden = false;
    card.classList.remove('has-hero');
    card.innerHTML = `
      <div class="card-topbar">
        <button type="button" class="card-tool" id="del-cp">Delete pin</button>
        <button class="card-tool close" type="button" aria-label="Close">✕</button>
      </div>
      <div class="card-body">
        <div class="card-type-row">
          ${pinSvgHtml('custom', cp.hue || 'rose', !!cp.found)}
          <span class="meta">MY CUSTOM PIN · PERSONAL MARKER</span>
        </div>
        <h2>${esc(cp.n)}</h2>
        ${cp.note ? `<p>${esc(cp.note)}</p>` : '<p>Custom marker saved in this browser.</p>'}
        <div class="card-primary">
          <button type="button" id="mark" aria-pressed="${!!cp.found}">${cp.found ? '✓ Done (unmark)' : 'Mark done'}</button>
        </div>
      </div>`;
    card.querySelector('.close').onclick = closeCard;
    card.querySelector('#mark').onclick = () => {
      cp.found = !cp.found;
      store.writeLS({customPins});
      renderCustomPinsLayer();
      openCustomPinCard(cp);
    };
    card.querySelector('#del-cp').onclick = () => {
      customPins = customPins.filter(x => x.id !== cp.id);
      store.writeLS({customPins});
      renderCustomPinsLayer();
      drawFilters();
      closeCard();
    };
  }

  // On phones the detail card covers part of the map. Returns the pixel offset from the map
  // centre where a focused pin should sit so it stays visible beside or above the card.
  function focusOffset() {
    if (!map || !isCompact() || secondScreen) return [0, 0];
    const r = map.getContainer().getBoundingClientRect();
    if (r.width > r.height && r.height <= 500) return [-Math.round(Math.min(340, r.width * 0.46) / 2 + 28), 0];
    return [0, -Math.round(Math.max(0, Math.min(r.height * 0.42, r.height - 184)) / 2)];
  }

  function focusById(id, animate = false) {
    if (!id || !ready) return false;
    const hitCustom = customPins.find(p => p.id === id);
    if (hitCustom) {
      if (map && !legacyMode) {
        const target = {center: toLL(hitCustom.x, hitCustom.y), zoom: Math.max(map.getZoom(), 7.4)};
        if (animate && !reducedMotion.matches) map.flyTo({...target, duration: 400});
        else map.jumpTo(target);
        applyVectorLayers();
      }
      openCustomPinCard(hitCustom);
      return true;
    }

    const hitPin = markerFeatures.find(m => m.id === id);
    if (hitPin) {
      let changed = false;
      if (ONLY_PRESET_MATCH[activePreset] && !ONLY_PRESET_MATCH[activePreset](hitPin)) { activePreset = ''; changed = true; }
      const sup = supBy?.get(hitPin.c);
      if (sup && !cats.has(sup)) { cats.add(sup); activePreset = ''; changed = true; }
      if (subs.size && !subs.has(hitPin.c)) { subs.add(hitPin.c); activePreset = ''; changed = true; }
      if (famMode !== 'all' && !isVisible(hitPin)) { famMode = 'all'; changed = true; }
      if (confirmedOnly && hitPin.ev !== 'confirmed') { confirmedOnly = false; changed = true; }
      if (interiorsOnly && !hitPin.int) { interiorsOnly = false; changed = true; }
      if (savedOnly && !favorites.has(hitPin.id)) { savedOnly = false; changed = true; }
      if (hideFound && found.has(hitPin.id)) { hideFound = false; changed = true; }
      if (changed) drawFilters();
      layoutMarkers(true);
      if (map && !legacyMode) {
        const target = {
          center: toLL(hitPin.x, hitPin.y),
          zoom: hitPin.unpinned ? 4.4 : Math.max(map.getZoom(), 7.6),
        };
        const off = hitPin.unpinned ? [0, 0] : focusOffset();
        if (animate && !reducedMotion.matches) map.flyTo({...target, offset: off, duration: 400});
        else {
          map.jumpTo(target);
          if (off[0] || off[1]) map.panBy([-off[0], -off[1]], {duration: 0});
        }
        applyVectorLayers();
      }
      if (secondScreen) {
        activePlaceId = hitPin.id;
        renderSelectedRing();
        updateSecondScreenBar();
        syncURL();
      } else {
        openCard(hitPin);
      }
      return true;
    }

    const hitCamp = campsList.find(c => c.id === id);
    if (hitCamp) {
      if (map && !legacyMode) {
        const target = {center: [hitCamp.cx, hitCamp.cy], zoom: 5.8};
        if (animate && !reducedMotion.matches) map.flyTo({...target, duration: 400});
        else map.jumpTo(target);
        applyVectorLayers();
      }
      openCampCard(hitCamp);
      return true;
    }
    return false;
  }

  function applyVectorLayers() {
    if (!map || legacyMode) return;
    const setVis = (id, on) => { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none'); };
    setVis('camp-fill', vecLayers.camps);
    setVis('camp-line', vecLayers.camps);
    setVis('camp-labels', vecLayers.camps);
    setVis('county-fill', vecLayers.counties);
    setVis('county-line', vecLayers.counties);
    setVis('region-labels', vecLayers.labels);
    setVis('neighborhood-labels', vecLayers.labels);
    setVis('labels', vecLayers.labels);
  }

  let inViewOpen = false;
  const PRESET_LABELS = {
    secrets: 'Secrets',
    camps: 'Enemy camps',
    robberies: 'Robberies & safes',
    vehicles: 'Cars',
    weapons: 'Weapons',
    gangs: 'Only gang hideouts',
    bankjewel: 'Only banks & jewelry',
    'secret-missions': 'Only secret missions',
    puzzles: 'Only puzzles',
    'rare-cars': 'Only rare cars',
    'unique-weapons': 'Only unique weapons',
  };

  function updateInViewPanel() {
    try {
      if (!data || !filters) return;
      const cntEl = filters.querySelector('#inview-cnt');
      const listEl = filters.querySelector('#inview-list');
      if (!cntEl || !listEl) return;
      let west = -180, east = 180, south = -90, north = 90, cLng = -75.6, cLat = 0.4;
      if (map && !legacyMode) {
        const b = map.getBounds();
        const c = map.getCenter();
        west = b.getWest(); east = b.getEast(); south = b.getSouth(); north = b.getNorth();
        cLng = c.lng; cLat = c.lat;
      }
      const hits = [];
      let total = 0;
      for (let i = 0; i < markerFeatures.length; i++) {
        const m = markerFeatures[i];
        if (m.unpinned || (hideFound && found.has(m.id)) || !isVisible(m)) continue;
        if (!m._ll) m._ll = toLL(m.x, m.y);
        const [lng, lat] = m._ll;
        if (lng < west || lng > east || lat < south || lat > north) continue;
        total++;
        const dx = lng - cLng, dy = lat - cLat;
        hits.push({m, d2: dx * dx + dy * dy});
      }
      cntEl.textContent = total.toLocaleString();
      if (!inViewOpen && !filters.querySelector('#inview-box[open]')) return;
      hits.sort((a, b) => a.d2 - b.d2);
      const top = hits.slice(0, 10);
      if (!top.length) {
        listEl.innerHTML = '<div class="inview-empty">No visible pins in the current map frame.</div>';
        return;
      }
      listEl.innerHTML = top.map(({m}) => {
        const cat = catBy.get(m.c) || {ic: 'building', hue: 'slate', name: m.c};
        const sub = [m.a, cat.name].filter(Boolean).join(' · ');
        return `<button type="button" class="inview-item" data-iv-id="${esc(m.id)}">${pinSvgHtml(cat.ic, cat.hue, found.has(m.id))}<span class="iv-txt"><span class="iv-name">${esc(displayName(m))}</span><span class="iv-sub">${esc(sub)}</span></span></button>`;
      }).join('');
      listEl.querySelectorAll('button[data-iv-id]').forEach(btn => {
        btn.onclick = () => focusById(btn.dataset.ivId, true);
      });
    } catch {}
  }

  // Slide-out Map layers drawer (#filters) — keeps all 14 .fgroup + 126 input[data-sub] + presets + vlayers intact!
  function drawFilters() {
    if (!data) return;
    const presetDefs = [['secrets', 'Secrets'], ['camps', 'Camps'], ['robberies', 'Robberies'], ['vehicles', 'Cars'], ['weapons', 'Weapons']];
    const intTotal = markerFeatures.reduce((acc, m) => acc + (m.int ? 1 : 0), 0);
    const gangOnlyCnt = markerFeatures.reduce((acc, m) => acc + (['gang-operation', 'gang-compound', 'kitty-litter-lab'].includes(m.c) ? 1 : 0), 0);
    const bankJewelCnt = markerFeatures.reduce((acc, m) => acc + (['bank', 'smash-n-grab'].includes(m.c) ? 1 : 0), 0);
    const secretMissionCnt = markerFeatures.reduce((acc, m) => acc + (ONLY_PRESET_MATCH['secret-missions'](m) ? 1 : 0), 0);
    const puzzleOnlyCnt = markerFeatures.reduce((acc, m) => acc + (ONLY_PRESET_MATCH.puzzles(m) ? 1 : 0), 0);
    const rareCarCnt = markerFeatures.reduce((acc, m) => acc + (ONLY_PRESET_MATCH['rare-cars'](m) ? 1 : 0), 0);
    const uniqueWepCnt = markerFeatures.reduce((acc, m) => acc + (ONLY_PRESET_MATCH['unique-weapons'](m) ? 1 : 0), 0);
    const svHtml = savedViews.length
      ? `<div class="saved-views">${savedViews.map(sv =>
          `<button type="button" class="sv-chip" data-sv-load="${esc(sv.id)}">★ ${esc(sv.n)}</button>`
        ).join('')}</div>`
      : '';
    const presetBannerHtml = hasPreset(activePreset)
      ? `<div class="rail-preset-banner" id="rail-preset-banner"><span>Preset: ${esc(PRESET_LABELS[activePreset] || activePreset)}</span><button type="button" id="rail-preset-reset">Reset ✕</button></div>`
      : '';

    filters.innerHTML = `
      <div class="panel-grabber" aria-hidden="true"></div>
      <div class="panel-head">
        <h2>Map layers</h2>
        <button type="button" class="icon-btn" id="save-view-btn" title="Save current filter view">★</button>
        <button type="button" class="icon-btn" id="backup-btn" title="Export or import progress backup">⇅</button>
        <button type="button" class="icon-btn" id="help-open-btn" title="Keyboard &amp; controller shortcuts (H)">?</button>
        <button type="button" class="icon-btn" id="rail-close" title="Collapse to dock (L)" aria-label="Close map layers">✕</button>
      </div>
      ${svHtml}
      <div class="rail-search-wrap">
        <input type="search" id="rail-q" class="rail-search" placeholder="Filter layers…" value="${esc(railFilterText)}" autocomplete="off" aria-label="Filter layers">
      </div>
      <div class="seg-bar" role="group" aria-label="Spot family">
        <button type="button" data-fam="all" aria-pressed="${famMode === 'all'}">All</button>
        <button type="button" data-fam="find" aria-pressed="${famMode === 'find'}">To find</button>
        <button type="button" data-fam="places" aria-pressed="${famMode === 'places'}">Places</button>
      </div>
      <div class="sw-list">
        <button id="hide" class="sw-item" type="button" aria-pressed="${hideFound}">
          <span>Hide found</span><span class="sw-pill" aria-hidden="true"></span>
        </button>
        <button id="group-pins" class="sw-item" type="button" aria-pressed="${groupPins}">
          <span>Group pins into counts</span><span class="sw-pill" aria-hidden="true"></span>
        </button>
      </div>
      <div class="tools">
        <button id="defon" type="button">Default</button>
        <button id="allon" type="button">All</button>
        <button id="alloff" type="button">None</button>
        <button id="spgate" type="button" aria-pressed="${spoilerGate}">${spoilerGate ? 'Spoilers hidden' : 'Hide spoilers'}</button>
      </div>
      <div class="presets" aria-label="Quick category presets">${presetDefs.map(([k, lbl]) =>
        `<button type="button" data-preset="${k}" aria-pressed="${activePreset === k}">${lbl}</button>`).join('')}</div>
      <details class="more-box" ${(confirmedOnly || interiorsOnly || mediaOnly || isOnlyPreset(activePreset)) ? 'open' : ''}>
        <summary>More filters &amp; vector layers</summary>
        <div class="tools" style="margin-top:6px">
          <button type="button" id="flt-int" aria-pressed="${interiorsOnly}">🚪 Interiors (${intTotal.toLocaleString()})</button>
          <button type="button" id="flt-conf" aria-pressed="${confirmedOnly}">Confirmed only</button>
          <button type="button" id="flt-media" aria-pressed="${mediaOnly}">Has photo/video</button>
        </div>
        <div class="presets" aria-label="Only presets"><button type="button" data-preset="gangs" aria-pressed="${activePreset === 'gangs'}">Only gang hideouts (${gangOnlyCnt})</button><button type="button" data-preset="bankjewel" aria-pressed="${activePreset === 'bankjewel'}">Only banks &amp; jewelry (${bankJewelCnt})</button><button type="button" data-preset="secret-missions" aria-pressed="${activePreset === 'secret-missions'}">Only secret missions (${secretMissionCnt})</button><button type="button" data-preset="puzzles" aria-pressed="${activePreset === 'puzzles'}">Only puzzles (${puzzleOnlyCnt})</button><button type="button" data-preset="rare-cars" aria-pressed="${activePreset === 'rare-cars'}">Only rare cars (${rareCarCnt})</button><button type="button" data-preset="unique-weapons" aria-pressed="${activePreset === 'unique-weapons'}">Only unique weapons (${uniqueWepCnt})</button></div>
        <div class="layers-row" aria-label="Vector map overlays">
          <button type="button" data-vlayer="camps" aria-pressed="${vecLayers.camps}">Camps</button>
          <button type="button" data-vlayer="counties" aria-pressed="${vecLayers.counties}">County borders</button>
          <button type="button" data-vlayer="labels" aria-pressed="${vecLayers.labels}">Place labels</button>
        </div>
      </details>
      <details class="inview-box" id="inview-box"${inViewOpen ? ' open' : ''}>
        <summary><span>In view on map</span><span class="cnt" id="inview-cnt">0</span></summary>
        <div class="inview-list" id="inview-list"></div>
      </details>
      <div class="sec-hdr"><span>Categories</span><button type="button" class="only-btn" id="clear-cats-link">Clear</button></div>
      ${presetBannerHtml}
      <div class="stat"></div>
      <div id="fgroups-host"></div>
      <div class="mine-box">
        <div class="sec-hdr"><span>My pins &amp; tools</span></div>
        <div class="mine-row">
          <button type="button" id="flt-saved" aria-pressed="${savedOnly}">★ Saved (${favorites.size})</button>
          <button type="button" id="drop-pin-btn" aria-pressed="${dropPinMode}">+ Add a pin (${customPins.length})</button>
        </div>
        <div class="mine-row">
          <button type="button" id="open-route-from-rail">⇄ Route planner (R)</button>
          <button type="button" id="open-backup-from-rail">⇅ Backup JSON</button>
        </div>
      </div>`;

    const host = filters.querySelector('#fgroups-host');
    const qLow = railFilterText.trim().toLowerCase();

    // Precompute found counts per subtype for gtatown-style "0 / 804" counters
    const foundBySub = new Map();
    const foundBySup = new Map();
    for (let i = 0; i < markerFeatures.length; i++) {
      const m = markerFeatures[i];
      if (!m.unpinned && found.has(m.id)) {
        foundBySub.set(m.c, (foundBySub.get(m.c) || 0) + 1);
        const s = supBy.get(m.c);
        foundBySup.set(s, (foundBySup.get(s) || 0) + 1);
      }
    }

    for (const f of data.filters) {
      const groupMatch = !qLow || f.label.toLowerCase().includes(qLow);
      const matchingSubs = qLow && !groupMatch
        ? f.subs.filter(sb => sb.label.toLowerCase().includes(qLow))
        : f.subs;
      if (qLow && !groupMatch && !matchingSubs.length) continue;

      const box = document.createElement('div');
      box.className = 'fgroup';
      const supFound = foundBySup.get(f.id) || 0;
      const isTrackGroup = f.subs.some(sb => sb.fam !== 'place');
      const cntTxt = (supFound > 0 || isTrackGroup) ? `${supFound.toLocaleString()} / ${f.count.toLocaleString()}` : f.count.toLocaleString();
      const leadSub = f.subs[0] || {ic: SUPER_ICONS[f.id] || 'building', hue: 'pink'};

      const rowWrap = document.createElement('div');
      rowWrap.className = 'fgroup-row';
      const l = document.createElement('label');
      l.className = 'fgroup-lbl';
      l.innerHTML = `<input type="checkbox" ${cats.has(f.id) ? 'checked' : ''}>${pinSvgHtml(SUPER_ICONS[f.id] || leadSub.ic, leadSub.hue, false)}<span>${esc(f.label)}</span><span class="cnt">${cntTxt}</span>`;

      const onlyBtn = document.createElement('button');
      onlyBtn.type = 'button';
      onlyBtn.className = 'only-btn';
      onlyBtn.textContent = 'Only';
      onlyBtn.title = `Show only ${f.label}`;
      onlyBtn.onclick = () => {
        activePreset = '';
        cats.clear();
        subs.clear();
        cats.add(f.id);
        drawFilters(); layoutMarkers(true); syncURL();
      };

      const parentCb = l.querySelector('input');
      const activeSubsInGroup = f.subs.filter(sb => subs.has(sb.id)).length;
      if (cats.has(f.id) && subs.size > 0 && activeSubsInGroup > 0 && activeSubsInGroup < f.subs.length) {
        parentCb.indeterminate = true;
      }

      parentCb.onchange = e => {
        activePreset = '';
        if (e.target.checked) {
          cats.add(f.id);
        } else {
          cats.delete(f.id);
          for (const sb of f.subs) subs.delete(sb.id);
          box.querySelectorAll('input[data-sub]').forEach(cb => { cb.checked = false; });
        }
        layoutMarkers(true); syncURL();
      };

      rowWrap.append(l, onlyBtn);
      box.append(rowWrap);

      if (f.subs.length > 1) {
        const d = document.createElement('details');
        d.className = 'subs';
        if (f.subs.some(sb => subs.has(sb.id)) || (qLow && !groupMatch)) d.open = true;
        d.innerHTML = `<summary>${f.subs.length} types</summary>` + f.subs.map(sb => {
          const hideRow = qLow && !groupMatch && !sb.label.toLowerCase().includes(qLow);
          const sf = foundBySub.get(sb.id) || 0;
          const scTxt = sf > 0 ? `${sf} / ${sb.count}` : String(sb.count);
          return `<label class="sub"${hideRow ? ' hidden' : ''}><input type="checkbox" data-sub="${esc(sb.id)}" ${subs.has(sb.id) ? 'checked' : ''}>${pinSvgHtml(sb.ic || 'building', sb.hue || 'slate', false)}<span>${esc(sb.label)}</span><span class="cnt">${scTxt}</span></label>`;
        }).join('');
        for (const i of d.querySelectorAll('input[data-sub]')) {
          i.onchange = e => {
            const id = e.target.dataset.sub;
            activePreset = '';
            if (e.target.checked) {
              subs.add(id);
              if (!cats.has(f.id)) { cats.add(f.id); parentCb.checked = true; }
            } else {
              subs.delete(id);
            }
            layoutMarkers(true); syncURL();
          };
        }
        box.append(d);
      }
      host.append(box);
    }

    filters.querySelector('#rail-close').onclick = () => toggleFiltersDrawer(false);
    filters.querySelector('#rail-q').oninput = e => {
      const pos = e.target.selectionStart;
      railFilterText = e.target.value;
      drawFilters();
      const nq = filters.querySelector('#rail-q');
      if (nq) { nq.focus(); try { nq.setSelectionRange(pos, pos); } catch {} }
    };
    filters.querySelectorAll('button[data-fam]').forEach(btn => {
      btn.onclick = () => { famMode = btn.dataset.fam; drawFilters(); layoutMarkers(true); syncURL(); };
    });
    filters.querySelector('#defon').onclick = () => { resetDefaultCats(); drawFilters(); layoutMarkers(true); syncURL(); };
    filters.querySelector('#allon').onclick = () => { applyPreset('all'); drawFilters(); layoutMarkers(true); syncURL(); };
    filters.querySelector('#alloff').onclick = () => { activePreset = ''; cats.clear(); subs.clear(); drawFilters(); layoutMarkers(true); syncURL(); };
    const clrCats = filters.querySelector('#clear-cats-link');
    if (clrCats) clrCats.onclick = () => { activePreset = ''; cats.clear(); subs.clear(); drawFilters(); layoutMarkers(true); syncURL(); };
    filters.querySelector('#hide').onclick = () => { hideFound = !hideFound; drawFilters(); layoutMarkers(true); syncURL(); };
    filters.querySelector('#group-pins').onclick = () => {
      groupPins = !groupPins;
      store.writeLS({groupPins});
      drawFilters(); layoutMarkers(true); syncURL();
    };
    filters.querySelector('#spgate').onclick = () => toggleSpoilerGate();
    const fltInt = filters.querySelector('#flt-int');
    if (fltInt) fltInt.onclick = () => { interiorsOnly = !interiorsOnly; drawFilters(); layoutMarkers(true); syncURL(); };
    filters.querySelector('#flt-conf').onclick = () => { confirmedOnly = !confirmedOnly; drawFilters(); layoutMarkers(true); syncURL(); };
    filters.querySelector('#flt-media').onclick = () => { mediaOnly = !mediaOnly; drawFilters(); layoutMarkers(true); syncURL(); };
    filters.querySelector('#flt-saved').onclick = () => { savedOnly = !savedOnly; drawFilters(); layoutMarkers(true); syncURL(); };
    filters.querySelector('#drop-pin-btn').onclick = () => {
      dropPinMode = !dropPinMode;
      if (dropPinMode) {
        toggleFiltersDrawer(false);
        showToast('Tap anywhere on the map to drop your custom pin');
      }
      drawFilters(); renderChips();
    };
    filters.querySelector('#open-route-from-rail').onclick = () => toggleRouteDrawer(true);
    filters.querySelector('#backup-btn').onclick = () => openBackupModal();
    filters.querySelector('#open-backup-from-rail').onclick = () => openBackupModal();
    filters.querySelector('#help-open-btn').onclick = () => openHelpModal();
    filters.querySelector('#save-view-btn').onclick = () => openSaveViewModal();
    filters.querySelectorAll('button[data-sv-load]').forEach(btn => {
      btn.onclick = () => applySavedView(btn.dataset.svLoad);
    });
    filters.querySelectorAll('.presets button[data-preset]').forEach(btn => {
      btn.onclick = () => { applyPreset(btn.dataset.preset); drawFilters(); layoutMarkers(true); syncURL(); };
    });
    filters.querySelectorAll('.layers-row button[data-vlayer]').forEach(btn => {
      btn.onclick = () => {
        const k = btn.dataset.vlayer;
        if (!(k in vecLayers)) return;
        vecLayers[k] = !vecLayers[k];
        btn.setAttribute('aria-pressed', String(vecLayers[k]));
        applyVectorLayers();
      };
    });
    const pReset = filters.querySelector('#rail-preset-reset');
    if (pReset) pReset.onclick = () => { resetDefaultCats(); drawFilters(); layoutMarkers(true); syncURL(); };
    const ivBox = filters.querySelector('#inview-box');
    if (ivBox) {
      ivBox.ontoggle = () => {
        inViewOpen = ivBox.open;
        if (inViewOpen) updateInViewPanel();
      };
    }
    syncSpoilerButtons();
    updateProgressUI();
    updateInViewPanel();
  }

  async function toggleSpoilerGate() {
    spoilerGate = !spoilerGate;
    await store.saveSpoilerGate(spoilerGate);
    syncSpoilerButtons();
    drawFilters();
    layoutMarkers(true);
    syncURL();
    if (activePlaceId && !card.hidden) {
      const cur = markerFeatures.find(m => m.id === activePlaceId);
      if (cur) openCard(cur);
    }
  }

  function syncSpoilerButtons() {
    const topBtn = $('#spgate-top');
    if (topBtn) {
      topBtn.setAttribute('aria-pressed', String(spoilerGate));
      topBtn.textContent = spoilerGate ? 'Spoilers off' : 'Spoilers on';
      topBtn.title = spoilerGate ? 'Spoilers hidden — click to show all' : 'All spoilers shown — click to hide Ch 5 / Post-story';
    }
  }

  // Interactive Route Planner (nearest-neighbor + 2-opt path smoothing + floating Route HUD)
  let rpCfg = {target: 'map', start: 'center', district: '', limit: 25};

  function toggleRouteDrawer(forceOpen) {
    const open = typeof forceOpen === 'boolean' ? forceOpen : routePanel.hidden;
    if (open) filters.classList.remove('open');
    routePanel.hidden = !open;
    $('#route-fab')?.setAttribute('aria-expanded', String(open));
    if (open) drawRoutePanel();
    syncLeftDrawerState();
    syncDockActive();
    renderChips();
  }

  function optimizeRoute(candidates, startXY, limit) {
    const pool = candidates.slice();
    const chosen = [];
    let cx = startXY[0], cy = startXY[1];
    while (pool.length && chosen.length < limit) {
      let bestI = 0, bestD = Infinity;
      for (let i = 0; i < pool.length; i++) {
        const dx = pool[i].x - cx, dy = pool[i].y - cy;
        const d = dx * dx + dy * dy;
        if (d < bestD) { bestD = d; bestI = i; }
      }
      const next = pool.splice(bestI, 1)[0];
      chosen.push(next);
      cx = next.x; cy = next.y;
    }
    // Quick 2-opt untangle pass
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    for (let pass = 0; pass < 2 && chosen.length >= 4; pass++) {
      let improved = false;
      for (let i = 0; i < chosen.length - 2; i++) {
        for (let k = i + 2; k < chosen.length - 1; k++) {
          const before = dist(chosen[i], chosen[i + 1]) + dist(chosen[k], chosen[k + 1]);
          const after = dist(chosen[i], chosen[k]) + dist(chosen[i + 1], chosen[k + 1]);
          if (after + 1e-6 < before) {
            const rev = chosen.slice(i + 1, k + 1).reverse();
            chosen.splice(i + 1, k - i, ...rev);
            improved = true;
          }
        }
      }
      if (!improved) break;
    }
    return chosen;
  }

  function getRoutePool() {
    if (!data) return [];
    return markerFeatures.filter(m => {
      if (m.unpinned || found.has(m.id) || isMasked(m)) return false;
      if (rpCfg.district && !(m.a || '').toLowerCase().includes(rpCfg.district.toLowerCase())) return false;
      if (rpCfg.target === 'saved') return favorites.has(m.id);
      if (rpCfg.target === 'map') return isVisible(m) && isTrackable(m);
      if (rpCfg.target.startsWith('sub:')) return m.c === rpCfg.target.slice(4);
      if (rpCfg.target.startsWith('sup:')) return supBy.get(m.c) === rpCfg.target.slice(4);
      return isVisible(m);
    });
  }

  function drawRoutePanel() {
    if (!data) return;
    const pool = getRoutePool();
    const districts = [...new Set((data.regions || []).map(r => r.n))].filter(Boolean);
    const topTrackSubs = [...data.categories]
      .filter(c => c.fam !== 'place' && c.count >= 5)
      .sort((a, b) => b.count - a.count)
      .slice(0, 28);

    const stopsHtml = routePlan.ids.length
      ? `<div class="sec-hdr" style="margin-top:12px">
           <span>Active route (${routePlan.ids.length} stops)</span>
           <span style="display:flex;gap:4px">
             <button type="button" class="only-btn" id="rp-share" title="Copy shareable route URL">Share</button>
             <button type="button" class="only-btn" id="rp-clear">Clear</button>
           </span>
         </div>
         <ol class="rp-stops">${routePlan.ids.map((id, idx) => {
           const m = markerFeatures.find(x => x.id === id);
           if (!m) return '';
           const done = found.has(id);
           return `<li class="${done ? 'is-done' : ''}"><span class="rp-num">${done ? '✓' : idx + 1}</span><button type="button" class="rp-go" data-rp-idx="${idx}">${esc(displayName(m))}</button><button type="button" class="only-btn" data-rp-del="${idx}" aria-label="Remove stop ${idx + 1}">✕</button></li>`;
         }).join('')}</ol>`
      : '';

    routePanel.innerHTML = `
      <div class="panel-grabber" aria-hidden="true"></div>
      <div class="panel-head">
        <h2>Route planner</h2>
        <button type="button" class="icon-btn" id="rp-close" aria-label="Close route planner">✕</button>
      </div>
      <p class="rp-lead">Plots the shortest run through up to ${rpCfg.limit} unfound spots (${pool.length.toLocaleString()} left matching target).</p>
      <label class="rp-field">
        <span>Target spots</span>
        <select id="rp-target">
          <option value="map" ${rpCfg.target === 'map' ? 'selected' : ''}>On the map (unfound trackable)</option>
          <option value="saved" ${rpCfg.target === 'saved' ? 'selected' : ''}>★ Saved / bookmarked spots</option>
          <optgroup label="Supercategories">
            ${data.filters.filter(f => f.on).map(f => `<option value="sup:${f.id}" ${rpCfg.target === 'sup:' + f.id ? 'selected' : ''}>${esc(f.label)} (${f.count})</option>`).join('')}
          </optgroup>
          <optgroup label="Specific collectibles &amp; spawns">
            ${topTrackSubs.map(c => `<option value="sub:${c.id}" ${rpCfg.target === 'sub:' + c.id ? 'selected' : ''}>${esc(c.name)} (${c.count})</option>`).join('')}
          </optgroup>
        </select>
      </label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <label class="rp-field">
          <span>Start from</span>
          <select id="rp-start">
            <option value="center" ${rpCfg.start === 'center' ? 'selected' : ''}>Map center</option>
            <option value="selected" ${rpCfg.start === 'selected' ? 'selected' : ''}>Selected spot</option>
            <option value="north" ${rpCfg.start === 'north' ? 'selected' : ''}>North → South</option>
            <option value="south" ${rpCfg.start === 'south' ? 'selected' : ''}>South → North</option>
          </select>
        </label>
        <label class="rp-field">
          <span>Max stops</span>
          <select id="rp-limit">
            ${[15, 30, 50, 100, 200].map(n => `<option value="${n}" ${rpCfg.limit === n ? 'selected' : ''}>${n} stops</option>`).join('')}
          </select>
        </label>
      </div>
      <label class="rp-field">
        <span>Region</span>
        <select id="rp-dist">
          <option value="">All Leonida</option>
          ${districts.map(d => `<option value="${esc(d)}" ${rpCfg.district === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}
        </select>
      </label>
      <button type="button" class="cta-pink" id="rp-plot">⇄ Plot shortest route</button>
      ${stopsHtml}`;

    routePanel.querySelector('#rp-close').onclick = () => toggleRouteDrawer(false);
    routePanel.querySelector('#rp-target').onchange = e => { rpCfg.target = e.target.value; drawRoutePanel(); };
    routePanel.querySelector('#rp-start').onchange = e => { rpCfg.start = e.target.value; };
    routePanel.querySelector('#rp-limit').onchange = e => { rpCfg.limit = Number(e.target.value) || 25; drawRoutePanel(); };
    routePanel.querySelector('#rp-dist').onchange = e => { rpCfg.district = e.target.value; drawRoutePanel(); };
    routePanel.querySelector('#rp-plot').onclick = () => {
      const candidates = getRoutePool();
      if (!candidates.length) {
        showToast('No unfound spots match that route filter');
        return;
      }
      let startXY = [UNIT * 0.45, UNIT * 0.48];
      const selPin = activePlaceId ? markerFeatures.find(m => m.id === activePlaceId && !m.unpinned) : null;
      if (rpCfg.start === 'selected' && selPin) {
        startXY = [selPin.x, selPin.y];
      } else if (rpCfg.start === 'north') {
        startXY = [UNIT * 0.42, UNIT * 0.14];
      } else if (rpCfg.start === 'south') {
        startXY = [UNIT * 0.42, UNIT * 0.84];
      } else if (map && !legacyMode) {
        const c = map.getCenter();
        startXY = fromLL(c.lng, c.lat);
      }
      // Focus map filter cleanly on the plotted route target so numbered stops & route line stand out
      if (rpCfg.target.startsWith('sub:')) {
        const cid = rpCfg.target.slice(4);
        const sup = supBy.get(cid);
        activePreset = '';
        cats.clear();
        subs.clear();
        if (sup) cats.add(sup);
        subs.add(cid);
      } else if (rpCfg.target.startsWith('sup:')) {
        activePreset = '';
        cats.clear();
        subs.clear();
        cats.add(rpCfg.target.slice(4));
      } else if (rpCfg.target === 'saved') {
        savedOnly = true;
      }
      const stops = optimizeRoute(candidates, startXY, rpCfg.limit);
      routePlan = {ids: stops.map(s => s.id), idx: 0, title: `${stops.length}-stop run`};
      store.writeLS({gtRoute: routePlan});
      drawFilters();
      drawRoutePanel();
      renderRouteHud();
      layoutMarkers(true);
      if (isCompact()) toggleRouteDrawer(false);
      if (map && !legacyMode && stops.length >= 2) {
        const lls = stops.map(s => toLL(s.x, s.y));
        const lngs = lls.map(c => c[0]), lats = lls.map(c => c[1]);
        const first = stops[0];
        activePlaceId = first.id;
        openCard(first);
        map.fitBounds(
          [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
          {
            padding: isCompact()
              ? {top: 70, bottom: 260, left: 32, right: 32}
              : {top: 64, bottom: 92, left: routePanel.hidden ? 210 : 380, right: 440},
            maxZoom: 7.4,
            duration: reducedMotion.matches ? 0 : 380,
          }
        );
      } else {
        focusById(routePlan.ids[0], true);
      }
    };

    const shr = routePanel.querySelector('#rp-share');
    if (shr) {
      shr.onclick = async () => {
        const u = new URL(location.origin + BASE + '/');
        currentFilterQuery().forEach((val, key) => u.searchParams.set(key, val));
        u.searchParams.set('stops', routePlan.ids.join(','));
        try {
          await navigator.clipboard.writeText(u.href);
          shr.textContent = 'Copied!';
          setTimeout(() => { if (routePanel.contains(shr)) shr.textContent = 'Share'; }, 1200);
        } catch {}
      };
    }
    const clr = routePanel.querySelector('#rp-clear');
    if (clr) {
      clr.onclick = () => {
        routePlan = {ids: [], idx: 0, title: ''};
        store.writeLS({gtRoute: routePlan});
        drawRoutePanel();
        renderRouteHud();
        layoutMarkers(true);
      };
    }
    routePanel.querySelectorAll('button[data-rp-del]').forEach(btn => {
      btn.onclick = () => {
        const rmIdx = Number(btn.dataset.rpDel);
        routePlan.ids.splice(rmIdx, 1);
        routePlan.idx = Math.min(routePlan.idx, Math.max(0, routePlan.ids.length - 1));
        store.writeLS({gtRoute: routePlan});
        drawRoutePanel();
        renderRouteHud();
        layoutMarkers(true);
      };
    });
    routePanel.querySelectorAll('button[data-rp-idx]').forEach(btn => {
      btn.onclick = () => {
        routePlan.idx = Number(btn.dataset.rpIdx) || 0;
        store.writeLS({gtRoute: routePlan});
        renderRouteHud();
        focusById(routePlan.ids[routePlan.idx], true);
      };
    });
  }

  function renderRouteHud() {
    if (!routeHud) return;
    if (!routePlan.ids || !routePlan.ids.length) {
      routeHud.hidden = true;
      routeHud.innerHTML = '';
      return;
    }
    routePlan.idx = Math.max(0, Math.min(routePlan.ids.length - 1, routePlan.idx || 0));
    const curId = routePlan.ids[routePlan.idx];
    const curPin = markerFeatures.find(m => m.id === curId);
    routeHud.hidden = false;
    routeHud.innerHTML = `
      <button type="button" id="rh-prev" title="Previous stop">‹</button>
      <span class="rh-info">Stop ${routePlan.idx + 1}/${routePlan.ids.length} · ${esc(curPin ? displayName(curPin) : curId)}</span>
      <button type="button" class="rh-done" id="rh-done" title="Mark found &amp; advance to next stop (N)">✓ Found &amp; Next</button>
      <button type="button" id="rh-next" title="Skip to next stop">›</button>
      <button type="button" id="rh-clear" title="Clear route" aria-label="Clear route">✕</button>`;

    routeHud.querySelector('#rh-prev').onclick = () => {
      routePlan.idx = (routePlan.idx - 1 + routePlan.ids.length) % routePlan.ids.length;
      store.writeLS({gtRoute: routePlan});
      renderRouteHud();
      focusById(routePlan.ids[routePlan.idx], true);
    };
    routeHud.querySelector('#rh-next').onclick = () => advanceRouteStop(false);
    routeHud.querySelector('#rh-done').onclick = () => advanceRouteStop(true);
    routeHud.querySelector('#rh-clear').onclick = () => {
      routePlan = {ids: [], idx: 0, title: ''};
      store.writeLS({gtRoute: routePlan});
      renderRouteHud();
      if (!routePanel.hidden) drawRoutePanel();
      layoutMarkers(true);
    };
  }

  async function advanceRouteStop(markCurFound = false) {
    if (!routePlan.ids.length) return;
    const curId = routePlan.ids[routePlan.idx];
    if (markCurFound && curId && !found.has(curId)) {
      const snap = await store.toggleFound(curId, true);
      found = snap.found;
    }
    // Find next unfound stop in route
    let nextIdx = -1;
    for (let step = 1; step <= routePlan.ids.length; step++) {
      const cand = (routePlan.idx + step) % routePlan.ids.length;
      if (!found.has(routePlan.ids[cand])) { nextIdx = cand; break; }
    }
    if (nextIdx === -1) {
      showToast('All stops on this route marked found!');
      layoutMarkers(true);
      renderRouteHud();
      if (!routePanel.hidden) drawRoutePanel();
      return;
    }
    routePlan.idx = nextIdx;
    store.writeLS({gtRoute: routePlan});
    layoutMarkers(true);
    renderRouteHud();
    if (!routePanel.hidden) drawRoutePanel();
    focusById(routePlan.ids[nextIdx], true);
  }

  // Command-Palette Grouped Search (Layers on the map + Camps + Spots with thumbnails)
  let paletteHits = [];
  let paletteIdx = -1;

  function highlightMatch(str, term) {
    const s = String(str || '');
    const needle = foldAccents(term).split(/\s+/)[0] || '';
    const idx = needle ? foldAccents(s).indexOf(needle) : -1;
    if (idx < 0 || !needle) return esc(s);
    return esc(s.slice(0, idx)) + '<mark>' + esc(s.slice(idx, idx + needle.length)) + '</mark>' + esc(s.slice(idx + needle.length));
  }

  function closeResults() {
    results.hidden = true;
    q.setAttribute('aria-expanded', 'false');
    paletteHits = [];
    paletteIdx = -1;
  }

  function pickHit(hit) {
    closeResults();
    q.blur();
    if (!hit) return;
    if (hit.kind === 'layer') {
      q.value = '';
      activePreset = '';
      cats.clear();
      subs.clear();
      const sup = supBy.get(hit.cat.id);
      if (sup) cats.add(sup);
      subs.add(hit.cat.id);
      drawFilters();
      layoutMarkers(true);
      recenterMap(true);
      syncURL();
      return;
    }
    if (hit.kind === 'code') {
      const sc = hit.sc;
      if (sc.mid && focusById(sc.mid, true)) { q.value = sc.n; return; }
      if (sc.cid && focusById(sc.cid, true)) { q.value = sc.n; return; }
      location.href = sc.p || '/codes/';
      return;
    }
    if (hit.kind === 'guide') {
      location.href = hit.gp.p || '/';
      return;
    }
    if (hit.kind === 'camp') {
      q.value = hit.camp.n;
      focusById(hit.camp.id, true);
      return;
    }
    q.value = displayName(hit.pin);
    focusById(hit.pin.id, true);
  }

  // Catalog search index: one lower-cased "name\tother text" line per place. Spoiler-masked
  // places expose only their area and category, exactly like their card. Rebuilt when the
  // spoiler gate or the revealed set changes.
  let searchLines = null, searchSig = '', searchInWasm = false;
  const flat = v => (v ? String(v).replace(/[\t\n\r]+/g, ' ') : '');
  const foldAccents = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function ensureSearchIndex() {
    const sig = (spoilerGate ? 1 : 0) + '|' + revealed.size + '|' + markerFeatures.length;
    if (searchLines && sig === searchSig) return;
    searchSig = sig;
    searchLines = markerFeatures.map(m => foldAccents(isMasked(m)
      ? '\t' + flat(m.a) + '\t' + flat(catBy.get(m.c)?.name || m.c)
      : flat(m.n) + '\t' + flat(m.cd) + '\t' + flat(m.a) + '\t' + flat(catBy.get(m.c)?.name || m.c) + '\t' + flat(m.d) + '\t' + flat(m.tip)
    ));
    searchInWasm = false;
    if (wasmCore) {
      try { searchInWasm = wasmCore.loadSearch(searchLines); } catch { searchInWasm = false; }
    }
  }

  // Same ranking as rust/leonida/src/search.rs: exact name, name prefix, word start in the
  // name, inside the name, then other text, then all-terms-anywhere.
  const isWordChar = ch => /[a-z0-9\u0080-\uffff]/.test(ch);
  function wordStartIndex(hay, needle) {
    for (let from = 0; ; ) {
      const pos = hay.indexOf(needle, from);
      if (pos < 0) return -1;
      if (pos === 0 || !isWordChar(hay[pos - 1])) return pos;
      from = pos + 1;
    }
  }
  function searchPinsJS(phrase, limit) {
    const terms = phrase.split(' ').filter(Boolean);
    const buckets = [[], [], [], [], [], [], []];
    for (let i = 0; i < searchLines.length; i++) {
      const line = searchLines[i];
      const tab = line.indexOf('\t');
      const name = tab < 0 ? line : line.slice(0, tab);
      const other = tab < 0 ? '' : line.slice(tab + 1);
      let rank = -1;
      const pos = name.indexOf(phrase);
      if (pos === 0) rank = name.length === phrase.length ? 0 : 1;
      else if (pos > 0) rank = wordStartIndex(name, phrase) >= 0 ? 2 : 3;
      else if (other.includes(phrase)) rank = wordStartIndex(other, phrase) >= 0 ? 4 : 5;
      else if (terms.length > 1 && terms.every(w => name.includes(w) || other.includes(w))) rank = 6;
      if (rank >= 0 && buckets[rank].length < limit) buckets[rank].push(i);
    }
    return buckets.flat().slice(0, limit);
  }
  function searchPins(phrase, limit) {
    ensureSearchIndex();
    if (searchInWasm && wasmCore) {
      try { return wasmCore.search(phrase, limit); } catch { searchInWasm = false; }
    }
    return searchPinsJS(phrase, limit);
  }

  function search(term) {
    const t = foldAccents(term.trim());
    if (t.length < 2 || !data) { closeResults(); return; }
    const tWords = t.split(/\s+/).filter(Boolean);
    const matchAll = hay => { const fh = foldAccents(hay); return tWords.every(w => fh.includes(w)); };

    const layerHits = data.categories
      .filter(c => matchAll(c.name + ' ' + c.id))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3)
      .map(c => ({kind: 'layer', cat: c}));

    const codeHits = (data.safeCodes || [])
      .filter(sc => !(spoilerGate && sc.sp) && (
        matchAll(sc.n + ' ' + sc.cd + ' ' + (sc.nt || '')) ||
        (t === 'safe' || t === 'code' || t === 'codes')
      ))
      .slice(0, 3)
      .map(sc => ({kind: 'code', sc}));

    const campHits = campsList
      .filter(c => matchAll(c.n + ' ' + (c.cd || '')))
      .slice(0, 2)
      .map(c => ({kind: 'camp', camp: c}));

    const guideHits = (data.guidePages || [])
      .filter(gp => !(spoilerGate && gp.sp) && matchAll(gp.t + ' ' + (gp.s || '')))
      .slice(0, 2)
      .map(gp => ({kind: 'guide', gp}));

    const maxPins = Math.max(5, 14 - layerHits.length - codeHits.length - campHits.length - guideHits.length);
    const pinHits = searchPins(t, maxPins).map(i => ({kind: 'pin', pin: markerFeatures[i]}));

    paletteHits = [...layerHits, ...codeHits, ...campHits, ...pinHits, ...guideHits];
    paletteIdx = -1;
    results.hidden = false;
    q.setAttribute('aria-expanded', 'true');

    if (!paletteHits.length) {
      results.innerHTML = '<button type="button" disabled>No matching spots, safe codes, or guide pages</button>';
      return;
    }

    let htmlOut = '<div class="res-head-hint"><span>↑↓ navigate · ↵ open</span><span>esc close</span></div>';
    let idx = 0;
    if (layerHits.length) {
      htmlOut += '<div class="res-sec">Layers on the map</div>';
      layerHits.forEach(h => {
        const c = h.cat;
        htmlOut += `<button type="button" role="option" aria-selected="false" data-i="${idx++}">
          <span class="res-thumb">${pinSvgHtml(c.ic, c.hue, false)}</span>
          <span class="res-body"><span class="res-title">${highlightMatch(c.name, t)}</span><small>${c.count.toLocaleString()} on the map · Filter layer</small></span>
          <span class="res-tag">↵</span>
        </button>`;
      });
    }
    if (codeHits.length) {
      htmlOut += '<div class="res-sec">Safe &amp; keypad codes</div>';
      codeHits.forEach(h => {
        const sc = h.sc;
        const myIdx = idx++;
        htmlOut += `<div class="res-row-wrap">
          <button type="button" role="option" aria-selected="false" data-i="${myIdx}" style="flex:1">
            <span class="res-thumb">${pinSvgHtml('lock', 'amber', false)}</span>
            <span class="res-body"><span class="res-title">${highlightMatch(sc.n, t)} · <b>${highlightMatch(sc.cd, t)}</b></span><small>${esc(sc.nt || 'Fixed safe / door combination')}</small></span>
          </button>
          <button type="button" class="res-copy-btn" data-res-copy="${esc(sc.cd)}">Copy ${esc(sc.cd)}</button>
        </div>`;
      });
    }
    if (campHits.length) {
      htmlOut += '<div class="res-sec">Enemy camps</div>';
      campHits.forEach(h => {
        const c = h.camp;
        htmlOut += `<button type="button" role="option" aria-selected="false" data-i="${idx++}">
          <span class="res-thumb">${pinSvgHtml('skull', 'amber', false)}</span>
          <span class="res-body"><span class="res-title">${highlightMatch(c.n, t)}</span><small>Enemy camp proximity hull · ${c.members} pins${c.cd ? ` · Code ${esc(c.cd)}` : ''}</small></span>
        </button>`;
      });
    }
    if (pinHits.length) {
      htmlOut += '<div class="res-sec">Map spots</div>';
      pinHits.forEach(h => {
        const m = h.pin;
        const isF = found.has(m.id);
        const localThumb = !isMasked(m) && ((Array.isArray(m.imgs) && m.imgs[0]?.src) || (m.ph && m.ph.startsWith('/') ? m.ph : ''));
        const thumbHtml = localThumb
          ? `<img class="res-thumb" src="${esc(localThumb)}" alt="" loading="lazy">`
          : `<span class="res-thumb">${pinSvgHtml(m.ic, m.hue, isF)}</span>`;
        const tagHtml = isF
          ? '<span class="res-tag is-found">✓ Found</span>'
          : m.cd
            ? `<span class="res-tag">🔐 ${esc(m.cd)}</span>`
            : m.int
              ? '<span class="res-tag">🚪</span>'
              : '';
        htmlOut += `<button type="button" role="option" aria-selected="false" data-i="${idx++}">
          ${thumbHtml}
          <span class="res-body"><span class="res-title">${highlightMatch(displayName(m), t)}</span><small>${esc((catBy.get(m.c)?.name || m.c) + (m.a ? ' · ' + m.a : ''))}</small></span>
          ${tagHtml}
        </button>`;
      });
    }
    if (guideHits.length) {
      htmlOut += '<div class="res-sec">Field Guide pages</div>';
      guideHits.forEach(h => {
        const gp = h.gp;
        htmlOut += `<button type="button" role="option" aria-selected="false" data-i="${idx++}">
          <span class="res-thumb">${pinSvgHtml('book', 'berry', false)}</span>
          <span class="res-body"><span class="res-title">${highlightMatch(gp.t, t)}</span><small>${esc((gp.p || '/') + (gp.s ? ' · ' + gp.s.slice(0, 72) : ''))}</small></span>
          <span class="res-tag">Guide ↗</span>
        </button>`;
      });
    }
    results.innerHTML = htmlOut;
    for (const b of results.querySelectorAll('button[data-i]')) {
      b.onclick = () => pickHit(paletteHits[Number(b.dataset.i)]);
    }
    for (const cpBtn of results.querySelectorAll('button[data-res-copy]')) {
      cpBtn.onclick = async e => {
        e.stopPropagation();
        const val = cpBtn.dataset.resCopy;
        try {
          await navigator.clipboard.writeText(val);
          cpBtn.textContent = 'Copied!';
          setTimeout(() => { if (results.contains(cpBtn)) cpBtn.textContent = 'Copy ' + val; }, 1200);
        } catch {}
      };
    }
  }

  // Right-Edge Map Options Menu (Tap-to-mark, Second screen, Crosshair snap, QR, Controls)
  function renderOptMenu() {
    if (!optMenu) return;
    optMenu.innerHTML = `
      <button type="button" class="sw-item" id="opt-tap" aria-pressed="${tapMark}">
        <span>Tap a pin to mark found</span><span class="sw-pill" aria-hidden="true"></span>
      </button>
      <button type="button" class="sw-item" id="opt-ss" aria-pressed="${secondScreen}">
        <span>Second-screen couch mode</span><span class="sw-pill" aria-hidden="true"></span>
      </button>
      <button type="button" class="sw-item" id="opt-con" aria-pressed="${consoleMode}">
        <span>Crosshair snap mode (M)</span><span class="sw-pill" aria-hidden="true"></span>
      </button>
      <button type="button" class="sw-item" id="opt-qr">
        <span>Open this view on phone (QR)</span><span aria-hidden="true">↗</span>
      </button>
      <button type="button" class="sw-item" id="opt-help">
        <span>Map controls &amp; shortcuts (H)</span><span aria-hidden="true">›</span>
      </button>`;

    optMenu.querySelector('#opt-tap').onclick = () => {
      tapMark = !tapMark;
      $('#tap-fab')?.setAttribute('aria-pressed', String(tapMark));
      renderOptMenu();
      renderChips();
      if (tapMark) showToast('Tap mode ON — tapping any pin marks it found');
    };
    optMenu.querySelector('#opt-ss').onclick = () => {
      optMenu.hidden = true;
      optBtn.setAttribute('aria-expanded', 'false');
      setSecondScreen(!secondScreen);
    };
    optMenu.querySelector('#opt-con').onclick = () => {
      setConsoleMode(!consoleMode);
      renderOptMenu();
    };
    optMenu.querySelector('#opt-qr').onclick = () => {
      optMenu.hidden = true;
      optBtn.setAttribute('aria-expanded', 'false');
      openQrModal();
    };
    optMenu.querySelector('#opt-help').onclick = () => {
      optMenu.hidden = true;
      optBtn.setAttribute('aria-expanded', 'false');
      openHelpModal();
    };
  }

  // Couch Second-Screen Mode (WakeLock + two-thumb Mark Found / Next Nearest Unfound)
  async function syncWakeLock(want) {
    if (!('wakeLock' in navigator)) return;
    if (want && !wakeLockSent && document.visibilityState === 'visible') {
      try {
        wakeLockSent = await navigator.wakeLock.request('screen');
        wakeLockSent.addEventListener('release', () => { wakeLockSent = null; });
      } catch {}
    } else if (!want && wakeLockSent) {
      try { await wakeLockSent.release(); } catch {}
      wakeLockSent = null;
    }
  }

  function findNextNearestUnfound() {
    if (!data) return null;
    let cx = UNIT * 0.45, cy = UNIT * 0.48;
    const cur = activePlaceId ? markerFeatures.find(m => m.id === activePlaceId && !m.unpinned) : null;
    if (cur) { cx = cur.x; cy = cur.y; }
    else if (map && !legacyMode) {
      const c = map.getCenter();
      [cx, cy] = fromLL(c.lng, c.lat);
    }
    let best = null, bestD2 = Infinity;
    for (let i = 0; i < markerFeatures.length; i++) {
      const m = markerFeatures[i];
      if (m.unpinned || m.id === activePlaceId || found.has(m.id) || isMasked(m) || !isVisible(m) || !isTrackable(m)) continue;
      const dx = m.x - cx, dy = m.y - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) { bestD2 = d2; best = m; }
    }
    return best;
  }

  function setSecondScreen(on) {
    secondScreen = !!on;
    document.body.classList.toggle('ss-active', secondScreen);
    document.body.classList.toggle('ss-night', secondScreen && ssNight);
    ssBar.hidden = !secondScreen;
    if (secondScreen) {
      filters.classList.remove('open');
      routePanel.hidden = true;
      card.hidden = true;
      document.body.classList.remove('card-open');
    }
    if (map && !legacyMode) {
      const sc = secondScreen ? 1.22 : 1.0;
      if (map.getLayer('pins')) {
        map.setLayoutProperty('pins', 'icon-size', ['interpolate', ['linear'], ['zoom'], 1, 0.62 * sc, 3, 0.74 * sc, 5, 0.88 * sc, 7, 1.0 * sc, 9, 1.08 * sc]);
      }
      setTimeout(() => map.resize(), 30);
    }
    syncWakeLock(secondScreen);
    updateSecondScreenBar();
    renderOptMenu();
    syncURL();
  }

  function updateSecondScreenBar() {
    if (!secondScreen || !ssBar || !data) return;
    const cur = activePlaceId ? markerFeatures.find(m => m.id === activePlaceId) : null;
    const isF = cur ? found.has(cur.id) : false;
    const nextPin = findNextNearestUnfound();
    ssBar.innerHTML = `
      <div class="ss-top">
        ${cur ? pinSvgHtml(cur.ic, cur.hue, isF) : pinSvgHtml('all', 'pink', false)}
        <div class="ss-title-wrap">
          <h3>${cur ? esc(displayName(cur)) : 'Tap a pin or press Next →'}</h3>
          <small>${cur ? esc((catBy.get(cur.c)?.name || cur.c) + (cur.a ? ' · ' + cur.a : '')) : `${found.size.toLocaleString()} spots marked found`}</small>
        </div>
        <button type="button" class="icon-btn" id="ss-dim" aria-pressed="${ssNight}" title="Dim basemap for dark TV room">☾</button>
        <button type="button" class="icon-btn" id="ss-layers" title="Map layers">☰</button>
        <button type="button" class="icon-btn" id="ss-exit" title="Exit second screen">✕</button>
      </div>
      <div class="ss-actions">
        <button type="button" class="ss-mark" id="ss-mark-btn" ${cur ? '' : 'disabled'} aria-pressed="${isF}">${cur ? (isF ? '✓ Found' : 'Mark found') : 'Select a pin'}</button>
        <button type="button" class="ss-next" id="ss-next-btn" ${nextPin ? '' : 'disabled'}>${nextPin ? `Next: ${esc(nextPin.n.slice(0, 20))} →` : 'All visible found!'}</button>
      </div>`;

    ssBar.querySelector('#ss-exit').onclick = () => setSecondScreen(false);
    ssBar.querySelector('#ss-layers').onclick = () => toggleFiltersDrawer();
    ssBar.querySelector('#ss-dim').onclick = () => {
      ssNight = !ssNight;
      document.body.classList.toggle('ss-night', secondScreen && ssNight);
      updateSecondScreenBar();
    };
    const mBtn = ssBar.querySelector('#ss-mark-btn');
    if (mBtn && cur) {
      mBtn.onclick = async () => {
        const snap = await store.toggleFound(cur.id, !found.has(cur.id));
        found = snap.found;
        layoutMarkers(true);
      };
    }
    const nBtn = ssBar.querySelector('#ss-next-btn');
    if (nBtn && nextPin) {
      nBtn.onclick = () => {
        activePlaceId = nextPin.id;
        renderSelectedRing();
        if (map && !legacyMode) {
          map.flyTo({center: toLL(nextPin.x, nextPin.y), zoom: Math.max(map.getZoom(), 6.8), duration: reducedMotion.matches ? 0 : 350});
        }
        updateSecondScreenBar();
        syncURL();
      };
    }
  }

  // Crosshair / Console Reticle Snap Mode (M) + HTML5 Gamepad (DualSense) support
  function setConsoleMode(on) {
    consoleMode = !!on;
    reticleEl.hidden = !consoleMode;
    if (consoleMode) updateReticleSnap();
    else snappedPinId = '';
  }

  function updateReticleSnap() {
    if (!consoleMode || !map || legacyMode) return;
    const cx = map.getContainer().clientWidth / 2;
    const cy = map.getContainer().clientHeight / 2;
    const box = [[cx - 56, cy - 56], [cx + 56, cy + 56]];
    const hits = map.queryRenderedFeatures(box, {layers: ['pins', 'dots']});
    let bestId = '', bestD2 = Infinity;
    for (const h of hits) {
      const coords = h.geometry?.coordinates;
      if (!coords) continue;
      const pt = map.project(coords);
      const d2 = (pt.x - cx) ** 2 + (pt.y - cy) ** 2;
      if (d2 < bestD2) { bestD2 = d2; bestId = h.properties?.id || ''; }
    }
    snappedPinId = bestId;
    const rec = bestId ? markerFeatures.find(m => m.id === bestId) : null;
    retLabel.textContent = rec ? `${displayName(rec)} · Enter open · F found` : 'Pan to snap to a spot';
  }

  // Modals: Controls/Shortcuts (H), QR Second-Screen, Backup Export/Import, Save View, Add Custom Pin
  function closeModal() { modalBackdrop.hidden = true; modalBox.innerHTML = ''; }
  modalBackdrop?.addEventListener('click', e => { if (e.target === modalBackdrop) closeModal(); });

  function openHelpModal() {
    modalBackdrop.hidden = false;
    modalBox.innerHTML = `
      <div class="modal-head">
        <h2 id="modal-title">Map controls &amp; shortcuts</h2>
        <button type="button" class="icon-btn" id="m-close" aria-label="Close">✕</button>
      </div>
      <div class="kbd-grid">
        <div class="kbd-item"><span>Search spots &amp; codes</span><kbd>/</kbd></div>
        <div class="kbd-item"><span>Toggle Map layers</span><kbd>L</kbd></div>
        <div class="kbd-item"><span>Open Route planner</span><kbd>R</kbd></div>
        <div class="kbd-item"><span>Density heatmap</span><kbd>V</kbd></div>
        <div class="kbd-item"><span>Mark selected found</span><kbd>F</kbd></div>
        <div class="kbd-item"><span>Prev / Next in set</span><kbd>[  ]</kbd></div>
        <div class="kbd-item"><span>Next route stop</span><kbd>N</kbd></div>
        <div class="kbd-item"><span>Recenter full Leonida</span><kbd>C / 0</kbd></div>
        <div class="kbd-item"><span>Crosshair / Pad mode</span><kbd>M</kbd></div>
        <div class="kbd-item"><span>Multi-select dock layer</span><kbd>Shift+Click</kbd></div>
        <div class="kbd-item"><span>Close card or panel</span><kbd>Esc</kbd></div>
      </div>
      <p style="font-size:12.5px;color:var(--mut);margin:14px 0 0">
        <b>Controller support:</b> Connect a DualSense / Xbox pad and press <kbd>M</kbd> — Left stick pans, L2/R2 zooms, Cross opens, Square marks found, L1/R1 steps set.<br>
        <b>Data &amp; license:</b> ${markerFeatures.length.toLocaleString()} locations, 50 enemy camp proximity hulls, and basemap imagery adapted from <a href="https://github.com/fbritoferreira/gta6" target="_blank" rel="noopener noreferrer" style="color:var(--pink-ink)">Open GTA 6 Map</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" style="color:var(--pink-ink)">CC BY 4.0</a>) + Vlad’s GTA VI Field Guide. Map imagery © Rockstar Games / Take-Two. Interface inspired by <a href="https://gtatown.com/map" target="_blank" rel="noopener noreferrer" style="color:var(--pink-ink)">GTA Town</a>.
      </p>`;
    modalBox.querySelector('#m-close').onclick = closeModal;
  }

  function openQrModal() {
    syncURL(true);
    const u = new URL(location.href);
    u.searchParams.set('mode', 'second-screen');
    modalBackdrop.hidden = false;
    modalBox.innerHTML = `
      <div class="modal-head">
        <h2 id="modal-title">Open on iPhone / iPad</h2>
        <button type="button" class="icon-btn" id="m-close" aria-label="Close">✕</button>
      </div>
      <p style="font-size:13.2px;color:var(--mut);margin:0 0 8px">Scan with your iPhone or iPad camera to open this exact map view &amp; filter set in couch Second-Screen mode (keeps screen awake beside your PS5).</p>
      <div class="qr-wrap">${makeQrSvg(u.href)}</div>
      <div style="display:flex;gap:8px;margin-top:10px">
        <button type="button" class="cta-pink" id="qr-copy">Copy second-screen link</button>
      </div>`;
    modalBox.querySelector('#m-close').onclick = closeModal;
    modalBox.querySelector('#qr-copy').onclick = async e => {
      try { await navigator.clipboard.writeText(u.href); e.target.textContent = 'Copied!'; } catch {}
    };
  }

  function openSaveViewModal() {
    const qs = currentFilterQuery().toString();
    modalBackdrop.hidden = false;
    modalBox.innerHTML = `
      <div class="modal-head">
        <h2 id="modal-title">Save current filter view</h2>
        <button type="button" class="icon-btn" id="m-close" aria-label="Close">✕</button>
      </div>
      <form id="sv-form" style="display:flex;flex-direction:column;gap:10px">
        <input type="text" id="sv-name" maxlength="32" placeholder="e.g. Vice City Safes &amp; Cars" required style="padding:9px 11px;border-radius:10px;border:1px solid var(--ctrl);background:var(--surface);color:var(--ink)">
        <button type="submit" class="cta-pink">★ Save preset</button>
      </form>
      ${savedViews.length ? `<div style="margin-top:12px"><div class="sec-hdr"><span>Saved views</span></div>${savedViews.map(sv =>
        `<div style="display:flex;align-items:center;justify-content:space-between;padding:5px 0;border-bottom:1px solid var(--line-soft)"><span>★ ${esc(sv.n)}</span><button type="button" class="only-btn" data-sv-del="${esc(sv.id)}">Delete</button></div>`
      ).join('')}</div>` : ''}`;
    modalBox.querySelector('#m-close').onclick = closeModal;
    modalBox.querySelector('#sv-name').focus();
    modalBox.querySelector('#sv-form').onsubmit = e => {
      e.preventDefault();
      const nm = modalBox.querySelector('#sv-name').value.trim();
      if (!nm) return;
      savedViews.push({id: 'sv-' + Date.now(), n: nm, qs, at: Date.now()});
      store.writeLS({savedViews});
      closeModal();
      drawFilters();
      showToast(`Saved view "${nm}"`);
    };
    modalBox.querySelectorAll('button[data-sv-del]').forEach(b => {
      b.onclick = () => {
        savedViews = savedViews.filter(x => x.id !== b.dataset.svDel);
        store.writeLS({savedViews});
        openSaveViewModal();
        drawFilters();
      };
    });
  }

  function applySavedView(svId) {
    const sv = savedViews.find(x => x.id === svId);
    if (!sv) return;
    const p = new URLSearchParams(sv.qs);
    activePreset = '';
    cats.clear();
    subs.clear();
    if (p.get('all') === '1') data.filters.forEach(f => cats.add(f.id));
    else if (p.get('preset') && hasPreset(p.get('preset'))) applyPreset(p.get('preset'));
    else if (p.has('cat')) (p.get('cat') || '').split(',').filter(Boolean).forEach(c => cats.add(c));
    else data.filters.forEach(f => { if (f.on) cats.add(f.id); });
    if (p.has('sub')) (p.get('sub') || '').split(',').filter(Boolean).forEach(s => subs.add(s));
    famMode = p.get('fam') || 'all';
    confirmedOnly = p.get('confirmed') === '1';
    savedOnly = p.get('saved') === '1';
    hideFound = p.get('found') === 'hide';
    groupPins = p.get('group') === '1';
    drawFilters(); layoutMarkers(true); syncURL();
  }

  function openCustomPinModal(ux, uy) {
    modalBackdrop.hidden = false;
    modalBox.innerHTML = `
      <div class="modal-head">
        <h2 id="modal-title">Add custom map pin</h2>
        <button type="button" class="icon-btn" id="m-close" aria-label="Close">✕</button>
      </div>
      <form id="cp-form" style="display:flex;flex-direction:column;gap:10px">
        <input type="text" id="cp-name" maxlength="60" placeholder="Pin label (e.g. Stash spot, Jump angle…)" required style="padding:9px 11px;border-radius:10px;border:1px solid var(--ctrl);background:var(--surface);color:var(--ink)">
        <textarea id="cp-note" maxlength="300" placeholder="Optional note…" style="min-height:64px;padding:9px 11px;border-radius:10px;border:1px solid var(--ctrl);background:var(--surface);color:var(--ink)"></textarea>
        <select id="cp-hue" style="padding:8px 10px;border-radius:10px;border:1px solid var(--ctrl);background:var(--surface);color:var(--ink)">
          <option value="rose">Vice Pink</option>
          <option value="yellow">Sunset Gold</option>
          <option value="teal">Lagoon Teal</option>
          <option value="sky">Ocean Sky</option>
          <option value="lime">Lime</option>
        </select>
        <button type="submit" class="cta-pink">+ Drop pin here</button>
      </form>`;
    modalBox.querySelector('#m-close').onclick = closeModal;
    modalBox.querySelector('#cp-name').focus();
    modalBox.querySelector('#cp-form').onsubmit = e => {
      e.preventDefault();
      const cp = {
        id: 'custom-' + Date.now(),
        n: modalBox.querySelector('#cp-name').value.trim() || 'Custom pin',
        note: modalBox.querySelector('#cp-note').value.trim(),
        hue: modalBox.querySelector('#cp-hue').value,
        x: ux,
        y: uy,
        found: false,
        at: Date.now(),
      };
      customPins.push(cp);
      store.writeLS({customPins});
      closeModal();
      renderCustomPinsLayer();
      drawFilters();
      openCustomPinCard(cp);
    };
  }

  function openBackupModal() {
    const payload = JSON.stringify({
      version: 1,
      exportedAt: new Date().toISOString(),
      found: [...found],
      favorites: [...favorites],
      notes,
      customPins,
    }, null, 2);
    modalBackdrop.hidden = false;
    modalBox.innerHTML = `
      <div class="modal-head">
        <h2 id="modal-title">Progress backup &amp; sync</h2>
        <button type="button" class="icon-btn" id="m-close" aria-label="Close">✕</button>
      </div>
      <p style="font-size:13px;color:var(--mut);margin:0 0 10px">${found.size.toLocaleString()} found · ${favorites.size.toLocaleString()} saved · ${Object.keys(notes).length} notes · ${customPins.length} custom pins</p>
      <div style="display:flex;gap:8px;margin-bottom:12px">
        <button type="button" id="bk-dl" style="flex:1">Download .json</button>
        <button type="button" id="bk-cp" style="flex:1">Copy JSON</button>
      </div>
      <textarea id="bk-in" placeholder="Paste exported JSON here to merge or replace progress…" style="width:100%;min-height:110px;padding:9px;border-radius:10px;border:1px solid var(--ctrl);background:var(--surface);color:var(--ink);font-family:monospace;font-size:12px"></textarea>
      <div id="bk-msg" style="font-size:12.5px;color:var(--pink-ink);margin:6px 0"></div>
      <div style="display:flex;gap:8px;margin-top:8px">
        <button type="button" class="cta-pink" id="bk-merge" style="flex:1">Import (Merge)</button>
        <button type="button" id="bk-replace" style="flex:1">Import (Replace)</button>
      </div>`;
    modalBox.querySelector('#m-close').onclick = closeModal;
    modalBox.querySelector('#bk-dl').onclick = () => {
      const blob = new Blob([payload], {type: 'application/json'});
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `leonida-map-progress-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    };
    modalBox.querySelector('#bk-cp').onclick = async e => {
      try { await navigator.clipboard.writeText(payload); e.target.textContent = 'Copied!'; } catch {}
    };
    const runImport = async replaceMode => {
      const msg = modalBox.querySelector('#bk-msg');
      try {
        const parsed = JSON.parse(modalBox.querySelector('#bk-in').value || '');
        const snap = await store.importBackup(parsed, replaceMode);
        found = snap.found;
        favorites = snap.favorites;
        notes = snap.notes;
        drawFilters();
        layoutMarkers(true);
        closeModal();
        showToast(replaceMode ? 'Progress replaced from backup' : 'Progress merged from backup');
      } catch (err) {
        msg.textContent = err?.message || 'Invalid backup JSON.';
      }
    };
    modalBox.querySelector('#bk-merge').onclick = () => runImport(false);
    modalBox.querySelector('#bk-replace').onclick = () => runImport(true);
  }

  function openProgressModal() {
    if (!data) return;
    let totalTrack = 0, totalFound = 0, maskedTrack = 0;
    const catTotals = new Map();
    const regTotals = new Map();
    for (let i = 0; i < markerFeatures.length; i++) {
      const m = markerFeatures[i];
      if (m.unpinned || !isTrackable(m)) continue;
      if (isMasked(m)) { maskedTrack++; continue; }
      totalTrack++;
      const isF = found.has(m.id);
      if (isF) totalFound++;
      const sup = supBy.get(m.c) || 'other';
      const ct = catTotals.get(sup) || {tot: 0, fnd: 0};
      ct.tot++; if (isF) ct.fnd++;
      catTotals.set(sup, ct);
      const regName = (data.regions || []).find(r => (m.a || '').toLowerCase().includes(r.n.toLowerCase()))?.n;
      if (regName) {
        const rt = regTotals.get(regName) || {tot: 0, fnd: 0};
        rt.tot++; if (isF) rt.fnd++;
        regTotals.set(regName, rt);
      }
    }
    const pct = totalTrack ? ((totalFound / totalTrack) * 100).toFixed(1) : '0.0';
    const trackGroups = data.filters.filter(f => catTotals.has(f.id));
    const savedList = [...favorites].map(id => markerFeatures.find(m => m.id === id)).filter(Boolean);

    modalBackdrop.hidden = false;
    modalBox.innerHTML = `
      <div class="modal-head">
        <h2 id="modal-title">Leonida Completion Tracker</h2>
        <button type="button" class="icon-btn" id="m-close" aria-label="Close">✕</button>
      </div>
      <div style="margin-bottom:12px">
        <div style="display:flex;justify-content:space-between;font-size:14px;font-weight:800;margin-bottom:5px">
          <span>${totalFound.toLocaleString()} / ${totalTrack.toLocaleString()} trackable spots found${maskedTrack ? ` <small style="font-weight:600;color:var(--mut)">(+${maskedTrack} spoilers hidden)</small>` : ''}</span>
          <span>${pct}%</span>
        </div>
        <div class="prog-bar-outer"><div class="prog-bar-inner" style="width:${Math.min(100, Number(pct))}%"></div></div>
        <div style="display:flex;gap:6px;margin-top:9px">
          <button type="button" class="only-btn" id="pm-open-layers" style="flex:1;min-height:34px">☰ Map layers (L)</button>
          <button type="button" class="only-btn" id="pm-open-backup" style="flex:1;min-height:34px">⇅ Backup / Sync JSON</button>
        </div>
      </div>
      <div class="sec-hdr"><span>By category</span></div>
      ${trackGroups.map(f => {
        const ct = catTotals.get(f.id) || {tot: 0, fnd: 0};
        const cpct = ct.tot ? Math.round((ct.fnd / ct.tot) * 100) : 0;
        const leadSub = f.subs[0] || {ic: SUPER_ICONS[f.id] || 'sparkle', hue: 'pink'};
        return `<div class="prog-cat-row">
          ${pinSvgHtml(SUPER_ICONS[f.id] || leadSub.ic, leadSub.hue, ct.fnd === ct.tot && ct.tot > 0)}
          <div class="prog-cat-info">
            <div class="prog-cat-top"><span>${esc(f.label)}</span><span>${ct.fnd.toLocaleString()} / ${ct.tot.toLocaleString()}</span></div>
            <div class="prog-bar-outer" style="height:6px"><div class="prog-bar-inner" style="width:${cpct}%"></div></div>
          </div>
          <button type="button" class="only-btn" data-pm-iso="${esc(f.id)}" title="Show unfound ${esc(f.label)}">Hunt</button>
          <button type="button" class="only-btn" data-pm-route="${esc(f.id)}" title="Plot route through ${esc(f.label)}">Route</button>
        </div>`;
      }).join('')}
      <div class="sec-hdr" style="margin-top:12px"><span>Regions (tap to fly)</span></div>
      <div class="prog-reg-grid">
        ${(data.regions || []).map(r => {
          const rt = regTotals.get(r.n) || {tot: 0, fnd: 0};
          return `<button type="button" class="prog-reg-btn" data-pm-reg="${esc(r.n)}">
            <b style="font-size:12.8px">${esc(r.n)}</b>
            <small style="color:var(--mut);font-size:11.5px">${rt.fnd.toLocaleString()} / ${rt.tot.toLocaleString()} found</small>
          </button>`;
        }).join('')}
      </div>
      ${savedList.length ? `<div class="sec-hdr" style="margin-top:12px"><span>★ Saved spots (${savedList.length})</span></div>
        <div style="display:flex;flex-direction:column;gap:4px">${savedList.slice(0, 12).map(m =>
          `<button type="button" class="sw-item" data-pm-spot="${esc(m.id)}" style="justify-content:flex-start;gap:8px">${pinSvgHtml(m.ic, m.hue, found.has(m.id))}<span>${esc(displayName(m))}</span></button>`
        ).join('')}</div>` : ''}`;

    modalBox.querySelector('#m-close').onclick = closeModal;
    modalBox.querySelector('#pm-open-layers').onclick = () => { closeModal(); toggleFiltersDrawer(true); };
    modalBox.querySelector('#pm-open-backup').onclick = () => openBackupModal();
    modalBox.querySelectorAll('button[data-pm-iso]').forEach(btn => {
      btn.onclick = () => {
        activePreset = '';
        cats.clear(); subs.clear();
        cats.add(btn.dataset.pmIso);
        famMode = 'find';
        hideFound = true;
        closeModal();
        drawFilters(); layoutMarkers(true); recenterMap(true); syncURL();
      };
    });
    modalBox.querySelectorAll('button[data-pm-route]').forEach(btn => {
      btn.onclick = () => {
        rpCfg.target = 'sup:' + btn.dataset.pmRoute;
        closeModal();
        toggleRouteDrawer(true);
      };
    });
    modalBox.querySelectorAll('button[data-pm-reg]').forEach(btn => {
      btn.onclick = () => {
        const reg = (data.regions || []).find(r => r.n === btn.dataset.pmReg);
        closeModal();
        if (reg && map && !legacyMode) {
          map.flyTo({center: toLL(reg.x, reg.y), zoom: 4.8, duration: reducedMotion.matches ? 0 : 420});
        }
      };
    });
    modalBox.querySelectorAll('button[data-pm-spot]').forEach(btn => {
      btn.onclick = () => { closeModal(); focusById(btn.dataset.pmSpot, true); };
    });
  }

  function setDayTheme(day) {
    legacyDay = !!day;
    document.body.dataset.theme = day ? 'day' : 'night';
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', day ? '#faf4ec' : '#121116');

    if (legacyMode) {
      const img = $('#legacy-basemap');
      if (img) img.src = day ? '/map/tiles/detailed-v2-day/0/0/0.webp' : '/map/tiles/detailed-v2/0/0/0.webp';
      const stg = $('#legacy-stage');
      if (stg) stg.style.background = day ? tilesMeta.sea.day : tilesMeta.sea.night;
      document.querySelectorAll('.legacy-pin').forEach(el => {
        el.style.borderColor = day ? '#1e171b' : '#fffdf9';
      });
    } else if (map) {
      const setP = (id, prop, val) => { if (map.getLayer(id)) map.setPaintProperty(id, prop, val); };
      if (map.getLayer('base-day')) map.setLayoutProperty('base-day', 'visibility', day ? 'visible' : 'none');
      if (map.getLayer('base')) map.setLayoutProperty('base', 'visibility', day ? 'none' : 'visible');
      setP('sea', 'background-color', day ? tilesMeta.sea.day : tilesMeta.sea.night);
      setP('county-line', 'line-color', day ? '#e8f0ea' : '#c9b39c');
      setP('camp-fill', 'fill-color', day ? '#facc15' : '#ffd23f');
      setP('camp-fill', 'fill-opacity', day ? 0.05 : 0.04);
      setP('camp-line', 'line-color', day ? '#eab308' : '#ffd23f');
      setP('region-labels', 'text-color', '#ffffff');
      setP('region-labels', 'text-halo-color', day ? '#151b22' : '#0d1017');
      setP('neighborhood-labels', 'text-color', day ? '#f8fafc' : '#e5edf5');
      setP('neighborhood-labels', 'text-halo-color', day ? '#182126' : '#0d1017');
      setP('labels', 'text-color', day ? '#eef3f0' : '#dce6f0');
      setP('labels', 'text-halo-color', day ? '#131b18' : '#080b11');
      setP('spider-lines', 'line-color', day ? '#d6336c' : '#ff85a8');
      setP('dots', 'circle-stroke-color', day ? '#181317' : '#0b080a');
      setP('pin-labels', 'text-color', '#ffffff');
      setP('pin-labels', 'text-halo-color', day ? '#101715' : '#080b11');
      setP('custom-pins', 'text-color', '#ffffff');
      setP('custom-pins', 'text-halo-color', day ? '#101715' : '#080b11');
      setP('camp-labels', 'text-color', day ? '#fef08a' : '#ffe785');
      setP('camp-labels', 'text-halo-color', day ? '#2b1b04' : '#140e0a');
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
    else { img.onload = markReady; img.onerror = markReady; }
    setDayTheme(initThemeDay);
    ready = true;
    renderDockAndMobileStrip();
    drawFilters();
    renderOptMenu();
    renderLegacyPins();
    if (focusParam) focusById(focusParam, false);
    window.__gtmapDebug = () => ({
      mapReady: document.body.dataset.mapReady === 'true',
      legacyMode: true,
      tileSize: 512,
      zoom: 2,
      center: [-39.24, 8.6],
      nightMaxZoom: tilesMeta?.nightMaxZoom || 7,
      dayMaxZoom: tilesMeta?.dayMaxZoom || 7,
      tileRequests: 1,
      oobSkipped: 0,
      spiderRunCount: 0,
      displacedGroups: 0,
      spiderSpokes: 0,
      totalMarkers: markerFeatures.length,
      selectedCats: cats.size,
      activePreset,
      groupPins,
      famMode,
      hideFound,
      spoilerGate,
      foundCount: found.size,
      savedCount: favorites.size,
      customPinsCount: customPins.length,
      routeStops: routePlan.ids.length,
      secondScreen,
      tapMark,
      campsCount: campsList.length,
      theme: isDayActive() ? 'day' : 'night',
      cardOpen: !card.hidden,
      cardTitle: card.hidden ? '' : (card.querySelector('h2')?.textContent || ''),
    });
  }

  // Boot sequence
  async function boot() {
    const [dataRes, campsRes, styleRes, snap, core] = await Promise.all([
      fetch(BASE + '/assets/data.json' + ASSET_Q),
      fetch(BASE + '/assets/camps.geojson' + ASSET_Q),
      fetch(BASE + '/assets/style.json' + ASSET_Q),
      store.withLock(() => store.readSnapshot(true)),
      loadWasmCore(),
    ]);
    wasmCore = core;
    data = await dataRes.json();
    if (data.hues) HUES = {...HUES, ...data.hues};
    const campsFc = await campsRes.json();
    campsList = (campsFc.features || []).map(f => f.properties);
    const styleJson = await styleRes.json();
    tilesMeta = await (await fetch(data.tilesMetaUrl || '/map/tiles/detailed-v2/tiles-meta.json')).json();

    catBy = new Map(data.categories.map(c => [c.id, c]));
    supBy = new Map(data.categories.map(c => [c.id, c.sup]));
    found = snap.found;
    favorites = snap.favorites;
    notes = snap.notes;
    customPins = snap.customPins;
    savedViews = snap.savedViews;
    routePlan = snap.gtRoute;
    if (!params.has('group')) groupPins = snap.groupPins;
    spoilerGate = forceSpoilersHide || snap.spoilerGate;

    markerFeatures = data.markers.map(m => {
      const cMeta = catBy.get(m.c) || {};
      const hue = cMeta.hue || 'slate';
      return {
        ...m,
        ic: cMeta.ic || SUPER_ICONS[cMeta.sup] || 'building',
        hue,
        tier: typeof cMeta.tier === 'number' ? cMeta.tier : 3,
        color: HUES[hue] || '#7D879B',
      };
    });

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

    if (stopsParam.length) {
      const validSet = new Set(markerFeatures.filter(m => !m.unpinned).map(m => m.id));
      const validStops = stopsParam.filter(id => validSet.has(id));
      if (validStops.length) routePlan = {ids: validStops, idx: 0, title: `${validStops.length}-stop shared route`};
    }

    if (openLayersParam) {
      filters.classList.add('open');
      syncLeftDrawerState();
    }

    // Shared top-bar & global UI events
    $('#theme').onclick = () => { setDayTheme(!isDayActive()); syncURL(); };
    $('#spgate-top').onclick = () => toggleSpoilerGate();
    $('#share').onclick = async () => {
      syncURL(true);
      try {
        await navigator.clipboard.writeText(location.href);
        $('#share').textContent = 'Copied';
        setTimeout(() => { $('#share').textContent = 'Share'; }, 1200);
      } catch {}
    };
    if (ftoggle) ftoggle.onclick = () => toggleFiltersDrawer();
    if (progPill) progPill.onclick = () => openProgressModal();
    if ($('#heat-btn')) $('#heat-btn').onclick = () => toggleHeatmap();
    if ($('#qr-fab')) $('#qr-fab').onclick = () => openQrModal();
    if ($('#tap-fab')) {
      $('#tap-fab').onclick = () => {
        tapMark = !tapMark;
        $('#tap-fab').setAttribute('aria-pressed', String(tapMark));
        renderOptMenu();
        renderChips();
        if (tapMark) showToast('Tap mode ON — tapping any pin marks it found');
      };
    }
    if ($('#route-fab')) $('#route-fab').onclick = () => toggleRouteDrawer();
    if ($('#recenter-btn')) $('#recenter-btn').onclick = () => recenterMap(true);
    if (optBtn) {
      optBtn.onclick = () => {
        const open = optMenu.hidden;
        optMenu.hidden = !open;
        optBtn.setAttribute('aria-expanded', String(open));
      };
    }

    // Visible height above the on-screen keyboard, so the result list never hides under it.
    const vv = window.visualViewport;
    if (vv) {
      const setVvh = () => document.documentElement.style.setProperty('--vvh', Math.round(vv.height) + 'px');
      vv.addEventListener('resize', setVvh);
      setVvh();
    }

    // Typing fires an input event per key; search once the burst pauses.
    let searchTimer = 0;
    q.addEventListener('input', e => {
      const val = e.target.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => { searchTimer = 0; search(val); }, 70);
    });
    q.addEventListener('focus', () => { if (q.value.trim().length >= 2) search(q.value); });
    q.addEventListener('keydown', e => {
      // Enter straight after typing: run the pending search first so it opens the right hit.
      if (e.key === 'Enter' && searchTimer) { clearTimeout(searchTimer); searchTimer = 0; search(q.value); }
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
      if (optMenu && !optMenu.hidden && !e.target.closest('.opt-wrap')) {
        optMenu.hidden = true;
        optBtn?.setAttribute('aria-expanded', 'false');
      }
    });

    window.addEventListener('hashchange', () => {
      const id = hashPlace();
      if (id) focusById(id, true);
    });

    window.addEventListener('storage', async e => {
      if (e.key !== LS_KEY || !ready) return;
      const latest = await store.readSnapshot(false);
      found = latest.found;
      favorites = latest.favorites;
      notes = latest.notes;
      customPins = latest.customPins;
      spoilerGate = forceSpoilersHide || latest.spoilerGate;
      drawFilters();
      layoutMarkers(true);
      if (activePlaceId && !card.hidden) {
        const cur = markerFeatures.find(m => m.id === activePlaceId);
        if (cur) openCard(cur);
      }
    });

    window.addEventListener('pagehide', () => { if (urlSyncTimer) syncURLNow(); });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && urlSyncTimer) syncURLNow();
      if (secondScreen && document.visibilityState === 'visible') syncWakeLock(true);
    });

    document.addEventListener('keydown', e => {
      if (!lightbox.hidden) {
        if (e.key === 'Escape') { e.preventDefault(); lightbox.hidden = true; }
        else if (e.key === 'ArrowLeft') $('#lb-prev')?.click();
        else if (e.key === 'ArrowRight') $('#lb-next')?.click();
        return;
      }
      if (!modalBackdrop.hidden) {
        if (e.key === 'Escape') { e.preventDefault(); closeModal(); }
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault(); q.focus(); q.select(); return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        if (e.key === 'Escape') e.target.blur();
        return;
      }
      const k = e.key;
      const kl = k.toLowerCase();
      if (k === '/') { e.preventDefault(); q.focus(); q.select(); return; }
      if (k === 'Escape') {
        if (!optMenu.hidden) { optMenu.hidden = true; optBtn?.setAttribute('aria-expanded', 'false'); return; }
        if (!card.hidden) { closeCard(); return; }
        if (filters.classList.contains('open')) { toggleFiltersDrawer(false); return; }
        if (!routePanel.hidden) { toggleRouteDrawer(false); return; }
        if (dropPinMode) { dropPinMode = false; renderChips(); return; }
        return;
      }
      if (kl === 'l') { e.preventDefault(); toggleFiltersDrawer(); return; }
      if (kl === 'r') { e.preventDefault(); toggleRouteDrawer(); return; }
      if (kl === 'v') { e.preventDefault(); toggleHeatmap(); return; }
      if (kl === 'h' || k === '?') { e.preventDefault(); openHelpModal(); return; }
      if (kl === 'm') { e.preventDefault(); setConsoleMode(!consoleMode); renderOptMenu(); return; }
      if (kl === 'n' && routePlan.ids.length) { e.preventDefault(); advanceRouteStop(true); return; }
      if (kl === 'f') {
        const targetId = activePlaceId || snappedPinId;
        const rec = targetId ? markerFeatures.find(m => m.id === targetId && !m.unpinned) : null;
        if (rec) {
          e.preventDefault();
          store.toggleFound(rec.id, !found.has(rec.id)).then(snap => {
            found = snap.found;
            layoutMarkers(true);
            if (activePlaceId === rec.id && !card.hidden) openCard(rec);
            else showToast(`${found.has(rec.id) ? '✓ Marked found' : 'Unmarked'}: ${displayName(rec)}`);
          });
        }
        return;
      }
      if ((k === '[' || k === ']') && activePlaceId) {
        const rec = markerFeatures.find(m => m.id === activePlaceId);
        if (rec) { e.preventDefault(); stepInSet(rec, k === ']' ? 1 : -1); return; }
      }
      if (k === 'Enter' && consoleMode && snappedPinId) {
        const rec = markerFeatures.find(m => m.id === snappedPinId);
        if (rec) { e.preventDefault(); openCard(rec); return; }
      }
      if (!map || legacyMode) return;
      if (k === '0' || kl === 'c') { e.preventDefault(); recenterMap(true); }
      else if (k === '+' || k === '=') map.zoomIn({duration: reducedMotion.matches ? 0 : 180});
      else if (k === '-') map.zoomOut({duration: reducedMotion.matches ? 0 : 180});
      else if (k.startsWith('Arrow')) {
        e.preventDefault();
        map.panBy([k === 'ArrowLeft' ? -130 : k === 'ArrowRight' ? 130 : 0, k === 'ArrowUp' ? -130 : k === 'ArrowDown' ? 130 : 0], {duration: reducedMotion.matches ? 0 : 120});
      }
    });

    // Optional DualSense / Standard Gamepad loop when connected
    let gpLoop = 0, gpPrevBtn = [];
    const pollGamepad = () => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = Array.from(pads || []).find(Boolean);
      if (!pad || !map || legacyMode) { gpLoop = 0; return; }
      const lx = Math.abs(pad.axes[0] || 0) > 0.18 ? pad.axes[0] : 0;
      const ly = Math.abs(pad.axes[1] || 0) > 0.18 ? pad.axes[1] : 0;
      if (lx || ly) {
        if (!consoleMode) { setConsoleMode(true); renderOptMenu(); }
        map.panBy([lx * 14, ly * 14], {duration: 0});
      }
      const l2 = pad.buttons[6]?.value || 0, r2 = pad.buttons[7]?.value || 0;
      if (r2 > 0.2 || l2 > 0.2) map.zoomTo(Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), map.getZoom() + (r2 - l2) * 0.06)), {duration: 0});
      const tap = i => Boolean(pad.buttons[i]?.pressed && !gpPrevBtn[i]);
      if (tap(0) && snappedPinId) { const rec = markerFeatures.find(m => m.id === snappedPinId); if (rec) openCard(rec); }
      if (tap(1) && !card.hidden) closeCard();
      if (tap(2) && (activePlaceId || snappedPinId)) document.dispatchEvent(new KeyboardEvent('keydown', {key: 'f'}));
      if (tap(4) && activePlaceId) document.dispatchEvent(new KeyboardEvent('keydown', {key: '['}));
      if (tap(5) && activePlaceId) document.dispatchEvent(new KeyboardEvent('keydown', {key: ']'}));
      if (tap(9)) toggleFiltersDrawer();
      gpPrevBtn = pad.buttons.map(b => !!b?.pressed);
      gpLoop = requestAnimationFrame(pollGamepad);
    };
    window.addEventListener('gamepadconnected', () => { if (!gpLoop) gpLoop = requestAnimationFrame(pollGamepad); });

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
    function oceanPixel(color) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      return Uint8Array.from(atob(canvas.toDataURL().split(',')[1]), c => c.charCodeAt(0));
    }
    // Decoded WebP ocean colors differ between the overview and z5–7 tiles.
    const ocean = {
      'detailed-v2': [oceanPixel('#020b1b'), oceanPixel('#09182c')],
      'detailed-v2-day': [oceanPixel('#035a8f'), oceanPixel('#015a90')],
    };
    let tileRequests = 0, oobSkipped = 0, z7TileRequests = 0;
    const maybeMarkReady = () => {
      if (basemapLoaded && ready) document.body.dataset.mapReady = 'true';
    };

    maplibregl.addProtocol('gtatile', async (p, abortCtrl) => {
      const rest = String(p.url || '').replace(/^gtatile:\/\//, '');
      const m = /^(detailed-v2(?:-day)?)\/(\d+)\/(\d+)\/(\d+)\.webp$/.exec(rest);
      if (!m) throw new Error('Invalid local tile URL');
      const [, dir, zStr, yStr, xStr] = m;
      const isDay = dir === 'detailed-v2-day';
      const zSet = (isDay ? availDay : availNight)[zStr];
      const seaPixel = ocean[dir][Number(zStr) >= 5 ? 1 : 0];
      if (!zSet?.has(yStr + '/' + xStr)) {
        oobSkipped++;
        return {data: seaPixel.buffer.slice(0)};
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
              maybeMarkReady();
            }
            return {data: buf};
          }
          if (res.status === 404) { oobSkipped++; return {data: seaPixel.buffer.slice(0)}; }
          lastErr = new Error('HTTP ' + res.status);
        } catch (err) {
          if (err?.name === 'AbortError') throw err;
          lastErr = err;
        }
        if (attempt < maxAttempts) await new Promise(r => setTimeout(r, navigator.onLine === false ? 150 : 1200 * (attempt + 1)));
      }
      if (lastErr) throw lastErr;
      return {data: seaPixel.buffer.slice(0)};
    });

    // iPhone renders at 3x: a full-screen WebGL canvas is 2.25x the pixels of 2x for no visible
    // gain on a map. Cap touch devices at 2x; raster tiles are already served at 2x density.
    const deviceDpr = window.devicePixelRatio || 1;
    const coarsePointer = window.matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints || 0) > 1;
    const mapPixelRatio = coarsePointer ? Math.min(deviceDpr, 2) : Math.min(deviceDpr, 3);
    const dprTileSize = deviceDpr > 1.25 ? 256 : 512;
    styleJson.sources.base.tileSize = dprTileSize;
    styleJson.sources.baseDay.tileSize = dprTileSize;
    styleJson.sources.base.maxzoom = tilesMeta.nightMaxZoom || 7;
    styleJson.sources.baseDay.maxzoom = tilesMeta.dayMaxZoom || 7;
    if (Array.isArray(styleJson.layers)) {
      styleJson.layers.forEach(ly => {
        if (ly.id === 'base') ly.layout = {...(ly.layout || {}), visibility: initThemeDay ? 'none' : 'visible'};
        else if (ly.id === 'base-day') ly.layout = {...(ly.layout || {}), visibility: initThemeDay ? 'visible' : 'none'};
        else if (ly.id === 'sea') ly.paint = {...(ly.paint || {}), 'background-color': initThemeDay ? tilesMeta.sea.day : tilesMeta.sea.night};
      });
    }
    document.body.dataset.theme = initThemeDay ? 'day' : 'night';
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
        center: hasExplicitView ? [v[0], v[1]] : [-39.24, 8.6],
        zoom: hasExplicitView ? v[2] : 2.6,
        minZoom: tilesMeta.mapMinZoom ?? 0,
        maxZoom: tilesMeta.mapMaxZoom || 10,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        renderWorldCopies: false,
        attributionControl: false,
        pixelRatio: mapPixelRatio,
        maxTileCacheZoomLevels: coarsePointer ? 3 : 5,
        refreshExpiredTiles: false,
      });
      // Two-finger twist would rotate the map with no compass to undo it.
      map.touchZoomRotate.disableRotation();
    } catch {
      initLegacyFallback('WebGL unavailable');
      return;
    }

    window.gtmap = map;

    // Resolve dynamic canvas pin badge images on demand if MapLibre requests any late
    map.on('styleimagemissing', e => {
      const id = e?.id || '';
      if (id.startsWith('p:')) ensurePinImage(map, id);
    });

    // A listener that throws inside MapLibre's render frame leaves its task queue marked as
    // running, and the map never draws again. Every listener registered below is guarded.
    const rawOn = map.on.bind(map);
    const rawOff = map.off.bind(map);
    const guards = new WeakMap();
    const guard = (type, fn) => {
      let g = guards.get(fn);
      if (!g) {
        g = function guarded(...args) {
          try { return fn.apply(this, args); } catch (err) { console.error('[gtmap] ' + type + ' listener failed', err); }
        };
        guards.set(fn, g);
      }
      return g;
    };
    map.on = (type, a, b) => (typeof a === 'function' ? rawOn(type, guard(type, a)) : rawOn(type, a, guard(type, b)));
    map.off = (type, a, b) => (typeof a === 'function' ? rawOff(type, guards.get(a) || a) : rawOff(type, a, guards.get(b) || b));

    // Safari fires gesture* events for trackpad pinches (Mac, iPad Magic Keyboard), which
    // MapLibre does not handle. It also fires them for two-finger touch pinches on iPhone and
    // iPad, which MapLibre already handles through touch events: acting on those too zoomed the
    // map twice per frame. So ignore them while fingers are down, and apply at most one zoom per frame.
    const mapEl = map.getContainer();
    let activeTouches = 0, lastTouchAt = -1e9;
    const trackTouches = e => { activeTouches = e.touches ? e.touches.length : 0; lastTouchAt = performance.now(); };
    ['touchstart', 'touchend', 'touchcancel'].forEach(t => mapEl.addEventListener(t, trackTouches, {passive: true, capture: true}));
    const fingersDown = () => activeTouches > 0 || performance.now() - lastTouchAt < 350;
    let gestureBaseZoom = 0, gestureLive = false, gestureZoom = null, gestureFrame = 0;
    mapEl.addEventListener('gesturestart', e => {
      e.preventDefault();
      gestureLive = !fingersDown();
      if (gestureLive) gestureBaseZoom = map.getZoom();
    }, {passive: false});
    mapEl.addEventListener('gesturechange', e => {
      e.preventDefault();
      if (!gestureLive || fingersDown() || !(typeof e.scale === 'number' && e.scale > 0)) return;
      gestureZoom = Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), gestureBaseZoom + Math.log2(e.scale)));
      if (gestureFrame) return;
      gestureFrame = requestAnimationFrame(() => {
        gestureFrame = 0;
        if (gestureZoom == null || !map) return;
        const z = gestureZoom;
        gestureZoom = null;
        if (Math.abs(z - map.getZoom()) > 0.002) map.zoomTo(z, {duration: 0});
      });
    }, {passive: false});
    mapEl.addEventListener('gestureend', e => { e.preventDefault(); gestureLive = false; }, {passive: false});

    map.on('error', e => {
      if (!basemapLoaded && /webgl/i.test(String(e?.error?.message || ''))) {
        try { map.remove(); } catch {}
        map = null;
        initLegacyFallback('WebGL error');
      }
    });
    map.addControl(new maplibregl.NavigationControl({showCompass: false}), 'bottom-right');

    map.on('load', () => {
      map.resize();
      if (!hasExplicitView && !focusParam) {
        recenterMap(false);
      }
      setDayTheme(initThemeDay);

      map.getSource('regions')?.setData({
        type: 'FeatureCollection',
        features: (data.regions || []).map(l => ({type: 'Feature', properties: {n: l.n}, geometry: {type: 'Point', coordinates: toLL(l.x, l.y)}})),
      });
      map.getSource('neighborhoods')?.setData({
        type: 'FeatureCollection',
        features: (data.neighborhoods || []).map(l => ({type: 'Feature', properties: {n: l.n}, geometry: {type: 'Point', coordinates: toLL(l.x, l.y)}})),
      });
      map.getSource('labels')?.setData({
        type: 'FeatureCollection',
        features: (data.labels || []).map(l => ({type: 'Feature', properties: {n: l.n}, geometry: {type: 'Point', coordinates: toLL(l.x, l.y)}})),
      });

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
        rustCore: !!wasmCore,
        rustSearch: searchInWasm,
        pixelRatio: mapPixelRatio,
        displacedGroups: lastDisplaced,
        spiderSpokes: lastSpokes,
        totalMarkers: markerFeatures.length,
        neighborhoodsCount: (data.neighborhoods || []).length,
        safeCodesCount: (data.safeCodes || []).length,
        guidePagesCount: (data.guidePages || []).length,
        interiorsCount: markerFeatures.reduce((a, m) => a + (m.int ? 1 : 0), 0),
        selectedCats: cats.size,
        activePreset,
        groupPins,
        heatOn,
        interiorsOnly,
        famMode,
        hideFound,
        spoilerGate,
        foundCount: found.size,
        savedCount: favorites.size,
        customPinsCount: customPins.length,
        routeStops: routePlan.ids.length,
        secondScreen,
        tapMark,
        campsCount: campsList.length,
        theme: isDayActive() ? 'day' : 'night',
        cardOpen: !card.hidden,
        cardTitle: card.hidden ? '' : (card.querySelector('h2')?.textContent || ''),
      });

      // A shared view entirely over omitted ocean can finish without any HTTP tiles.
      if (!basemapLoaded && oobSkipped && map.areTilesLoaded()) basemapLoaded = true;
      ready = true;
      renderDockAndMobileStrip();
      drawFilters();
      renderOptMenu();
      renderRouteHud();
      applyVectorLayers();
      layoutMarkers(true);
      maybeMarkReady();

      if (secondScreen) setSecondScreen(true);
      if (focusParam) focusById(focusParam, false);

      const pointerLayers = ['pins', 'dots', 'clusters', 'custom-pins', 'camp-line', 'camp-labels'];
      pointerLayers.forEach(l => {
        map.on('mouseenter', l, () => { map.getCanvas().style.cursor = 'pointer'; });
        map.on('mouseleave', l, () => { map.getCanvas().style.cursor = ''; });
      });

      // Subtle county hover highlight at overview zoom
      map.on('mousemove', 'county-fill', e => {
        const fid = e.features?.[0]?.id;
        if (fid === hoveredCountyId) return;
        if (hoveredCountyId != null) {
          try { map.setFeatureState({source: 'counties', id: hoveredCountyId}, {hover: false}); } catch {}
        }
        hoveredCountyId = fid ?? null;
        if (hoveredCountyId != null) {
          try { map.setFeatureState({source: 'counties', id: hoveredCountyId}, {hover: true}); } catch {}
        }
      });
      map.on('mouseleave', 'county-fill', () => {
        if (hoveredCountyId != null) {
          try { map.setFeatureState({source: 'counties', id: hoveredCountyId}, {hover: false}); } catch {}
          hoveredCountyId = null;
        }
      });

      map.on('click', e => {
        if (dropPinMode) {
          dropPinMode = false;
          renderChips();
          const [ux, uy] = fromLL(e.lngLat.lng, e.lngLat.lat);
          openCustomPinModal(ux, uy);
          return;
        }

        const hits = map.queryRenderedFeatures(e.point, {layers: ['custom-pins', 'pins', 'dots', 'clusters', 'camp-labels', 'camp-line', 'camp-fill']});
        if (!hits.length) {
          if (!secondScreen) closeCard();
          return;
        }

        const cHit = hits.find(f => f.layer.id === 'custom-pins');
        if (cHit) {
          const cp = customPins.find(p => p.id === cHit.properties.id);
          if (cp) { openCustomPinCard(cp); return; }
        }

        const pin = hits.find(f => f.layer.id === 'pins' || f.layer.id === 'dots');
        if (pin) {
          const rec = markerFeatures.find(m => m.id === pin.properties.id);
          if (rec) {
            if (tapMark) {
              const prevState = found.has(rec.id);
              store.toggleFound(rec.id, !prevState).then(snap => {
                found = snap.found;
                layoutMarkers(true);
                showToast(`${!prevState ? '✓ Found' : 'Unmarked'}: ${displayName(rec)}`, () => {
                  store.toggleFound(rec.id, prevState).then(s2 => { found = s2.found; layoutMarkers(true); });
                });
              });
              return;
            }
            if (secondScreen) {
              activePlaceId = rec.id;
              renderSelectedRing();
              updateSecondScreenBar();
              syncURL();
              return;
            }
            openCard(rec);
            return;
          }
        }

        const cl = hits.find(f => f.layer.id === 'clusters');
        if (cl) {
          map.easeTo({center: cl.geometry.coordinates, zoom: Math.min(8.4, map.getZoom() + 1.9), duration: reducedMotion.matches ? 0 : 280});
          return;
        }

        const camp = hits.find(f => f.layer.id === 'camp-labels' || f.layer.id === 'camp-line' || f.layer.id === 'camp-fill');
        if (camp && !secondScreen) openCampCard(camp.properties);
      });

      // View changes arrive in bursts (pinch, wheel, inertia). Do the work once the view settles.
      let viewTimer = 0;
      const onViewSettled = () => {
        viewTimer = 0;
        if (!map) return;
        if (layoutKeyFor(map.getZoom()) !== lastLayoutKey) layoutMarkers(false);
        if (consoleMode) updateReticleSnap();
      };
      const scheduleViewWork = () => { clearTimeout(viewTimer); viewTimer = setTimeout(onViewSettled, 80); };
      map.on('move', () => { if (consoleMode) updateReticleSnap(); });
      map.on('zoomend', () => { scheduleViewWork(); syncURL(); if (filters.classList.contains('open')) setTimeout(updateInViewPanel, 0); });
      map.on('moveend', () => { if (consoleMode) scheduleViewWork(); syncURL(); if (filters.classList.contains('open')) setTimeout(updateInViewPanel, 0); });
    });
  }

  boot();
})();
