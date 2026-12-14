(function () {
  const P = window.Physics, A = window.Art, S = window.Sfx;
  // Кампания — все уровни миров по порядку; уровни дня — отдельный пул.
  const LEVELS = window.LEVELS.filter((L) => !L.daily);
  const DAILY = window.LEVELS.filter((L) => L.daily);
  const canvas = document.getElementById('game');
  const c = canvas.getContext('2d');
  const TAU = Math.PI * 2;
  const SWISH_SPEED = 900;   // скорость мяча у кольца, с которой попадание звучит «влетел»
  const HINT_PRICE = 50, INK_PRICE = 30, SKIP_PRICE = 120;
  const GIFTS = [20, 30, 40, 50, 60, 80, 150];

  // ---------- миры ----------
  // Главы: 0 — ручные уровни, дальше каждые 10 уровней вводят новую механику, потом всё вперемешку.
  const MECH_INFO = {
    pad: { name: 'БАТУТЫ', intro: 'Батут подбрасывает мяч выше' },
    wind: { name: 'ВЕТЕР', intro: 'Ветер сносит мяч, поток поднимает вверх' },
    portal: { name: 'ПОРТАЛЫ', intro: 'Влетай в любой портал — вылетишь из другого' },
    spike: { name: 'ШИПЫ', intro: 'Коснёшься шипов — мяч лопнет' },
    saw: { name: 'ПИЛЫ', intro: 'Пилы качаются — выбери путь' },
    water: { name: 'ВОДА', intro: 'Мяч ныряет и выпрыгивает вверх' },
    magnet: { name: 'МАГНИТЫ', intro: 'Магнит тянет мяч к себе' },
    fade: { name: 'ТАЮЩАЯ КРАСКА', intro: 'Линия исчезает через пару секунд' },
    mix: { name: 'ВПЕРЕМЕШКУ', intro: 'Все механики вместе' },
  };
  const WORLDS = [];
  LEVELS.forEach((L) => {
    const k = L.chapter || 0;
    if (!WORLDS[k]) WORLDS[k] = k === 0 ? { name: 'ПЛОЩАДКА', mech: null } : { name: (MECH_INFO[L.mech] || MECH_INFO.mix).name, mech: L.mech, intro: (MECH_INFO[L.mech] || MECH_INFO.mix).intro };
  });
  for (let k = 0; k < WORLDS.length; k++) if (!WORLDS[k]) WORLDS[k] = { name: '—', mech: null };
  const worldOf = (i) => LEVELS[i].chapter || 0;
  const worldStart = WORLDS.map((w, k) => LEVELS.findIndex((L) => (L.chapter || 0) === k));
  const worldLevels = (k) => LEVELS.map((L, i) => i).filter((i) => worldOf(i) === k);

  // ---------- улучшения ----------
  const UPGRADES = [
    { id: 'ink', name: 'Запас краски', desc: '+6% краски', icon: 'ink', prices: [80, 160, 280, 450, 700] },
    { id: 'magnet', name: 'Звёздный магнит', desc: 'Ловит звёзды дальше', prices: [100, 200, 350, 550, 800] },
    { id: 'chest', name: 'Щедрый сундук', desc: '+6 монет в сундуке', prices: [120, 220, 360, 540, 760] },
  ];

  // ---------- сохранение ----------
  const SAVE_KEY = 'dunk-doodle-v1';
  const save = {
    coins: 50, level: 0, stars: [], skin: 'classic', brush: 'white',
    owned: ['classic', 'white'], record: 0, sound: true, music: true, soundVol: 1, musicVol: 0.4, lang: 'ru', giftDay: '', giftStreak: 0, chests: 0,
    up: { ink: 0, coins: 0, magnet: 0, chest: 0 }, taskDay: '', tasks: [], tasksBonus: false, dailyDay: '', dailyStars: 0, worldsDone: [],
  };
  // на Пикабу сохранение приходит из облака (js/platform-pikabu.js)
  const cloud = window.Cloud;
  if (cloud) cloud.now = () => save;
  try { Object.assign(save, (cloud && cloud.data) || JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { /* без хранилища */ }
  save.up = Object.assign({ ink: 0, coins: 0, magnet: 0, chest: 0 }, save.up);
  const chestPrize = () => 20 + 6 * save.up.chest;   // сколько монет лежит в сундуке
  // мяч или кисть убрали из магазина — надеваем стандартные
  if (!window.Art.SKINS.some((s) => s.id === save.skin)) save.skin = 'classic';
  if (!window.Art.BRUSHES.some((b) => b.id === save.brush)) save.brush = 'white';
  const persist = () => { save.t = Date.now(); if (cloud) cloud.save(save); try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* без хранилища */ } };
  // настройки звука и языка из сохранения
  function applySettings() {
    S.on = save.sound;
    S.musicOn = save.music;
    S.soundVol = save.soundVol;
    S.musicVol = save.musicVol;
    S.apply();
    window.I18n.lang = save.lang;
    document.documentElement.lang = save.lang;
  }
  applySettings();
  window.setPlatformLang = (l) => { if (!save.langSet) { save.lang = ['ru', 'be', 'kk', 'uk', 'uz'].includes(l) ? 'ru' : 'en'; applySettings(); } };
  save.level = Math.min(save.level, LEVELS.length - 1);
  while (save.level < LEVELS.length - 1 && save.stars[save.level] != null) save.level++;

  // пробный мяч или кисть из бабла: действует save.trial.left уровней, потом возвращается свой
  const trialOf = (kind) => {
    const t = save.trial;
    if (!t || t.kind !== kind || !(t.left > 0)) return null;
    return (kind === 'skin' ? A.SKINS : A.BRUSHES).find((it) => it.id === t.id) || null;
  };
  const skin = () => trialOf('skin') || A.SKINS.find((s) => s.id === save.skin) || A.SKINS[0];
  const brush = () => trialOf('brush') || A.BRUSHES.find((b) => b.id === save.brush) || A.BRUSHES[0];
  // в магазине есть что купить за монеты — на плитке «Магазин» горит «!»
  const shopReady = () => [...A.SKINS, ...A.BRUSHES].some((it) => !it.ad && !it.world && it.price > 0 && !save.owned.includes(it.id) && save.coins >= it.price) ||
    UPGRADES.some((u) => save.up[u.id] < u.prices.length && save.coins >= u.prices[save.up[u.id]]);
  const today = () => new Date().toDateString();
  const dayNumber = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
  const totalStars = () => save.stars.reduce((a, b) => a + (b || 0), 0);
  // глава открывается по звёздам: нужна половина всех звёзд предыдущих глав (округлено до 5),
  // собирать все звёзды и даже проходить последний уровень прошлой главы не обязательно
  const chapterNeed = (k) => Math.round(worldStart[k] * 3 * 0.5 / 5) * 5;
  const worldOpen = (k) => k === 0 || save.devUnlock || totalStars() >= chapterNeed(k);
  // уровень открыт, если пройден предыдущий (первый уровень главы — сразу) и глава открыта
  const levelOpen = (i) => save.devUnlock || ((i === 0 || i === worldStart[worldOf(i)] || save.stars[i - 1] != null) && worldOpen(worldOf(i)));

  // ---------- задания дня ----------
  const TASK_POOL = [
    { id: 'win', text: (n) => `Пройди ${n} уровня`, goals: [3, 4, 5], reward: 40 },
    { id: 'stars', text: (n) => `Собери ${n} звёзд`, goals: [6, 9, 12], reward: 40 },
    { id: 'perfect', text: (n) => `${n} уровня на 3 звезды`, goals: [2, 3], reward: 50 },
    { id: 'record', text: (n) => `Забей ${n} в рекорде`, goals: [5, 8, 10], reward: 50 },
    { id: 'daily', text: () => 'Пройди уровень дня', goals: [1], reward: 60 },
    { id: 'clean', text: (n) => `${n} раза в кольцо без касания`, goals: [2, 3], reward: 45 },
  ];
  function ensureTasks() {
    if (save.taskDay === today() && save.tasks.length) return;
    // задания выбираются детерминированно от номера дня
    let s = dayNumber() * 9301 + 49297;
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const pool = TASK_POOL.slice().sort(() => r() - 0.5).slice(0, 3);
    save.tasks = pool.map((t) => ({ id: t.id, goal: t.goals[Math.floor(r() * t.goals.length)], have: 0, claimed: false }));
    save.taskDay = today();
    save.tasksBonus = false;
    persist();
  }
  function taskProgress(id, n = 1) {
    ensureTasks();
    for (const t of save.tasks) {
      if (t.id !== id || t.have >= t.goal) continue;
      t.have = Math.min(t.goal, t.have + n);
      if (t.have >= t.goal) popup('ЗАДАНИЕ ВЫПОЛНЕНО!', 360, 300, '#9df25a', 40, 1.6);
    }
    persist();
  }
  const taskDef = (t) => TASK_POOL.find((q) => q.id === t.id);
  const tasksReady = () => { ensureTasks(); return save.tasks.some((t) => t.have >= t.goal && !t.claimed) || (save.tasks.every((t) => t.claimed) && !save.tasksBonus); };

  // ---------- состояние ----------
  let screen = 'menu';       // menu | map | play | shop
  let modal = null;          // win | lose | gift | pause | tasks | world
  let mode = 'levels';       // levels | record | daily
  let padHit = [];
  let chestFx = { ready: false };   // сцена сундука: открылся ли, сколько раз уже трясся
  let erasing = false, inkBoost = 1, mapWorld = 0, worldModal = null, shards = [];
  let levelIndex = 0, sim = null;
  let strokes = [], drawing = null, inkUsed = 0, hint = false;
  // когда появился каждый кусок линии — для «впрыска» краски
  const segBorn = new WeakMap();
  let buttons = [], pressed = null;
  let particles = [], popups = [], flyCoins = [];
  // показанное число монет догоняет настоящее по мере прилёта монеток
  let shownCoins = save.coins, coinPop = 0, coinIcon = { x: 52, y: 56 }, coinChain = 0;
  let time = 0, modalT = 0, endT = 0, shake = 0, squash = 0, swing = 0, slow = 0;
  let hitAmp = 0, hitTime = 9, hitDir = 0, petPlayed = false;
  // котик (мяу) и пёсик (гав): один звук, один раз за раунд — при первом столкновении мяча.
  // once = true — предпросмотр в магазине: играет всегда.
  const meowWhen = (once = false) => {
    const sk = skin();
    if (!(sk.cat || sk.dog) || (petPlayed && !once)) return;
    if (!once) petPlayed = true;
    if (sk.cat) S.meow('chirp'); else S.bark('chirp');
  };
  let flyStars = [], hudLit = 0, hudPop = [0, 0, 0], rays = [];
  let ripples = [];   // волны на воде от падения мяча: { x, age, amp }
  // Путь звезды в счётчик: 0–0.22 — вспышка и раздувание на месте с перелётом,
  // дальше — дуга с разгоном, к концу звезда сжимается до размера ячейки.
  function flyPos(f) {
    const t = Math.min(1, f.t), s = f.s || 1;
    if (t < 0.22) {
      const k = t / 0.22, el = 1 - Math.cos(k * Math.PI * 2.5) * Math.exp(-k * 4);
      return { x: f.x0, y: f.y0 - k * 18 * s, r: (30 + 26 * el) * s };
    }
    const e = Math.pow((t - 0.22) / 0.78, 1.9);
    const side = f.tx > f.x0 ? -1 : 1;
    return {
      x: f.x0 + (f.tx - f.x0) * e + Math.sin(e * Math.PI) * 110 * side * s,
      y: f.y0 - 18 * s + (f.ty - f.y0 + 18 * s) * e - Math.sin(e * Math.PI) * 140 * s,
      r: (56 - e * 36) * s,
    };
  }
  let board = { amp: 0, t: 9, dir: 1 };
  // сетка движущегося кольца — пружина: отстаёт от хода и качается на разворотах
  let net = { x: 0, v: 0, hoopX: null };
  let springs = {}, boingAt = -9, pencilAt = -9, strokeAt = 0;
  let trail = [];
  const PER_PAGE = 12;
  let mapPage = 0;
  let record = null, win = null, shopTab = 'skins';
  // прокрутка витрины магазина: смещение, предел, перетаскивание пальцем и инерция
  let shopScroll = 0, shopMax = 0, shopVel = 0, shopDrag = null, shopArea = null;

  // ---------- раскладка интерфейса ----------
  // Каждый элемент меню и HUD можно сдвинуть и отмасштабировать из дев-режима (js/dev.js).
  const layout = JSON.parse(JSON.stringify(window.LAYOUT || {}));
  const xforms = {};
  let uiItems = [], curXf = null, devLayout = false, devSel = null, devDrag = null, devDirty = false, devNotify = () => {};
  const mapWith = (f, x, y) => (f ? [f.cx + f.dx + (x - f.cx) * f.s, f.cy + f.dy + (y - f.cy) * f.s] : [x, y]);
  // Привязка элементов к краям ЭКРАНА, а не мира: [по горизонтали, по вертикали], 0 — левый/верхний край,
  // 1 — правый/нижний, 0.5 — центр, дроби между — доли свободного места. Это правило «якорей» из игровых движков:
  // игровое поле держит пропорцию, а интерфейс липнет к границам окна и обходит безопасные поля (вырезы).
  const ANCHOR = {
    'play.coins': [0, 0], 'play.eraser': [0, 0], 'play.hint': [0, 0], 'play.menu': [1, 0], 'play.retry': [1, 0],
    'play.level': [0.5, 0], 'play.stars': [0.5, 0], 'play.ink': [0.5, 0], 'play.tip': [0.5, 0], 'play.score': [0.5, 0],
    'menu.coins': [0, 0], 'menu.settings': [1, 0], 'nav.back': [0, 0], 'nav.coins': [1, 0],
    'menu.logo': [0.5, 0.28], 'menu.hoop': [0.5, 0.5], 'menu.play': [0.5, 0.72],
    'menu.shop': [0.5, 1], 'menu.map': [0.5, 1], 'menu.tasks': [0.5, 1], 'menu.gift': [0.5, 1],
  };
  // Элементы, которые должны быть удобны для пальца: на узких экранах слегка увеличиваются (не меньше ~48 px).
  const TOUCH = new Set(['play.coins', 'play.eraser', 'play.hint', 'play.menu', 'play.retry', 'menu.coins', 'menu.settings']);
  // Главное меню в горизонтальном окне: центры элементов в мире 1280x720 (null — остаётся по якорю).
  const LAND_TILE_SCALE = 0.78;   // размер нижнего ряда плиток в горизонтальном окне (в вертикальном — 1)
  const LAND_MENU = { 'menu.logo': [380, 190, 0.9], 'menu.play': [380, 425, 1], 'menu.hoop': [940, 350, 1] };

  // Рисует fn в системе координат f и переносит за ней кнопки, созданные внутри.
  function xformed(f, fn) {
    c.save();
    c.translate(f.cx + f.dx, f.cy + f.dy);
    c.scale(f.s, f.s);
    c.translate(-f.cx, -f.cy);
    const list = buttons, from = list.length, prev = curXf;
    curXf = f;
    fn();
    curXf = prev;
    c.restore();
    // dim() внутри окна заменяет массив кнопок целиком — тогда переносим все
    for (const bt of buttons === list ? buttons.slice(from) : buttons) {
      [bt.x, bt.y] = mapWith(f, bt.x, bt.y);
      bt.w *= f.s;
      bt.h *= f.s;
    }
  }

  // Окно в уменьшенном масштабе: искры, монеты и надписи, запущенные из него (в кадре или по нажатию кнопки),
  // появляются там, где они на экране, и того же масштаба, что окно.
  let fxXf = null;
  const fxS = () => (fxXf ? fxXf.s : 1);
  function windowed(f, fn) {
    const inFx = (g) => { const prev = fxXf; fxXf = f; try { return g(); } finally { fxXf = prev; } };
    inFx(() => xformed(f, fn));
    for (const bt of buttons) { const go = bt.go; bt.go = (...a) => inFx(() => go(...a)); }
  }

  const EDGE_PAD = 22;   // отступ кнопок от боковой стенки в горизонтальной игре
  function ui(key, x, y, w, h, fn) {
    const o = layout[key] || {};
    const an = ANCHOR[key] || [0.5, 0.5];
    const v = view(), sc = scale || 1, bw = landNow ? P.W : 720, bh = landNow ? P.H : 1280;
    // по горизонтали: в вертикальном мире — колонка 720, в горизонтальном — весь экран
    // в горизонтальной игре кнопки у краёв прижаты не к краю окна, а к стенке поля изнутри (стенка — пунктир по x = 4 и P.W - 4)
    const inField = landNow && screen === 'play' && /^play\./.test(key);
    const hx0 = landNow ? (inField ? Math.max(v.x0, EDGE_PAD) : v.x0) : 0, hx1 = landNow ? (inField ? Math.min(v.x1, P.W - EDGE_PAD) : v.x1) : 720;
    const il = inset.l / sc, ir = inset.r / sc, it = inset.t / sc, ib = inset.b / sc;
    let dx = an[0] === 0 ? hx0 + il : an[0] === 1 ? hx1 - 720 - ir : (hx0 + hx1) / 2 - 360;
    let dy = an[1] === 0 ? v.y0 + it : an[1] === 1 ? v.y1 - 1280 - ib : v.y0 + an[1] * (v.y1 - v.y0 - 1280);
    let s = o.s || 1;
    // увеличение на маленьких экранах; опорная точка — угол, к которому прижат элемент
    let px = x + w / 2, py = y + h / 2;
    if (TOUCH.has(key)) {
      const boost = Math.min(1.5, Math.max(1, 0.62 / sc / 1));
      if (boost > 1.001) {
        s *= boost;
        px = an[0] === 0 ? x : an[0] === 1 ? x + w : px;
        py = an[1] === 0 ? y : an[1] === 1 ? y + h : py;
      }
    }
    // главное меню в горизонтальном окне собирается заново: левая половина — логотип и «Играть», правая — кольцо
    const lm = landNow && screen === 'menu' ? LAND_MENU[key] : null;
    if (lm) { px = x + w / 2; py = y + h / 2; dx = lm[0] - px; dy = lm[1] - py; s = lm[2] * (o.s || 1); }
    else if (landNow && screen === 'menu' && /^menu\.(shop|map|tasks|gift)$/.test(key)) {
      // нижний ряд плиток по центру экрана: поменьше и прижат к самому низу (подпись не обрезается)
      const i = ['shop', 'map', 'tasks', 'gift'].indexOf(key.slice(5));
      const ts = LAND_TILE_SCALE;
      s = ts * (o.s || 1);
      px = x + w / 2; py = y + h / 2;
      dx = 640 + (i - 1.5) * 170 * ts - px;
      dy = v.y1 - ib - 10 - (h / 2) * s - py;   // нижний край плитки с подписью — в 10 мире-пикселях от низа
    }
    const f = { cx: px, cy: py, dx: dx + (o.dx || 0), dy: dy + (o.dy || 0), s };
    xformed(f, fn);
    xforms[key] = f;
    const [left, top] = mapWith(f, x, y);
    uiItems.push({ key, x: left, y: top, w: w * f.s, h: h * f.s });
  }

  function devMove(key, dx, dy, ds = 0) {
    const o = layout[key] || (layout[key] = { dx: 0, dy: 0, s: 1 });
    o.dx = Math.round(o.dx + dx);
    o.dy = Math.round(o.dy + dy);
    o.s = Math.round(Math.max(0.4, Math.min(2.5, o.s + ds)) * 100) / 100;
    devDirty = true;
    devNotify();
  }

  function drawLayoutFrames() {
    c.save();
    c.lineWidth = 2;
    for (const it of uiItems) {
      const on = it.key === devSel;
      c.setLineDash(on ? [] : [8, 6]);
      c.strokeStyle = on ? '#9df25a' : 'rgba(255,255,255,.55)';
      c.strokeRect(it.x, it.y, it.w, it.h);
    }
    c.restore();
  }

  window.addEventListener('keydown', (e) => {
    if (!devLayout || !devSel || !e.key.startsWith('Arrow')) return;
    e.preventDefault();
    const d = e.shiftKey ? 10 : 2;
    devMove(devSel, e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0, e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0);
  });

  // ---------- размеры ----------
  // Обычный мир 720x1280. У горизонтального уровня (level.land) мир 1280x720: P.W и P.H меняются на лету.
  // Ориентация: null — по форме окна, 'land' или 'portrait' — принудительно (переключатель в DEV, запоминается).
  let forcedOrient = null;
  try { forcedOrient = localStorage.getItem('dd-orient') || null; } catch (e) { /* без хранилища */ }
  const landMode = () => forcedOrient === 'land' ? true : forcedOrient === 'portrait' ? false : canvas.clientWidth > canvas.clientHeight * 1.15;
  let landNow = false;
  function setWorld(land) {
    if (land === landNow) return;
    landNow = land;
    P.W = land ? 1280 : 720;
    P.H = land ? 720 : 1280;
    resize();
  }
  let scale = 1, ox = 0, oy = 0, dpr = 1;
  // Безопасные поля экрана (вырез камеры, скругления) берём из CSS env(safe-area-inset-*) через скрытый элемент.
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
  document.body.appendChild(probe);
  let inset = { t: 0, r: 0, b: 0, l: 0 };
  function resize() {
    const cs = getComputedStyle(probe);
    inset = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    scale = Math.min(w / P.W, h / P.H);
    ox = (w - P.W * scale) / 2;
    oy = (h - P.H * scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- эффекты ----------
  function burst(x, y, n, colors, speed = 420, kind = 'dot', gravity = 700) {
    [x, y] = mapWith(fxXf, x, y);
    speed *= fxS(); gravity *= fxS();
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = speed * (0.3 + Math.random() * 0.7);
      particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: gravity, life: 0.6 + Math.random() * 0.6, age: 0,
        r: (5 + Math.random() * 8) * fxS(), color: colors[i % colors.length], kind, rot: Math.random() * TAU,
      });
    }
  }
  // мяч разлетается на куски: секторы с фактурой скина, крутятся и падают
  function shatter(x, y, vx = 0, vy = 0) {
    const n = 5, off = Math.random() * TAU;
    for (let i = 0; i < n; i++) {
      const a0 = off + (i / n) * TAU, a1 = off + ((i + 1) / n) * TAU, mid = (a0 + a1) / 2;
      const sp = 260 + Math.random() * 280;
      shards.push({
        x: x + Math.cos(mid) * 20, y: y + Math.sin(mid) * 20, a0, a1,
        vx: Math.cos(mid) * sp + vx * 0.2, vy: Math.sin(mid) * sp - 560 + vy * 0.15,
        rot: 0, vr: (Math.random() - 0.5) * 10, age: 0, life: 2 + Math.random() * 0.5,
      });
    }
    burst(x, y, 26, [skin().a, skin().b, skin().seam], 520, 'dot', 900);
  }
  // посыпка слетает с крутящегося пончика: чем быстрее вращение, тем чаще; летит по касательной к краю
  let sprinkleAcc = 0, menuDt = 0;
  // сколько мяч накрутился за последние секунды: от долгого быстрого вращения у котика кружится голова
  let spinAcc = 0, dizzy = false;
  function sprinkleOff(x, y, R, w, vx = 0, vy = 0, dt = 0, extra = 0) {
    const sk = skin();
    if (!sk.donut) return;
    sprinkleAcc += Math.min(70, Math.abs(w) * 4) * dt * (Math.abs(w) > 2.5 ? 1 : 0) + extra;
    for (; sprinkleAcc >= 1; sprinkleAcc--) {
      const a = Math.random() * TAU, rr = R * (0.55 + Math.random() * 0.3), tv = w * rr * 0.45;
      particles.push({
        x: x + Math.cos(a) * rr, y: y + Math.sin(a) * rr,
        vx: -Math.sin(a) * tv + Math.cos(a) * 60 + vx * 0.35, vy: Math.cos(a) * tv + Math.sin(a) * 60 + vy * 0.35 - 80,
        g: 1100, life: 0.7 + Math.random() * 0.5, age: 0, r: R * 0.1 + Math.random() * 3,
        color: sk.sprinkles[(Math.random() * sk.sprinkles.length) | 0], kind: 'sprinkle', rot: Math.random() * TAU,
      });
    }
  }
  // карандашная пыль от линии: короткие чёрточки цвета кисти, летят назад по ходу мяча и чуть вверх
  function lineDust(x, y, power = 1) {
    const b = sim.ball, sp = Math.hypot(b.vx, b.vy) || 1;
    const col = A.brushSpark(brush());
    const a = Math.atan2(-b.vy, -b.vx) + (Math.random() - 0.5) * 1.5, v = (50 + Math.random() * 110) * power + sp * 0.12;
    particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, g: 500, life: 0.28 + Math.random() * 0.3, age: 0,
      r: 2 + Math.random() * 2.4, color: col, kind: 'dust', rot: 0,
    });
  }
  // мяч катится по нарисованной линии — сыплется пыль
  function rideDust() {
    const b = sim.ball;
    if (Math.hypot(b.vx, b.vy) < 140) return;
    for (const s of sim.lines) {
      const dx = s[2] - s[0], dy = s[3] - s[1], l2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((b.x - s[0]) * dx + (b.y - s[1]) * dy) / l2));
      const cx = s[0] + dx * t, cy = s[1] + dy * t;
      if (Math.hypot(b.x - cx, b.y - cy) < P.BALL_R + P.LINE_R + 3 && Math.random() < 0.55) lineDust(cx, cy);
    }
  }
  // расходящееся кольцо-вспышка
  const ring = (x, y, color = '#fff', size = 90, life = 0.45) => { [x, y] = mapWith(fxXf, x, y); particles.push({ x, y, vx: 0, vy: 0, g: 0, life, age: 0, r: size * fxS(), color, kind: 'ring', rot: 0 }); };
  const confetti = (x, y) => burst(x, y, 70, ['#ff5a4e', '#ffd21f', '#55e06a', '#3fb6ff', '#ff6fb5'], 800, 'paper', 900);
  // надписи живут подольше и не мельче 48, чтобы их успевали прочитать
  const popup = (str, x, y, color = '#fff', size = 64, life = 1.1) => { [x, y] = mapWith(fxXf, x, y); popups.push({ str, x, y, color, size: Math.max(48, size * 1.1), age: 0, life: Math.max(1.2, life * 1.5) }); };
  function sendCoins(x, y, n) {
    [x, y] = mapWith(fxXf, x, y);
    // n — сумма; монеток летит до 14, каждая несёт свою долю суммы
    const count = Math.max(1, Math.min(14, Math.ceil(n / 5)));
    for (let i = 0; i < count; i++) {
      const value = Math.floor(n / count) + (i < n % count ? 1 : 0);
      const a = Math.random() * TAU, d = 40 + Math.random() * 90;
      flyCoins.push({ x0: x, y0: y, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.6, t: -0.18 - i * 0.06, value, side: Math.random() < 0.5 ? -1 : 1 });
    }
  }
  function addCoins(n, x = 360, y = 640) {
    save.coins += n;
    sendCoins(x, y, n);
    persist();
  }

  // ---------- игра ----------
  function resetRound() {
    trail = [];
    flyStars = []; hudLit = 0; hudPop = [0, 0, 0]; rays = []; ripples = [];
    board = { amp: 0, t: 9, dir: 1 };
    net = { x: 0, v: 0, hoopX: null };
    boingAt = -9;
    petPlayed = false;
    strokes = [];
    drawing = null;
    inkUsed = 0;
    particles = [];
    popups = [];
    modal = null;
    endT = 0;
    slow = 0;
    win = null;
    shards = [];
    erasing = false;
  }

  function startLevel(i, keepHint = false) {
    // первый уровень нового мира: показываем заставку мира один раз
    const w = worldOf(i);
    if (w > 0 && WORLDS[w].mech && WORLDS[w].mech !== 'mix' && i === worldStart[w] && !(save.seenWorlds || []).includes(w)) {
      save.seenWorlds = [...(save.seenWorlds || []), w];
      persist();
      worldModal = w;
    }
    mode = 'levels';
    levelIndex = i;
    resetRound();
    if (!keepHint) {
      // каждый 3-й новый запуск уровня — бабл с мячом или кистью (если нет пробного предмета)
      save.levelStarts = (save.levelStarts || 0) + 1;
      track('level_start', { [levelName()]: { attempt: tryNo() } });
      bubble = adsOn() && !save.trial && save.levelStarts % 3 === 0 ? pickBubble() : null;
    }
    if (!keepHint) { hint = false; inkBoost = 1; }
    sim = newSim(landOf(LEVELS[i]));
    screen = 'play';
    if (worldModal != null) { modal = 'world'; modalT = 0; }
  }

  // Горизонтальная версия уровня (js/land-levels.js, мир 1280x720, тот же порядок, что window.LEVELS):
  // в широком окне играем её, если она есть
  const landOf = (L) => (landMode() && window.LAND_LEVELS && window.LAND_LEVELS[window.LEVELS.indexOf(L)]) || L;
  // Экспериментальный горизонтальный уровень (js/land-level.js, мир 1280x720)
  function startLand(keepHint = false) {
    if (!window.LAND_LEVEL) return;
    mode = 'land';
    resetRound();
    if (!keepHint) { hint = false; inkBoost = 1; }
    sim = newSim(window.LAND_LEVEL);
    screen = 'play';
  }

  // Мяч с характером выбранного скина (P.BALLS). Подсказка — под этот мяч: из js/ball-hints.js (tools/ball-hints.js),
  // там же — на сколько смягчён характер мяча на уровне, который иначе этим мячом на 3 звезды не взять.
  // Уровня нет в таблице (ежедневный, изменённый) — подсказка ищется на лету; не нашлась — раунд с подсказкой идёт классическим мячом.
  const hintCache = new Map();
  function ballEntry(L, id) {
    if (id === 'classic' || !L.hint) return { line: L.hint, soften: 0 };
    const row = (window.BALL_HINTS || {})[window.Solver.hintKey(L)];
    if (!row) return null;
    const h = id in row ? row[id] : L.hint;
    return h && h.line ? h : { line: h, soften: 0 };
  }
  function newSim(L) {
    const id = skin().id, e = ballEntry(L, id);
    const s = P.createSim(L, id, e ? e.soften : 0);
    s.skin = id;
    s.ballEntry = e;
    return s;
  }
  // линия подсказки для текущего раунда; если под мяч её нет — мяч в этом раунде классический
  function hintLine() {
    if (sim.hintLine === undefined) {
      let line = sim.ballEntry && sim.ballEntry.line;
      if (!sim.ballEntry && sim.level.hint) {
        const ck = window.Solver.hintKey(sim.level) + sim.skin;
        if (!hintCache.has(ck)) hintCache.set(ck, window.Solver.ballHint(sim.level, sim.skin, { budget: 1500 }));
        line = hintCache.get(ck);
      }
      if (!line) { sim.bp = P.ballParams(); line = sim.level.hint; }
      sim.hintLine = line;
    }
    return sim.hintLine;
  }

  // Бабл с предложением: мяч или кисть, которых у игрока нет. За рекламу: предмет «за рекламу» остаётся навсегда,
  // купленный за монеты — даётся попробовать на 3 уровня.
  let bubble = null;
  function pickBubble() {
    const pool = [];
    for (const [kind, list] of [['skin', A.SKINS], ['brush', A.BRUSHES]]) {
      for (const it of list) if (!it.world && !save.owned.includes(it.id) && (it.ad || it.price > 0)) pool.push({ kind, item: it });
    }
    if (!pool.length) return null;
    // поочерёдно: предмет «за рекламу» (навсегда) и пробный на 3 уровня
    const wantAd = (save.levelStarts / 3) % 2 === 1;
    const part = pool.filter((p) => !!p.item.ad === wantAd);
    const from = part.length ? part : pool;
    return { ...from[Math.floor(Math.random() * from.length)], t0: time };
  }
  function takeBubble() {
    const b = bubble;
    if (!b) return;
    watchAd(() => {
      if (b.item.ad) { if (!save.owned.includes(b.item.id)) save.owned.push(b.item.id); save[b.kind] = b.item.id; }
      else save.trial = { kind: b.kind, id: b.item.id, left: 3 };
      bubble = null;
      persist();
      S.win();
      confetti(bubblePos().x, bubblePos().y);
      if (mode === 'levels' && sim && !sim.started) startLevel(levelIndex, true);   // новый мяч — сразу в этом уровне
    }, 'bubble');
  }
  // бабл — у края экрана, на стороне, противоположной мячу; если там стоят предметы, звёзды или кольцо — ищем свободное место
  let bubbleAt = null;
  function bubblePos() {
    const L = sim.level;
    if (bubbleAt && bubbleAt.L === L) return bubbleAt;
    const W = L.land ? 1280 : 720, far = L.ball[0] > W / 2, xs = L.land ? [far ? 96 : W - 96, far ? W - 96 : 96, far ? 210 : W - 210, far ? W - 210 : 210] : [far ? 96 : W - 96, far ? W - 96 : 96], SV = window.Solver;
    const spots = [];
    for (let y = L.land ? 320 : 300; y <= (L.land ? 590 : 1080); y += 45) for (const x of xs) spots.push([x, y]);
    const ax = L.move ? L.move.ax : 0;
    const things = [...SV.shapesOf(L), { s: [...L.ball, ...L.ball], r: P.BALL_R },
      { rect: [L.hoop[0] - 102 - ax, L.hoop[1] - 140, L.hoop[0] + 102 + ax, L.hoop[1] + 100] },
      ...(L.stars || []).map((q) => ({ s: [q[0], q[1], q[0], q[1]], r: P.STAR_R })),
      // зона ветра с вентилятором и линия подсказки тоже не под пузырём
      ...(L.winds || []).map((w) => ({ rect: [Math.min(w[0], w[2]) - 40, Math.min(w[1], w[3]) - 40, Math.max(w[0], w[2]) + 40, Math.max(w[1], w[3]) + 40] })),
      ...(L.hint ? [{ s: L.hint, r: P.LINE_R }] : [])];
    let best = null;
    for (const [x, y] of spots) {
      const me = { s: [x, y, x, y + 46], r: 62 }, gap = Math.min(...things.map((t) => SV.gapOf(t, me)));
      if (!best || (best.gap < 8 && gap > best.gap)) best = { x, y, gap, L };
      if (best.gap >= 8) break;
    }
    return (bubbleAt = best);
  }
  function drawBubble() {
    if (mode !== 'levels') return;
    const t = save.trial, trialItem = t && trialOf(t.kind);
    const bob = Math.sin(time * 2.2) * 6;
    const at = bubblePos(), x = at.x, y = at.y + bob;
    const icon = (kind, item, r) => {
      if (kind === 'skin') A.ball(c, x, y, r, item, { rot: Math.sin(time * 1.5) * 0.4 });
      else {
        // кисть — как на витрине магазина: плавная волна из мелких отрезков, уменьшенная до размера пузыря
        const k = r / 62, half = 80, N = 22, segs = [];
        const wave = (t) => [-half + 2 * half * t, Math.sin(t * Math.PI * 2 * 1.15 + 0.4) * 30 - 4];
        for (let q = 0; q < N; q++) { const [x0, y0] = wave(q / N), [x1, y1] = wave((q + 1) / N); segs.push([x0, y0, x1, y1]); }
        c.save();
        c.translate(x, y);
        c.scale(k, k);
        A.stroke(c, segs, item, 1, { done: 10, now: time });
        c.restore();
      }
    };
    if (trialItem && !bubble) {
      // идёт пробный предмет: маленький значок и сколько уровней осталось
      A.disc(c, x, y, 40, 'rgba(255,255,255,.18)');
      icon(t.kind, trialItem, 26);
      A.disc(c, x + 30, y + 28, 17, '#ffd21f');
      A.text(c, String(t.left), x + 30, y + 29, 22, '#3a0d4a');
      return;
    }
    if (!bubble || sim.started) return;
    const k = Math.min(1, (time - bubble.t0) * 3), sc = k < 1 ? 0.6 + 0.4 * Math.sin(k * Math.PI / 2) * 1.08 : 1;
    c.save();
    c.translate(x, y);
    c.scale(sc, sc);
    c.translate(-x, -y);
    // мыльный пузырь
    const g = c.createRadialGradient(x - 18, y - 22, 6, x, y, 62);
    g.addColorStop(0, 'rgba(255,255,255,.55)');
    g.addColorStop(0.7, 'rgba(190,230,255,.22)');
    g.addColorStop(1, 'rgba(255,170,240,.45)');
    c.beginPath();
    c.arc(x, y, 60, 0, Math.PI * 2);
    c.fillStyle = g;
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = 'rgba(255,255,255,.85)';
    c.stroke();
    icon(bubble.kind, bubble.item, 34);
    c.beginPath();
    c.ellipse(x - 24, y - 30, 12, 6, -0.6, 0, Math.PI * 2);
    c.fillStyle = 'rgba(255,255,255,.75)';
    c.fill();
    A.adIcon(c, x + 38, y + 40, 46);
    c.restore();
    A.text(c, bubble.item.ad ? 'НАВСЕГДА' : 'НА 3 УРОВНЯ', x, y + 84 * sc, 20, '#fff');
    buttons.push({ id: 'bubble', x: x - 64, y: y - 64, w: 128, h: 140, go: takeBubble });
  }

  const dailyLevel = () => DAILY[dayNumber() % DAILY.length];
  function startDaily(keepHint = false) {
    mode = 'daily';
    resetRound();
    if (!keepHint) { hint = false; inkBoost = 1; }
    sim = newSim(landOf(dailyLevel()));
    screen = 'play';
  }
  // режим разработчика: редактор уровней и тест уровня из него
  let testDone = null;
  const devOn = () => !window.RELEASE && (save.dev || /[?&]dev\b/.test(location.search));
  const editorApi = {
    test(L, done) { testDone = done; mode = 'test'; resetRound(); hint = false; inkBoost = 1; sim = P.createSim(L); screen = 'play'; },
    exit() { screen = 'menu'; },
  };
  function openEditor() { screen = 'editor'; modal = null; window.Editor.open(editorApi, Math.max(0, window.LEVELS.indexOf(LEVELS[save.level]))); }
  let logoTaps = 0, logoT = 0;
  const restart = () => { if (mode === 'test') { editorApi.test(sim.level, testDone); return; } if (mode === 'record') startRecord(); else if (mode === 'land') startLand(true); else if (mode === 'daily') startDaily(true); else startLevel(levelIndex, true); };

  function randomRecordLevel() {
    const left = Math.random() < 0.5;
    const hx = left ? 130 + Math.random() * 120 : 470 + Math.random() * 120;
    const bx = left ? 480 + Math.random() * 140 : 100 + Math.random() * 140;
    const L = { ball: [bx, 290 + Math.random() * 130], hoop: [hx, 760 + Math.random() * 270], ink: 900 };
    const n = record.score;
    if (n < 5 && Math.random() < 0.5) {
      L.wall = true;
      L.hoop[0] = left ? 156 : 564;
    }
    if (n >= 5) L.move = { ax: Math.min(90, 30 + n * 5), period: 4.5 };
    if (n >= 3) L.stars = [[360, 560 + Math.random() * 120]];
    if (n >= 8) L.bombs = [[left ? hx + 260 : hx - 260, L.hoop[1] + 130]];
    return L;
  }

  function nextRecordBall() {
    const score = record.score;
    resetRound();
    sim = newSim(randomRecordLevel());
    record.score = score;
  }

  function startRecord() {
    mode = 'record';
    record = { score: 0 };
    hint = false;
    resetRound();
    sim = newSim(randomRecordLevel());
    screen = 'play';
  }

  const coinBonus = (n) => n;   // улучшение «Монеты за уровень» убрано

  function finishWin(clean) {
    if (mode === 'test') return; // тест из редактора не трогает прогресс
    const got = sim.stars.filter(Boolean).length;
    if (clean) taskProgress('clean');
    if (mode === 'record') {
      record.score++;
      taskProgress('record');
      addCoins(2 + got * 3, sim.ball.x, sim.ball.y);
      popup('+1', sim.ball.x, sim.ball.y - 90, '#ffe45c', 90);
      return;
    }
    if (mode === 'land') {
      // эксперимент: без монет и прогресса, окно победы как у уровня дня
      win = { stars: got, coins: 0, chest: false, shown: 0, gain: 0, base: totalStars(), sent: [], landed: 0, pop: 0, tx: 560, ty: 76, daily: true, land: true };
      return;
    }
    taskProgress('stars', got);
    if (got === 3) taskProgress('perfect');
    if (mode === 'daily') {
      const first = save.dailyDay !== today();
      const prev = first ? 0 : save.dailyStars;
      save.dailyDay = today();
      save.dailyStars = Math.max(prev, got);
      if (first) taskProgress('daily');
      const coins = coinBonus(first ? 40 + got * 10 : 2);
      win = { stars: got, coins, chest: false, shown: 0, gain: 0, base: totalStars(), sent: [], landed: 0, pop: 0, tx: 560, ty: 76, daily: true };
      addCoins(coins, 360, 700);
      return;
    }
    taskProgress('win');
    if (save.trial && --save.trial.left <= 0) save.trial = null;   // пробный мяч/кисть — на 3 пройденных уровня
    const first = save.stars[levelIndex] === undefined;
    const prev = save.stars[levelIndex] || 0;
    const coins = coinBonus((first ? 10 : 2) + Math.max(0, got - prev) * 5);
    save.stars[levelIndex] = Math.max(prev, got);
    save.level = Math.max(save.level, Math.min(LEVELS.length - 1, levelIndex + 1));
    const gain = Math.max(0, got - prev);
    win = { stars: got, coins, chest: false, shown: 0, gain, base: totalStars() - gain, sent: [], landed: 0, pop: 0, tx: 560, ty: 76 };
    // мир пройден целиком — награда-скин
    const w = worldOf(levelIndex);
    if (first && w > 0 && !save.worldsDone.includes(w) && worldLevels(w).every((i) => save.stars[i] != null)) {
      save.worldsDone.push(w);
      for (const it of [...A.SKINS, ...A.BRUSHES]) if (it.world === w && !save.owned.includes(it.id)) save.owned.push(it.id);
      win.reward = w;
      win.coins += 200;
    }
    // сундук открывается после каждой победы (и повторной): шкала заливается целиком
    save.chests++;
    win.chest = true;
    win.coins += chestPrize();
    win.chestFrom = 0;
    win.chestTo = 5;
    // монеты сундука начисляются в сцене сундука, в момент открытия
    addCoins(win.coins - (win.chest ? chestPrize() : 0), 360, 790);
  }

  // платное действие: списывает монеты и выполняет go
  const pay = (price, go, y = 1100) => () => {
    if (save.coins < price) { popup('Не хватает монет', 360, y, '#ffd21f', 40); return; }
    save.coins -= price;
    persist();
    S.coin();
    go();
  };

  // Награда за рекламу. Настоящий SDK подключается так: window.Ads = { showRewarded(done) { ... done(true) } }.
  // Пока его нет, показывается заглушка на 3 секунды, после неё награда выдаётся.
  let adDone = null, adT = 0;
  const adsOn = () => !window.Ads || window.Ads.rewarded !== false;   // false — площадка не даёт рекламу за награду
  function watchAd(done, place = 'other') {
    if (window.Ads && window.Ads.showRewarded) { window.Ads.showRewarded((ok, fail) => { if (ok) done(); else if (fail) popup('Реклама недоступна', P.W / 2, P.H * 0.4, '#ffd21f', 40); }, place); return; }
    adDone = done;
    adT = 0;
    modal = 'ad';
    modalT = 0;
  }

  // ---------- статистика (js/metrika.js; без неё — ничего) ----------
  const track = (name, tree) => { if (window.Metrics) window.Metrics.send(name, tree); };
  const levelName = () => mode === 'daily' ? 'daily' : `${worldOf(levelIndex) + 1}-${levelIndex - worldStart[worldOf(levelIndex)] + 1}`;
  const fails = {};   // поражения на уровне за этот запуск игры
  const tryNo = () => { const n = (fails[levelName()] || 0) + 1; return n > 9 ? '10+' : String(n); };
  function trackEnd() {
    if (mode !== 'levels' && mode !== 'daily') return;
    const lv = levelName(), attempt = tryNo();
    if (sim.result === 'win') track('level_win', { [lv]: { attempt, stars: String(sim.stars.filter(Boolean).length), hint: hint ? 'yes' : 'no' } });
    else { fails[lv] = (fails[lv] || 0) + 1; track('level_fail', { [lv]: { cause: sim.reason || 'out', attempt } }); }
  }
  window.addEventListener('pagehide', () => track('game_closed', { [screen === 'play' && (mode === 'levels' || mode === 'daily') ? levelName() : screen]: 1 }));

  // реклама площадки в паузах: «Дальше» и «Ещё раз» после победы, «Ещё раз» после проигрыша, выход в меню;
  // частоту ограничивает площадка (Пикабу — не чаще раза в 2 минуты); без площадки — сразу дальше
  let adsWait = false;
  function between(go) {
    if (!window.Ads || !window.Ads.between) { go(); return; }
    if (adsWait) return;   // второе нажатие, пока реклама открывается
    adsWait = true;
    window.Ads.between(() => { adsWait = false; go(); });
  }

  function skipLevel() {
    track('level_skip', { [levelName()]: 1 });
    if (save.stars[levelIndex] == null) save.stars[levelIndex] = 0;
    save.level = Math.max(save.level, levelIndex + 1);
    persist();
    startLevel(levelIndex + 1);
  }

  function endRound() {
    if (mode === 'test') {
      const done = testDone;
      testDone = null;
      screen = 'editor';
      if (done) done({ result: sim.result, reason: sim.reason, stars: sim.stars.filter(Boolean).length });
      return;
    }
    trackEnd();
    if (sim.result === 'win') {
      if (mode === 'record') { nextRecordBall(); return; }
      // окно победы; шкала заполняется, и после неё появляется сундук (drawChestProgress)
      modal = 'win';
      chestFx = { ready: false };
    } else {
      if (mode === 'record') {
        record.best = record.score > save.record;
        save.record = Math.max(save.record, record.score);
        persist();
      }
      if (mode === 'levels') { save.loseN = (save.loseN || 0) + 1; persist(); }
      modal = 'lose';   // без звука поражения: окно появляется тихо
    }
    modalT = 0;
  }

  function handleEvents() {
    for (const e of sim.events) {
      // столкновение с чем угодно: линия, стена, щит, обод, батут, бомба, пила, шипы
      if (e.type === 'bounce' || e.type === 'pad' || e.type === 'board' || e.type === 'rim' || e.type === 'bomb' || e.type === 'saw' || e.type === 'spike') meowWhen();
      if (e.a !== undefined) {
        // сильнее удар — сочнее сквиш
        hitAmp = Math.min(1, 0.22 + e.v / 1300);
        hitTime = 0;
        hitDir = e.a;
      }
      if (e.type === 'bounce') {
        S.ballHit(skin().id, 'bounce', e.v);
        // твёрдая платформа: только звук и сквиш, без частиц и надписей
        if (!e.solid) {
          const n = Math.min(9, 2 + Math.round(e.v / 160));
          for (let i = 0; i < n; i++) lineDust(e.x, e.y, 1.6);
          if (e.v > 250) sprinkleOff(sim.ball.x, sim.ball.y, P.BALL_R, sim.ball.vx / P.BALL_R, sim.ball.vx, sim.ball.vy, 0, Math.min(8, e.v / 150));
          if (e.v > 450 && time - boingAt > 0.6) {
            boingAt = time;
            popup('БОИНГ!', e.x, e.y - 80, '#ffe45c', 34 + Math.min(18, e.v / 80), 0.6);
          }
        }
      } else if (e.type === 'pad') {
        S.pad();
        S.ballHit(skin().id, 'pad', e.v);
        // какой батут сработал — ближайший к точке удара
        const pads = sim.level.pads || [];
        let best = 0, bd = Infinity;
        pads.forEach((p, i) => { const d = Math.hypot((p[0] + p[2]) / 2 - e.x, (p[1] + p[3]) / 2 - e.y); if (d < bd) { bd = d; best = i; } });
        padHit[best] = time;
        hitAmp = 1;
        burst(e.x, e.y, 14, ['#ffe45c', '#fff'], 360);
        ring(e.x, e.y, '#2fe0d0', 110, 0.4);
        popup('БОИНГ!', e.x, e.y - 80, '#ffe45c', 56, 0.7);
      } else if (e.type === 'board' || e.type === 'rim') {
        if (e.type === 'board') {
          S.board(e.v);
          S.ballHit(skin().id, 'board', e.v);
          board = { amp: Math.min(1, 0.35 + e.v / 900), t: 0, dir: sim.level.hoop[0] <= P.W / 2 ? -1 : 1 };
          popup(pick(['БОНК!', 'ТУК!', 'БАМ!']), e.x, e.y - 70, '#fff', 48, 0.55);
          shake = Math.max(shake, Math.min(0.35, e.v / 3000));
        } else {
          S.rim(e.v);
          S.ballHit(skin().id, 'rim', e.v);
          board = { amp: Math.min(0.55, 0.2 + e.v / 2500), t: 0, dir: e.x < P.hoopPos(sim).x ? 1 : -1 };
          popup('ДЗЫНЬ!', e.x, e.y - 60, '#ffd0c8', 40, 0.5);
          ring(e.x, e.y, '#ffb0a0', 50, 0.3);
        }
        swing = Math.max(swing, 0.6);
        burst(e.x, e.y, 8, ['#ffb0a0', '#fff'], 260);
      } else if (e.type === 'roll') {
        // мяч крутится по ободу: дребезг, кольцо и сетка подрагивают
        S.roll(e.v);
        swing = Math.max(swing, 0.25);
        if (board.t > 0.15) board = { amp: 0.12, t: 0, dir: Math.random() < 0.5 ? -1 : 1 };
        if (Math.random() < 0.5) burst(e.x, e.y, 2, ['#fff'], 120, 'dot', 300);
      } else if (e.type === 'star') {
        S.star(e.n);
        burst(e.x, e.y, 18, ['#ffe45c', '#fff'], 380, 'star', 300);
        ring(e.x, e.y, '#ffe45c', 70, 0.35);
        const k = e.n - 1;
        const [tx, ty] = mapWith(xforms['play.stars'], 312 + k * 48, 142 - (k === 1 ? 6 : 0));
        flyStars.push({ x0: e.x, y0: e.y, tx, ty, t: 0, k, rot: 0 });
      } else if (e.type === 'bomb' || e.type === 'saw' || e.type === 'spike') {
        const bomb = e.type === 'bomb';
        // пила лопает мяч тем же обычным взрывом, что и бомба
        if (e.type === 'spike') S.spike(); else S.bomb();
        shake = 1;
        shatter(sim.ball.x, sim.ball.y, sim.ball.vx, sim.ball.vy);
        if (bomb) {
          burst(e.x, e.y, 60, ['#ff5a4e', '#ffb016', '#ffe45c', '#4b4468'], 750);
          ring(e.x, e.y, '#ffb016', 220, 0.5);
        } else burst(sim.ball.x, sim.ball.y, 30, ['#fff', '#c9c5de', '#ffe45c'], 600, 'dot', 600);
        popup(bomb ? 'БУМ!' : e.type === 'spike' ? 'ПОП!' : 'ВЖИК!', e.x, e.y - 60, '#ff7a4e', 90);
        if (navigator.vibrate) navigator.vibrate(120);
      } else if (e.type === 'portal') {
        S.portal();
        // вход схлопывается вспышкой, выход выстреливает мяч кольцами и искрами (не звёздами — их путают со звёздами уровня)
        burst(e.x, e.y, 22, ['#ffb016', '#fff0c2', '#fff'], 340, 'dot', 0);
        ring(e.x, e.y, '#ffb016', 90, 0.35);
        burst(e.x2, e.y2, 28, ['#3fb6ff', '#d6f3ff', '#fff'], 460, 'dot', 200);
        ring(e.x2, e.y2, '#ffffff', 70, 0.3);
        ring(e.x2, e.y2, '#3fb6ff', 140, 0.5);
        rays.push({ x: e.x2, y: e.y2, age: 0, life: 0.45 });
        popup('ВЖУХ!', e.x2, e.y2 - 90, '#9fe0ff', 46, 0.6);
        shake = Math.max(shake, 0.15);
        hitAmp = 1; hitTime = 0; hitDir = Math.atan2(sim.ball.vy, sim.ball.vx);
        trail = [];
      } else if (e.type === 'splash') {
        S.splash();
        ripples.push({ x: e.x, age: 0, amp: Math.min(1.4, 0.5 + Math.hypot(sim.ball.vx, sim.ball.vy) / 900) });
        burst(e.x, e.y, 22, ['#3fb6ff', '#bfeaff', '#fff'], 420, 'dot', 1100);
        hitAmp = 0.6; hitTime = 0; hitDir = Math.PI / 2;
      } else if (e.type === 'fade') {
        S.fade();
        for (const s of strokes) for (const q of s.segs) if (Math.random() < 0.35) burst((q[0] + q[2]) / 2, (q[1] + q[3]) / 2, 2, [A.brushSpark(brush())], 160, 'dot', 300);
        strokes = [];
        drawing = null;
      } else if (e.type === 'score') {
        // «свиш» — только когда мяч влетел с разгона и ничего не задел; медленный закатывается тише и иначе
        S.swish(!e.clean ? 'dirty' : e.speed >= SWISH_SPEED ? 'clean' : 'soft');
        setTimeout(() => S.ballScore(skin().id), 120);
        setTimeout(() => S.win(), 750);
        swing = 1;
        // мяч сжимается, проваливаясь в сетку
        hitAmp = 0.9; hitTime = 0; hitDir = Math.PI / 2;
        confetti(e.x, e.y);
        ring(e.x, e.y, '#fff', 130, 0.4);
        const all = sim.stars.length && sim.stars.every(Boolean);
        popup(e.clean ? 'ЧИСТО!' : all ? 'СУПЕР!' : 'ЕСТЬ!', P.W / 2, P.H * 0.4, e.clean || all ? '#ffe45c' : '#9df25a', 120);
        if (navigator.vibrate) navigator.vibrate(40);
        finishWin(e.clean);
      }
    }
    sim.events.length = 0;
  }

  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  // на всех горизонтальных уровнях запас краски одинаковый — как на первом горизонтальном; вертикальные — у каждого свой
  const landInk = () => ((window.LAND_LEVELS || [])[0] || {}).ink || sim.level.ink;
  const inkMax = () => (sim.level.land ? landInk() : sim.level.ink) * (1 + 0.06 * save.up.ink) * inkBoost;

  // Ластик: стирает отрезки рядом с пальцем и возвращает половину краски.
  function eraseAt(x, y) {
    let got = false;
    for (const s of strokes) {
      const keep = [];
      for (const q of s.segs) {
        const mx = (q[0] + q[2]) / 2, my = (q[1] + q[3]) / 2;
        if (Math.hypot(mx - x, my - y) < 40) {
          got = true;
          inkUsed = Math.max(0, inkUsed - Math.hypot(q[2] - q[0], q[3] - q[1]) * 0.5);
          const i = sim.lines.indexOf(q);
          if (i >= 0) sim.lines.splice(i, 1);
          burst(mx, my, 2, ['#fff'], 140, 'dot', 300);
        } else keep.push(q);
      }
      s.segs = keep;
    }
    strokes = strokes.filter((s) => s.segs.length || s === drawing);
    if (got && Math.random() < 0.4) S.erase();
  }

  function addPoint(x, y) {
    y = Math.max(P.MIN_Y, y);
    const [px, py] = drawing.last;
    let dx = x - px, dy = y - py;
    let d = Math.hypot(dx, dy);
    if (d < 14) return;
    const left = inkMax() - inkUsed;
    if (left <= 0) return;
    if (d > left) { x = px + (dx / d) * left; y = py + (dy / d) * left; d = left; }
    // Нельзя рисовать сквозь мяч, который ещё не стартовал.
    if (!sim.started && Math.hypot(x - sim.ball.x, y - sim.ball.y) < P.BALL_R + P.LINE_R + 4) {
      drawing.last = [x, y];
      return;
    }
    const seg = [px, py, x, y];
    drawing.segs.push(seg);
    sim.lines.push(seg);
    segBorn.set(seg, time);
    inkUsed += d;
    drawing.last = [x, y];
    if (time - pencilAt > 0.05) {
      S.pencil(d / Math.max(0.016, time - strokeAt) / 1600);
      pencilAt = time;
    }
    strokeAt = time;
    // искры цвета кисти сыплются из-под пера (звёздочек нет)
    // у особых кистей свои искры: пламя — угольки вверх, конфетти — чёрточки, мел — пыль вниз
    const br = brush(), fx = br.fx;
    for (let i = Math.random() < 0.5 ? 2 : 1; i > 0; i--) {
      const ang = Math.random() * TAU, v = 60 + Math.random() * 120;
      const bc = A.brushSpark(br, (time * 300 / 360) % 1);
      particles.push({ x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - (fx === 'fire' ? 160 : 40),
        g: fx === 'fire' ? -120 : fx === 'chalk' ? 700 : 420, life: 0.35 + Math.random() * 0.3, age: 0,
        r: (fx === 'confetti' ? 4 : 2.5) + Math.random() * 3.5, color: i % 2 || br.sparks ? bc : '#fff',
        kind: fx === 'confetti' ? 'sprinkle' : 'dot', rot: Math.random() * TAU });
    }
  }

  function endStroke() {
    if (!drawing) return;
    if (drawing.segs.length && !sim.started) {
      sim.started = true;
      S.click();
    }
    if (drawing.segs.length) drawing.done = time;
    drawing = null;
  }

  // ---------- ввод ----------
  function toWorld(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left - ox) / scale, y: (e.clientY - r.top - oy) / scale };
  }

  canvas.addEventListener('pointerdown', (e) => {
    S.unlock();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* синтетическое событие */ }
    const p = toWorld(e);
    if (screen === 'editor') { window.Editor.pointer('down', p); return; }
    if (devLayout) {
      const hit = [...uiItems].reverse().find((q) => p.x >= q.x && p.x <= q.x + q.w && p.y >= q.y && p.y <= q.y + q.h);
      devSel = hit ? hit.key : null;
      devDrag = hit ? { x: p.x, y: p.y } : null;
      devNotify();
      return;
    }
    // витрина магазина листается пальцем: запоминаем начало, а нажатие на карточку отменится, если палец поедет
    if (screen === 'shop' && !modal && shopArea && p.y > shopArea.top && p.y < shopArea.bottom) {
      shopDrag = { y: p.y, s: shopScroll, moved: false, last: p.y, t: performance.now() };
      shopVel = 0;
    }
    const b = pickButton(p.x, p.y);
    if (b && b.drag) { sliding = b; b.drag(p.x); return; }
    if (b) { pressed = b.id; springs[b.id] = time; return; }
    if (screen === 'play' && !modal && !sim.result && erasing) {
      rubbing = true;
      eraseAt(p.x, p.y);
      return;
    }
    if (screen === 'play' && !modal && !sim.result && p.y > P.MIN_Y && inkUsed < inkMax()) {
      drawing = { segs: [], last: [p.x, p.y] };
      strokes.push(drawing);
    }
  });
  let rubbing = false;
  // курсор-маркер: следует за указателем; на тач-экране виден только пока палец рисует
  const cursor = { x: 360, y: 640, on: false, touch: false, press: 0, tilt: 0, vx: 0, hover: 0 };
  const trackCursor = (e) => {
    const p = toWorld(e);
    cursor.vx = cursor.vx * 0.7 + (p.x - cursor.x) * 0.3;
    cursor.x = p.x; cursor.y = p.y;
    cursor.touch = e.pointerType === 'touch';
    cursor.on = true;
  };
  canvas.addEventListener('pointermove', trackCursor);
  canvas.addEventListener('pointerdown', (e) => { trackCursor(e); cursor.down = true; });
  window.addEventListener('pointerup', () => { cursor.down = false; });
  canvas.addEventListener('pointerleave', () => { cursor.on = false; });
  canvas.addEventListener('pointermove', (e) => {
    if (screen === 'editor') { window.Editor.pointer('move', toWorld(e)); return; }
    if (devDrag) {
      const p = toWorld(e);
      devMove(devSel, p.x - devDrag.x, p.y - devDrag.y);
      devDrag = { x: Math.round(p.x), y: Math.round(p.y) };
      return;
    }
    if (sliding) { sliding.drag(toWorld(e).x); return; }
    if (shopDrag) {
      const p = toWorld(e), dy = p.y - shopDrag.y;
      if (!shopDrag.moved && Math.abs(dy) > 12) { shopDrag.moved = true; pressed = null; }
      if (shopDrag.moved) {
        // за пределами — тянется с сопротивлением
        let ns = shopDrag.s - dy;
        if (ns < 0) ns *= 0.35; else if (ns > shopMax) ns = shopMax + (ns - shopMax) * 0.35;
        const now = performance.now(), dt = Math.max(1, now - shopDrag.t) / 1000;
        shopVel = shopVel * 0.6 + (-(p.y - shopDrag.last) / dt) * 0.4;
        shopDrag.last = p.y;
        shopDrag.t = now;
        shopScroll = ns;
      }
      return;
    }
    if (rubbing) { const p = toWorld(e); eraseAt(p.x, p.y); return; }
    if (!drawing) return;
    const p = toWorld(e);
    addPoint(p.x, p.y);
  });
  const release = (e) => {
    if (screen === 'editor') { window.Editor.pointer('up', toWorld(e)); return; }
    rubbing = false;
    devDrag = null;
    if (shopDrag) { if (performance.now() - shopDrag.t > 120) shopVel = 0; shopDrag = null; }
    // отпустили ползунок звуков — проиграть пример на новой громкости
    if (sliding) { if (sliding.id === 's-soundVol') S.coin(); sliding = null; return; }
    if (drawing) {
      const p = toWorld(e);
      addPoint(p.x, p.y);
      endStroke();
    }
    if (pressed) {
      const p = toWorld(e);
      const b = buttons.find((q) => q.id === pressed);
      pressed = null;
      if (b && pickButton(p.x, p.y) === b) {
        S.click();
        springs[b.id] = time;
        b.go();
      }
    }
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('wheel', (e) => { if (screen === 'shop' && !modal && shopMax > 0) { e.preventDefault(); shopScroll = Math.max(0, Math.min(shopMax, shopScroll + e.deltaY / (scale || 1))); shopVel = 0; return; } if (devLayout && devSel) { e.preventDefault(); devMove(devSel, 0, 0, e.deltaY < 0 ? 0.05 : -0.05); } }, { passive: false });
  canvas.addEventListener('pointercancel', () => { endStroke(); pressed = null; sliding = null; shopDrag = null; });

  // Зона нажатия: не меньше 44 px на экране, даже если сама кнопка меньше (правило Apple/Material).
  // Из нескольких подходящих выбирается та, чей центр ближе к пальцу.
  function pickButton(px, py) {
    const m = 44 / (scale || 1);
    let best = null, bd = Infinity;
    for (const q of buttons) {
      const w = Math.max(q.w, m), h = Math.max(q.h + 10, m);   // +10 — нижняя «толщина» кнопки
      const x0 = q.x + q.w / 2 - w / 2, y0 = q.y + (q.h + 10) / 2 - h / 2;
      if (px < x0 || px > x0 + w || py < y0 || py > y0 + h) continue;
      const d = Math.hypot(px - (q.x + q.w / 2), py - (q.y + q.h / 2));
      if (d <= bd) { bd = d; best = q; }
    }
    return best;
  }

  // ---------- интерфейс ----------
  // Желейная пружина после нажатия и отпускания: всё внутри fn качается вместе.
  // Наведение мышью: кнопка плавно чуть подрастает, цвет не меняется (hover[id] 0..1).
  let hoverId = null;
  const hover = {};
  function springy(id, cx, cy, fn) {
    const t = time - (springs[id] ?? -9);
    const wob = t < 0.6 ? Math.exp(-t * 7) * Math.cos(t * 26) * 0.13 : 0;
    hover[id] = (hover[id] || 0) + ((hoverId === id ? 1 : 0) - (hover[id] || 0)) * 0.25;
    const grow = 1 + hover[id] * 0.06;
    c.save();
    c.translate(cx, cy);
    c.scale((1 + wob) * grow, (1 - wob) * grow);
    c.translate(-cx, -cy);
    fn();
    c.restore();
  }

  // label вида '@имя' рисует значок; deco — то, что лежит на кнопке и пружинит с ней.
  function btn(id, x, y, w, h, label, go, color = 'green', size = 46, round = false, deco = null) {
    const b = { id, x, y, w, h, color, go, round };
    buttons.push(b);
    springy(id, x + w / 2, y + h / 2, () => {
      A.button(c, b, pressed === id);
      const cx = x + w / 2, cy = y + h / 2 + (pressed === id ? 5 : 0);
      if (label[0] === '@') A.icon(c, label.slice(1), cx, cy, size);
      else if (label) A.text(c, label, cx, cy, size);
      if (deco) deco();
    });
    return b;
  }

  // Кнопка без подложки: значок и подпись, как в верхней строке оригинала.
  function flat(id, x, y, w, name, label, go) {
    buttons.push({ id, x, y, w, h: 110, go });
    const dy = pressed === id ? 4 : 0;
    springy(id, x + w / 2, y + 55, () => {
      A.icon(c, name, x + w / 2, y + 36 + dy, 40);
      A.text(c, label, x + w / 2, y + 90 + dy, 26);
    });
  }

  // Счётчик прижат к правому краю с полем 36 px и растёт влево по длине числа.
  // Число набегает по мере прилёта монет; монета подпрыгивает со сквишем, число «пробивает».
  function coinCounter(right, y, fromLeft = false) {
    const str = String(Math.round(shownCoins));
    const p = coinPop, age = 1 - p;
    const wob = p > 0 ? Math.exp(-age * 5) * Math.cos(age * 24) : 0;
    A.text(c, '', 0, 0, 44);
    const tw = c.measureText(str).width;
    // таблетка: монета крупно слева, число по центру оставшегося места; ширина не меньше 170
    const R = 34, H = 64, pw = Math.max(170, 2 * R + tw + 44);
    const pl = fromLeft ? right + 4 : right + 16 - pw;
    const ix = pl + R, iy = y + 32;
    const [mx, my] = mapWith(curXf, ix, iy);
    coinIcon = { x: mx, y: my };
    A.rr(c, pl, iy - H / 2, pw, H, H / 2);
    c.fillStyle = 'rgba(25,2,42,.5)';
    c.fill();
    // вспышка за монетой
    if (p > 0.01) {
      c.globalAlpha = p * 0.6;
      A.disc(c, ix, iy, R + age * 26, '#ffd21f');
      c.globalAlpha = 1;
    }
    c.save();
    c.translate(ix, iy - p * 10);
    c.scale((1 + p * 0.35) * (1 + wob * 0.3), (1 + p * 0.35) * (1 - wob * 0.3));
    A.coin(c, 0, 0, R);
    c.restore();
    // число: короткий толчок и тёплый цвет, пока идёт начисление
    const sc = 1 + p * 0.22, col = p > 0.15 ? '#ffe45c' : '#fff';
    c.save();
    c.translate(ix + R + (pw - 2 * R) / 2, iy + 2);
    c.scale(sc, sc);
    A.text(c, str, 0, 0, 44, col, 'center');
    c.restore();
  }

  // затемнение под любым окном (пауза, задания, подарок, победа и т. д.) — одно и то же
  const MODAL_DIM = 0.88;
  const dim = (a = 0.6) => {
    c.fillStyle = `rgba(25,2,42,${a})`;
    c.fillRect(-2000, -2000, 5000, 5000);
    buttons = [];
  };

  // Кнопка, которая всё время «дышит» и подпрыгивает, зовёт нажать (как «Играть»).
  // Сундук в окне победы: серый силуэт, который снизу вверх закрашивается по пятой части за уровень.
  // Картинки (цветная и силуэт) рисуются один раз во внеэкранный холст.
  let chestProgImg = null;
  const CP = { w: 240, h: 240, ox: 120, oy: 120, s: 150, top: 120 - 46 * 1.5, bot: 120 + 49 * 1.5 };
  function chestProgImages() {
    if (chestProgImg) return chestProgImg;
    const mk = () => { const cv = document.createElement('canvas'); cv.width = CP.w; cv.height = CP.h; return cv; };
    const col = mk(), sil = mk();
    A.chest(col.getContext('2d'), CP.ox, CP.oy, CP.s, 0);
    const g = sil.getContext('2d');
    // серая версия того же сундука: детали видны, но цвета нет
    g.filter = 'grayscale(1) brightness(1.05) contrast(0.8)';
    g.drawImage(col, 0, 0);
    g.filter = 'none';
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(120,105,160,.35)';
    g.fillRect(0, 0, CP.w, CP.h);
    g.globalCompositeOperation = 'source-over';
    chestProgImg = { col, sil };
    return chestProgImg;
  }
  function drawChestProgress(cx, cy) {
    const { col, sil } = chestProgImages();
    const from = (win.chestFrom || 0) / 5, to = (win.chestTo || 0) / 5;
    // заливка доползает до новой отметки после звёзд
    const k = Math.max(0, Math.min(1, (modalT - 1.1) / 0.7));
    const p = from + (to - from) * (k * k * (3 - 2 * k));
    const x0 = cx - CP.ox, y0 = cy - CP.oy, foot = cy + 49 * 1.5;
    const yc = y0 + CP.bot - (CP.bot - CP.top) * p;
    // пока заливка растёт — искры с её кромки; дошла — сундук подпрыгивает
    if (k > 0 && k < 1 && to > from && Math.random() < 0.5) {
      burst(cx + (Math.random() - 0.5) * 110, yc, 1, ['#ffe45c', '#fff'], 160, 'star', 200);
    }
    if (k >= 1 && !win.chestDone && to > from) {
      win.chestDone = true;
      win.chestPop = 1;
      S.star(3);
      burst(cx, yc, 16, ['#ffe45c', '#ffb020', '#fff'], 380, 'star', 500);
      win.chestAt = time;
    }
    // шкала заполнилась целиком — через мгновение появляется сундук; после него шкала снова пустая
    if (win.chest && !win.chestShown && win.chestDone && time - win.chestAt > 0.7) {
      win.chestShown = true;
      win.chestFrom = win.chestTo = 0;
      win.chestDone = false;
      modal = 'chest'; modalT = 0; chestFx = { ready: false };
    }
    win.chestPop = Math.max(0, (win.chestPop || 0) - 0.04);
    // живой сундук: покачивается и раз в пару секунд нетерпеливо подпрыгивает
    const ph = (time * 0.55) % 1;
    const hop = ph < 0.18 ? Math.sin(ph / 0.18 * Math.PI) : 0;
    const wig = ph < 0.3 ? Math.sin(ph / 0.3 * Math.PI * 4) * (1 - ph / 0.3) : 0;
    const pop = Math.sin((1 - win.chestPop) * Math.PI) * (win.chestPop > 0 ? 1 : 0);
    // тень на полу
    c.save();
    c.globalAlpha = 0.18 * (1 - hop * 0.5);
    c.fillStyle = '#3a0d4a';
    c.beginPath();
    c.ellipse(cx, foot + 4, 70 * (1 - hop * 0.15), 11, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
    // золотое сияние за сундуком — тем ярче, чем больше закрашено
    const glowA = 0.25 + p * 0.55 + pop * 0.3;
    const gl = c.createRadialGradient(cx, cy, 20, cx, cy, 130 + pop * 30);
    gl.addColorStop(0, 'rgba(255,214,70,' + glowA.toFixed(3) + ')');
    gl.addColorStop(1, 'rgba(255,214,70,0)');
    c.fillStyle = gl;
    c.beginPath();
    c.arc(cx, cy, 130 + pop * 30, 0, Math.PI * 2);
    c.fill();
    // лучи, когда сундук почти собран
    if (p > 0.55) {
      c.save();
      c.translate(cx, cy);
      c.rotate(time * 0.6);
      c.globalAlpha = (p - 0.55) * 0.9;
      c.fillStyle = '#ffe9a0';
      for (let i = 0; i < 10; i++) {
        c.rotate(Math.PI / 5);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(-10, -120);
        c.lineTo(10, -120);
        c.closePath();
        c.fill();
      }
      c.restore();
    }
    c.save();
    c.translate(cx, foot - hop * 16);
    c.rotate(wig * 0.07);
    c.scale(1 + pop * 0.12 - hop * 0.03, 1 + pop * 0.12 + hop * 0.04);
    c.translate(-cx, -foot);
    c.drawImage(sil, x0, y0);
    if (p > 0) {
      // заливка с волнистой кромкой, волна бежит
      const amp = p < 1 ? 4 : 0;
      c.save();
      c.beginPath();
      c.moveTo(x0, y0 + CP.h);
      for (let x = 0; x <= CP.w; x += 8) c.lineTo(x0 + x, yc + Math.sin(x * 0.07 + time * 5) * amp);
      c.lineTo(x0 + CP.w, y0 + CP.h);
      c.closePath();
      c.clip();
      c.drawImage(col, x0, y0);
      c.restore();
      if (p < 1) {
        // блестящая кромка по контуру сундука
        c.save();
        c.beginPath();
        c.rect(x0, yc - 8, CP.w, 16);
        c.clip();
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = 0.5 + Math.sin(time * 6) * 0.2;
        c.drawImage(col, x0, y0);
        c.restore();
      }
    }
    // блик, пробегающий по сундуку
    const sweep = ((time * 0.45) % 1.6) - 0.3;
    if (sweep > 0 && sweep < 1) {
      c.save();
      c.beginPath();
      c.rect(x0, y0, CP.w, CP.h);
      c.clip();
      const sx = x0 + 40 + sweep * (CP.w - 80);
      const sh = c.createLinearGradient(sx - 30, 0, sx + 30, 0);
      sh.addColorStop(0, 'rgba(255,255,255,0)');
      sh.addColorStop(0.5, 'rgba(255,255,255,.55)');
      sh.addColorStop(1, 'rgba(255,255,255,0)');
      // блик только по самому сундуку: рисуем его силуэтом через source-atop во временном слое
      const tmp = chestProgImg.tmp || (chestProgImg.tmp = document.createElement('canvas'));
      tmp.width = CP.w; tmp.height = CP.h;
      const g = tmp.getContext('2d');
      g.drawImage(col, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = sh;
      g.setTransform(1, 0, 0, 1, -x0, -y0);
      g.fillRect(x0, y0, CP.w, CP.h);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'source-over';
      c.drawImage(tmp, x0, y0);
      c.restore();
    }
    c.restore();
  }

  function pulsing(cx, cy, fn) {
    const beat = Math.sin(time * 4.5);
    c.save();
    c.translate(cx, cy - Math.max(0, beat) * 5);
    c.scale(1 + beat * 0.045, 1 - beat * 0.03);
    c.translate(-cx, -cy);
    fn();
    c.restore();
  }

  // из паузы настройки возвращают обратно в паузу
  let settingsBack = null, sliding = null;
  const openSettings = () => { settingsBack = modal; modal = 'settings'; modalT = 0; };
  const setOption = (key, value) => { save[key] = value; S.override = null; applySettings(); persist(); };

  function slider(id, y, volKey, onKey) {
    const x = 120, w = 480;
    const drag = (px) => setOption(volKey, Math.round(Math.max(0, Math.min(1, (px - x) / w)) * 20) / 20);
    buttons.push({ id, x: x - 30, y: y - 34, w: w + 60, h: 60, drag, go: () => {} });
    const v = save[volKey], on = save[onKey];
    A.rr(c, x, y - 12, w, 24, 12);
    c.fillStyle = '#ddd6ef';
    c.fill();
    if (v > 0) {
      A.rr(c, x, y - 12, Math.max(24, w * v), 24, 12);
      c.fillStyle = on ? '#63a30c' : '#8f8a9e';
      c.fill();
    }
    A.disc(c, x + w * v, y + 5, 28, A.SHADOW);
    A.disc(c, x + w * v, y, 28, '#ffffff');
    A.disc(c, x + w * v, y, 17, on ? '#ff9a3c' : '#8f8a9e');
  }

  function drawSettings() {
    panelFrame(60, 280, 600, 770);
      A.panel(c, 60, 280, 600, 770, 120);
    A.text(c, 'Настройки', 360, 342, 52);
    [['МУЗЫКА', 'music', 'musicVol', 450], ['ЗВУКИ', 'sound', 'soundVol', 620]].forEach(([label, onKey, volKey, y]) => {
      A.text(c, label, 120, y, 36, '#262335', 'left');
      btn('t-' + onKey, 440, y - 38, 160, 72, save[onKey] ? 'ВКЛ' : 'ВЫКЛ', () => setOption(onKey, !save[onKey]), save[onKey] ? 'green' : 'gray', 30, true);
      slider('s-' + volKey, y + 76, volKey, onKey);
    });
    A.text(c, 'ЯЗЫК', 360, 770, 32, '#6d6a7c');
    [['ru', 'РУССКИЙ', 100], ['en', 'ENGLISH', 390]].forEach(([id, label, x]) => {
      btn('lang-' + id, x, 800, 230, 76, label, () => { save.langSet = true; setOption('lang', id); }, save.lang === id ? 'green' : 'gray', 30, true);
    });
    // подпись автора музыки уровней (лицензия CC BY 4.0 требует указать автора)
    A.text(c, 'Music by SunixMuz, CC BY 4.0', 360, 903, 22, '#6d6a7c');
    btn('sclose', 160, 930, 400, 84, 'ГОТОВО', () => { modal = settingsBack; modalT = 1; }, 'green', 40, true);
  }

  function title(str, y = 170) {
    A.text(c, str, P.W / 2, y, 64);
    ui('nav.back', 36, 32, 90, 90, () => btn('back', 36, 32, 90, 90, '@back', () => { screen = 'menu'; }, 'red', 42, true));
    ui('nav.coins', 470, 40, 230, 70, () => coinCounter(684, 44));
  }

  // Главное меню: мяч по дуге влетает в кольцо, проваливается сквозь сетку — и по новой.
  const SHOT = { period: 2.8, fly: 1.05, drop: 0.55, r: 52, x: 360, y: 640, zoom: 1.32 };
  // откуда летит мяч: [старт, вершина дуги]; броски чередуются по кругу
  const SHOT_FROM = [
    [[790, 820], [540, 330]],   // справа снизу
    [[-70, 820], [180, 330]],   // слева снизу
    [[800, 480], [560, 300]],   // справа сверху
    [[-80, 480], [160, 300]],   // слева сверху
  ];
  let shotCycle = -1;
  function shotPos(t, [a, q]) {
    // дуга Безье из-за края экрана в центр кольца
    const k = t / SHOT.fly, m = 1 - k, w = landNow ? 2.6 : 1;   // в горизонтальном окне мяч прилетает издалека
    const ax = SHOT.x + (a[0] - SHOT.x) * w, qx = SHOT.x + (q[0] - SHOT.x) * w;
    return [m * m * ax + 2 * m * k * qx + k * k * SHOT.x, m * m * a[1] + 2 * m * k * q[1] + k * k * (SHOT.y - 20)];
  }
  function drawMenuShot() {
    const n = Math.floor(time / SHOT.period), t = time - n * SHOT.period;
    // в горизонтальном меню мяч летит только справа, чтобы не пересекать логотип слева
    const from = SHOT_FROM[landNow ? (n % 2) * 2 : n % SHOT_FROM.length], spin = from[0][0] > SHOT.x ? -9 : 9;
    const { x: hx, y: hy, r, zoom } = SHOT;
    c.save();
    c.translate(hx, hy);
    c.scale(zoom, zoom);
    c.translate(-hx, -hy);
    A.hoopBack(c, hx, hy, false, board);
    if (t < SHOT.fly) {
      const [x, y] = shotPos(t, from);
      const tail = [];
      for (let i = 13; i >= 0; i--) if (t - i * 0.022 >= 0) tail.push(shotPos(t - i * 0.022, from));
      A.trail(c, tail, r, skin());
      A.ball(c, x, y, r, skin(), { key: 'menu', rot: t * spin });
      if (!modal) {
        // посыпка в мировых координатах: учитываем зум броска и окно горизонтального меню
        const s = zoom * (curXf ? curXf.s : 1), [px, py] = mapWith(curXf, hx + (x - hx) * zoom, hy + (y - hy) * zoom);
        sprinkleOff(px, py, r * s, spin, 0, 0, Math.min(0.05, menuDt));
      }
    } else {
      // попадание: один раз за цикл — вспышка, конфетти, щит и сетка дрожат
      if (shotCycle !== n && !modal && t < SHOT.fly + 0.2) {
        shotCycle = n;
        swing = 1;
        board = { amp: 0.6, t: 0, dir: 1 };
        const [fx, fy] = mapWith(curXf, hx, hy);
        confetti(fx, fy);
        ring(fx, fy, '#fff', 200, 0.45);
        ring(fx, fy, '#ffe45c', 100, 0.55);
        popup('ЕСТЬ!', landNow ? fx : fx + (from[0][0] > hx ? -230 : 230), landNow ? fy - 200 : fy - 150, '#ffe45c', 72, 0.9);
        popups[popups.length - 1].menu = true;
      }
      const k = (t - SHOT.fly) / SHOT.drop;
      if (k < 1) {
        c.globalAlpha = Math.min(1, (1 - k) * 3);
        A.ball(c, hx, hy - 20 + 70 * k + 140 * k * k, r, skin(), { rot: (SHOT.fly + k * 0.2) * spin, stretch: 0.12 * k, vdir: Math.PI / 2 });
        c.globalAlpha = 1;
      }
    }
    A.hoopFront(c, hx, hy, swing, false, board);
    c.restore();
  }

  function drawMenu() {
    A.background(c, 0, time, view());
    // монеты и настройки — зеркально: одинаковые тёмные подложки на одной высоте, поля по 30 px
    ui('menu.settings', 622, 24, 68, 68, () => {
      buttons.push({ id: 'settings', x: 622, y: 24, w: 68, h: 68, go: openSettings });
      springy('settings', 656, 58, () => {
        A.icon(c, 'gear', 656, 58, 50);   // шестерёнка без подложки, по размеру с монету
      });
    });
    ui('menu.coins', 30, 26, 176, 68, () => coinCounter(26, 26, true));
    ui('menu.logo', 110, 165, 500, 270, () => {
      A.logo(c, 250);
      buttons.push({ id: 'logo', x: 110, y: 150, w: 500, h: 280, go: () => {
        logoTaps = time - logoT < 1.2 ? logoTaps + 1 : 1;
        logoT = time;
        if (logoTaps >= 5) { logoTaps = 0; save.dev = !save.dev; persist(); popup(save.dev ? 'РЕЖИМ РАЗРАБОТЧИКА' : 'РЕЖИМ ВЫКЛЮЧЕН', 360, 470, '#ffd21f', 40, 1.5); }
      } });
    });

    ui('menu.hoop', 215, 475, 290, 330, drawMenuShot);

    const w = worldOf(save.level), num = `${w + 1}-${save.level - worldStart[w] + 1}`;
    // «Играть» всё время дышит и подпрыгивает, чтобы звать нажать
    ui('menu.play', 150, 900, 420, 135, () => {
      const beat = Math.sin(time * 4.5);
      c.save();
      c.translate(360, 964 - Math.max(0, beat) * 6);
      c.scale(1 + beat * 0.05, 1 - beat * 0.035);
      c.rotate(Math.sin(time * 2.25) * 0.012);
      c.translate(-360, -964);
      A.rr(c, 150, 900 + 24, 420, 128, 64); c.fillStyle = 'rgba(35,0,50,.3)'; c.fill();
      btn('play', 150, 900, 420, 128, '', () => startLevel(save.level), 'green', 56, true, () => {
        const dy = pressed === 'play' ? 5 : 0;
        // увеличенная тень надписи: два слоя, нижний мягче
        A.text(c, 'ИГРАТЬ', 360, 964 + dy + 6, 58, 'rgba(25,40,0,.28)');
        A.text(c, 'ИГРАТЬ', 360, 964 + dy + 11, 58, 'rgba(25,40,0,.18)');
        A.text(c, 'ИГРАТЬ', 360, 964 + dy, 58);
      });
      c.restore();
    });

    const tr = tasksReady(), gift = save.giftDay !== today();
    const wob = Math.sin(time * 8) * 3;
    const tile = (id, i, label, go, ic, color, size, shift, mark) => {
      const x = 30 + i * 170;   // четыре плитки по 150 с промежутком 20: поля по 30 с обеих сторон
      ui('menu.' + id, x, 1105, 150, 160, () => {
        // магазин, в котором есть что купить, «дышит», как кнопка «Играть», и помечен золотым значком
        if (id === 'shop' && mark) {
          pulsing(x + 75, 1160, () => { btn(id, x, 1105, 150, 110, '@' + ic, go, color, size); badge(x + 142, 1110, '#ffc41f'); });
          A.text(c, label, x + 75, 1248, 22);
          return;
        }
        btn(id, x + shift, 1105, 150, 110, '@' + ic, go, color, size);
        if (mark) badge(x + 142 + shift, 1110);
        A.text(c, label, x + 75, 1248, 22);
      });
    };
    tile('shop', 0, 'МАГАЗИН', () => { shopTab = 'skins'; shopScroll = 0; shopVel = 0; screen = 'shop'; }, 'shop', 'teal', 46, 0, shopReady());
    tile('map', 1, 'УРОВНИ', openMap, 'grid', 'blue', 40, 0, false);
    tile('tasks', 2, 'ЗАДАНИЯ', () => { modal = 'tasks'; modalT = 0; }, 'tasks', 'red', 40, tr ? wob : 0, tr);
    tile('gift', 3, 'ПОДАРОК', () => { modal = 'gift'; modalT = 0; }, 'gift', gift ? 'yellow' : 'gray', 42, gift ? wob : 0, gift);
  }

  function badge(x, y, color = '#ff2f36') {
    A.disc(c, x, y, 20, color);
    A.text(c, '!', x, y + 1, 28, color === '#ff2f36' ? '#fff' : '#3a0d4a');
  }

  function openMap() {
    mapWorld = worldOf(save.level);
    const list = worldLevels(mapWorld);
    mapPage = Math.max(0, Math.floor(list.indexOf(save.level) / PER_PAGE));
    screen = 'map';
  }

  function drawMap() {
    // фиолетовый фон, как в меню: синие кнопки уровней на нём не сливаются
    A.background(c, 0, time, view());
    const L = landNow, cx = P.W / 2;
    title(`ГЛАВА ${mapWorld + 1}`, L ? 80 : 150);
    A.text(c, WORLDS[mapWorld].name, cx, L ? 140 : 228, 38, '#ffd21f');
    A.star(c, cx - 55, L ? 192 : 290, 22);
    A.text(c, `${totalStars()}/${LEVELS.length * 3}`, cx - 20, L ? 194 : 292, 30, '#fff', 'left');
    if (mapWorld > 0) btn('wprev', L ? cx - 380 : 40, L ? 90 : 196, 80, 80, '@back', () => { mapWorld--; mapPage = 0; }, 'red', 36, true);
    if (mapWorld < WORLDS.length - 1) btn('wnext', L ? cx + 300 : 600, L ? 90 : 196, 80, 80, '@next', () => { mapWorld++; mapPage = 0; }, 'red', 36, true);
    const list = worldLevels(mapWorld);
    if (!worldOpen(mapWorld)) {
      const px = cx - 270, py = L ? 230 : 420;
      A.panel(c, px, py, 540, 420, 0);
      // своя картинка у каждой главы, поверх — маленький замок
      // сцена главы: свой оттенок фона у каждой главы, на нём механика
      c.save();
      A.rr(c, cx - 200, py + 30, 400, 190, 26);
      const hue = (275 + mapWorld * 37) % 360, g = c.createLinearGradient(0, py + 30, 0, py + 220);
      g.addColorStop(0, `hsl(${hue},62%,46%)`);
      g.addColorStop(1, `hsl(${hue},66%,28%)`);
      c.fillStyle = g;
      c.fill();
      c.clip();
      chapterPicture(mapWorld, cx, py + 128, 0.75);
      c.restore();
      A.disc(c, cx + 190, py + 40, 38, '#8f8a9e');
      A.icon(c, 'lock', cx + 190, py + 40, 40, '#fff');
      A.text(c, 'ГЛАВА ЗАКРЫТА', cx, py + 262, 46, '#262335');
      // сколько звёзд нужно, чтобы открыть
      A.text(c, 'Нужно звёзд:', cx - 36, py + 336, 32, '#6d6a7c');
      const need = `${totalStars()}/${chapterNeed(mapWorld)}`;
      A.star(c, cx + 104, py + 334, 20);
      A.text(c, need, cx + 130, py + 336, 32, '#262335', 'left');
      return;
    }
    const pages = Math.ceil(list.length / PER_PAGE);
    list.slice(mapPage * PER_PAGE, (mapPage + 1) * PER_PAGE).forEach((i, k0) => {
      // вертикальный мир: 3 столбца x 4 строки; горизонтальный: 6 столбцов x 2 строки
      const x = L ? cx - 580 + (k0 % 6) * 200 : 70 + (k0 % 3) * 210, y = L ? 240 + Math.floor(k0 / 6) * 170 : 350 + Math.floor(k0 / 3) * 190;
      const open = levelOpen(i);
      btn('lv' + i, x, y, 160, 150, '', () => { if (open) startLevel(i); }, !open ? 'gray' : i === save.level ? 'green' : 'blue', 46, false, () => {
        A.text(c, open ? String(i - worldStart[mapWorld] + 1) : '?', x + 80, y + 62, 64);
        for (let k = 0; k < 3; k++) A.star(c, x + 40 + k * 40, y + 120 - (k === 1 ? 6 : 0), 18, (save.stars[i] || 0) > k);
      });
    });
    const py = L ? 596 : 1130;
    if (mapPage > 0) btn('prev', cx - (L ? 200 : 230), py, 100, 100, '@back', () => { mapPage--; }, 'red', 46, true);
    if (mapPage < pages - 1) btn('more', cx + (L ? 100 : 130), py, 100, 100, '@next', () => { mapPage++; }, 'red', 46, true);
    A.text(c, `${mapPage + 1} / ${pages}`, cx, py + 52, 40);
  }

  function drawShop() {
    A.background(c, 2, time, view());
    const L = landNow, cx = P.W / 2;
    title('МАГАЗИН', L ? 80 : 190);
    [['skins', 'МЯЧИ'], ['brushes', 'КИСТИ'], ['up', 'УЛУЧШЕНИЯ']].forEach(([id, label], k) => {
      btn('tab-' + id, L ? cx - 320 + k * 220 : 40 + k * 220, L ? 125 : 258, 200, 80, label, () => { shopTab = id; shopScroll = 0; shopVel = 0; }, shopTab === id ? 'green' : 'gray', id === 'up' ? 26 : 34, true);
    });
    shopArea = null;
    if (shopTab === 'up') {
      if (L) windowed({ cx: 0, cy: 0, dx: cx - 360 * 0.8, dy: -88, s: 0.8 }, drawUpgrades);   // в горизонтальном три карточки умещаются под вкладками (до y≈690)
      else drawUpgrades();
      return;
    }
    const list = shopTab === 'skins' ? A.SKINS : A.BRUSHES;
    const key = shopTab === 'skins' ? 'skin' : 'brush';
    // сетка крупных карточек: все помещаются на одном экране; в вертикальном мире 3 в ряд, в горизонтальном 6.
    // неполный последний ряд стоит по центру. Прокрутка остаётся на случай, если экран совсем низкий.
    const cols = L ? 6 : 3, gap = 18;
    const cw = L ? 190 : (P.W - 80 - gap * (cols - 1)) / cols;
    const rows = Math.ceil(list.length / cols);
    const v = view();
    // окно витрины: отступ под вкладками, снизу — до края экрана
    const top = L ? 222 : 372, bottom = Math.min(v.y1, L ? P.H + 200 : P.H + 400) - 14;
    const pad = 14, ch = Math.max(L ? 170 : 190, Math.min(L ? 230 : 262, (bottom - top - pad * 2 - gap * (rows - 1)) / rows));
    const contentH = pad * 2 + rows * ch + (rows - 1) * gap;
    shopMax = Math.max(0, contentH - (bottom - top));
    shopArea = { top, bottom };
    // инерция после броска пальцем и мягкий возврат в пределы
    if (!shopDrag) {
      shopScroll += shopVel * menuDt;
      shopVel *= Math.exp(-menuDt * 4);
      if (Math.abs(shopVel) < 5) shopVel = 0;
    }
    if (shopScroll < 0) { shopScroll += (0 - shopScroll) * Math.min(1, menuDt * (shopDrag ? 0 : 14)); if (!shopDrag) shopVel = 0; }
    if (shopScroll > shopMax) { shopScroll += (shopMax - shopScroll) * Math.min(1, menuDt * (shopDrag ? 0 : 14)); if (!shopDrag) shopVel = 0; }
    const left = cx - (cols * cw + gap * (cols - 1)) / 2;
    const lastN = list.length - (rows - 1) * cols, lastShift = ((cols - lastN) * (cw + gap)) / 2;
    c.save();
    c.beginPath();
    c.rect(v.x0, top, v.x1 - v.x0, bottom - top);
    c.clip();
    const hex = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
    list.forEach((item, i) => {
      const row = Math.floor(i / cols), x = left + (i % cols) * (cw + gap) + (row === rows - 1 ? lastShift : 0), y = top + pad + Math.floor(i / cols) * (ch + gap) - shopScroll;
      if (y > bottom + 20 || y + ch < top - 20) return;   // за окном витрины не рисуем
      const owned = save.owned.includes(item.id), equipped = save[key] === item.id;
      const locked = !!item.world && !owned, canBuy = !owned && !locked && save.coins >= item.price;
      const base = shopTab === 'skins' ? item.a : item.color === 'rainbow' ? '#ff6fd0' : item.color;
      const [cr, cg, cb] = hex(base);
      const bh = Math.min(50, ch * 0.23), bw = cw - 28, bx = x + 14, by = y + ch - bh - 12;
      // радиус мяча на витрине; сверху запас ~0.45r под ушки котика, чтобы они не вылезали за карточку
      // у мячей названий нет (их узнают по виду), поэтому место под подпись отдано самому мячу
      const named = shopTab !== 'skins';
      const pr = Math.min(cw * (named ? 0.3 : 0.37), (by - y - (named ? 52 : 12)) / 2.45);
      const px = x + cw / 2, py = y + 8 + pr * 1.45;
      const choose = (adSeen) => {
        if (locked) { popup(`Пройди главу ${item.world + 1}`, P.W / 2, y, '#ffd21f', 40); return; }
        if (!owned) {
          // мячи с пометкой ad открываются за рекламу: после просмотра сразу надеваются
          if (item.ad && !adSeen) { watchAd(() => choose(true), 'shop'); return; }
          if (!item.ad) {
            if (save.coins < item.price) { popup('Не хватает монет', P.W / 2, y, '#ff2f36', 40); return; }
            save.coins -= item.price;
          }
          save.owned.push(item.id);
          track('shop_get', { [item.ad ? 'ad' : 'coins']: { [item.id]: 1 } });
          confetti(px, py);
          ring(px, py, '#fff', 120, 0.45);
          if (key === 'brush') { burst(px, py, 26, item.sparks || [base, '#fff'], 520, 'dot', 700); ring(px, py, base, 170, 0.6); }
          S.win();
        } else if (!equipped) ring(px, py, base, 90, 0.4);
        save[key] = item.id;
        persist();
        if (key === 'skin' && (item.cat || item.dog)) setTimeout(() => meowWhen(true), 100);
      };
      // вся карточка — кнопка; рисуется сама, поэтому кладём в список без отрисовки
      // нажимается только видимая часть карточки, чтобы не попасть сквозь вкладки
      const hy0 = Math.max(y, top), hy1 = Math.min(y + ch, bottom) - 10;
      if (hy1 - hy0 > 24) buttons.push({ id: 'card' + item.id, x, y: hy0, w: cw, h: hy1 - hy0, go: choose });
      springy('card' + item.id, x + cw / 2, y + ch / 2, () => {
        // рамка выбранного: зелёная с золотым свечением
        if (equipped) {
          A.rr(c, x - 9, y - 9, cw + 18, ch + 18, 46);
          c.fillStyle = '#ffe45c';
          c.fill();
          A.rr(c, x - 5, y - 5, cw + 10, ch + 10, 43);
          c.fillStyle = '#63c40c';
          c.fill();
        }
        A.panel(c, x, y, cw, ch);
        // ранг кисти: редкая — фиолетовая рамка с бликом, эпическая — тёмная карточка с золотой рамкой
        const rank = shopTab === 'brushes' ? item.rank : null;
        if (rank === 'epic') {
          A.rr(c, x + 4, y + 4, cw - 8, ch - 8, 37);
          const dg = c.createLinearGradient(x, y, x, y + ch);
          dg.addColorStop(0, '#2c1f5e');
          dg.addColorStop(1, '#140c2e');
          c.fillStyle = dg;
          c.fill();
          c.lineWidth = 6;
          c.strokeStyle = '#ffcf3a';
          c.stroke();
        } else if (rank === 'rare') {
          A.rr(c, x + 5, y + 5, cw - 10, ch - 10, 36);
          c.lineWidth = 6;
          c.strokeStyle = '#9b5cff';
          c.stroke();
        }
        // витрина цвета скина: мягкое пятно за мячом
        c.save();
        A.rr(c, x, y, cw, ch, 40);
        // обрезка по скруглению дорогая: только там, где лучи или блик вылезают за карточку
        const cut = equipped || (rank && !locked);
        if (cut) c.clip();
        const gl = c.createRadialGradient(px, py, pr * 0.3, px, py, cw * 0.75);
        gl.addColorStop(0, `rgba(${cr},${cg},${cb},${locked ? 0.15 : 0.45})`);
        gl.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
        c.fillStyle = gl;
        if (cut) c.fillRect(x, y, cw, ch); else c.fill();
        // по редким и эпическим карточкам пробегает косой блик
        if (rank && !locked) {
          const sw = ((time * 0.45 + i * 0.13) % 1.6) - 0.3;
          c.save();
          c.translate(x + sw * (cw + ch), y);
          c.rotate(0.5);
          c.fillStyle = rank === 'epic' ? 'rgba(255,225,120,.22)' : 'rgba(255,255,255,.35)';
          c.fillRect(-18, -ch, 26, ch * 3);
          c.restore();
        }
        // у выбранного за мячом крутятся лучи
        if (equipped) {
          c.save();
          c.translate(px, py);
          c.rotate(time * 0.5);
          c.fillStyle = 'rgba(255,255,255,.45)';
          for (let k = 0; k < 12; k++) {
            c.rotate(TAU / 12);
            c.beginPath();
            c.moveTo(0, 0);
            c.lineTo(-pr * 0.35, -cw);
            c.lineTo(pr * 0.35, -cw);
            c.closePath();
            c.fill();
          }
          c.restore();
        }
        c.restore();
        // сам предмет: выбранный покачивается и крутится, остальные стоят
        const bob = equipped ? Math.sin(time * 3) * 4 : 0;
        if (locked) c.globalAlpha = shopTab === 'skins' ? 0.45 : 0.6;
        if (shopTab === 'skins') {
          A.ball(c, px, py + bob, pr, item, { rot: equipped ? Math.sin(time * 1.6) * 0.5 : 0, mood: equipped ? 'happy' : 'normal',
            look: [Math.sin(time * 0.9 + i) * 0.7, Math.sin(time * 0.6 + i) * 0.4] });
        } else {
          // живой штрих: волнистая линия сама прорисовывается, блестит и начинается заново
          const k = Math.min(0.62, cw / 300), half = (cw * 0.36) / k, N = 22;
          const draw = 1.1, cyc = 2.6, ph = (time + i * 0.37) % cyc, prog = Math.min(1, ph / draw);
          const wave = (t) => [-half + 2 * half * t, Math.sin(t * TAU * 1.15 + 0.4) * 34 - 6];
          const segs = [];
          for (let q = 0; q < Math.ceil(N * prog); q++) {
            const t0 = q / N, t1 = Math.min(prog, (q + 1) / N), [x0, y0] = wave(t0), [x1, y1] = wave(t1);
            segs.push([x0, y0, x1, y1]);
          }
          c.save();
          c.translate(px, py + bob * 0.5);
          c.scale(k, k);
          const fade = ph > cyc - 0.3 ? (cyc - ph) / 0.3 : 1;
          A.stroke(c, segs, item, c.globalAlpha * fade, { done: prog >= 1 ? time - (ph - draw) : undefined, now: time });
          if (prog < 1 && segs.length) { const [hx, hy] = wave(prog); A.penTip(c, hx, hy, item, time); }
          c.restore();
        }
        c.globalAlpha = 1;
        if (locked && shopTab === 'skins') { A.disc(c, px, py, pr * 0.42, 'rgba(38,35,53,.85)'); A.icon(c, 'lock', px, py, pr * 0.5); }
        else if (locked) { A.disc(c, x + cw - 34, y + 34, 22, 'rgba(38,35,53,.9)'); A.icon(c, 'lock', x + cw - 34, y + 34, 24); }
        // блёстки вокруг выбранного
        if (equipped) for (let k = 0; k < 3; k++) {
          const a = time * 1.3 + k * 2.1, tw = 0.5 + 0.5 * Math.sin(time * 5 + k * 1.7);
          A.star(c, px + Math.cos(a) * pr * 1.35, py + Math.sin(a) * pr * 1.1, 7 + tw * 6, true, a);
        }
        if (named) A.text(c, item.name, px, by - 17, L ? 25 : 26, rank === 'epic' ? '#ffe28a' : rank === 'rare' ? '#6a3cc8' : '#4a4458');
        // кнопка внизу карточки
        const color = equipped ? 'red' : owned ? 'green' : item.ad ? 'teal' : canBuy ? 'yellow' : 'gray';
        A.button(c, { x: bx, y: by, w: bw, h: bh, color, round: true }, pressed === 'card' + item.id);
        const ty = by + bh / 2 + (pressed === 'card' + item.id ? 5 : 0);
        if (locked) {
          A.icon(c, 'lock', bx + bw * 0.28, ty, bh * 0.45);
          A.text(c, `ГЛ. ${item.world + 1}`, bx + bw * 0.6, ty, bh * 0.48);
        } else if (owned) A.text(c, equipped ? 'НАДЕТ' : 'ВЗЯТЬ', bx + bw / 2, ty, bh * 0.5);
        else if (item.ad) {
          A.icon(c, 'ad', bx + bw * 0.16, ty, bh * 0.42);
          A.text(c, 'ОТКРЫТЬ', bx + bw * 0.62, ty, Math.min(bh * 0.4, bw * 0.115));
        } else if (!canBuy) {
          // не хватает монет: сколько накоплено из нужного и полоска прогресса
          const f = Math.max(0, Math.min(1, save.coins / item.price)), bw2 = bw - 36;
          A.rr(c, bx + 18, ty + bh * 0.2, bw2, 7, 3.5);
          c.fillStyle = 'rgba(30,20,50,.35)';
          c.fill();
          if (f > 0.03) { A.rr(c, bx + 18, ty + bh * 0.2, bw2 * f, 7, 3.5); c.fillStyle = '#ffd21f'; c.fill(); }
          A.text(c, `${save.coins}/${item.price}`, bx + bw * 0.44, ty - bh * 0.1, bh * 0.4);
          A.coin(c, bx + bw * 0.84, ty - bh * 0.1 - 2, bh * 0.22);
        } else {
          A.text(c, String(item.price), bx + bw * 0.42, ty, bh * 0.58);
          A.coin(c, bx + bw * 0.78, ty - 2, bh * 0.3);
        }
      });
    });
    // тени у краёв окна: видно, что сверху или снизу есть ещё карточки
    const edgeShade = (y0, y1, a) => {
      const gr = c.createLinearGradient(0, y0, 0, y1);
      gr.addColorStop(0, `rgba(30,0,45,${a})`);
      gr.addColorStop(1, 'rgba(30,0,45,0)');
      c.fillStyle = gr;
      c.fillRect(v.x0, Math.min(y0, y1), v.x1 - v.x0, Math.abs(y1 - y0));
    };
    if (shopScroll > 4) edgeShade(top, top + 30, 0.45);
    if (shopScroll < shopMax - 4) edgeShade(bottom, bottom - 30, 0.45);
    c.restore();
    // полоса прокрутки справа от сетки
    if (shopMax > 0) {
      const trackH = bottom - top - 20, barH = Math.max(60, trackH * (bottom - top) / contentH);
      const k = Math.max(0, Math.min(1, shopScroll / shopMax)), bx = left + cols * cw + (cols - 1) * gap + 12;
      A.rr(c, bx, top + 10, 8, trackH, 4);
      c.fillStyle = 'rgba(255,255,255,.12)';
      c.fill();
      A.rr(c, bx, top + 10 + (trackH - barH) * k, 8, barH, 4);
      c.fillStyle = 'rgba(255,255,255,.55)';
      c.fill();
    }
  }

  function drawUpgrades() {
    UPGRADES.forEach((u, i) => {
      const y = 380 + i * 196, lv = save.up[u.id], max = u.prices.length;
      A.panel(c, 50, y, 620, 180);
      A.upgradeIcon(c, u.id, 132, y + 70, 56, time + i * 0.7);
      A.text(c, u.name, 204, y + 46, 25, '#262335', 'left');
      A.text(c, u.desc, 204, y + 90, 19, '#6d6a7c', 'left');
      // шкала уровней
      for (let k = 0; k < max; k++) {
        A.rr(c, 80 + k * (540 / max), y + 140, 540 / max - 10, 20, 10);
        c.fillStyle = k < lv ? '#63a30c' : '#e2def0';
        c.fill();
      }
      if (lv >= max) { A.text(c, 'МАКС', 566, y + 70, 32, '#63a30c'); return; }
      const price = u.prices[lv];
      btn('up' + u.id, 490, y + 34, 158, 72, '', () => {
        if (save.coins < price) { popup('Не хватает монет', 360, y, '#ff2f36', 40); return; }
        save.coins -= price;
        save.up[u.id]++;
        persist();
        confetti(132, y + 70);
        S.win();
      }, save.coins >= price ? 'lime' : 'gray', 32, true, () => {
        A.text(c, String(price), 552, y + 70, 34);
        A.coin(c, 614, y + 68, 20);
      });
    });
  }

  // Горизонтальное окно шире поля: лёгкий пунктир показывает, где его границы (от боковых мяч отскакивает).
  // Боковые стенки поля (от них мяч отскакивает) — пунктир на всю высоту окна. Кнопки стоят внутри поля (см. ui).
  function fieldEdge() {
    const v = view();
    c.save();
    c.setLineDash([16, 14]);
    c.lineCap = 'round';
    c.lineWidth = 4;
    c.strokeStyle = 'rgba(255,255,255,.4)';
    c.beginPath();
    for (const x of [4, P.W - 4]) { c.moveTo(x, v.y0); c.lineTo(x, v.y1); }
    c.stroke();
    c.restore();
  }

  function drawPlay() {
    const L = sim.level;
    A.background(c, mode === 'record' ? Math.floor(record.score / 5) : mode === 'daily' ? 2 : mode === 'land' ? 1 : worldOf(levelIndex), time, view());
    if (landNow) fieldEdge();
    for (const w of L.water || []) A.water(c, w, time, { ripples, ball: sim.started ? sim.ball : null });
    for (const w of L.winds || []) A.wind(c, w, time);
    (L.magnets || []).forEach((m, i) => {
      const b = sim.started && !sim.result ? sim.ball : null;
      A.magnet(c, m[0], m[1], P.MAGNET_R, time, b);
      // мяч влетел в поле — подпись, чтобы было видно, что это магнит его тянет
      const inside = b && Math.hypot(b.x - m[0], b.y - m[1]) < P.MAGNET_R;
      if (inside && !(sim.magIn || (sim.magIn = []))[i]) { sim.magIn[i] = true; popup('ПРИТЯГИВАЕТ!', m[0], m[1] - 80, '#ff8fb0', 40, 0.6); }
    });
    const h = P.hoopPos(sim);
    A.hoopBack(c, h.x, h.y, L.wall, board);
    for (const p of L.portals || []) {
      A.portal(c, p[0], p[1], P.PORTAL_R, time, false);
      A.portal(c, p[2], p[3], P.PORTAL_R, time, true);
    }
    for (const s of L.saws || []) A.saw(c, s, P.sawPos(s, sim.started ? sim.t : 0), P.SAW_R, time);
    for (const s of L.blocks || []) A.block(c, s);
    for (const s of sim.swings) {
      const a = sim.started ? s.a : P.swingTarget(s, time);
      A.swingBar(c, s.px, s.py, s.px + Math.cos(a) * s.len, s.py + Math.sin(a) * s.len);
    }
    (L.pads || []).forEach((p, i) => {
      // полотно пружинит после отскока: затухающие колебания
      const t = time - (padHit[i] || -9);
      const dip = t < 1.2 ? Math.exp(-t * 5) * Math.cos(t * 24) : 0;
      A.trampoline(c, p, dip);
    });
    for (const s of L.spikes || []) A.spikes(c, P.spikePos(s, sim.started ? sim.t : 0), s);
    (L.stars || []).forEach((s, i) => {
      if (sim.stars[i]) return;
      const sy = s[1] + Math.sin(time * 3 + i) * 5;
      A.star(c, s[0], sy, P.STAR_R, true, Math.sin(time * 2 + i) * 0.15);
      // звезда в бассейне — под водой: поверх неё слой воды
      for (const w of L.water || []) if (P.waterDepth(w, { x: s[0], y: sy }) > 0) A.waterFront(c, w, time, { ripples, ball: sim.started ? sim.ball : null, clip: [s[0], sy, P.STAR_R + 12] });
    });
    for (const m of L.bombs || []) if (!(sim.reason === 'bomb' && endT > 0)) A.bomb(c, m[0], m[1], P.BOMB_R, time);

    drawBubble();
    // подсказка с решением
    if (hint && !sim.started && L.hint) {
      const [x1, y1, x2, y2] = hintLine();
      A.arrow(c, [x1, y1], [(x1 + x2) / 2, (y1 + y2) / 2], [x2, y2], time * 40);
      const k = (time * 0.6) % 1;
      A.hand(c, x1 + (x2 - x1) * k, y1 + (y2 - y1) * k + 6);
    } else if (((mode === 'levels' && levelIndex === 0) || mode === 'land') && !sim.started && !drawing && L.hint) {
      hint = true;
    }

    // тающая краска мигает в последние полсекунды
    const fadeLeft = L.fade && sim.started ? L.fade - sim.t : Infinity;
    for (const s of strokes) {
      let alpha = fadeLeft < 0.6 ? 0.45 + 0.55 * Math.abs(Math.cos(time * 22)) : 1;
      if (mode === 'record' && s.done !== undefined) {
        alpha = Math.max(0, Math.min(1, 5 - (time - s.done)));
        if (alpha === 0 && s.segs.length) {
          sim.lines = sim.lines.filter((q) => !s.segs.includes(q));
          s.segs = [];
        }
      }
      A.stroke(c, s.segs, brush(), alpha, { born: segBorn, done: s.done, now: time });
    }
    if (drawing && !sim.result) A.penTip(c, drawing.last[0], drawing.last[1], brush(), time);

    // мяч
    const b = sim.ball;
    const bob = sim.started ? 0 : Math.sin(time * 4) * 5;
    // мяч вылетит с начальной скоростью — показываем пунктирную дугу полёта (без учёта линий)
    if (!sim.started && L.vel) {
      c.save();
      c.fillStyle = 'rgba(255,255,255,.75)';
      for (let k = 1; k <= 14; k++) {
        const tt = k * 0.07, px = b.x + L.vel[0] * tt, py = b.y + L.vel[1] * tt + 0.5 * P.GRAVITY * tt * tt;
        if (px < 0 || px > P.W || py < P.MIN_Y) break;
        c.globalAlpha = 0.85 - k * 0.04;
        c.beginPath(); c.arc(px, py, 7 - k * 0.25, 0, TAU); c.fill();
      }
      c.restore();
    }
    for (const s of shards) A.ballShard(c, s.x, s.y, P.BALL_R * 1.15, skin(), s.a0, s.a1, s.rot);
    if (!(sim.reason === 'bomb' || sim.reason === 'saw' || sim.reason === 'spike')) {
      A.trail(c, trail, P.BALL_R, skin());
      // после попадания мяч проваливается сквозь сетку
      // после попадания мяч всегда выравнивается по центру кольца и падает вниз сквозь сетку
      const won = sim.result === 'win';
      const drop = won ? Math.min(700, 160 * endT + 900 * endT * endT) : 0;
      const bx = won ? b.x + (h.x - b.x) * Math.min(1, endT * 7) : b.x;
      // в полёте мяч чуть вытягивается по скорости
      const spd = sim.started && !won ? Math.hypot(b.vx, b.vy) : 0;
      A.ball(c, bx, b.y + bob + drop, P.BALL_R, skin(), {
        key: 'play', rot: sim.started ? b.rot : 0, squash, dir: hitDir,
        // настроение котика: рад после гола, грустит после промаха, жмурится от удара, иначе следит за полётом
        // в полёте: кружится от долгого вращения, пугается при быстром падении, предвкушает у кольца
        mood: won ? 'happy' : sim.result === 'lose' ? 'sad' : Math.abs(squash) > 0.3 ? 'squint'
          : !sim.started ? 'normal' : slow > 0.2 ? 'excited' : dizzy ? 'dizzy' : b.vy > 950 ? 'scared' : 'normal',
        // до старта котик оглядывается по сторонам
        look: sim.started ? [b.vx / 800, b.vy / 800] : [Math.sin(time * 0.8) * 0.8 + Math.sin(time * 2.3) * 0.2, Math.sin(time * 0.53) * 0.5],
        stretch: won ? Math.min(0.14, endT * 0.4) : Math.min(0.16, spd / 9000),
        vdir: won ? Math.PI / 2 : Math.atan2(b.vy, b.vx),
      });
      // мяч в бассейне — сквозь толщу воды (передний полупрозрачный слой поверх мяча)
      for (const w of L.water || []) if (sim.started && P.waterDepth(w, b) > 0) A.waterFront(c, w, time, { ripples, ball: b });
      if (b.y < P.MIN_Y - 40) A.text(c, '▲', b.x, P.MIN_Y + 10, 40);
    }
    A.hoopFront(c, h.x, h.y, swing, L.wall, board, net.x);
    if (erasing && !sim.result) A.text(c, 'ЛАСТИК: ВЕДИ ПАЛЬЦЕМ ПО ЛИНИИ', P.W / 2, P.H - 160, 26, '#ffd21f');

    drawHud();
  }

  function drawCursor() {
    const active = drawing || rubbing || cursor.down;
    cursor.press += ((active ? 1 : 0) - cursor.press) * 0.35;
    // наклон от скорости + лёгкое покачивание при рисовании
    const target = Math.max(-0.35, Math.min(0.35, cursor.vx * 0.012)) + (drawing ? Math.sin(time * 14) * 0.04 : 0);
    cursor.tilt += (target - cursor.tilt) * 0.25;
    cursor.vx *= 0.85;
    // стрелка рисуется на всех экранах; на тач-экране — только пока палец рисует
    const overUi = !!pickButton(cursor.x, cursor.y);
    cursor.hover += ((overUi ? 1 : 0) - cursor.hover) * 0.3;
    const show = cursor.on && (!cursor.touch || active);
    canvas.style.cursor = cursor.touch ? 'default' : 'none';
    if (!show) return;
    const playing = screen === 'play' && !modal;
    if (erasing && playing && !overUi) {
      c.save();
      c.translate(cursor.x, cursor.y);
      c.scale(1 + cursor.press * 0.15, 1 - cursor.press * 0.15);
      A.disc(c, 0, 8, 30, A.SHADOW);
      A.disc(c, 0, 0, 30, '#ffd21f');
      A.icon(c, 'eraser', 0, 0, 34, '#3a0d4a');
      c.restore();
      return;
    }
    // над кнопкой стрелка чуть крупнее; в игре без краски — бледнее
    const dry = playing && sim && inkUsed >= inkMax() - 1 && !overUi;
    c.globalAlpha = dry ? 0.5 : 1;
    c.save();
    c.translate(cursor.x, cursor.y);
    c.scale(1 + cursor.hover * 0.18, 1 + cursor.hover * 0.18);
    A.marker(c, 0, 0, brush().color, cursor.press);
    c.restore();
    c.globalAlpha = 1;
  }

  function drawHud() {
    ui('play.coins', 24, 22, 176, 68, () => coinCounter(20, 24, true));
    ui('play.menu', 584, 14, 120, 110, () => flat('home', 584, 14, 120, 'menu', mode === 'test' ? 'Назад' : 'Меню', () => {
      endStroke();
      if (mode === 'test') { const d = testDone; testDone = null; screen = 'editor'; if (d) d({ result: 'стоп', reason: '', stars: sim.stars.filter(Boolean).length }); return; }
      modal = 'pause'; modalT = 0;
    }));
    ui('play.retry', 610, 146, 70, 78, () => {
      btn('retry', 610, 146, 70, 70, '@retry', restart, 'yellow', 34, true);
      // долго ничего не происходит, а победы нет — палец показывает на «заново»
      if (sim.idle && !sim.result && !drawing && !modal) {
        const tap = Math.abs(Math.sin(time * 6)) * 12;
        c.save();
        c.translate(636 - tap * 0.5, 198 + tap);
        c.scale(-0.62, 0.62);   // ладонь уходит влево-вниз, чтобы не обрезалась краем экрана
        A.hand(c, 0, 0);
        c.restore();
      }
    });
    // ластика нет: линию исправляют кнопкой «заново»
    // подсказка за рекламу: слева, напротив «заново»; показывает линию-решение (уровень перезапускается)
    if (adsOn() && (mode === 'levels' || mode === 'daily' || mode === 'land') && !hint && sim.level.hint && !sim.result) {
      ui('play.hint', 30, 146, 70, 78, () => {
        // кнопка всё время прыгает мячиком: подскок, сплющивание при приземлении, пауза
        const ph = (time * 1.4) % 1;                       // цикл ~0,7 с
        const up = ph < 0.6 ? Math.sin(ph / 0.6 * Math.PI) : 0;
        const land = ph >= 0.6 ? Math.sin((ph - 0.6) / 0.4 * Math.PI) * Math.exp(-(ph - 0.6) * 6) : 0;
        c.save();
        c.translate(65, 216 - up * 14);                    // точка опоры — низ кнопки
        c.scale(1 - up * 0.04 + land * 0.12, 1 + up * 0.06 - land * 0.14);
        c.translate(-65, -216);
        btn('hint', 30, 146, 70, 70, '?', () => { endStroke(); modal = 'hintAsk'; modalT = 0; }, 'green', 50, true);
        c.restore();
      });
    }
    if (mode === 'record') {
      ui('play.score', 260, 26, 200, 100, () => A.text(c, String(record.score), 360, 76, 100));
    } else {
      const label = mode === 'test' ? 'ТЕСТ' : mode === 'daily' ? 'ДЕНЬ' : mode === 'land' ? '1-1' : `${worldOf(levelIndex) + 1}-${levelIndex - worldStart[worldOf(levelIndex)] + 1}`;
      ui('play.level', 260, 26, 200, 80, () => A.text(c, label, 360, 66, mode === 'daily' ? 64 : 80));
      ui('play.stars', 288, 112, 144, 56, () => { for (let k = 0; k < 3; k++) {
        // звезда в счётчике: прилёт раздувает её с перелётом и покачиванием
        const p = hudPop[k], x = 312 + k * 48, y = 142 - (k === 1 ? 6 : 0);
        // ячейка ждёт звезду: пульсирующее свечение, ярче по мере приближения
        const inc = flyStars.find((f) => !f.ui && f.k === k);
        if (inc) {
          const near = Math.max(0, (inc.t - 0.22) / 0.78);
          const g = c.createRadialGradient(x, y, 4, x, y, 44);
          g.addColorStop(0, `rgba(255,230,120,${0.25 + near * 0.55})`);
          g.addColorStop(1, 'rgba(255,200,40,0)');
          A.disc(c, x, y, 44 * (1 + Math.sin(time * 18) * 0.08), g);
        }
        if (p > 0.01) {
          c.globalAlpha = p * 0.7;
          A.disc(c, x, y, 20 + (1 - p) * 36, '#ffe45c');
          c.globalAlpha = 1;
        }
        // прилёт: пружинящий сквиш (сплющило ударом → вытянуло → затухает)
        const age = 1 - p, wob = p > 0 ? Math.exp(-age * 5) * Math.cos(age * 26) : 0;
        const big = 1 + p * 0.55;
        c.save();
        c.translate(x, y);
        c.scale(big * (1 + wob * 0.35), big * (1 - wob * 0.35));
        A.star(c, 0, 0, 20, hudLit > k, Math.sin(age * 20) * p * 0.4);
        c.restore();
      } });
    }
    if (sim.level.fade) {
      const left = sim.started ? Math.max(0, sim.level.fade - sim.t) : sim.level.fade;
      menuText(`КРАСКА: ${left.toFixed(1)} С`, P.W / 2, 274, 28, left < 0.6 && sim.started ? '#ff9a3c' : '#fff');
    }
    // запас краски
    const left = Math.max(0, 1 - inkUsed / inkMax());
    ui('play.ink', 180, 167, 350, 34, () => {
      A.icon(c, 'brush', 198, 184, 26);
      A.rr(c, 225, 175, 300, 18, 9);
      c.fillStyle = A.SHADOW;
      c.fill();
      if (left > 0.02) {
        A.rr(c, 225, 175, 300 * left, 18, 9);
        c.fillStyle = left > 0.3 ? '#fff' : '#ff9a3c';
        c.fill();
      }
    });
    if (mode !== 'record' && !sim.started) {
      if (mode === 'test') { if (sim.level.tip) menuText(sim.level.tip.toUpperCase(), 360, 232, 32); return; }
      if (sim.level.tip) ui('play.tip', 110, 214, 500, 36, () => menuText(sim.level.tip.toUpperCase(), 360, 232, 32));
    }
    // подсказка рассчитана на старт, когда кольцо проходит середину слева направо
    // надпись всегда под сеткой кольца, где бы оно ни стояло
    if (hint && sim.level.move && !sim.started) {
      const tipY = Math.min(P.H - 24, Math.max(P.H - 140, P.hoopPos(sim).y + 168));
      A.text(c, 'ОТПУСТИ, КОГДА КОЛЬЦО В ЦЕНТРЕ И ЕДЕТ ВПРАВО', P.W / 2, tipY, 24);
    }
    if (mode === 'record' && !sim.started) A.text(c, 'ЛИНИИ ТАЮТ ЧЕРЕЗ 5 СЕКУНД', P.W / 2, 232, 28, '#d9a6e6');
  }

  // Тонкая серая рамка окна с тёмной нижней толщиной; рисуется перед A.panel.
  function panelFrame(x, y, w, h) {
    A.rr(c, x - 7, y - 3, w + 14, h + 12, 46);
    c.fillStyle = '#6c6779';
    c.fill();
    A.rr(c, x - 7, y - 7, w + 14, h + 12, 46);
    c.fillStyle = A.grad(c, y - 7, y + h + 5, '#b4b0c2', '#8f8a9e');
    c.fill();
  }

  const GRAY = '#6d6a7c';
  // надпись как в главном меню: белая, с увеличенной тенью в два слоя (нижний мягче)
  function menuText(str, x, y, size, color = '#fff') {
    A.text(c, str, x, y + size * 0.12, size, 'rgba(25,2,42,.35)');
    A.text(c, str, x, y + size * 0.22, size, 'rgba(25,2,42,.2)');
    A.text(c, str, x, y, size, color);
  }

  // Сцена сундука (вариант Codex): падение со squash&stretch, пыль и волна; нарастающая тряска со светом из щели;
  // крышка откидывается, вспышка, лучи, искры; монеты фонтаном, часть с хвостом летит в счётчик; «+100» с overshoot.
  // Тап до открытия — сразу открыть; после полёта монет — окно победы.
  const CHEST_DROP = 0.38, CHEST_OPEN = 1.25;
  const chestClamp = (v) => Math.max(0, Math.min(1, v));
  const chestEase = (v) => { v = chestClamp(v); return 1 - Math.pow(1 - v, 3); };
  const chestBack = (v) => { v = chestClamp(v) - 1; return 1 + 2.70158 * v * v * v + 1.70158 * v * v; };

  // кэш мягких картинок: ореол, луч, монета
  function chestGraphics() {
    if (chestGraphics.cache) return chestGraphics.cache;
    const canvas = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; };
    const halo = canvas(256, 256);
    let g = halo.getContext('2d');
    let gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,255,220,1)');
    gr.addColorStop(0.18, 'rgba(255,232,130,.8)');
    gr.addColorStop(0.5, 'rgba(255,180,45,.25)');
    gr.addColorStop(1, 'rgba(255,160,30,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
    const beam = canvas(128, 384);
    g = beam.getContext('2d');
    gr = g.createLinearGradient(0, 0, 0, 384);
    gr.addColorStop(0, 'rgba(255,244,180,0)');
    gr.addColorStop(0.3, 'rgba(255,241,168,.25)');
    gr.addColorStop(0.8, 'rgba(255,251,218,.85)');
    gr.addColorStop(1, 'rgba(255,255,238,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(64, 384);
    g.lineTo(0, 0);
    g.lineTo(128, 0);
    g.closePath();
    g.fill();
    // мягкие боковые края луча без shadowBlur
    g.globalCompositeOperation = 'destination-in';
    gr = g.createLinearGradient(0, 0, 128, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    gr.addColorStop(0.5, 'rgba(255,255,255,1)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 384);
    const coinImg = canvas(96, 96);
    g = coinImg.getContext('2d');
    A.coin(g, 48, 45, 34);
    g.strokeStyle = 'rgba(255,255,235,.85)';
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(48, 45, 27, -2.7, -1.3);
    g.stroke();
    return (chestGraphics.cache = { halo, beam, coin: coinImg });
  }

  const chestNewFx = () => ({ ready: true, previous: 0, t: 0, landed: false, opened: false, shook: 0, coins: [], particles: [], received: 0, pulseAt: -10, soundAt: -10 });
  const chestParticle = (f, kind, at, x, y, vx, vy, life, size, phase) => f.particles.push({ kind, at, x, y, vx, vy, life, size, phase });

  // где счётчик монет в координатах окна сундука
  const chestHome = () => (curXf ? { x: (coinIcon.x - curXf.cx - curXf.dx) / curXf.s + curXf.cx, y: (coinIcon.y - curXf.cy - curXf.dy) / curXf.s + curXf.cy } : coinIcon);
  // траектория монеты считается формулой: пропуск кадров её не ломает
  function chestCoinPosition(p, age) {
    const t = Math.max(0, Math.min(age, p.magnet));
    const x = 360 + p.vx * t;
    const y = 628 + p.vy * t + 470 * t * t;
    if (!p.collect || age <= p.magnet) return { x, y };
    const u = chestClamp((age - p.magnet) / p.flight);
    const q = u * u * (3 - 2 * u);
    const inv = 1 - q, home = chestHome();
    return {
      x: inv * inv * x + 2 * inv * q * (x - 100) + q * q * home.x,
      y: inv * inv * y + 2 * inv * q * (y - 210) + q * q * home.y,
    };
  }

  function drawChest() {
    if (!chestFx || !chestFx.ready) chestFx = chestNewFx();
    const f = chestFx;
    const gfx = chestGraphics();
    const dt = Math.max(0, modalT - f.previous);
    f.previous = modalT;
    f.t += dt;
    const T = f.t;
    const ft = T - CHEST_OPEN;
    const charge = chestClamp((T - 0.62) / (CHEST_OPEN - 0.62));
    const opening = chestEase(ft / 0.34);

    if (!f.landed && T >= CHEST_DROP) {
      f.landed = true;
      if (T < CHEST_OPEN) S.board(0.8);
      for (let i = 0; i < 14; i++) {
        const side = i & 1 ? 1 : -1;
        chestParticle(f, 'dust', CHEST_DROP, 360 + side * 90, 844, side * (85 + Math.random() * 180), -25 - Math.random() * 75,
          0.5 + Math.random() * 0.2, 14 + Math.random() * 16, Math.random() * 6.28);
      }
    }
    if (T >= 0.7 && T < CHEST_OPEN) {
      const beat = Math.min(3, 1 + Math.floor((T - 0.7) / 0.18));
      if (beat > f.shook) { f.shook = beat; S.board(0.25 + beat * 0.12); }
    }
    if (!f.opened && T >= CHEST_OPEN) {
      f.opened = true;
      save.coins += chestPrize();   // награда сундука — только когда он открылся (монеты летят в счётчик ниже)
      persist();
      S.win();
      if (navigator.vibrate) navigator.vibrate(60);
      for (let i = 0; i < 26; i++) {
        f.coins.push({
          delay: 0.06 + (i % 7) * 0.025, vx: (Math.random() - 0.5) * 490, vy: -560 - Math.random() * 250,
          radius: 17 + Math.random() * 7, spin: Math.random() * Math.PI * 2, speed: (7 + Math.random() * 8) * (i & 1 ? 1 : -1),
          collect: i % 4 !== 0, magnet: 0.85 + i * 0.025, flight: 0.48 + Math.random() * 0.16, done: false,
        });
      }
      for (let i = 0; i < 34; i++) {
        const a = Math.random() * Math.PI * 2, v = 130 + Math.random() * 380;
        chestParticle(f, 'star', CHEST_OPEN + 0.04, 360, 614, Math.cos(a) * v, Math.sin(a) * v - 100,
          0.65 + Math.random() * 0.75, 4 + Math.random() * 8, Math.random() * Math.PI * 2);
      }
    }

    c.save();
    // свечение и вращающиеся мягкие лучи позади сундука
    const light = ft >= 0 ? 0.65 + 0.12 * Math.sin(ft * 2) : 0.08 + charge * charge * 0.48;
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = light;
    const haloSize = ft >= 0 ? 780 : 320 + charge * 200;
    c.drawImage(gfx.halo, 360 - haloSize / 2, 625 - haloSize / 2, haloSize, haloSize);
    if (ft >= 0) {
      const rise = chestEase(ft / 0.2);
      c.translate(360, 614);
      for (let i = 0; i < 11; i++) {
        c.save();
        c.rotate(i * Math.PI * 2 / 11 + ft * 0.18);
        c.globalAlpha = rise * (0.28 + 0.13 * Math.sin(ft * 1.4 + i * 2));
        const length = 400 + (i % 3) * 65;
        c.drawImage(gfx.beam, -56, -length, 112, length);
        c.restore();
      }
    }
    c.restore();

    // тень на полу, пока сундук падает
    const drop = chestClamp(T / CHEST_DROP);
    c.save();
    c.globalAlpha = 0.1 + 0.25 * drop;
    c.fillStyle = '#160b27';
    c.beginPath();
    c.ellipse(360, 852, 80 + 70 * drop, 21 + 7 * drop, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // приземление: плоское кольцо
    const landingAge = T - CHEST_DROP;
    if (landingAge >= 0 && landingAge < 0.5) {
      const p = landingAge / 0.5;
      c.save();
      c.globalAlpha = (1 - p) * 0.65;
      c.strokeStyle = '#ffe3a2';
      c.lineWidth = 7 * (1 - p) + 1;
      c.beginPath();
      c.ellipse(360, 846, 80 + 230 * chestEase(p), 18 + p * 35, 0, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
    // пыль позади сундука
    for (const p of f.particles) {
      if (p.kind !== 'dust') continue;
      const age = T - p.at;
      if (age < 0 || age >= p.life) continue;
      const k = age / p.life;
      c.save();
      c.globalAlpha = 0.24 * (1 - k);
      const r = p.size * (1 + k);
      c.drawImage(gfx.halo, p.x + p.vx * age - r, p.y + p.vy * age + 45 * age * age - r * 0.5, r * 2, r);
      c.restore();
    }

    // squash/stretch от нижней точки сундука
    let lift = 0, sx = 1, sy = 1, rotation = 0, dx = 0;
    if (T < CHEST_DROP) {
      lift = -1090 * (1 - drop * drop * drop);
      sx = 0.86 + 0.14 * drop;
      sy = 1.17 - 0.17 * drop;
      rotation = -0.13 * (1 - drop);
    } else {
      const age = T - CHEST_DROP;
      const squash = 0.23 * Math.exp(-age * 11) * Math.cos(age * 25);
      sx = 1 + squash;
      sy = 1 - squash;
      lift = -Math.abs(Math.sin(age * 12)) * 48 * Math.exp(-age * 6);
    }
    if (T > 0.62 && ft < 0) {
      const wave = T * (23 + charge * 15);
      lift -= Math.abs(Math.sin(wave)) * (3 + charge * 12);
      dx = Math.sin(T * 100) * charge * charge * 5;
      rotation = Math.sin(wave) * (0.015 + charge * 0.045);
    }
    if (ft >= 0) {
      const recoil = Math.sin(ft * 19) * Math.exp(-ft * 9);
      sx += recoil * 0.075;
      sy -= recoil * 0.075;
      lift -= Math.sin(Math.min(ft / 0.3, 1) * Math.PI) * 14;
    }
    c.save();
    c.translate(360 + dx, 844 + lift);
    c.rotate(rotation);
    c.scale(sx, sy);
    A.chest(c, 0, -144, 300, opening);
    // свет из щели: тонкая линия строго по шву (шов: -144 + (-4 × 3) = -156), разрыв под замком
    if (ft < 0 && charge > 0 && opening === 0) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha *= charge * charge;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-132, -156);
      c.lineTo(-28, -156);
      c.moveTo(28, -156);
      c.lineTo(132, -156);
      c.strokeStyle = '#ffd34f';
      c.lineWidth = 2.4;
      c.shadowColor = '#ffcc43';
      c.shadowBlur = 4 + charge * 5;
      c.stroke();
      c.shadowBlur = 0;
      c.strokeStyle = '#fff5bd';
      c.lineWidth = 1.1;
      c.stroke();
      c.restore();
    }
    c.restore();

    // ударная волна открытия
    if (ft >= 0 && ft < 0.55) {
      const p = ft / 0.55;
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = Math.pow(1 - p, 2);
      c.strokeStyle = '#fff4c8';
      c.lineWidth = 10 * (1 - p) + 1;
      c.beginPath();
      c.arc(360, 614, 30 + chestEase(p) * 430, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }

    // фонтан монет; три из четырёх улетают в счётчик
    let allDone = f.opened, arrived = false;
    for (const p of f.coins) {
      const age = ft - p.delay;
      const end = p.collect ? p.magnet + p.flight : 1.75;
      if (age >= end) {
        if (!p.done) {
          p.done = true;
          if (p.collect) { f.received++; arrived = true; f.pulseAt = T; }
        }
        continue;
      }
      allDone = false;
      if (age < 0) continue;
      const pos = chestCoinPosition(p, age);
      const magnetic = p.collect && age > p.magnet;
      const flight = magnetic ? chestClamp((age - p.magnet) / p.flight) : 0;
      const alpha = p.collect ? 1 : 1 - chestClamp((age - 1.1) / 0.65);
      const radius = p.radius * (1 - flight * 0.42);
      c.save();
      c.globalAlpha = alpha;
      if (magnetic) {
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.strokeStyle = '#ffe698';
        c.lineCap = 'round';
        for (let j = 5; j >= 1; j--) {
          const a = chestCoinPosition(p, Math.max(p.magnet, age - j * 0.023));
          const b = chestCoinPosition(p, Math.max(p.magnet, age - (j - 1) * 0.023));
          c.globalAlpha = alpha * (1 - j / 6) * 0.45;
          c.lineWidth = radius * (1 - j / 7);
          c.beginPath();
          c.moveTo(a.x, a.y);
          c.lineTo(b.x, b.y);
          c.stroke();
        }
        c.restore();
      }
      c.translate(pos.x, pos.y);
      c.rotate(Math.sin(p.spin + age * 3) * 0.25);
      c.scale(Math.max(0.09, Math.abs(Math.cos(p.spin + age * p.speed))), 1);
      const size = radius * 96 / 34;
      c.drawImage(gfx.coin, -size / 2, -size * 45 / 96, size, size);
      c.restore();
    }
    if (arrived && T - f.soundAt >= 0.055) { f.soundAt = T; S.coin(f.received); }

    // пульс счётчика монет при долёте
    const pulseAge = T - f.pulseAt;
    if (pulseAge >= 0 && pulseAge < 0.3) {
      const p = pulseAge / 0.3;
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = (1 - p) * 0.8;
      const r = 35 + p * 35;
      const home = chestHome();
      c.drawImage(gfx.halo, home.x - r, home.y - r, r * 2, r * 2);
      c.strokeStyle = '#fff2a5';
      c.lineWidth = 3 * (1 - p) + 1;
      c.beginPath();
      c.arc(home.x, home.y, 19 + p * 32, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }

    // искры-звёздочки
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const p of f.particles) {
      if (p.kind !== 'star') continue;
      const age = T - p.at;
      if (age < 0 || age >= p.life) continue;
      const k = age / p.life;
      const r = p.size * (1 - k * 0.65);
      c.save();
      c.translate(p.x + p.vx * age, p.y + p.vy * age + 130 * age * age);
      c.rotate(p.phase + age * 2);
      c.globalAlpha = Math.min(1, age * 22) * Math.pow(1 - k, 1.4);
      c.fillStyle = '#fff2b8';
      c.beginPath();
      for (let j = 0; j < 8; j++) {
        const a = j * Math.PI / 4, rad = j & 1 ? r * 0.23 : r;
        if (j) c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); else c.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      c.closePath();
      c.fill();
      c.restore();
    }
    c.restore();

    // надпись поверх монет
    if (ft >= 0) {
      const reveal = chestClamp((ft - 0.12) / 0.45);
      if (reveal > 0) {
        const sc = chestBack(reveal);
        c.save();
        c.translate(360, 290 - Math.sin(ft * 2.4) * 5);
        c.scale(sc, sc);
        A.text(c, 'СУНДУК!', 0, -64, 64, '#fff');
        c.save();
        c.translate(0, 24);
        c.rotate(Math.sin(ft * 2.1) * 0.025);
        A.coin(c, -98, 0, 33);
        A.text(c, `+${chestPrize()}`, 28, 0, 78, '#ffe59a');
        c.restore();
        c.restore();
      }
    }
    c.restore();

    // белая вспышка на весь экран
    if (ft >= 0 && ft < 0.18) {
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 0.9 * Math.pow(1 - ft / 0.18, 2);
      c.fillStyle = '#fff';
      c.fillRect(0, 0, c.canvas.width, c.canvas.height);
      c.restore();
    }

    buttons.push({ id: 'chest', x: -2000, y: -2000, w: 5000, h: 5000, go: () => {
      if (modal !== 'chest' || chestFx !== f) return;
      if (!f.opened) { modalT = Math.max(modalT, CHEST_OPEN); return; }
      if (!allDone) return;
      modal = 'win';
      modalT = 3;   // окно победы уже показано до сундука — без повторной анимации звёзд
    } });
    // монеты долетели — через секунду сундук уходит сам, нажимать не нужно
    if (allDone) {
      if (f.doneAt === undefined) f.doneAt = T;
      else if (T - f.doneAt >= 0.9) { modal = 'win'; modalT = 3; }
    }
  }

  function drawModal() {
    const k = Math.min(1, modalT * 4);
    const pop = 1 + Math.sin(k * Math.PI) * 0.08;

    dim(MODAL_DIM * k);
    c.save();
    c.translate(360, 640);
    c.scale(k * pop, k * pop);
    c.translate(-360, -640);

    if (modal === 'pause') {
      // пауза — такая же карточка, как «Победа»: тёмная шапка, белое поле, зелёная главная кнопка
      // кнопки по центру карточки, одинаковые отступы сверху и снизу
      panelFrame(50, 340, 620, 600);
      A.panel(c, 50, 340, 620, 600, 140);
      A.text(c, 'ПАУЗА', 360, 412, 72);
      btn('resume', 634, 306, 60, 60, '@close', () => { modal = null; }, 'close', 32, true);   // крестик на правом верхнем углу, как у остальных окон
      btn('resume2', 110, 520, 500, 120, 'ДАЛЬШЕ', () => { modal = null; }, 'green', 56, true);
      btn('again', 110, 668, 500, 100, 'ЗАНОВО', restart, 'yellow', 42, true);
      btn('menu', 110, 796, 500, 100, 'МЕНЮ', () => between(() => { modal = null; screen = 'menu'; }), 'pink', 42, true);
    } else if (modal === 'hintAsk') {
      // подтверждение подсказки: честно говорим, что будет реклама (требование площадок)
      panelFrame(90, 420, 540, 470);
      A.panel(c, 90, 420, 540, 470, 120);
      A.text(c, 'Подсказка', 360, 482, 52);
      btn('hintNo0', 594, 386, 60, 60, '@close', () => { modal = null; }, 'close', 32, true);
      // вопрос и значок рекламы (как в окне проигрыша) — одной группой по центру
      A.text(c, '', 0, 0, 34);
      const qw = c.measureText(window.I18n.t('Получить подсказку?')).width, qx = 360 - (qw + 16 + 76) / 2;
      A.text(c, 'Получить подсказку?', qx, 618, 34, '#262335', 'left');
      {
        // значок рекламы прыгает так же, как кнопка «?»
        const ix = qx + qw + 16 + 38, ph = (time * 1.4) % 1;
        const up = ph < 0.6 ? Math.sin(ph / 0.6 * Math.PI) : 0;
        const land = ph >= 0.6 ? Math.sin((ph - 0.6) / 0.4 * Math.PI) * Math.exp(-(ph - 0.6) * 6) : 0;
        c.save();
        c.translate(ix, 647 - up * 12);                    // точка опоры — низ значка
        c.scale(1 - up * 0.04 + land * 0.12, 1 + up * 0.06 - land * 0.14);
        c.translate(-ix, -647);
        A.adIcon(c, ix, 618, 58, true);
        c.restore();
      }
      btn('hintYes', 130, 710, 220, 110, 'ДА', () => watchAd(() => { hint = true; restart(); }, 'hint'), 'green', 50, true);
      btn('hintNo', 370, 710, 220, 110, 'НЕТ', () => { modal = null; }, 'gray', 50, true);
    } else if (modal === 'ad') {
      // заглушка рекламы: полоса отсчёта и награда в конце
      panelFrame(110, 470, 500, 340);
      A.panel(c, 110, 470, 500, 340, 110);
      A.text(c, 'Реклама', 360, 525, 48);
      A.icon(c, 'ad', 360, 620, 70, '#8f8a9e');
      A.text(c, 'Здесь будет реклама', 360, 700, 30, GRAY);
      A.rr(c, 170, 750, 380, 24, 12);
      c.fillStyle = '#ddd6ef';
      c.fill();
      A.rr(c, 170, 750, Math.max(24, 380 * Math.min(1, adT / 3)), 24, 12);
      c.fillStyle = '#63a30c';
      c.fill();
    } else if (modal === 'settings') drawSettings();
    else if (modal === 'chest') drawChest();
    else if (modal === 'win') {
      panelFrame(70, 270, 580, 840);
      A.panel(c, 70, 270, 580, 840, 120);
      A.text(c, 'ЕСТЬ!', 360, 332, 60);
      for (let i = 0; i < 3; i++) {
        const x = 220 + i * 140, y = i === 1 ? 452 : 474;
        A.star(c, x, y, 56, false);
        const t = (modalT - 0.35 - i * 0.3) * 4;
        if (i < win.stars && t > 0) {
          const s = t < 1 ? 2 - t : 1;
          A.star(c, x, y, 56 * s, true);
          if (win.shown <= i) {
            win.shown = i + 1;
            S.star(i + 1);
            burst(x, y, 20, ['#ffe45c', '#fff'], 420, 'star', 400);
          }
          // чуть позже звезда срывается с места и летит в счётчик звёзд
          if (t > 1.6 && !win.sent[i]) {
            win.sent[i] = true;
            const [fx, fy] = mapWith(curXf, x, y), [gx, gy] = mapWith(curXf, win.tx, win.ty);
            flyStars.push({ x0: fx, y0: fy, tx: gx, ty: gy, t: 0, k: i, rot: 0, ui: true, s: curXf ? curXf.s : 1 });
          }
        }
      }
      // счётчик звёзд прямо над окном: при любом размере экрана виден целиком; число растёт, когда звезда долетает
      const shownTotal = win.base + Math.min(win.landed, win.gain);
      A.text(c, '', 0, 0, 48);
      const tw = c.measureText(String(shownTotal)).width, pw = tw + 128, pl = 360 - pw / 2;
      win.tx = pl + 46;
      win.ty = 206;
      A.rr(c, pl, 168, pw, 76, 38);
      c.fillStyle = 'rgba(25,2,42,.75)';
      c.fill();
      A.text(c, String(shownTotal), pl + 88, 208, 48, '#fff', 'left');
      A.star(c, win.tx, win.ty, 28 * (1 + win.pop * 0.45), true);
      if (!win.daily && !win.reward) drawChestProgress(360, 630);
      if (!win.land) {
        A.coin(c, 300, 800, 28);
        // монеты сундука добавляются к сумме, когда сундук уже открыт
        A.text(c, `+${win.coins - (win.chest && !win.chestShown ? chestPrize() : 0)}`, 346, 802, 48, '#e08c00', 'left');
      }
      if (win.reward) A.text(c, `Глава пройдена! Награда +200`, 360, 640, 32, '#c21a8c');
      else if (win.daily) A.text(c, win.land ? 'Уровень пройден!' : 'Уровень дня пройден!', 360, 640, 32, '#c21a8c');
      if (win.daily) {
        pulsing(360, 894, () => btn('next', 180, 850, 360, 92, 'В МЕНЮ', () => { modal = null; screen = 'menu'; }, 'green', 40, true));
        btn('again', 220, 966, 280, 70, 'ЕЩЁ РАЗ', () => between(restart), 'yellow', 30, true);
      } else {
        const last = levelIndex === LEVELS.length - 1;
        const locked = !last && !levelOpen(levelIndex + 1);
        pulsing(360, 894, () => btn('next', 180, 850, 360, 92, last || locked ? 'К УРОВНЯМ' : 'ДАЛЬШЕ', () => {
          if (last || locked) { modal = null; openMap(); if (locked) mapWorld = worldOf(levelIndex + 1); } else between(() => startLevel(levelIndex + 1));
        }, 'green', last || locked ? 34 : 42, true));
        btn('again', 220, 966, 280, 70, 'ЕЩЁ РАЗ', () => between(() => startLevel(levelIndex)), 'yellow', 30, true);
      }
    } else if (modal === 'lose') {
      const rec = mode === 'record';
      // помощь после промаха: подсказка и пропуск уровня
      const offers = [];
      if (adsOn() && (mode === 'levels' || mode === 'daily' || mode === 'land') && !hint && sim.level.hint) {
        offers.push({ id: 'lose-hint', icon: 'next', label: 'ПОДСКАЗКА', ad: true, color: 'yellow', go: () => watchAd(() => { hint = true; restart(); }, 'hint_lose') });
      }
      if (mode === 'levels' && levelIndex < LEVELS.length - 1) {
        // пропуск по очереди: то за монеты, то за рекламу
        if (adsOn() && (save.loseN || 0) % 2) offers.push({ id: 'lose-skip', icon: 'skip', label: 'ПРОПУСТИТЬ', ad: true, color: 'pink', go: () => watchAd(skipLevel, 'skip') });
        else offers.push({ id: 'lose-skip', icon: 'skip', label: 'ПРОПУСТИТЬ', price: SKIP_PRICE, color: 'pink', go: skipLevel });
      }
      // без помощи (режим «Рекорд») остаётся кнопка «Меню», иначе выйти было бы некуда
      // окно того же размера, что и у победы (580x840); без картинки. Содержимое крупное и стоит по центру тела (390..1110)
      // высота окна по содержимому: шапка, надпись, «Ещё раз» и 1–2 кнопки помощи, без пустых полей
      const BW = 500, BX = 360 - BW / 2, rows = Math.max(1, offers.length);
      const H = 120 + 44 + 52 + 34 + 120 + rows * 128 + 50, top = Math.round(640 - H / 2);
      const rowY = (i) => top + 398 + i * 128;
      panelFrame(70, top, 580, H);
      A.panel(c, 70, top, 580, H, 120);
      A.text(c, rec ? `Счёт: ${record.score}` : sim.reason === 'bomb' ? 'БУМ!' : sim.reason === 'saw' ? 'ВЖИК!' : sim.reason === 'spike' ? 'ПОП!' : 'МИМО!', 360, top + 62, 60);
      const msg = rec ? (record.best ? 'Новый рекорд!' : `Рекорд: ${save.record}`) : 'Почти получилось!';
      A.text(c, msg, 360, top + 190, 52, GRAY);
      btn('again', BX, top + 250, BW, 120, 'ЕЩЁ РАЗ', () => between(restart), 'green', 56, true);
      offers.forEach((o, i) => {
        const y = rowY(i), cy = y + 50;
        (o.ad ? pulsing : (x, yy, f) => f())(360, cy, () => btn(o.id, BX, y, BW, 100, '', o.ad ? o.go : pay(o.price, o.go, 800), o.color, 28, true, () => {
          // подпись и значок/цена — одной группой строго по центру кнопки
          A.text(c, '', 0, 0, 38);
          const tw = c.measureText(window.I18n.t(o.label)).width;
          A.text(c, '', 0, 0, 34);
          const pw = o.ad ? 0 : c.measureText(String(o.price)).width;
          const accW = o.ad ? 105 : pw + 12 + 52, total = tw + 26 + accW, x0 = 360 - total / 2;
          A.text(c, o.label, x0, cy, 38, '#fff', 'left');
          if (o.ad) {
            A.adIcon(c, x0 + tw + 26 + 46, cy + 2, 70);   // значок рекламы крупный, виден с первого взгляда
          } else {
            A.text(c, String(o.price), x0 + tw + 26, cy + 2, 34, '#fff', 'left');
            A.coin(c, x0 + tw + 26 + pw + 12 + 26, cy, 26);
          }
        }));
      });
      if (!offers.length) btn('menu', BX, rowY(0), BW, 100, 'МЕНЮ', () => between(() => { modal = null; screen = 'menu'; }), 'pink', 42, true);
    } else if (modal === 'gift') {
      const ready = save.giftDay !== today();
      const claimed = save.giftStreak % 7;
      const done = !ready && claimed === 0 ? 7 : claimed;
      panelFrame(50, 270, 620, 750);
      A.panel(c, 50, 270, 620, 750, 120);
      A.text(c, 'Подарок дня', 360, 332, 50);
      GIFTS.forEach((g, i) => {
        const x = i === 6 ? 90 : 90 + (i % 3) * 185;
        const y = 420 + Math.floor(i / 3) * 135;
        const w = i === 6 ? 540 : 170;
        const state = i < done ? 'gray' : i === done && ready ? 'yellow' : 'pink';
        A.button(c, { x, y, w, h: 112, color: state }, false);
        A.text(c, `День ${i + 1}`, x + w / 2, y + 32, 26);
        A.coin(c, x + w / 2 - 36, y + 78, 18);
        A.text(c, i < done ? '✓' : String(g), x + w / 2 + 20, y + 80, 34);
      });
      btn('claim', 160, 860, 400, 108, ready ? 'ЗАБРАТЬ' : 'ДО ЗАВТРА', () => {
        if (save.giftDay !== today()) {
          const amount = GIFTS[save.giftStreak % 7];
          save.giftDay = today();
          save.giftStreak++;
          track('gift', { [save.giftStreak]: 1 });
          addCoins(amount, 360, 700);
          confetti(360, 600);
          S.coin();
        }
        modal = null;
      }, ready ? 'green' : 'gray', 42, true);
    } else if (modal === 'tasks') {
      ensureTasks();
      panelFrame(50, 200, 620, 900);
      A.panel(c, 50, 200, 620, 900, 120);
      A.text(c, 'Задания дня', 360, 262, 50);
      // уровень дня
      const dDone = save.dailyDay === today();
      btn('daily', 90, 350, 540, 130, '', () => { modal = null; startDaily(); }, dDone ? 'gray' : 'yellow', 40, false, () => {
        A.icon(c, 'cal', 160, 412, 56);
        A.text(c, 'УРОВЕНЬ ДНЯ', 220, 392, 36, '#fff', 'left');
        if (dDone) for (let k = 0; k < 3; k++) A.star(c, 240 + k * 44, 446, 17, save.dailyStars > k);
        else A.text(c, 'новый каждый день', 220, 442, 26, '#fff', 'left');
      });
      save.tasks.forEach((t, i) => {
        const y = 520 + i * 150, def = taskDef(t), done = t.have >= t.goal;
        // карточка задания: насыщенная лавандовая плашка с тенью снизу и обводкой — хорошо видна на белом окне
        A.rr(c, 90, y + 6, 540, 128, 26);
        c.fillStyle = '#b3a3dc';
        c.fill();
        A.rr(c, 90, y, 540, 128, 26);
        c.fillStyle = done && !t.claimed ? '#e3f5c8' : '#ddd3f5';
        c.fill();
        c.lineWidth = 4; c.strokeStyle = done && !t.claimed ? '#8cc63f' : '#a491d6'; c.stroke();
        // длинная подпись не должна заезжать под кнопку награды: уменьшаем шрифт до ширины 315
        const label = def.text(t.goal);
        c.font = `700 28px "Century Gothic", Rubik, "Segoe UI", sans-serif`;
        const lw = c.measureText(window.I18n.t(label)).width;
        A.text(c, label, 120, y + 36, lw > 315 ? Math.floor(28 * 315 / lw) : 28, '#262335', 'left');
        // шкала: тёмная утопленная дорожка с обводкой, чтобы не сливалась с карточкой
        A.rr(c, 120, y + 72, 300, 24, 12);
        c.fillStyle = '#b5a7d6';
        c.fill();
        c.lineWidth = 3; c.strokeStyle = '#7d6aa8'; c.stroke();
        c.save();
        A.rr(c, 120, y + 72, 300, 24, 12); c.clip();
        c.fillStyle = 'rgba(60,30,100,.25)';
        c.fillRect(120, y + 72, 300, 6);
        c.restore();
        if (t.have) {
          const fw = Math.max(24, 300 * t.have / t.goal);
          A.rr(c, 120, y + 72, fw, 24, 12);
          c.fillStyle = done ? '#63a30c' : '#ff9a3c';
          c.fill();
          c.save();
          A.rr(c, 120, y + 72, fw, 24, 12); c.clip();
          c.fillStyle = 'rgba(255,255,255,.35)';
          c.fillRect(120, y + 75, fw, 5);
          c.restore();
          A.rr(c, 120, y + 72, fw, 24, 12);
          c.lineWidth = 3; c.strokeStyle = done ? '#3f6e06' : '#c9631a'; c.stroke();
        }
        A.text(c, `${t.have}/${t.goal}`, 270, y + 85, 20, '#2f1f4d');
        if (t.claimed) { A.text(c, '✓', 540, y + 64, 56, '#63a30c'); return; }
        btn('task' + i, 445, y + 28, 165, 72, '', () => {
          if (!done) return;
          t.claimed = true;
          addCoins(def.reward, 520, y + 64);
          confetti(520, y + 64);
          S.win();
          persist();
        }, done ? 'green' : 'gray', 28, true, () => {
          A.text(c, String(def.reward), 515, y + 64, 32);
          A.coin(c, 572, y + 62, 18);
        });
      });
      // бонус за все три
      const all = save.tasks.every((t) => t.claimed);
      btn('tbonus', 160, 980, 400, 90, '', () => {
        if (!all || save.tasksBonus) return;
        save.tasksBonus = true;
        addCoins(100, 360, 1020);
        confetti(360, 1000);
        S.win();
        persist();
      }, all && !save.tasksBonus ? 'yellow' : 'gray', 30, true, () => {
        A.text(c, save.tasksBonus ? 'БОНУС ПОЛУЧЕН' : 'ВСЕ ТРИ: +100', 340, 1025, 30);
        if (!save.tasksBonus) A.coin(c, 520, 1023, 18);
      });
      // красный крестик ровно на правом верхнем углу окна
      btn('tclose', 634, 166, 60, 60, '@close', () => { modal = null; }, 'close', 32, true);
    } else if (modal === 'world') {
      const W = WORLDS[worldModal];
      panelFrame(70, 330, 580, 620);
      A.panel(c, 70, 330, 580, 620, 120);
      A.text(c, 'НОВАЯ МЕХАНИКА', 360, 392, 44);
      A.text(c, W.name, 360, 520, 60, '#262335');
      // описание переносится по словам в ширину карточки (520) и тёмного цвета, чтобы читалось
      A.text(c, ' ', 0, 0, 28, 'rgba(0,0,0,0)');
      const intro = window.I18n.t(W.intro || '').split(' ');
      const lines = [''];
      for (const w of intro) {
        const cur = lines[lines.length - 1], test = cur ? cur + ' ' + w : w;
        if (cur && c.measureText(test).width > 500) lines.push(w); else lines[lines.length - 1] = test;
      }
      lines.forEach((ln, k) => A.text(c, ln, 360, (lines.length > 1 ? 572 : 590) + k * 34, 28, '#4a4458'));
      // превью механики
      chapterPicture(worldModal, 360, 715, 1);
      btn('wgo', 160, 830, 400, 100, 'ВПЕРЁД!', () => { modal = null; worldModal = null; }, 'green', 44, true);
    }
    c.restore();
  }

  // Картинка механики: центр (360, 715) в координатах заставки «Новая механика».
  function mechPreview(m) {
    if (m === 'pad') A.trampoline(c, [230, 740, 490, 740], 0.5 * Math.abs(Math.sin(time * 3)) * 14);
    if (m === 'wind') A.wind(c, [200, 640, 520, 790, 1800, 0], time);
    if (m === 'portal') { A.portal(c, 270, 715, 46, time, false); A.portal(c, 450, 715, 46, time, true); }
    if (m === 'spike') { A.spikes(c, [220, 740, 500, 740]); }
    if (m === 'saw') A.saw(c, [360, 715, 120, 0, 2], P.sawPos([360, 715, 120, 0, 2], time), 40, time);
    if (m === 'water') A.water(c, [220, 650, 500, 790], time);
    if (m === 'magnet') A.magnet(c, 360, 720, 110, time);
    if (m === 'fade') { c.globalAlpha = 0.4 + 0.6 * Math.abs(Math.cos(time * 3)); A.stroke(c, [[220, 760, 500, 690]], brush()); c.globalAlpha = 1; }
    if (m === 'bomb') A.bomb(c, 360, 715, 58, time);
    if (m === 'ball') {   // первая глава: мяч скачет по линии
      A.stroke(c, [[220, 770, 500, 740]], brush());
      A.ball(c, 360, 690 - Math.abs(Math.sin(time * 3)) * 50, 46, skin());
    }
  }
  // Своя картинка у каждой главы: механика главы; у глав «вперемешку» — пара механик, у каждой своя.
  const MIX_PICS = [['portal', 'saw'], ['magnet', 'water'], ['wind', 'bomb'], ['spike', 'fade']];
  function chapterPicture(k, cx, cy, sc) {
    const W = WORLDS[k] || {};
    const pics = k === 0 ? ['ball'] : W.mech && W.mech !== 'mix' ? [W.mech] : MIX_PICS[(k - WORLDS.findIndex((w) => w.mech === 'mix')) % MIX_PICS.length];
    pics.forEach((m, i) => {
      const dx = pics.length > 1 ? (i ? 1 : -1) * 120 * sc : 0, s2 = pics.length > 1 ? sc * 0.55 : sc;
      c.save();
      c.translate(cx + dx, cy);
      c.scale(s2, s2);
      c.translate(-360, -715);
      mechPreview(m);
      c.restore();
    });
  }

  const view = () => ({
    x0: -ox / scale, y0: -oy / scale,
    x1: (canvas.clientWidth - ox) / scale, y1: (canvas.clientHeight - oy) / scale,
    W: P.W, H: P.H, full: landNow || !!window.FULL_BG,
  });

  // Поля по бокам на широком экране: просто ровный тёмный фон, без узоров.
  function drawSides() {
    const v = view();
    if (landNow || window.FULL_BG || (v.x0 > -1 && v.x1 < P.W + 1)) return;
    c.fillStyle = '#1d0636';
    c.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
  }

  // ---------- цикл ----------
  let last = performance.now(), acc = 0;
  function frame(now) {
    // первый кадр может прийти «раньше» запуска: отрицательное время ломало меню
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
    menuDt = dt;
    last = now;
    time += dt;
    modalT += dt;
    // музыка меню / фоновая в игре; карта, магазин и окна не прерывают трек, между уровнями он не останавливается
    if (!S.override && (screen === 'play' || screen === 'menu')) S.setScene(screen);
    if (modal === 'ad') {
      adT += dt;
      if (adT >= 3) { const d = adDone; adDone = null; modal = null; if (d) d(); }
    }
    // упругое дрожание после удара
    hitTime += dt;
    board.t += dt;
    hudPop = hudPop.map((v) => Math.max(0, v - dt * 1.6));
    if (win) win.pop = Math.max(0, win.pop - dt * 2.5);
    for (const s of shards) {
      s.age += dt;
      s.vy += 1600 * dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.rot += s.vr * dt;
      if (s.x < 30 || s.x > P.W - 30) { s.vx *= -0.6; s.x = Math.max(30, Math.min(P.W - 30, s.x)); }
    }
    shards = shards.filter((s) => s.age < s.life && s.y < 1500);
    rays = rays.filter((p) => (p.age += dt) < p.life);
    ripples = ripples.filter((p) => (p.age += dt) < 2.5);
    for (const f of flyStars) {
      f.t += dt / 0.85;
      // на месте звезда раскручивается, в полёте крутится быстро
      f.rot += dt * (f.t < 0.22 ? 20 : 12);
      const p = flyPos(f);
      if (f.prev) f.ang = Math.atan2(p.y - f.prev[1], p.x - f.prev[0]);
      f.prev = [p.x, p.y];
      f.trail = (f.trail || []).concat([[p.x, p.y]]).slice(-14);
      // искры сыплются с хвоста
      if (f.t > 0.22 && Math.random() < 0.8) {
        particles.push({ x: p.x + (Math.random() - 0.5) * 20, y: p.y + (Math.random() - 0.5) * 20, vx: (Math.random() - 0.5) * 120, vy: 40 + Math.random() * 80,
          g: 300, life: 0.45, age: 0, r: 4 + Math.random() * 6, color: Math.random() < 0.5 ? '#fff6c0' : '#ffd21f', kind: 'star', rot: Math.random() * TAU });
      }
      if (f.t >= 1 && !f.done) {
        f.done = true;
        const n = f.ui ? Math.min(3, win ? win.landed + 1 : 1) : f.k + 1;
        if (f.ui) {
          if (win) { win.landed++; win.pop = 1; }
        } else { hudLit = Math.max(hudLit, f.k + 1); hudPop[f.k] = 1; }
        S.starLand(n);
        const fs = f.s || 1;
        burst(f.tx, f.ty, 24, ['#ffe45c', '#fff', '#ffb400'], 380 * fs, 'star', 0);
        ring(f.tx, f.ty, '#ffe45c', 80 * fs, 0.45);
        ring(f.tx, f.ty, '#fff', 46 * fs, 0.28);
        rays.push({ x: f.tx, y: f.ty, age: 0, life: 0.55 });
        shake = Math.max(shake, 0.12);
        if (!f.ui) popup('+1', f.tx + 34, f.ty - 24, '#ffe45c', 36, 0.7);
      }
    }
    flyStars = flyStars.filter((f) => !f.done);
    // резиновое желе: сжатие, отскок с перелётом и затухающее дрожание
    squash = hitAmp * Math.exp(-hitTime * 7) * Math.cos(hitTime * 22);
    swing = Math.max(0, swing - dt * 1.4);
    shake = Math.max(0, shake - dt * 2.2);

    const paused = modal === 'pause' || modal === 'settings' || modal === 'hintAsk' || devLayout;
    if (screen === 'play' && !paused) {
      // движущееся кольцо ездит и до старта мяча
      if (!sim.started) sim.phase += dt;
      // точки шлейфа: пока мяч летит — добавляем, потом хвост догорает
      if (sim.started && !sim.result) trail.push([sim.ball.x, sim.ball.y]);
      else trail.shift();
      if (trail.length > 14) trail.shift();
      if (sim.started && !sim.result) {
        // замедление перед кольцом
        const h = P.hoopPos(sim), b = sim.ball;
        const close = b.vy > 0 && b.y < h.y && h.y - b.y < 130 && Math.abs(b.x - h.x) < 80;
        slow = close ? 1 : Math.max(0, slow - dt * 4);
        acc += dt * (1 - slow * 0.55);
        while (acc >= P.DT) {
          sim.reach = mode === 'test' ? 0 : 6 * save.up.magnet;   // улучшение «Звёздный магнит»
          P.step(sim);
          acc -= P.DT;
        }
        P.watch(sim);
        handleEvents();
        rideDust();
        sprinkleOff(b.x, b.y, P.BALL_R, b.w || 0, b.vx, b.vy, dt);
        spinAcc = spinAcc * Math.exp(-dt * 0.9) + Math.abs(b.w || 0) * dt;
        dizzy = dizzy ? spinAcc > 7 : spinAcc > 11;
        if (sim.result) endStroke();
      } else { acc = 0; if (!sim.started) { spinAcc = 0; dizzy = false; } }
      if (sim.result && !modal) {
        endT += dt;
        // мяч разорвало (бомба, пила, шипы) — окно поражения почти сразу, без долгого ожидания
        const broke = sim.reason === 'bomb' || sim.reason === 'saw' || sim.reason === 'spike';
        if (endT > (sim.result === 'win' ? (mode === 'record' ? 0.7 : 1.3) : broke ? 0.35 : sim.reason === 'stuck' ? 0.25 : 0.8)) endRound();
      }
    }

    if (screen === 'play' && !paused && dt > 0) {
      const hx = P.hoopPos(sim).x;
      const hv = net.hoopX == null ? 0 : (hx - net.hoopX) / dt;
      net.hoopX = hx;
      const target = Math.max(-34, Math.min(34, -hv * 0.24));
      // мелкие шаги, чтобы пружина не разносилась на медленных кадрах
      const step = Math.min(dt, 0.05) / 3;
      for (let i = 0; i < 3; i++) {
        net.v += ((target - net.x) * 90 - net.v * 4.5) * step;
        net.x += net.v * step;
      }
    }

    // надписи броска из меню не переезжают на другие экраны
    if (screen !== 'menu') popups = popups.filter((p) => !p.menu);
    // горизонтальный мир: у уровня-эксперимента и у главного меню, если окно шире, чем выше
    const winLand = landMode();
    // окно повернули до начала броска — переключаемся на версию уровня под новую ориентацию
    if (screen === 'play' && sim && !sim.started && !modal && !strokes.length && (mode === 'levels' || mode === 'daily')) {
      const want = landOf(mode === 'levels' ? LEVELS[levelIndex] : dailyLevel());
      if (want !== sim.level && !!want.land !== !!sim.level.land) restart();
    }
    setWorld(screen === 'play' ? !!(sim && sim.level && sim.level.land) : (screen === 'menu' || screen === 'map' || screen === 'shop') && winLand);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = '#2d053f';
    c.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    c.translate(ox + Math.sin(time * 70) * shake * 14 * scale, oy + Math.cos(time * 83) * shake * 14 * scale);
    c.scale(scale, scale);
    drawSides();
    c.save();
    c.beginPath();
    // в горизонтальном мире рисуем по всему окну: интерфейс прижат к краям экрана и не должен обрезаться
    if (landNow || window.FULL_BG) c.rect(-ox / scale - 20, -oy / scale - 20, canvas.clientWidth / scale + 40, canvas.clientHeight / scale + 40);
    else c.rect(0, -oy / scale - 20, P.W, canvas.clientHeight / scale + 40);
    c.clip();

    buttons = [];
    uiItems = [];
    if (screen === 'editor') window.Editor.draw(c, time);
    else if (screen === 'menu') drawMenu();
    else if (screen === 'map') drawMap();
    else if (screen === 'shop') drawShop();
    else drawPlay();
    if (modal) {
      // в горизонтальном мире окна уменьшаются и садятся по центру; пауза только сдвигается
      if (landNow) windowed({ cx: 360, cy: 640, dx: P.W / 2 - 360, dy: P.H / 2 - 640, s: 0.62 }, drawModal);
      else drawModal();
    }
    if (devLayout) drawLayoutFrames();

    particles = particles.filter((p) => (p.age += dt) < p.life);
    for (const p of particles) {
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += dt * 8;
      c.globalAlpha = 1 - p.age / p.life;
      c.fillStyle = p.color;
      if (p.kind === 'ring') {
        const k = p.age / p.life;
        c.globalAlpha = (1 - k) * 0.9;
        c.beginPath();
        c.arc(p.x, p.y, 10 + p.r * (1 - Math.pow(1 - k, 3)), 0, TAU);
        c.lineWidth = 10 * (1 - k) + 2;
        c.strokeStyle = p.color;
        c.stroke();
      } else if (p.kind === 'dust') {
        const k = 1 - p.age / p.life;
        c.beginPath();
        c.moveTo(p.x, p.y);
        c.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045);
        c.lineCap = 'round';
        c.lineWidth = p.r * 1.3 * (0.4 + k * 0.6);
        c.strokeStyle = p.color;
        c.stroke();
      } else if (p.kind === 'star') A.star(c, p.x, p.y, p.r, true, p.rot);
      else if (p.kind === 'sprinkle') {
        const dx = Math.cos(p.rot) * p.r, dy = Math.sin(p.rot) * p.r;
        c.beginPath();
        c.moveTo(p.x - dx, p.y - dy);
        c.lineTo(p.x + dx, p.y + dy);
        c.lineCap = 'round';
        c.lineWidth = p.r * 0.75;
        c.strokeStyle = p.color;
        c.stroke();
      }
      else if (p.kind === 'paper') {
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.fillRect(-p.r, -p.r / 2, p.r * 2, p.r * Math.abs(Math.cos(p.rot)) + 2);
        c.restore();
      } else {
        c.beginPath();
        c.arc(p.x, p.y, p.r, 0, TAU);
        c.fill();
      }
    }
    c.globalAlpha = 1;

    for (const f of flyStars) {
      const { x, y, r } = flyPos(f);
      // светящийся хвост: лента по последним точкам пути, ярче у звезды
      const tr = f.trail || [];
      if (tr.length > 2) {
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.lineCap = c.lineJoin = 'round';
        for (let i = 1; i < tr.length; i++) {
          const k = i / tr.length;
          c.globalAlpha = k * 0.55;
          c.strokeStyle = i > tr.length * 0.6 ? '#fff6c0' : '#ffb400';
          c.lineWidth = r * 1.1 * k;
          c.beginPath();
          c.moveTo(tr[i - 1][0], tr[i - 1][1]);
          c.lineTo(tr[i][0], tr[i][1]);
          c.stroke();
        }
        c.restore();
      }
      // ореол
      const g = c.createRadialGradient(x, y, r * 0.3, x, y, r * 2.4);
      g.addColorStop(0, 'rgba(255,240,150,.75)');
      g.addColorStop(1, 'rgba(255,180,0,0)');
      c.globalAlpha = 1;
      A.disc(c, x, y, r * 2.4, g);
      // во время взлёта звезда сплющивается по направлению полёта
      c.save();
      c.translate(x, y);
      const st = f.t > 0.22 ? Math.min(0.35, (f.t - 0.22) * 0.6) : 0;
      c.rotate(f.ang || 0);
      c.scale(1 + st, 1 - st * 0.6);
      c.rotate(-(f.ang || 0));
      A.star(c, 0, 0, r, true, f.rot);
      c.restore();
    }
    // лучи в ячейке счётчика после прилёта
    for (const p of rays) {
      const k = p.age / p.life;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.age * 3);
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = (1 - k) * 0.8;
      c.fillStyle = '#ffe45c';
      const len = 40 + 70 * Math.sin(Math.min(1, k * 2.5) * Math.PI / 2);
      for (let i = 0; i < 10; i++) {
        c.rotate(TAU / 10);
        c.beginPath();
        c.moveTo(0, -5);
        c.lineTo(len * (i % 2 ? 0.6 : 1), 0);
        c.lineTo(0, 5);
        c.fill();
      }
      c.restore();
    }
    c.globalAlpha = 1;
    popups = popups.filter((p) => (p.age += dt) < p.life);
    for (const p of popups) {
      // выскакивает с перелётом, чуть всплывает и гаснет только в последние 0.3 с
      const k = Math.min(1, p.age / 0.22), back = 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2);
      c.globalAlpha = Math.min(1, (p.life - p.age) / 0.3);
      A.popText(c, p.str, p.x, p.y - Math.min(p.age, 0.8) * 40, p.size * Math.max(0.3, back), p.color);
    }
    c.globalAlpha = 1;

    // монетки: сначала разлетаются веером из точки награды, потом по дуге с разгоном в счётчик
    coinPop = Math.max(0, coinPop - dt * 2.2);
    const tx = coinIcon.x, ty = coinIcon.y;
    for (const f of flyCoins) {
      f.t += dt * 1.5;
      if (f.t < 0) {
        // фаза разлёта: -0.18..0 — монетка выпрыгивает из точки награды
        const k = Math.max(0, 1 + f.t / 0.18), e = 1 - (1 - k) ** 3;
        if (k > 0) A.coin(c, f.x0 + (f.x - f.x0) * e, f.y0 + (f.y - f.y0) * e - Math.sin(k * Math.PI) * 30, 18 + 6 * e);
        continue;
      }
      const k = Math.min(1, f.t), e = k * k * (1.6 - 0.6 * k);
      const px = f.x + (tx - f.x) * e + Math.sin(k * Math.PI) * 70 * f.side;
      const py = f.y + (ty - f.y) * e - Math.sin(k * Math.PI) * 60;
      // хвост из бликов
      c.globalAlpha = 0.35;
      A.coin(c, px - (tx - f.x) * 0.04, py - (ty - f.y) * 0.04, 20 - k * 4);
      c.globalAlpha = 1;
      c.save();
      c.translate(px, py);
      c.scale(Math.abs(Math.cos(k * 9)) * 0.6 + 0.4, 1); // монетка вращается ребром
      A.coin(c, 0, 0, 24 - k * 4);
      c.restore();
      if (f.t >= 1 && !f.done) {
        f.done = true;
        shownCoins = Math.min(save.coins, shownCoins + f.value);
        coinPop = 1;
        coinChain++;
        S.coin(coinChain);
        burst(tx, ty, 5, ['#ffd21f', '#fff'], 200, 'star', 0);
        if (coinChain % 3 === 1) ring(tx, ty, '#ffd21f', 50, 0.3);
      }
    }
    flyCoins = flyCoins.filter((f) => !f.done);
    // без монеток в полёте число догоняет счёт плавно (покупки — откатом вниз)
    if (!flyCoins.length) {
      coinChain = 0;
      const d = save.coins - shownCoins;
      shownCoins = Math.abs(d) < 0.5 ? save.coins : shownCoins + d * Math.min(1, dt * 9);
    } else if (shownCoins > save.coins) shownCoins = save.coins;
    // телефон лежит набок, а уровень вертикальный: колонка выходит крошечной — подсказываем повернуть телефон
    if (!landNow && screen === 'play' && canvas.clientWidth > canvas.clientHeight * 1.15 && canvas.clientHeight < 520) {
      c.save();
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const txt = window.I18n.lang === 'en' ? 'ROTATE YOUR PHONE' : 'ПОВЕРНИТЕ ТЕЛЕФОН';
      c.font = '700 13px sans-serif';
      const tw = c.measureText(txt).width + 24, bx = canvas.clientWidth / 2 - tw / 2, by = canvas.clientHeight - 34;
      A.rr(c, bx, by, tw, 24, 12);
      c.fillStyle = 'rgba(25,2,42,.75)';
      c.fill();
      c.fillStyle = '#fff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(txt, canvas.clientWidth / 2, by + 12);
      c.restore();
    }
    // кнопка под курсором (на сенсоре и при рисовании наведения нет)
    const under = cursor.on && !cursor.touch && !devLayout && !drawing && screen !== 'editor'
      ? pickButton(cursor.x, cursor.y) : null;
    hoverId = under ? under.id : null;
    if (screen !== 'editor') drawCursor();
    else canvas.style.cursor = 'crosshair';
    c.restore();
    requestAnimationFrame(frame);
  }
  // первый кадр — когда загрузится шрифт (но не дольше 2 с): логотип рисуется один раз и запоминается
  const fonts = document.fonts ? Promise.all([700, 900].map((w) => document.fonts.load(w + ' 40px Rubik', 'AЖ'))) : Promise.resolve();
  Promise.race([fonts, new Promise((r) => setTimeout(r, 2000))]).catch(() => {}).then(() => requestAnimationFrame(frame));

  // Для отладки и проверки из консоли.
  window.DD = {
    save,
    // отладка: бросить мяч прямо в кольцо со смещением dx от центра
    dropIntoHoop: (dx = 0) => {
      const h = P.hoopPos(sim);
      sim.started = true;
      sim.ball.x = h.x + dx; sim.ball.y = h.y - 120; sim.ball.vx = 0; sim.ball.vy = 300;
    },
    state: () => ({ screen, modal, mode, level: levelIndex, result: sim && sim.result, started: sim && sim.started, stars: sim && sim.stars.filter(Boolean).length, reason: sim && sim.reason }),
    // отладка: открыть уровень кампании / уровень дня, сыграть подсказку
    go: (i) => { modal = null; startLevel(i); modal = null; },
    daily: () => startDaily(),
    playHint: () => { const h = hintLine(); sim.lines.push(h); strokes.push({ segs: [h] }); sim.started = true; },
    menu: () => { modal = null; screen = 'menu'; },
    // отладка: бросить мяч в точку (x, y) сверху
    dropAt: (x, y) => { sim.started = true; Object.assign(sim.ball, { x, y: y - 140, vx: 0, vy: 200 }); },
    worldStart,
    // проверка раскладки: прямоугольники всех кнопок текущего кадра в пикселях экрана
    report: () => buttons.map((b) => ({ id: b.id, x: ox + b.x * scale, y: oy + b.y * scale, w: b.w * scale, h: b.h * scale })),
    scalePx: () => scale,
    fakeLose: () => { sim.result = 'lose'; sim.reason = 'out'; sim.started = true; modal = 'lose'; modalT = 1; },
    fakeWin: () => { sim.result = 'win'; sim.started = true; win = { stars: 3, coins: 10, chest: false, shown: 3, gain: 0, base: 0, sent: [true, true, true], landed: 0, pop: 0, tx: 560, ty: 76 }; modal = 'win'; modalT = 1; },
    openModal: (name) => { modal = name; modalT = 1; },
    openScreen: (name) => { modal = null; if (name === 'map') openMap(); else screen = name; },
    hoverState: () => ({ hoverId, hover }),   // отладка: какая кнопка под курсором
    popup,   // отладка: DD.popup('БОИНГ!', 360, 640, '#ffe45c', 56)
    // для панели дев-режима (js/dev.js)
    dev: {
      enabled: devOn,
      info: () => ({ orient: forcedOrient || 'auto', hasLand: !!window.LAND_LEVEL, layout: devLayout, selected: devSel, dirty: devDirty, level: mode === 'levels' && screen === 'play' ? levelIndex : save.level, levels: LEVELS.length, unlock: !!save.devUnlock }),
      onChange: (fn) => { devNotify = fn; },
      toggleLayout: () => {
        devLayout = !devLayout;
        devSel = devDrag = null;
        if (devLayout && screen !== 'menu' && screen !== 'play') screen = 'menu';
        modal = null;
      },
      center: () => {
        const f = devSel && xforms[devSel];
        if (!f) return;
        (layout[devSel] || (layout[devSel] = { dx: 0, dy: 0, s: 1 })).dx = Math.round(P.W / 2 - f.cx);
        devDirty = true;
      },
      orient: (kind) => {
        // kind: 'auto' | 'portrait' | 'land'; меню, карта и магазин перестраиваются сразу
        devLayout = false; devSel = null; modal = null; worldModal = null;
        forcedOrient = kind === 'auto' ? null : kind;
        try { if (forcedOrient) localStorage.setItem('dd-orient', forcedOrient); else localStorage.removeItem('dd-orient'); } catch (e) { /* без хранилища */ }
        screen = 'menu';
      },
      stopLayout: () => { devLayout = false; devSel = devDrag = null; },
      // листать уровни стрелками: d = -1 / +1, по кругу; открывает уровень сразу, без окон
      flip: (d) => {
        const n = LEVELS.length, i = mode === 'levels' && screen === 'play' ? (levelIndex + d + n) % n : save.level;
        modal = null; worldModal = null; devSel = null;
        startLevel(i);
        modal = null; worldModal = null;
        popup(`Уровень ${i + 1} / ${n}`, P.W / 2, P.H * 0.42, '#9df25a', 44, 0.9);
      },
      screen: (name) => { modal = null; devSel = null; if (name === 'menu') screen = 'menu'; else { startLevel(save.level); modal = null; worldModal = null; } },
      resize: (ds) => { if (devSel) devMove(devSel, 0, 0, ds); },
      reset: (all) => {
        if (all) for (const k of Object.keys(layout)) delete layout[k];
        else if (devSel) delete layout[devSel];
        devDirty = true;
      },
      save: async () => {
        try {
          const r = await fetch('/api/layout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(layout) });
          if (!r.ok) throw new Error(r.status);
          devDirty = false;
          return 'Сохранено в js/layout.js';
        } catch (e) { return 'Не сохранилось: нужен сервер node tools/serve.js (после обновления перезапустите его).'; }
      },
      editor: () => { devLayout = false; devSel = null; openEditor(); },
      level: (i) => { if (i >= 0 && i < LEVELS.length) { modal = null; startLevel(Math.floor(i)); } },
      coins: (n) => { save.coins += n; persist(); },
      // показать окно победы с открытым сундуком (как на каждом 5-м пройденном уровне), монеты начисляются
      chest: () => {
        if (!sim || screen !== 'play') { startLevel(save.level); worldModal = null; }
        endStroke();
        sim.result = 'win'; sim.started = true;
        win = { stars: 3, coins: 110, chest: true, chestShown: true, shown: 3, gain: 0, base: totalStars(), sent: [true, true, true], landed: 0, pop: 0, tx: 560, ty: 76 };
        save.coins += win.coins - chestPrize(); persist();   // без летящих монет: до открытия сундука их не видно
        modal = 'chest'; modalT = 0; chestFx = { ready: false };
      },
      // надеть мяч или кисть без покупки: kind = 'skin' | 'brush'
      equip: (kind, id) => {
        save[kind] = id;
        if (!save.owned.includes(id)) save.owned.push(id);
        persist();
        // новый мяч — новый характер: незапущенный раунд пересобирается под него (подсказка тоже)
        if (kind === 'skin' && sim && !sim.started && mode !== 'test') restart();
      },
      equipped: () => ({ skin: save.skin, brush: save.brush }),
      unlock: () => { save.devUnlock = !save.devUnlock; persist(); },
    },
  };
})();
