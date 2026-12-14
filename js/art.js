// Графика рисуется кодом. Стиль: плоский, фиолетовый фон со свечением, мягкие тени.
(function () {
  const INK = '#3a0d4a';
  const TAU = Math.PI * 2;
  const SHADOW = 'rgba(35,0,50,.34)';
  const UI = (s) => `700 ${s}px "Century Gothic", Rubik, "Segoe UI", sans-serif`;
  const LOGO = (s) => `900 ${s}px Rubik, "Arial Black", sans-serif`;

  const SKINS = [
    { id: 'classic', name: 'Классика', price: 0, a: '#ffab00', b: '#ff4a0c', seam: '#6e1438', shine: '#ffe81f' },
    { id: 'volley', name: 'Волейбол', price: 150, volley: true, a: '#ffffff', b: '#d9dcef', seam: '#1d2a6b', shine: '#ffffff', rim: 'rgba(170,190,255,.55)',
      panels: ['#2f6fe0', '#ffd21f', '#f4f5fb'] },
    { id: 'melon', name: 'Арбуз', price: 250, melon: true, a: '#5fc93a', b: '#2f7d1c', seam: '#123d0c', shine: '#eaffd6', rim: 'rgba(200,255,170,.55)' },
    { id: 'earth', name: 'Земля', price: 350, earth: true, a: '#2f8fe8', b: '#1450a8', seam: '#0b2a5c', shine: '#e6f6ff', rim: 'rgba(150,220,255,.7)' },
    { id: 'capsule', name: 'Капсула', price: 450, capsule: true, a: '#ffd000', b: '#1560ff', seam: '#14102e', shine: '#fffbe0', top: '#ffd000', bottom: '#1560ff' },
    { id: 'bowling', name: 'Боулинг', price: 600, bowling: true, a: '#2b3aa8', b: '#141a5c', seam: '#0b0d2e', shine: '#cfe0ff', rim: 'rgba(140,170,255,.55)',
      swirl: ['#5b6cff', '#9b3cf0', '#1d2470'] },
    { id: 'shield', name: 'Звёздный щит', price: 800, shield: true, metal: true, a: '#e9b93a', b: '#9a6a12', seam: '#2b1a05', shine: '#fff6d8', rim: 'rgba(255,235,170,.6)',
      rings: ['#e8343c', '#f2c230', '#e8343c'], core: '#8a1220' },
    { id: 'disco', name: 'Диско', price: 1000, disco: true, metal: true, a: '#cfd3e6', b: '#7a7f9c', seam: '#23253a', shine: '#ffffff', rim: 'rgba(255,190,255,.6)' },
    { id: 'cat', name: 'Котик', ad: true, cat: true, a: '#ffb347', b: '#f07a1a', seam: '#8a3b0c', shine: '#fff1c9' },
    { id: 'dog', name: 'Пёсик', ad: true, dog: true, a: '#e9c28f', b: '#c98f55', seam: '#6b3f1d', shine: '#fff3d6' },
    { id: 'donut', name: 'Пончик', ad: true, donut: true, a: '#f2b866', b: '#c97a2e', seam: '#2e0f05', shine: '#fff0f6',
      glaze: '#ffb0d4', glazeDark: '#ff6fae', sprinkles: ['#ffffff', '#ffd21f', '#4fd6ff', '#55e06a', '#ff5a4e', '#b07cff'] },
    { id: 'pumpkin', name: 'Тыква', ad: true, pumpkin: true, a: '#ff8a1c', b: '#d9520a', seam: '#5a1d05', shine: '#ffe0a8' },
  ];
  const BRUSHES = [
    // fx — особый вид линии (см. stroke), rank — ранг карточки в магазине: rare / epic
    { id: 'white', name: 'Белая', price: 0, color: '#f6f4ec' },
    { id: 'lime', name: 'Яд', price: 25, color: '#4df06a' },
    { id: 'pink', name: 'Оранжевая', price: 25, color: '#ff9a3c' },
    { id: 'fire', name: 'Небо', price: 60, color: '#4fd6ff' },
    { id: 'ice', name: 'Лёд', price: 120, color: '#a8e4ff', fx: 'ice', rank: 'rare', sparks: ['#ffffff', '#c4ecff', '#7fd0ff'] },
    { id: 'confetti', name: 'Конфетти', price: 140, color: '#ff5fa2', fx: 'confetti', rank: 'rare', sparks: ['#ff5fa2', '#ffd21f', '#4fd6ff', '#7cf05a', '#b45cff'] },
    { id: 'galaxy', name: 'Галактика', world: 5, color: '#7a5cff', fx: 'galaxy', rank: 'epic', sparks: ['#ffffff', '#b9a4ff', '#7fe8ff', '#ff9ae6'] },
    { id: 'gold', name: 'Золото', world: 10, color: '#ffd21f', rank: 'epic' },
    { id: 'neon', name: 'Неон', ad: true, color: '#ff4fd8', fx: 'neon', rank: 'rare', sparks: ['#ff4fd8', '#b45cff', '#fff'] },
    { id: 'blaze', name: 'Пламя', ad: true, color: '#ff7a1a', fx: 'fire', rank: 'rare', sparks: ['#ffd21f', '#ff7a1a', '#ff3b1f'] },
    { id: 'rainbow', name: 'Радуга', ad: true, color: 'rainbow', rank: 'rare' },
    { id: 'chalk', name: 'Мел', ad: true, color: '#f4f1ea', fx: 'chalk', sparks: ['#f4f1ea', '#d9d4c8'] },
  ];
  // цвет искры из-под пера; t — время или случайное число
  function brushSpark(brush, t = Math.random()) {
    if (brush.color === 'rainbow') return `hsl(${Math.round(t * 360) % 360} 95% 64%)`;
    if (brush.sparks) return brush.sparks[Math.floor(Math.random() * brush.sparks.length)];
    return brush.color;
  }

  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function grad(c, y1, y2, a, b) {
    const g = c.createLinearGradient(0, y1, 0, y2);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  }

  function disc(c, x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  }

  function fillStroke(c, fill, lw = 4) {
    c.fillStyle = fill;
    c.fill();
    c.lineWidth = lw;
    c.strokeStyle = INK;
    c.lineJoin = 'round';
    c.stroke();
  }

  // Плоский текст с лёгкой тенью.
  function text(c, str, x, y, size, color = '#fff', align = 'center') {
    str = window.I18n.t(str);
    c.font = UI(size);
    c.textAlign = align;
    c.textBaseline = 'middle';
    if (color === '#fff') {
      c.fillStyle = SHADOW;
      c.fillText(str, x, y + Math.max(2, size * 0.07));
    }
    c.fillStyle = color;
    c.fillText(str, x, y);
  }

  // Всплывающая надпись в стиле логотипа: градиент букв, объёмная боковая грань и тень.
  // Цвет задаёт тон: из него считаются верх, низ и грань.
  function tint(hex, k) {
    // k > 0 — светлее, k < 0 — темнее
    const n = parseInt(hex.slice(1), 16), ch = (v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k));
    return 'rgb(' + ch(n >> 16) + ',' + ch((n >> 8) & 255) + ',' + ch(n & 255) + ')';
  }
  function popText(c, str, x, y, size, color) {
    str = window.I18n.t(str);
    c.save();
    c.font = LOGO(size);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    // не вылезать за игровое поле
    const half = c.measureText(str).width / 2 + size * 0.15;
    const WW = window.Physics ? window.Physics.W : 720;   // ширина текущего мира: 720 или 1280
    x = Math.max(half + 10, Math.min(WW - half - 10, x));
    // как в логотипе: белое — лавандовая грань, жёлтое — золото с малиновой гранью, остальное — от своего цвета с фиолетовой гранью
    const n = parseInt(color.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, bl = n & 255;
    let top, bottom, side;
    if (r > 235 && g > 235 && bl > 235) { top = '#ffffff'; bottom = '#f3eefc'; side = '#b69fd0'; }
    else if (r > 220 && g > 170 && bl < 140) { top = '#ffd414'; bottom = '#ff8a00'; side = '#a8386a'; }
    else {
      top = tint(color, 0.3);
      bottom = tint(color, -0.2);
      const m = (v, p) => Math.round(v * 0.5 + p * 0.5);   // грань: тёмный оттенок цвета пополам с фиолетовым
      side = 'rgb(' + m(r * 0.45, 100) + ',' + m(g * 0.45, 40) + ',' + m(bl * 0.45, 120) + ')';
    }
    c.fillStyle = SHADOW;
    c.fillText(str, x, y + size * 0.2);
    c.fillStyle = side;
    for (let d = Math.round(size * 0.12); d > 0; d -= 2) c.fillText(str, x, y + d);
    c.fillStyle = grad(c, y - size * 0.4, y + size * 0.4, top, bottom);
    c.fillText(str, x, y);
    c.restore();
  }

  // Объёмная надпись логотипа.
  function logoWord(c, str, x, y, size, top, bottom, side) {
    c.font = LOGO(size);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = SHADOW;
    c.fillText(str, x, y + size * 0.2, 660);
    c.fillStyle = side;
    for (let d = Math.round(size * 0.12); d > 0; d -= 2) c.fillText(str, x, y + d, 660);
    c.fillStyle = grad(c, y - size * 0.4, y + size * 0.4, top, bottom);
    c.fillText(str, x, y, 660);
  }

  function logo(c, y) {
    logoWord(c, 'SKETCH', 360, y, 150, '#ffd414', '#ff8a00', '#a8386a');
    logoWord(c, 'SWISH', 360, y + 142, 140, '#ffffff', '#f3eefc', '#b69fd0');
  }

  // Фон: свечение в центре; на широком экране игровая колонка отделена тенью.
  function background(c, theme, t, view) {
    const { x0, y0, x1, y1 } = view, W = view.W || 720, H = view.H || 1280;
    // тема = номер главы: у каждой главы свой цвет фона
    const THEMES = [
      ['#a118ae', '#3b0752'], // 0 площадка — фиолетовый
      ['#2f8fd8', '#0a2b63'], // 1 ветер — небо
      ['#b51787', '#470640'], // 2 порталы — малиновый
      ['#5a4aa8', '#150c3a'], // 3 шипы — ночная слива (оранжевый сливался с мячами)
      ['#8a8f9c', '#262a36'], // 4 пилы — сталь
      ['#14a6b8', '#06404e'], // 5 вода — бирюза
      ['#c23a5e', '#3d0b2a'], // 6 магниты — вишня
      ['#6a5ad8', '#1a1252'], // 7 тающая краска — индиго
      ['#2fa86a', '#073d2a'], // 8 вперемешку — изумруд
      ['#2b63d9', '#0a1c58'], // 9 — кобальт (янтарный сливался со звёздами)
      ['#e04aa0', '#2a0640'], // 10 финал — неон
    ];
    const T = THEMES[theme % THEMES.length];
    c.fillStyle = T[1];
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
    const g = c.createRadialGradient(W / 2, H * 0.47, 0, W / 2, H * 0.47, Math.max(W, H) * 0.6);
    const gx = view.full ? x0 : 0, gw = view.full ? x1 - x0 : W;   // в горизонтальном мире свечение идёт на весь экран
    g.addColorStop(0, T[0]);
    g.addColorStop(1, T[1]);
    c.fillStyle = g;
    c.fillRect(gx, y0, gw, y1 - y0);
  }

  // Мяч состоит из двух слоёв: фактура крутится, свет остаётся на месте.
  // Оба слоя рисуются один раз в крупном размере и кешируются.
  const SPRITE_R = 160;
  const cache = new Map();

  function sprite(key, paint, juicy = false) {
    let cv = cache.get(key);
    if (!cv) {
      cv = document.createElement('canvas');
      cv.width = cv.height = SPRITE_R * 2 + 8;
      // холст в обычной памяти: не ждём видеокарту и не теряем картинку, если её контекст сбросится
      const g = cv.getContext('2d', { willReadFrequently: true });
      g.translate(SPRITE_R + 4, SPRITE_R + 4);
      paint(g, SPRITE_R);
      if (juicy) juice(g, cv.width);
      cache.set(key, cv);
    }
    return cv;
  }

  function resized(src, w) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = w;
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, 0, 0, w, w);
    return cv;
  }

  // Качественное сжатие большого спрайта в каждом кадре вешает видеокарту (в магазине десятки мячей),
  // поэтому уменьшенные вдвое копии делаются один раз, а рисуется ближайшая подходящая.
  function drawSprite(c, cv, size) {
    const m = c.getTransform(), need = size * Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d));
    while (cv.width / 2 >= need && cv.width > 48) cv = cv.half || (cv.half = resized(cv, cv.width / 2));
    c.imageSmoothingQuality = 'low';
    c.drawImage(cv, -size / 2, -size / 2, size, size);
  }

  // Сочность фактуры мяча: поднимаем насыщенность и контраст пикселей один раз при создании спрайта
  // (ctx.filter есть не во всех браузерах, поэтому вручную).
  const JUICE_SAT = 1.4, JUICE_CON = 1.12;
  function juice(g, size) {
    let img;
    try { img = g.getImageData(0, 0, size, size); } catch (e) { return; }
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const r = d[i], gg = d[i + 1], b = d[i + 2];
      const l = r * 0.299 + gg * 0.587 + b * 0.114;
      for (let k = 0; k < 3; k++) {
        let v = l + (d[i + k] - l) * JUICE_SAT;
        v = (v - 128) * JUICE_CON + 128;
        d[i + k] = v < 0 ? 0 : v > 255 ? 255 : v;
      }
    }
    g.putImageData(img, 0, 0);
  }

  const circle = (g, r) => {
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
  };

  // Пончик сверху: тесто, волнистая глазурь, посыпка и дырка посередине.
  // Дырка залита тёмным тестом, а не прозрачная: иначе пончик сливается с фоном главы.
  const DONUT_HOLE = 0.24;
  function paintDonut(g, r, skin) {
    // тесто: светлее к середине кольца, темнее к краям
    circle(g, r);
    const d = g.createRadialGradient(0, 0, r * DONUT_HOLE, 0, 0, r);
    d.addColorStop(0, skin.b);
    d.addColorStop(0.35, skin.a);
    d.addColorStop(0.8, skin.a);
    d.addColorStop(1, skin.b);
    g.fillStyle = d;
    g.fill();
    // глазурь: волнистые края снаружи и у дырки, с подтёками
    const blob = (R, amp, waves, ph) => {
      g.beginPath();
      for (let i = 0; i <= 96; i++) {
        const a = (i / 96) * TAU;
        const rr = R + amp * (Math.sin(a * waves + ph) * 0.6 + Math.sin(a * (waves + 3) + ph * 2) * 0.4);
        const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
        if (i) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.closePath();
    };
    g.save();
    blob(r * 0.86, r * 0.07, 5, 0.7);
    g.fillStyle = skin.glazeDark;
    g.fill();
    g.translate(-r * 0.015, -r * 0.02);
    blob(r * 0.84, r * 0.065, 5, 0.7);
    g.fillStyle = skin.glaze;
    g.fill();
    g.restore();
    // кромка глазури у дырки
    g.save();
    blob(r * 0.4, r * 0.035, 4, 2.1);
    g.fillStyle = skin.a;
    g.fill();
    g.restore();
    // посыпка: детерминированный разброс, чтобы спрайт кешировался одинаково
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.lineCap = 'round';
    // крупная и редкая, чтобы при вращении не рябила
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU + rnd() * 0.25, rad = r * (0.5 + rnd() * 0.26), ang = rnd() * Math.PI;
      const x = Math.cos(a) * rad, y = Math.sin(a) * rad, L = r * 0.075;
      g.beginPath();
      g.moveTo(x - Math.cos(ang) * L, y - Math.sin(ang) * L);
      g.lineTo(x + Math.cos(ang) * L, y + Math.sin(ang) * L);
      g.lineWidth = r * 0.065;
      g.strokeStyle = 'rgba(90,10,50,.3)';
      g.save(); g.translate(r * 0.012, r * 0.016); g.stroke(); g.restore();
      g.strokeStyle = skin.sprinkles[i % skin.sprinkles.length];
      g.stroke();
    }
    // блик на глазури
    g.beginPath();
    g.arc(0, 0, r * 0.66, -2.5, -1.7);
    g.lineWidth = r * 0.06;
    g.strokeStyle = 'rgba(255,255,255,.45)';
    g.stroke();
  }

  // Дырка пончика: тёмная глубина с тенью от верхнего края и обводка.
  function donutHole(g, r, skin) {
    const R = r * DONUT_HOLE;
    circle(g, R);
    const k = g.createRadialGradient(-R * 0.25, -R * 0.35, 0, 0, 0, R);
    k.addColorStop(0, '#2a0c04');
    k.addColorStop(0.7, '#3d1608');
    k.addColorStop(1, '#7a3a14');
    g.fillStyle = k;
    g.fill();
    circle(g, R + r * 0.03);
    g.lineWidth = r * 0.06;
    g.strokeStyle = skin.seam;
    g.stroke();
  }

  // Земля: океан, материки с песчаными берегами, полярные шапки. Облака — отдельный слой (earthClouds), плывут медленнее.
  function paintEarth(g, r, skin) {
    circle(g, r);
    const sea = g.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
    sea.addColorStop(0, '#5fc0ff');
    sea.addColorStop(0.6, skin.a);
    sea.addColorStop(1, skin.b);
    g.fillStyle = sea;
    g.fill();
    g.save();
    g.clip();
    // материк: неровное пятно из гармоник; сначала песчаный берег, сверху зелень, внутри горы
    const land = (cx, cy, R0, ph, k = 1) => {
      g.beginPath();
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * TAU;
        const w = R0 * k * (1 + 0.22 * Math.sin(a * 3 + ph) + 0.14 * Math.sin(a * 5 + ph * 1.7) + 0.08 * Math.sin(a * 9 + ph * 0.6));
        const x = cx + Math.cos(a) * w, y = cy + Math.sin(a) * w * 0.9;
        if (i) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.closePath();
    };
    const lands = [[-0.38, -0.2, 0.36, 0.4], [0.35, 0.3, 0.3, 2.1], [0.45, -0.45, 0.16, 4], [-0.25, 0.55, 0.18, 1.2], [0.05, -0.05, 0.1, 3.3]];
    for (const [x, y, R0, ph] of lands) { land(x * r, y * r, R0 * r, ph, 1.08); g.fillStyle = '#f2d98a'; g.fill(); }
    for (const [x, y, R0, ph] of lands) {
      land(x * r, y * r, R0 * r, ph);
      const gr = g.createRadialGradient(x * r, y * r, 0, x * r, y * r, R0 * r * 1.2);
      gr.addColorStop(0, '#3e9a2c');
      gr.addColorStop(1, '#6fd04a');
      g.fillStyle = gr;
      g.fill();
    }
    // горы и пустыни: пара пятен на больших материках
    for (const [x, y, R0, ph] of [[-0.42, -0.24, 0.12, 1], [0.38, 0.33, 0.1, 2]]) { land(x * r, y * r, R0 * r, ph); g.fillStyle = '#b98a3e'; g.fill(); }
    // полярные шапки
    for (const sy of [-1, 1]) {
      g.beginPath();
      g.ellipse(0, sy * r * 0.98, r * 0.55, r * 0.17, 0, 0, TAU);
      g.fillStyle = '#f4fbff';
      g.fill();
    }
    g.restore();
  }
  // облака: белые полупрозрачные полосы-завитки, рисуются поверх фактуры внутри круга
  function earthClouds(c, r, T) {
    c.save();
    c.beginPath();
    c.arc(0, 0, r * 0.97, 0, TAU);
    c.clip();
    c.rotate(T * 0.15);
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(255,255,255,.75)';
    for (const [x, y, w, a, lw] of [[-0.2, -0.55, 0.5, 0.2, 0.09], [0.3, -0.1, 0.45, -0.3, 0.08], [-0.45, 0.25, 0.4, 0.4, 0.07], [0.15, 0.6, 0.5, -0.1, 0.08], [0.55, 0.35, 0.25, 0.6, 0.06]]) {
      c.beginPath();
      c.moveTo((x - w / 2) * r, y * r);
      c.quadraticCurveTo(x * r, (y + a * 0.4) * r - r * 0.08, (x + w / 2) * r, (y + a * 0.2) * r);
      c.lineWidth = lw * r;
      c.stroke();
    }
    c.restore();
  }
  // Тыква-фонарь (Джек): объёмные дольки, хвостик с усиком и вырезанное лицо со свечой внутри.
  function paintPumpkin(g, r, skin) {
    if (!(r > 0)) return;
    g.save();
    g.rotate(0.35);
    g.scale(r, r);
    circle(g, 1);
    g.clip();
    g.fillStyle = skin.b;
    g.fillRect(-1, -1, 2, 2);
    const edges = [-1.12, -0.72, -0.27, 0.27, 0.72, 1.12];
    const rib = (x) => {
      g.beginPath();
      g.moveTo(0, -1);
      g.bezierCurveTo(x * 4 / 3, -0.55, x * 4 / 3, 0.55, 0, 1);
    };
    for (let i = 0; i < edges.length - 1; i++) {
      const a = edges[i], b = edges[i + 1];
      g.beginPath();
      g.moveTo(0, -1);
      g.bezierCurveTo(a * 4 / 3, -0.55, a * 4 / 3, 0.55, 0, 1);
      g.bezierCurveTo(b * 4 / 3, 0.55, b * 4 / 3, -0.55, 0, -1);
      g.closePath();
      const lobe = g.createLinearGradient(a, 0, b, 0);
      lobe.addColorStop(0, '#a83b0c');
      lobe.addColorStop(0.14, '#e45b0d');
      lobe.addColorStop(0.42, skin.a);
      lobe.addColorStop(0.62, '#ffa735');
      lobe.addColorStop(0.82, '#f47915');
      lobe.addColorStop(1, '#ad3c0c');
      g.fillStyle = lobe;
      g.fill();
      g.save();
      g.clip();
      const crown = g.createRadialGradient(
        (a + b) * 0.32, -0.43, 0,
        (a + b) * 0.32, -0.43, 0.95
      );
      crown.addColorStop(0, 'rgba(255,204,108,.28)');
      crown.addColorStop(0.55, 'rgba(255,159,50,.06)');
      crown.addColorStop(1, 'rgba(117,29,15,.18)');
      g.fillStyle = crown;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
    g.lineCap = 'round';
    for (let i = 1; i < edges.length - 1; i++) {
      rib(edges[i]);
      g.strokeStyle = 'rgba(116,32,9,.10)';
      g.lineWidth = 0.075;
      g.stroke();
      g.strokeStyle = 'rgba(123,37,10,.23)';
      g.lineWidth = 0.032;
      g.stroke();
      g.strokeStyle = 'rgba(107,32,12,.38)';
      g.lineWidth = 0.012;
      g.stroke();
      g.save();
      g.translate(0.016, 0);
      rib(edges[i]);
      g.strokeStyle = 'rgba(255,191,72,.24)';
      g.lineWidth = 0.009;
      g.stroke();
      g.restore();
    }
    const shade = g.createLinearGradient(0, -1, 0, 1);
    shade.addColorStop(0, 'rgba(114,41,10,.25)');
    shade.addColorStop(0.18, 'rgba(114,41,10,0)');
    shade.addColorStop(0.65, 'rgba(114,41,10,0)');
    shade.addColorStop(1, 'rgba(105,27,18,.27)');
    g.fillStyle = shade;
    g.fillRect(-1, -1, 2, 2);
    let seed = 73;
    const rnd = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
    for (let i = 0; i < 110; i++) {
      const x = rnd() * 2 - 1, y = rnd() * 2 - 1;
      if (x * x + y * y > 0.92) continue;
      g.beginPath();
      g.ellipse(x, y, 0.0025 + rnd() * 0.003, 0.005 + rnd() * 0.006, 0, 0, TAU);
      g.fillStyle = i % 3 ? 'rgba(121,43,9,.10)' : 'rgba(255,224,151,.19)';
      g.fill();
    }
    g.restore();
  }
  function pumpkinFace(c, r, T, mood, look = [0, 0]) {
    if (!(r > 0)) return;
    const excited = mood === 'excited';
    const happy = mood === 'happy' || excited;
    const sad = mood === 'sad' || mood === 'cry';
    const squint = mood === 'squint';
    const scared = mood === 'scared', dizzy = mood === 'dizzy';
    const t = Number.isFinite(T) ? T : 0;
    // от предвкушения свеча разгорается ярче
    const flick = (excited ? 1.05 : 0.88) + 0.055 * Math.sin(t * 11)
      + 0.035 * Math.sin(t * 23 + 1.3)
      + 0.02 * Math.sin(t * 37 + 0.8);
    // моргание как у котика; при испуге и головокружении глаза не закрываются
    const blink = happy || scared || dizzy ? 0 : catBlink(t + 0.7);
    const lx = Math.max(-1, Math.min(1, look[0])), ly = Math.max(-1, Math.min(1, look[1]));
    c.save();
    c.scale(r, r);
    // лицо живое: чуть покачивается, а при головокружении шатается сильнее
    c.rotate(Math.sin(t * 2.2) * (dizzy ? 0.09 : 0.025));
    c.lineCap = c.lineJoin = 'round';
    // Stem socket.
    c.beginPath();
    c.ellipse(0, -0.875, 0.18, 0.065, 0, 0, TAU);
    c.fillStyle = '#a64b13';
    c.fill();
    // хвостик с листиком покачивается на макушке
    c.save();
    c.translate(0, -0.88);
    c.rotate(Math.sin(t * 3.1) * 0.1 + (dizzy ? Math.sin(t * 9) * 0.15 : 0) + (scared ? Math.sin(t * 40) * 0.05 : 0));
    c.translate(0, 0.88);
    // Curved stem.
    c.beginPath();
    c.moveTo(-0.11, -0.88);
    c.bezierCurveTo(-0.10, -1.02, -0.16, -1.16, -0.065, -1.29);
    c.quadraticCurveTo(-0.02, -1.33, 0.06, -1.285);
    c.lineTo(0.12, -1.24);
    c.bezierCurveTo(0.005, -1.14, 0.025, -1.01, 0.12, -0.885);
    c.quadraticCurveTo(0.015, -0.835, -0.11, -0.88);
    c.closePath();
    const stem = c.createLinearGradient(-0.12, -1.1, 0.13, -1.05);
    stem.addColorStop(0, '#466c2c');
    stem.addColorStop(0.48, '#91b949');
    stem.addColorStop(1, '#42632a');
    c.fillStyle = stem;
    c.fill();
    c.strokeStyle = '#34351e';
    c.lineWidth = 0.058;
    c.stroke();
    c.beginPath();
    c.moveTo(-0.035, -0.94);
    c.bezierCurveTo(-0.085, -1.07, -0.07, -1.18, -0.025, -1.23);
    c.strokeStyle = 'rgba(224,244,146,.65)';
    c.lineWidth = 0.022;
    c.stroke();
    // Small curling tendril.
    c.beginPath();
    c.moveTo(0.055, -0.98);
    c.bezierCurveTo(0.18, -1.13, 0.39, -1.12, 0.39, -0.985);
    c.bezierCurveTo(0.39, -0.88, 0.245, -0.89, 0.265, -0.97);
    c.quadraticCurveTo(0.28, -1.01, 0.315, -0.98);
    c.strokeStyle = '#34351e';
    c.lineWidth = 0.05;
    c.stroke();
    c.strokeStyle = '#87ae42';
    c.lineWidth = 0.023;
    c.stroke();
    // Leaf.
    c.beginPath();
    c.moveTo(-0.07, -1.035);
    c.bezierCurveTo(-0.17, -1.22, -0.32, -1.18, -0.405, -1.16);
    c.bezierCurveTo(-0.34, -0.975, -0.18, -0.955, -0.07, -1.035);
    c.closePath();
    const leaf = c.createLinearGradient(-0.28, -1.19, -0.22, -0.99);
    leaf.addColorStop(0, '#b3d565');
    leaf.addColorStop(1, '#568a35');
    c.fillStyle = leaf;
    c.fill();
    c.strokeStyle = '#34351e';
    c.lineWidth = 0.042;
    c.stroke();
    c.beginPath();
    c.moveTo(-0.10, -1.04);
    c.quadraticCurveTo(-0.24, -1.095, -0.34, -1.13);
    c.strokeStyle = '#4b702b';
    c.lineWidth = 0.018;
    c.stroke();
    c.restore();
    // глаза смотрят туда, куда летит мяч
    const gx = lx * 0.05, gy = ly * 0.04;
    const eyes = () => {
      c.beginPath();
      for (const side of [-1, 1]) {
        c.save();
        c.translate(gx, gy);
        c.scale(side, 1);
        // моргание: глаз сплющивается к нижнему краю
        if (blink > 0.01) { c.translate(0, -0.1); c.scale(1, 1 - blink * 0.85); c.translate(0, 0.1); }
        if (scared || dizzy) {
          // круглые вытаращенные глаза
          c.moveTo(0.36 + 0.17, -0.24);
          c.arc(0.36, -0.24, 0.17, 0, TAU);
        } else if (happy) {
          c.moveTo(0.16, -0.13);
          c.bezierCurveTo(0.19, -0.43, 0.49, -0.43, 0.55, -0.13);
          c.quadraticCurveTo(0.54, -0.10, 0.51, -0.125);
          c.bezierCurveTo(0.39, -0.275, 0.29, -0.275, 0.20, -0.125);
          c.quadraticCurveTo(0.17, -0.10, 0.16, -0.13);
        } else if (sad) {
          c.moveTo(0.17, -0.36);
          c.quadraticCurveTo(0.33, -0.245, 0.55, -0.22);
          c.quadraticCurveTo(0.52, -0.075, 0.37, -0.08);
          c.quadraticCurveTo(0.19, -0.08, 0.17, -0.36);
        } else if (squint) {
          c.moveTo(0.17, -0.25);
          c.quadraticCurveTo(0.35, -0.20, 0.55, -0.27);
          c.lineTo(0.52, -0.13);
          c.quadraticCurveTo(0.34, -0.10, 0.19, -0.145);
        } else {
          c.moveTo(0.18, -0.115);
          c.lineTo(0.325, -0.425);
          c.quadraticCurveTo(0.34, -0.45, 0.355, -0.425);
          c.lineTo(0.555, -0.12);
          c.quadraticCurveTo(0.57, -0.095, 0.54, -0.095);
          c.lineTo(0.20, -0.095);
          c.quadraticCurveTo(0.17, -0.095, 0.18, -0.115);
        }
        c.closePath();
        c.restore();
      }
    };
    const nose = () => {
      c.beginPath();
      c.moveTo(0, -0.025);
      c.quadraticCurveTo(0.01, -0.025, 0.02, -0.005);
      c.lineTo(0.085, 0.105);
      c.quadraticCurveTo(0.095, 0.125, 0.07, 0.125);
      c.lineTo(-0.07, 0.125);
      c.quadraticCurveTo(-0.095, 0.125, -0.085, 0.105);
      c.lineTo(-0.02, -0.005);
      c.quadraticCurveTo(-0.01, -0.025, 0, -0.025);
      c.closePath();
    };
    const mouth = () => {
      c.beginPath();
      c.save();
      if (scared) {
        // рот «О»
        c.ellipse(0, 0.47, 0.13, 0.17 + Math.sin(t * 30) * 0.01, 0, 0, TAU);
        c.restore();
        return;
      }
      if (dizzy) { c.translate(0, 0.45); c.rotate(Math.sin(t * 5) * 0.12); c.scale(0.85, 0.8); c.translate(0, -0.45); }
      if (sad) {
        c.translate(0, 0.94);
        c.scale(0.92, -1);
      }
      const bottom = excited ? 0.78 : happy ? 0.72 : 0.64;
      c.moveTo(-0.59, 0.235);
      c.bezierCurveTo(-0.51, 0.27, -0.40, 0.305, -0.30, 0.32);
      c.lineTo(-0.30, 0.435);
      c.quadraticCurveTo(-0.30, 0.445, -0.29, 0.445);
      c.lineTo(-0.18, 0.445);
      c.quadraticCurveTo(-0.17, 0.445, -0.17, 0.435);
      c.lineTo(-0.17, 0.335);
      c.quadraticCurveTo(0, 0.355, 0.17, 0.335);
      c.lineTo(0.17, 0.435);
      c.quadraticCurveTo(0.17, 0.445, 0.18, 0.445);
      c.lineTo(0.29, 0.445);
      c.quadraticCurveTo(0.30, 0.445, 0.30, 0.435);
      c.lineTo(0.30, 0.32);
      c.bezierCurveTo(0.40, 0.305, 0.51, 0.27, 0.59, 0.235);
      c.bezierCurveTo(0.52, 0.51, 0.32, bottom, 0.075, bottom);
      c.lineTo(0.075, bottom - 0.115);
      c.quadraticCurveTo(0.075, bottom - 0.125, 0.065, bottom - 0.125);
      c.lineTo(-0.065, bottom - 0.125);
      c.quadraticCurveTo(-0.075, bottom - 0.125, -0.075, bottom - 0.115);
      c.lineTo(-0.075, bottom);
      c.bezierCurveTo(-0.32, bottom, -0.52, 0.51, -0.59, 0.235);
      c.closePath();
      c.restore();
    };
    const halo = (x, y, w, h) => {
      c.save();
      c.translate(x, y);
      c.scale(w, h);
      const glow = c.createRadialGradient(0, 0, 0.15, 0, 0, 1);
      glow.addColorStop(0, `rgba(255,197,61,${0.26 * flick})`);
      glow.addColorStop(0.52, `rgba(255,162,28,${0.13 * flick})`);
      glow.addColorStop(1, 'rgba(255,139,15,0)');
      disc(c, 0, 0, 1, glow);
      c.restore();
    };
    halo(-0.36, -0.23, 0.34, 0.30);
    halo(0.36, -0.23, 0.34, 0.30);
    halo(0, 0.075, 0.18, 0.18);
    halo(0, sad ? 0.49 : 0.46, 0.74, 0.39);
    const carve = (path, x, y, radius) => {
      path();
      c.fillStyle = '#54221a';
      c.fill();
      c.save();
      c.clip();
      const wall = c.createLinearGradient(0, y - radius, 0, y + radius);
      wall.addColorStop(0, '#391b1b');
      wall.addColorStop(0.52, '#773015');
      wall.addColorStop(1, '#b44d16');
      c.fillStyle = wall;
      c.fillRect(-1, -1, 2, 2);
      // Recess the illuminated opening behind the cut edge.
      c.translate(0.019, 0.027);
      path();
      const flame = c.createRadialGradient(x, y + 0.025, 0, x, y, radius);
      flame.addColorStop(0, '#fff9d8');
      flame.addColorStop(0.22 + flick * 0.12, '#fff0a3');
      flame.addColorStop(0.66, '#ffc247');
      flame.addColorStop(1, '#ef791b');
      c.fillStyle = flame;
      c.fill();
      c.strokeStyle = 'rgba(255,191,63,.65)';
      c.lineWidth = 0.014;
      c.stroke();
      c.restore();
      path();
      c.strokeStyle = '#51251e';
      c.lineWidth = 0.032;
      c.stroke();
    };
    // Clip each eye independently so both have identical candle light.
    for (const side of [-1, 1]) {
      c.save();
      c.beginPath();
      c.rect(side < 0 ? -1 : 0, -0.65, 1, 0.65);
      c.clip();
      carve(eyes, side * 0.35 + lx * 0.09, -0.18 + ly * 0.07, 0.29);
      c.restore();
    }
    // испуг: зрачки-угольки дрожат и смотрят по ходу полёта
    if (scared) for (const side of [-1, 1]) {
      const jx = Math.sin(t * 41 + side) * 0.008;
      disc(c, side * 0.36 + gx + lx * 0.04 + jx, -0.24 + gy + ly * 0.04, 0.055, '#3a1208');
      disc(c, side * 0.36 + gx + lx * 0.04 + jx - 0.015, -0.255 + gy + ly * 0.04, 0.016, '#fff1b0');
    }
    // головокружение: в глазах тёмные спиральки, над хвостиком летают звёздочки
    if (dizzy) {
      c.strokeStyle = '#3a1208';
      c.lineWidth = 0.03;
      for (const side of [-1, 1]) {
        c.beginPath();
        for (let i = 0; i <= 36; i++) {
          const k = i / 36, a = k * TAU * 2.2 + t * 9 * side, rad = 0.15 * k;
          const x = side * 0.36 + gx + Math.cos(a) * rad, y = -0.24 + gy + Math.sin(a) * rad;
          if (i) c.lineTo(x, y); else c.moveTo(x, y);
        }
        c.stroke();
      }
      for (let i = 0; i < 3; i++) {
        const a = t * 4 + (i / 3) * TAU;
        c.globalAlpha = Math.sin(a) < 0 ? 0.55 : 1;
        star(c, Math.cos(a) * 0.6, -1.08 + Math.sin(a) * 0.15, 0.16, true, a);
        c.globalAlpha = 1;
      }
    }
    // предвкушение: в глазах вспыхивают звёздочки
    if (excited) for (const side of [-1, 1]) star(c, side * 0.36 + gx, -0.25 + gy, 0.09 * (1 + 0.2 * Math.sin(t * 12)), true, t * 3);
    carve(nose, 0, 0.08, 0.13);
    carve(mouth, 0, sad ? 0.46 : 0.49, happy ? 0.63 : 0.59);
    c.restore();
  }

  // Шар для боулинга: тёмный глянцевый пластик с мраморными разводами и три отверстия для пальцев.
  function paintBowling(g, r, skin) {
    circle(g, r);
    const base = g.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
    base.addColorStop(0, skin.a);
    base.addColorStop(1, skin.b);
    g.fillStyle = base;
    g.fill();
    g.save();
    g.clip();
    // мрамор: плавные завитки разных оттенков
    let seed = 5;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.lineCap = 'round';
    for (let k = 0; k < 9; k++) {
      let x = (rnd() * 2 - 1) * r, y = (rnd() * 2 - 1) * r, a = rnd() * TAU;
      g.beginPath();
      g.moveTo(x, y);
      for (let i = 0; i < 6; i++) {
        const a2 = a + (rnd() - 0.5) * 2.2, L = r * (0.25 + rnd() * 0.3);
        const cx = x + Math.cos(a) * L * 0.6, cy = y + Math.sin(a) * L * 0.6;
        x += Math.cos(a2) * L; y += Math.sin(a2) * L; a = a2;
        g.quadraticCurveTo(cx, cy, x, y);
      }
      g.strokeStyle = skin.swirl[k % skin.swirl.length];
      g.globalAlpha = 0.35 + rnd() * 0.35;
      g.lineWidth = r * (0.04 + rnd() * 0.1);
      g.stroke();
    }
    g.globalAlpha = 1;
    // три отверстия: два для пальцев рядом и одно для большого пальца ниже
    for (const [hx, hy, hr] of [[-0.17, -0.3, 0.11], [0.17, -0.3, 0.11], [0, 0.08, 0.13]]) {
      const x = hx * r, y = hy * r, R0 = hr * r;
      disc(g, x, y + R0 * 0.12, R0 * 1.14, 'rgba(160,190,255,.35)');   // светлая фаска
      const hole = g.createRadialGradient(x - R0 * 0.25, y - R0 * 0.3, 0, x, y, R0);
      hole.addColorStop(0, '#000004');
      hole.addColorStop(0.7, '#05061a');
      hole.addColorStop(1, '#1c2266');
      disc(g, x, y, R0, hole);
    }
    g.restore();
  }

  // Капсула: верхняя и нижняя половинки разного цвета, тёмный поясок и большая кнопка в центре.
  function paintCapsule(g, r, skin) {
    for (const [col, a0, a1] of [[skin.top, Math.PI, TAU], [skin.bottom, 0, Math.PI]]) {
      g.beginPath();
      g.arc(0, 0, r, a0, a1);
      g.closePath();
      const gr = g.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.1, 0, 0, r);
      // сочно: середина почти чистого цвета, лёгкий блик и неглубокая тень к краю
      gr.addColorStop(0, tint(col, 0.12));
      gr.addColorStop(0.55, col);
      gr.addColorStop(1, tint(col, -0.22));
      g.fillStyle = gr;
      g.fill();
    }
    // поясок
    g.save();
    circle(g, r);
    g.clip();
    g.fillStyle = skin.seam;
    g.fillRect(-r, -r * 0.075, r * 2, r * 0.15);
    g.fillStyle = 'rgba(255,255,255,.18)';
    g.fillRect(-r, -r * 0.075, r * 2, r * 0.03);
    g.restore();
    // кнопка: тёмное кольцо, светлый ободок, выпуклая середина
    disc(g, 0, 0, r * 0.3, skin.seam);
    disc(g, 0, 0, r * 0.22, '#f4f1ff');
    const bt = g.createRadialGradient(-r * 0.05, -r * 0.06, 0, 0, 0, r * 0.15);
    bt.addColorStop(0, '#ffffff');
    bt.addColorStop(1, '#c9c2e6');
    disc(g, 0, 0, r * 0.15, bt);
    g.beginPath();
    g.arc(0, 0, r * 0.15, 0, TAU);
    g.lineWidth = r * 0.025;
    g.strokeStyle = 'rgba(34,17,58,.45)';
    g.stroke();
  }

  // Звёздный щит: металлические концентрические кольца с бороздками и пятиконечная звезда в центре.
  function paintShield(g, r, skin) {
    const bands = [[1, skin.rings[0]], [0.78, skin.rings[1]], [0.58, skin.rings[2]], [0.4, skin.core]];
    for (const [k, col] of bands) {
      const R0 = r * k;
      // металл: диагональный градиент со светлой полосой
      const gr = g.createLinearGradient(-R0, -R0, R0, R0);
      gr.addColorStop(0, tint(col, 0.35));
      gr.addColorStop(0.45, col);
      gr.addColorStop(0.55, tint(col, 0.2));
      gr.addColorStop(1, tint(col, -0.3));
      disc(g, 0, 0, R0, gr);
      // бороздка между кольцами: тёмная линия и светлая фаска под ней
      g.beginPath();
      g.arc(0, 0, R0 - r * 0.012, 0, TAU);
      g.lineWidth = r * 0.025;
      g.strokeStyle = 'rgba(40,20,0,.45)';
      g.stroke();
      g.beginPath();
      g.arc(0, 0, R0 - r * 0.04, Math.PI * 0.6, Math.PI * 1.1);
      g.lineWidth = r * 0.02;
      g.strokeStyle = 'rgba(255,255,255,.45)';
      g.stroke();
    }
    // звезда: тень, тело с двумя гранями на каждом луче — так видно вращение
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * TAU, rad = i % 2 ? r * 0.155 : r * 0.38;
      pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
    }
    const path = (dx = 0, dy = 0) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + dx, y + dy) : g.moveTo(x + dx, y + dy))); g.closePath(); };
    path(r * 0.02, r * 0.03);
    g.fillStyle = 'rgba(10,20,60,.4)';
    g.fill();
    path();
    g.fillStyle = '#f4f2fb';
    g.fill();
    // грани лучей: правая половина каждого луча темнее
    for (let i = 0; i < 10; i += 2) {
      const [tx, ty] = pts[i], [nx, ny] = pts[(i + 1) % 10];
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(tx, ty);
      g.lineTo(nx, ny);
      g.closePath();
      g.fillStyle = 'rgba(120,110,170,.35)';
      g.fill();
    }
    path();
    g.lineJoin = 'round';
    g.lineWidth = r * 0.03;
    g.strokeStyle = 'rgba(30,20,70,.6)';
    g.stroke();
  }

  // Волейбольный мяч: три сектора по 120°, в каждом три изогнутые полосы, идущие вдоль своего шва
  // (синяя, жёлтая, белая) — как у классического мяча.
  function paintVolley(g, r, skin) {
    circle(g, r);
    g.fillStyle = skin.panels[2];
    g.fill();
    g.save();
    g.clip();
    const offs = [0, 0.34, 0.68, 1.3], bow = r * 0.16;
    // кромка полосы: прямо до оси, дальше выгибается к краю мяча
    const edge = (o, from = -r) => { g.moveTo(from, o * r); g.lineTo(0, o * r); g.quadraticCurveTo(0.6 * r, o * r - bow, 1.4 * r, o * r); };
    for (let k = 0; k < 3; k++) {
      const th = -Math.PI / 2 + (k / 3) * TAU;
      g.save();
      g.rotate(th);
      // сектор от шва (ось x) на 120° по часовой
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, r * 1.2, 0, TAU / 3);
      g.closePath();
      g.clip();
      for (let j = 0; j < 3; j++) {
        g.beginPath();
        edge(offs[j]);
        g.lineTo(1.4 * r, offs[j + 1] * r);
        g.quadraticCurveTo(0.6 * r, offs[j + 1] * r - bow, 0, offs[j + 1] * r);
        g.lineTo(-r, offs[j + 1] * r);
        g.closePath();
        g.fillStyle = skin.panels[j];
        g.fill();
      }
      // мягкий объём каждой полосы: светлее у верхней кромки
      g.strokeStyle = 'rgba(255,255,255,.35)';
      g.lineWidth = r * 0.04;
      for (let j = 1; j < 3; j++) { g.beginPath(); edge(offs[j] + 0.04); g.stroke(); }
      // швы между полосами
      g.strokeStyle = skin.seam;
      g.lineWidth = r * 0.045;
      for (let j = 1; j < 3; j++) { g.beginPath(); edge(offs[j]); g.stroke(); }
      g.restore();
    }
    // три главных шва из центра
    g.strokeStyle = skin.seam;
    g.lineWidth = r * 0.05;
    g.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      const th = -Math.PI / 2 + (k / 3) * TAU;
      g.save();
      g.rotate(th);
      g.beginPath();
      edge(0, 0);
      g.stroke();
      g.restore();
    }
    // объём: затемнение к краю
    const sh = g.createRadialGradient(0, 0, r * 0.25, 0, 0, r);
    sh.addColorStop(0, 'rgba(20,30,90,0)');
    sh.addColorStop(1, 'rgba(20,30,90,.22)');
    g.fillStyle = sh;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  }

  // Арбуз: ярко-зелёная корка с тёмными рваными полосами от макушки к низу и светлым пятнышком сверху.
  function paintMelon(g, r, skin) {
    circle(g, r);
    const base = g.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.1, 0, 0, r);
    base.addColorStop(0, '#8fe05a');
    base.addColorStop(1, skin.a);
    g.fillStyle = base;
    g.fill();
    g.save();
    g.clip();
    // полосы: каждая — меридиан с зубчатыми краями, ширина сужается к полюсам
    const N = 8;
    for (let k = 0; k < N; k++) {
      const c0 = -1 + (k + 0.5) * (2 / N);   // где полоса пересекает экватор (в долях r)
      const left = [], right = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24, y = -r + t * 2 * r, lat = Math.sqrt(Math.max(0, 1 - (y / r) ** 2));
        const zig = Math.sin(i * 2.1 + k * 1.7) * 0.035 + Math.sin(i * 4.3 + k) * 0.02;
        const w = (0.085 + zig) * lat;
        const x = c0 * lat;
        left.push([(x - w) * r, y]);
        right.push([(x + w) * r, y]);
      }
      g.beginPath();
      left.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      for (let i = right.length - 1; i >= 0; i--) g.lineTo(right[i][0], right[i][1]);
      g.closePath();
      g.fillStyle = skin.b;
      g.fill();
    }
    // светлые крапинки на корке
    let seed = 3;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 40; i++) disc(g, (rnd() * 2 - 1) * r, (rnd() * 2 - 1) * r, r * (0.01 + rnd() * 0.012), 'rgba(220,255,190,.35)');
    // хвостик-пятно на макушке
    disc(g, 0, -r * 0.92, r * 0.09, '#c9a24a');
    disc(g, 0, -r * 0.92, r * 0.05, '#7a5a1a');
    g.restore();
  }

  // Диско-шар: сетка зеркальных плиток разного оттенка; блики сами вспыхивают в discoGlints.
  function paintDisco(g, r, skin) {
    circle(g, r);
    g.fillStyle = '#3a3d55';
    g.fill();
    g.save();
    g.clip();
    let seed = 9;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const rows = 12, tint2 = ['#e9ecf8', '#c9cee4', '#a9afcc', '#f6d6ff', '#cfe9ff', '#8f95b5'];
    for (let i = 0; i < rows; i++) {
      // широта ряда: плитки у полюсов уже — так читается сфера
      const y0 = -r + (i / rows) * 2 * r, y1 = -r + ((i + 1) / rows) * 2 * r, ym = (y0 + y1) / 2;
      const lat = Math.sqrt(Math.max(0.02, 1 - (ym / r) ** 2)), half = r * lat;
      const n = Math.max(4, Math.round(14 * lat)), tw = (2 * half) / n;
      for (let j = 0; j < n; j++) {
        const x = -half + j * tw;
        g.fillStyle = tint2[Math.floor(rnd() * tint2.length)];
        g.fillRect(x + r * 0.012, y0 + r * 0.012, tw - r * 0.024, y1 - y0 - r * 0.024);
      }
    }
    g.restore();
  }
  // мерцающие блики на плитках: рисуются поверх света, крутятся вместе с мячом
  function discoGlints(c, r, T) {
    const spots = [[-0.4, -0.35], [0.3, -0.55], [0.5, 0.1], [-0.2, 0.3], [0.05, -0.1], [-0.55, 0.15], [0.25, 0.55]];
    spots.forEach(([x, y], i) => {
      const a = Math.max(0, Math.sin(T * 2.6 + i * 1.9));
      if (a < 0.2) return;
      const s = r * 0.16 * a, px = x * r, py = y * r;
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = a;
      c.fillStyle = i % 2 ? '#ffd6ff' : '#ffffff';
      c.beginPath();
      c.moveTo(px, py - s); c.lineTo(px + s * 0.22, py); c.lineTo(px, py + s); c.lineTo(px - s * 0.22, py); c.closePath();
      c.moveTo(px - s, py); c.lineTo(px, py + s * 0.22); c.lineTo(px + s, py); c.lineTo(px, py - s * 0.22); c.closePath();
      c.fill();
      c.restore();
    });
  }

  function paintSkin(g, r, skin) {
    if (skin.melon) { paintMelon(g, r, skin); return; }
    if (skin.disco) { paintDisco(g, r, skin); return; }
    if (skin.volley) { paintVolley(g, r, skin); return; }
    if (skin.capsule) { paintCapsule(g, r, skin); return; }
    if (skin.shield) { paintShield(g, r, skin); return; }
    if (skin.bowling) { paintBowling(g, r, skin); return; }
    if (skin.pumpkin) { paintPumpkin(g, r, skin); return; }
    if (skin.earth) { paintEarth(g, r, skin); return; }
    if (skin.donut) { paintDonut(g, r, skin); donutHole(g, r, skin); return; }
    circle(g, r);
    g.fillStyle = skin.a;
    g.fill();
    g.save();
    g.clip();
    // пупырышки кожи, у краёв мельче — это даёт ощущение шара
    const step = r * 0.085;
    for (let row = 0, y = -r; y <= r; y += step * 0.87, row++) {
      for (let x = -r + (row % 2 ? step / 2 : 0); x <= r; x += step) {
        const d = Math.hypot(x, y) / r;
        if (d > 0.97) continue;
        const squeeze = 1 - d * d * 0.45;
        disc(g, x + 1.2, y + 1.6, step * 0.2 * squeeze, 'rgba(110,20,10,.2)');
        disc(g, x - 0.6, y - 0.8, step * 0.15 * squeeze, 'rgba(255,255,255,.16)');
      }
    }
    if (skin.cat || skin.dog) {
      // котик и пёсик: гладкая шерсть без швов и полосок, всё лицо рисуется поверх
      g.restore();
      return;
    }
    // швы баскетбольного мяча: две оси и две боковые дуги
    const seamPath = () => {
      g.beginPath();
      g.moveTo(-r, 0);
      g.bezierCurveTo(-r * 0.4, r * 0.14, r * 0.4, r * 0.14, r, 0);
      g.moveTo(0, -r);
      g.bezierCurveTo(r * 0.14, -r * 0.4, r * 0.14, r * 0.4, 0, r);
      g.moveTo(-r * 0.7, -r * 0.72);
      g.bezierCurveTo(-r * 0.26, -r * 0.36, -r * 0.26, r * 0.36, -r * 0.7, r * 0.72);
      g.moveTo(r * 0.7, -r * 0.72);
      g.bezierCurveTo(r * 0.34, -r * 0.36, r * 0.34, r * 0.36, r * 0.7, r * 0.72);
    };
    g.lineCap = 'round';
    g.save();
    g.translate(r * 0.025, r * 0.03);
    seamPath();
    g.lineWidth = r * 0.075;
    g.strokeStyle = 'rgba(255,255,255,.3)';
    g.stroke();
    g.restore();
    seamPath();
    g.lineWidth = r * 0.072;
    g.strokeStyle = skin.seam;
    g.stroke();
    g.restore();
  }

  function paintLight(g, r, skin) {
    circle(g, r);
    g.save();
    g.clip();
    // тень по краю, свет падает сверху справа
    let k = g.createRadialGradient(r * 0.28, -r * 0.34, r * 0.1, 0, 0, r * 1.18);
    k.addColorStop(0, 'rgba(255,255,255,0)');
    k.addColorStop(0.5, 'rgba(255,255,255,0)');
    k.addColorStop(1, 'rgba(60,0,40,.7)');
    g.fillStyle = k;
    g.fillRect(-r, -r, r * 2, r * 2);
    // мягкое свечение вокруг блика
    k = g.createRadialGradient(r * 0.36, -r * 0.46, 0, r * 0.36, -r * 0.46, r * 0.55);
    k.addColorStop(0, skin.shine);
    k.addColorStop(1, 'rgba(255,255,255,0)');
    g.globalAlpha = 0.38;
    g.fillStyle = k;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.globalAlpha = 1;
    // отражённый свет снизу слева
    g.beginPath();
    g.arc(0, 0, r * 0.86, Math.PI * 0.56, Math.PI * 0.94);
    g.lineWidth = r * 0.075;
    g.lineCap = 'round';
    g.strokeStyle = skin.rim || 'rgba(255,214,150,.55)';
    g.stroke();
    // блики
    g.fillStyle = 'rgba(255,255,255,.88)';
    g.beginPath();
    g.ellipse(r * 0.4, -r * 0.54, r * 0.19, r * 0.12, 0.65, 0, TAU);
    g.fill();
    disc(g, r * 0.65, -r * 0.29, r * 0.055, 'rgba(255,255,255,.8)');
    g.restore();
    circle(g, r - r * 0.025);
    g.lineWidth = r * 0.075;
    g.strokeStyle = skin.seam;
    g.stroke();
  }

  function ball(c, x, y, r, skin, opt = {}) {
    const { rot = 0, squash = 0, dir = -Math.PI / 2, shadow = true, stretch = 0, vdir = 0, mood = 'normal', look = [0, 0] } = opt;
    if (shadow) {
      const k = c.createRadialGradient(x, y + r * 0.62, r * 0.2, x, y + r * 0.62, r * 1.12);
      k.addColorStop(0, 'rgba(30,0,45,.42)');
      k.addColorStop(0.72, 'rgba(30,0,45,.26)');
      k.addColorStop(1, 'rgba(30,0,45,0)');
      disc(c, x, y + r * 0.62, r * 1.12, k);
    }
    const size = (SPRITE_R * 2 + 8) * (r / SPRITE_R);
    c.save();
    c.translate(x, y);
    // сплющивание вдоль направления удара
    if (stretch > 0.005) {
      c.rotate(vdir);
      c.scale(1 + stretch, 1 / (1 + stretch));
      c.rotate(-vdir);
    }
    // сильный резиновый сквиш: сжатие по оси удара, раздувание поперёк (объём почти сохраняется)
    c.rotate(dir);
    c.scale(1 - squash * 0.34, 1 + squash * 0.3);
    c.rotate(-dir);
    const T = performance.now() / 1000;
    // котик и пёсик вращаются целиком, как мяч: уши и мордочка крутятся вместе с телом, свет остаётся на месте
    const pet = skin.cat || skin.dog;
    const cr = Math.cos(-rot), sr = Math.sin(-rot);
    const petLook = pet || skin.pumpkin ? [look[0] * cr - look[1] * sr, look[0] * sr + look[1] * cr] : look;
    if (skin.cat) { c.save(); c.rotate(rot); catBehind(c, r, T, 0, mood); c.restore(); }
    if (skin.dog) { c.save(); c.rotate(rot); dogBehind(c, r, T, 0, mood); c.restore(); }
    c.save();
    c.rotate(rot - 0.35);
    drawSprite(c, sprite('skin-' + skin.id, (g, R) => paintSkin(g, R, skin), true), size);
    c.restore();
    if (skin.earth) {
      c.save();
      c.rotate(rot * 0.7 - 0.35);
      earthClouds(c, r, T);
      c.restore();
    }
    drawSprite(c, sprite('light-' + skin.id, (g, R) => paintLight(g, R, skin)), size);
    if (skin.disco) {
      c.save();
      c.rotate(rot - 0.35);
      discoGlints(c, r, T);
      c.restore();
    }
    if (skin.pumpkin) {
      c.save();
      c.rotate(rot);
      pumpkinFace(c, r, T, mood, petLook);
      c.restore();
    }
    if (pet) {
      c.save();
      c.rotate(rot);
      if (skin.cat) catFace(c, r, T, 0, skin, mood, petLook);
      else dogFace(c, r, T, 0, skin, mood, petLook);
      c.restore();
    }
    c.restore();
  }

  // Котик: уши лежат позади тела, мордочка поверх; всё стоит прямо и лишь слегка покачивается при вращении.
  function catBehind(c, r, T, rot, mood = 'normal') {
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.save();
    c.rotate(Math.sin(rot) * 0.08);
    // уши: основание всегда сидит на голове; при грусти опускается и расходится только кончик, при радости ухо торчком
    const sadEars = mood === 'sad' || mood === 'cry' ? 1 : 0, dx = sadEars * 0.22, dy = sadEars * 0.34 + (mood === 'happy' ? -0.06 : 0);
    for (const s of [-1, 1]) {
      const tw = s > 0 && !sadEars ? Math.sin(T * 2.6) * 0.05 : 0;
      c.beginPath();
      c.moveTo(s * r * 0.9, -r * 0.4);
      c.quadraticCurveTo(s * r * (1.12 + tw + dx * 0.7), -r * (1.0 - dy * 0.35), s * r * (0.82 + tw + dx), -r * (1.48 - dy));
      c.quadraticCurveTo(s * r * 0.44, -r * (1.28 - dy * 0.3), s * r * 0.2, -r * 1.0);
      c.closePath();
      c.fillStyle = '#ff9a2a';
      c.fill();
      c.lineWidth = r * 0.07;
      c.strokeStyle = '#8a3b0c';
      c.stroke();
      c.beginPath();
      c.moveTo(s * r * 0.78, -r * 0.7);
      c.quadraticCurveTo(s * r * (0.9 + tw + dx * 0.55), -r * (1.05 - dy * 0.3), s * r * (0.76 + tw + dx * 0.85), -r * (1.24 - dy * 0.85));
      c.quadraticCurveTo(s * r * 0.52, -r * (1.12 - dy * 0.25), s * r * 0.36, -r * 0.93);
      c.closePath();
      c.fillStyle = '#ff9bb5';
      c.fill();
    }
    c.restore();
    c.restore();
  }

  // Пёсик: вислоухий. Уши-лопухи лежат ПОЗАДИ тела (как у котика), поэтому никогда не заходят на глаза и мордочку.
  function dogBehind(c, r, T, rot, mood = 'normal') {
    c.save();
    c.rotate(Math.sin(rot) * 0.06);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const happy = mood === 'happy' || mood === 'excited', sad = mood === 'sad' || mood === 'cry', scared = mood === 'scared';
    for (const s of [-1, 1]) {
      // радость — уши хлопают, грусть — обвисают, испуг — прижаты в стороны, обычно — чуть покачиваются
      const swing = happy ? Math.sin(T * 10 + (s > 0 ? 0.8 : 0)) * 0.16 : Math.sin(T * 2.4 + s) * 0.04;
      const out = 0.34 + swing + (sad ? -0.12 : 0) + (scared ? 0.25 : 0);
      c.save();
      c.translate(s * r * 0.66, -r * 0.84);
      c.rotate(-s * out);
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(s * r * 0.46, -r * 0.02, s * r * 0.5, r * 0.42);
      c.quadraticCurveTo(s * r * 0.54, r * (sad ? 1.12 : 0.98), s * r * 0.14, r * (sad ? 1.14 : 1.0));
      c.quadraticCurveTo(-s * r * 0.1, r * 0.9, -s * r * 0.04, r * 0.4);
      c.quadraticCurveTo(-s * r * 0.08, r * 0.14, 0, 0);
      c.closePath();
      c.fillStyle = '#8a5a2b';
      c.fill();
      c.lineWidth = r * 0.07;
      c.strokeStyle = '#5a3716';
      c.stroke();
      // складка и блик на ухе
      c.beginPath();
      c.moveTo(s * r * 0.12, r * 0.12);
      c.quadraticCurveTo(s * r * 0.34, r * 0.5, s * r * 0.3, r * 0.92);
      c.lineWidth = r * 0.035;
      c.strokeStyle = 'rgba(255,220,170,.35)';
      c.stroke();
      c.restore();
    }
    c.restore();
  }

  // Мордочка пёсика с теми же настроениями, что у котика: normal, squint, happy, sad, cry, scared, dizzy, excited.
  function dogFace(c, r, T, rot, skin, mood = 'normal', look = [0, 0]) {
    c.save();
    c.rotate(Math.sin(rot) * 0.06);
    if (mood === 'cry') c.translate(Math.sin(T * 17) * r * 0.015, 0);   // всхлипывает
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const dark = '#1b0d12', ink = '#4a2a10';
    // пятно вокруг левого глаза
    c.beginPath();
    c.ellipse(-r * 0.4, -r * 0.14, r * 0.3, r * 0.34, -0.15, 0, TAU);
    c.fillStyle = '#a8703a';
    c.fill();
    // светлая морда
    c.beginPath();
    c.ellipse(0, r * 0.36, r * 0.4, r * 0.32, 0, 0, TAU);
    c.fillStyle = '#fff3e0';
    c.fill();
    // румянец: ярче, когда доволен
    c.globalAlpha = mood === 'happy' || mood === 'excited' ? 0.8 : mood === 'scared' ? 0.15 : mood === 'sad' || mood === 'cry' ? 0.25 : 0.45;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(s * r * 0.66, r * 0.22, r * 0.11, r * 0.07, 0, 0, TAU);
      c.fillStyle = '#ff8fa0';
      c.fill();
    }
    c.globalAlpha = 1;
    const sad = mood === 'sad' || mood === 'cry';
    const blink = mood === 'squint' ? 0.9 : mood === 'scared' || mood === 'dizzy' ? 0 : catBlink(T);
    const lx = Math.max(-1, Math.min(1, look[0])) * r * 0.05, ly = Math.max(-1, Math.min(1, look[1])) * r * 0.05;
    // закружилась голова: над макушкой летают звёздочки
    if (mood === 'dizzy') {
      for (let i = 0; i < 3; i++) {
        const a = T * 4 + (i / 3) * TAU, sx = Math.cos(a) * r * 0.62, sy = -r * 1.08 + Math.sin(a) * r * 0.16;
        if (Math.sin(a) < 0) c.globalAlpha = 0.55;
        star(c, sx, sy, r * 0.17, true, a);
        c.globalAlpha = 1;
      }
    }
    for (const s of [-1, 1]) {
      const ex = s * r * 0.36, ey = -r * 0.12;
      if (mood === 'dizzy') {
        // глаза-спиральки крутятся в разные стороны
        c.beginPath();
        for (let i = 0; i <= 40; i++) {
          const k = i / 40, a = k * TAU * 2.2 + T * 9 * s, rad = r * 0.2 * k;
          const x = ex + Math.cos(a) * rad, y = ey + Math.sin(a) * rad;
          if (i) c.lineTo(x, y); else c.moveTo(x, y);
        }
        c.lineWidth = r * 0.055;
        c.strokeStyle = dark;
        c.stroke();
        continue;
      }
      if (mood === 'scared') {
        // глаза круглые от испуга, зрачки-точки, брови вверх
        c.beginPath();
        c.ellipse(ex, ey, r * 0.2, r * 0.26, 0, 0, TAU);
        c.fillStyle = '#fff';
        c.fill();
        c.lineWidth = r * 0.045;
        c.strokeStyle = ink;
        c.stroke();
        const jx = Math.sin(T * 40) * r * 0.012;
        disc(c, ex + lx * 0.6 + jx, ey + ly * 0.6, r * 0.065, dark);
        disc(c, ex + lx * 0.6 + jx - r * 0.02, ey + ly * 0.6 - r * 0.025, r * 0.02, '#fff');
        c.beginPath();
        c.moveTo(ex - s * r * 0.17, -r * 0.5);
        c.quadraticCurveTo(ex, -r * 0.6, ex + s * r * 0.17, -r * 0.5);
        c.lineWidth = r * 0.055;
        c.strokeStyle = ink;
        c.stroke();
        continue;
      }
      if (mood === 'happy') {
        // зажмурился от счастья: дуги «^ ^»
        c.beginPath();
        c.arc(ex, ey + r * 0.09, r * 0.17, Math.PI * 1.12, Math.PI * 1.88);
        c.lineWidth = r * 0.085;
        c.strokeStyle = dark;
        c.stroke();
        continue;
      }
      if (mood === 'cry') {
        // глаза крепко зажмурены: «>» слева и «<» справа, брови домиком
        c.beginPath();
        c.moveTo(ex - s * r * 0.17, ey - r * 0.17);
        c.lineTo(ex + s * r * 0.12, ey);
        c.lineTo(ex - s * r * 0.17, ey + r * 0.17);
        c.lineWidth = r * 0.08;
        c.strokeStyle = dark;
        c.stroke();
        c.beginPath();
        c.moveTo(ex - s * r * 0.22, -r * 0.44);
        c.lineTo(ex + s * r * 0.26, -r * 0.58);
        c.lineWidth = r * 0.06;
        c.strokeStyle = ink;
        c.stroke();
        continue;
      }
      // обычные глаза: тёмные, с двумя бликами; при предвкушении крупнее, со звёздочкой
      const big = mood === 'excited' ? 1.2 : 1;
      const ry = r * (sad ? 0.2 : 0.18) * big * (1 - blink * 0.9);
      c.beginPath();
      c.ellipse(ex + lx, ey + ly, r * 0.145 * big, ry, 0, 0, TAU);
      c.fillStyle = dark;
      c.fill();
      if (blink < 0.6) {
        disc(c, ex + lx - r * 0.05, ey + ly - r * 0.06, r * 0.05 * big, '#fff');
        disc(c, ex + lx + r * 0.05, ey + ly + r * 0.06, r * 0.022 * big, '#fff');
        if (mood === 'excited') star(c, ex + lx + r * 0.04, ey + ly - r * 0.01, r * 0.07 * (1 + 0.15 * Math.sin(T * 12)), true, T * 3);
      }
      // брови: чуть вверх в обычном состоянии, домиком при грусти
      c.beginPath();
      if (sad) { c.moveTo(ex - s * r * 0.2, -r * 0.42); c.lineTo(ex + s * r * 0.2, -r * 0.55); }
      else { c.moveTo(ex - s * r * 0.17, -r * 0.46); c.lineTo(ex + s * r * 0.17, -r * 0.5); }
      c.lineWidth = r * 0.06;
      c.strokeStyle = ink;
      c.stroke();
    }
    // ручьи слёз по щекам
    if (mood === 'cry') {
      for (const s of [-1, 1]) {
        const ex = s * r * 0.36, ey = -r * 0.12;
        c.beginPath();
        c.moveTo(ex, ey + r * 0.12);
        c.bezierCurveTo(ex + s * r * 0.1, ey + r * 0.45, ex + s * r * 0.3, ey + r * 0.6, s * r * 0.46, r * 1.0);
        c.lineWidth = r * 0.16;
        c.strokeStyle = '#2f9be0';
        c.stroke();
        c.lineWidth = r * 0.11;
        c.strokeStyle = '#8fdcff';
        c.stroke();
        c.beginPath();
        c.moveTo(ex - s * r * 0.02, ey + r * 0.2);
        c.bezierCurveTo(ex + s * r * 0.06, ey + r * 0.45, ex + s * r * 0.24, ey + r * 0.58, s * r * 0.42, r * 0.9);
        c.lineWidth = r * 0.033;
        c.strokeStyle = 'rgba(255,255,255,.85)';
        c.stroke();
        for (let i = 0; i < 3; i++) {
          const p = (T * 1.3 + i / 3 + (s > 0 ? 0.12 : 0)) % 1;
          c.globalAlpha = 1 - p * p;
          tearDrop(c, ex + s * r * (0.15 + 0.95 * p), ey + r * (0.15 + (-0.75 * p + 2.1 * p * p)), r * 0.08 * (1 - p * 0.3));
        }
        c.globalAlpha = 1;
      }
    }
    // большой нос
    c.beginPath();
    c.ellipse(0, r * 0.2, r * 0.14, r * 0.1, 0, 0, TAU);
    c.fillStyle = '#2b1a14';
    c.fill();
    disc(c, -r * 0.05, r * 0.17, r * 0.035, 'rgba(255,255,255,.8)');
    c.lineWidth = r * 0.045;
    c.strokeStyle = ink;
    c.beginPath();
    c.moveTo(0, r * 0.3);
    c.lineTo(0, r * 0.38);
    c.stroke();
    // рот
    if (mood === 'happy') {
      // улыбка с высунутым языком
      c.beginPath();
      c.moveTo(-r * 0.22, r * 0.4);
      c.quadraticCurveTo(0, r * 0.78, r * 0.22, r * 0.4);
      c.quadraticCurveTo(0, r * 0.47, -r * 0.22, r * 0.4);
      c.closePath();
      c.fillStyle = '#7a1d1d';
      c.fill();
      c.stroke();
      c.beginPath();
      c.ellipse(0, r * 0.64, r * 0.1, r * 0.14, 0, 0, TAU);
      c.fillStyle = '#ff7f9e';
      c.fill();
      c.beginPath();
      c.moveTo(0, r * 0.52);
      c.lineTo(0, r * 0.7);
      c.lineWidth = r * 0.025;
      c.stroke();
    } else if (mood === 'cry') {
      // широко раскрытый рот, «вопит»: открывается и закрывается
      const w = 0.5 + 0.5 * Math.sin(T * 14);
      c.beginPath();
      c.ellipse(0, r * (0.54 + w * 0.02), r * (0.15 + w * 0.02), r * (0.1 + w * 0.06), 0, 0, TAU);
      c.fillStyle = '#7a1d1d';
      c.fill();
      c.stroke();
      c.beginPath();
      c.ellipse(0, r * (0.61 + w * 0.04), r * 0.08, r * 0.045, 0, 0, TAU);
      c.fillStyle = '#ff7f9e';
      c.fill();
    } else if (mood === 'scared') {
      // рот «О»
      c.beginPath();
      c.ellipse(0, r * 0.52, r * 0.07, r * 0.1, 0, 0, TAU);
      c.fillStyle = '#7a1d1d';
      c.fill();
      c.stroke();
    } else if (mood === 'dizzy') {
      // волнистый растерянный рот
      c.beginPath();
      for (let i = 0; i <= 12; i++) {
        const k = i / 12, x = (k - 0.5) * r * 0.34, y = r * 0.47 + Math.sin(k * TAU * 1.5 + T * 6) * r * 0.032;
        if (i) c.lineTo(x, y); else c.moveTo(x, y);
      }
      c.stroke();
    } else if (mood === 'excited') {
      // открытая улыбка
      c.beginPath();
      c.moveTo(-r * 0.16, r * 0.41);
      c.quadraticCurveTo(0, r * 0.66, r * 0.16, r * 0.41);
      c.closePath();
      c.fillStyle = '#7a1d1d';
      c.fill();
      c.stroke();
    } else if (sad) {
      c.beginPath();
      c.moveTo(-r * 0.18, r * 0.52);
      c.quadraticCurveTo(0, r * 0.38, r * 0.18, r * 0.52);
      c.stroke();
    } else {
      c.beginPath();
      c.moveTo(-r * 0.2, r * 0.42);
      c.quadraticCurveTo(-r * 0.08, r * 0.52, 0, r * 0.38);
      c.quadraticCurveTo(r * 0.08, r * 0.52, r * 0.2, r * 0.42);
      c.stroke();
    }
    c.restore();
  }

  // Слеза-капля: круг с острым верхом и бликом. Рисуется в точке (x, y) размера k.
  function tearDrop(c, x, y, k) {
    c.beginPath();
    c.moveTo(x, y - k * 1.5);
    c.quadraticCurveTo(x + k * 0.2, y - k * 0.5, x + k, y);
    c.arc(x, y, k, 0, Math.PI);
    c.quadraticCurveTo(x - k * 0.2, y - k * 0.5, x, y - k * 1.5);
    c.closePath();
    c.fillStyle = '#8fdcff';
    c.fill();
    c.lineWidth = k * 0.25;
    c.strokeStyle = '#2f9be0';
    c.stroke();
    disc(c, x - k * 0.35, y, k * 0.22, '#fff');
  }

  // Мордочка с настроением: normal — следит за полётом и моргает, squint — прищур от удара,
  // happy — глаза-дуги и улыбка, sad — брови домиком и слеза, cry — зажмурился «> <», рыдает с ручьями слёз.
  // Моргание вразнобой: в каждом отрезке ~1.8 с котик моргает в случайный момент, иногда дважды подряд, иногда пропускает.
  function catBlink(T) {
    const SEG = 1.8, n = Math.floor(T / SEG), h = (k) => { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
    if (h(1) < 0.3) return 0;
    const t0 = n * SEG + h(2) * (SEG - 0.5), one = (t) => (t >= 0 && t < 0.14 ? Math.sin((t / 0.14) * Math.PI) : 0);
    return Math.max(one(T - t0), h(3) > 0.75 ? one(T - t0 - 0.24) : 0);
  }

  function catFace(c, r, T, rot, skin, mood = 'normal', look = [0, 0]) {
    c.save();
    c.rotate(Math.sin(rot) * 0.08);
    if (mood === 'cry') c.translate(Math.sin(T * 17) * r * 0.015, 0);   // всхлипывает
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // белая мордочка
    for (const s of [-1, 1]) disc(c, s * r * 0.13, r * 0.32, r * 0.19, '#fff4e0');
    // полоски на лбу
    c.strokeStyle = skin.seam;
    c.lineWidth = r * 0.075;
    for (const [dx, len] of [[-0.17, 0.2], [0, 0.3], [0.17, 0.2]]) {
      c.beginPath();
      c.moveTo(dx * r, -r * 0.76);
      c.lineTo(dx * r * 0.9, -r * (0.76 - len));
      c.stroke();
    }
    // румянец: ярче, когда доволен
    c.globalAlpha = mood === 'happy' || mood === 'excited' ? 0.85 : mood === 'scared' ? 0.2 : mood === 'sad' || mood === 'cry' ? 0.3 : 0.55;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(s * r * 0.66, r * 0.22, r * 0.12, r * 0.075, 0, 0, TAU);
      c.fillStyle = '#ff6f94';
      c.fill();
    }
    c.globalAlpha = 1;

    const blink = mood === 'squint' ? 0.9 : mood === 'scared' || mood === 'dizzy' ? 0 : catBlink(T);
    // куда смотрят зрачки: следуют за движением мяча
    const lx = Math.max(-1, Math.min(1, look[0])) * r * 0.08, ly = Math.max(-1, Math.min(1, look[1])) * r * 0.08;
    const dark = '#1b0d12';
    // закружилась голова: над макушкой летают звёздочки
    if (mood === 'dizzy') {
      for (let i = 0; i < 3; i++) {
        const a = T * 4 + (i / 3) * TAU, sx = Math.cos(a) * r * 0.62, sy = -r * 1.08 + Math.sin(a) * r * 0.16;
        if (Math.sin(a) < 0) c.globalAlpha = 0.55;
        star(c, sx, sy, r * 0.17, true, a);
        c.globalAlpha = 1;
      }
    }
    for (const s of [-1, 1]) {
      const ex = s * r * 0.37, ey = -r * 0.1;
      if (mood === 'dizzy') {
        // глаза-спиральки крутятся в разные стороны
        c.beginPath();
        for (let i = 0; i <= 40; i++) {
          const k = i / 40, a = k * TAU * 2.2 + T * 9 * s, rad = r * 0.22 * k;
          const x = ex + Math.cos(a) * rad, y = ey + Math.sin(a) * rad;
          if (i) c.lineTo(x, y); else c.moveTo(x, y);
        }
        c.lineWidth = r * 0.06;
        c.strokeStyle = dark;
        c.stroke();
        continue;
      }
      if (mood === 'scared') {
        // глаза круглые от испуга, зрачки-точки, брови вверх
        c.beginPath();
        c.ellipse(ex, ey, r * 0.28, r * 0.36, 0, 0, TAU);
        c.fillStyle = '#fff';
        c.fill();
        c.lineWidth = r * 0.05;
        c.strokeStyle = skin.seam;
        c.stroke();
        const jx = Math.sin(T * 40) * r * 0.012;
        disc(c, ex + lx * 0.6 + jx, ey + ly * 0.6, r * 0.085, dark);
        disc(c, ex + lx * 0.6 + jx - r * 0.025, ey + ly * 0.6 - r * 0.03, r * 0.025, '#fff');
        c.beginPath();
        c.moveTo(ex - r * 0.18, -r * 0.6);
        c.quadraticCurveTo(ex, -r * 0.72, ex + r * 0.18, -r * 0.6);
        c.lineWidth = r * 0.06;
        c.strokeStyle = skin.seam;
        c.stroke();
        continue;
      }
      if (mood === 'happy') {
        // зажмурился от счастья: дуги «^ ^»
        c.beginPath();
        c.arc(ex, ey + r * 0.1, r * 0.2, Math.PI * 1.12, Math.PI * 1.88);
        c.lineWidth = r * 0.085;
        c.strokeStyle = dark;
        c.stroke();
        continue;
      }
      if (mood === 'cry') {
        // глаза крепко зажмурены: «>» слева и «<» справа
        c.beginPath();
        c.moveTo(ex - s * r * 0.2, ey - r * 0.2);
        c.lineTo(ex + s * r * 0.14, ey);
        c.lineTo(ex - s * r * 0.2, ey + r * 0.2);
        c.lineWidth = r * 0.09;
        c.strokeStyle = dark;
        c.stroke();
        // брови домиком
        c.beginPath();
        c.moveTo(ex - s * r * 0.26, -r * 0.5);
        c.lineTo(ex + s * r * 0.3, -r * 0.64);
        c.lineWidth = r * 0.07;
        c.strokeStyle = skin.seam;
        c.stroke();
        continue;
      }
      const sad = mood === 'sad';
      const ry = r * (sad ? 0.3 : 0.34) * (1 - blink * 0.92);
      c.beginPath();
      c.ellipse(ex, ey, r * 0.26, ry, 0, 0, TAU);
      c.fillStyle = '#fff';
      c.fill();
      c.lineWidth = r * 0.05;
      c.strokeStyle = skin.seam;
      c.stroke();
      if (blink < 0.6) {
        const big = sad ? 1.12 : mood === 'excited' ? 1.15 : 1;
        c.beginPath();
        c.ellipse(ex + lx, ey + ly + r * (sad ? 0.04 : 0.02), r * 0.19 * big, ry * 0.8 * big, 0, 0, TAU);
        c.fillStyle = dark;
        c.fill();
        disc(c, ex + lx - r * 0.06, ey + ly - r * 0.1, r * 0.075, '#fff');
        disc(c, ex + lx + r * 0.07, ey + ly + r * 0.09, r * 0.035, '#fff');
        // предвкушение: в глазах загораются звёздочки
        if (mood === 'excited') star(c, ex + lx + r * 0.05, ey + ly - r * 0.02, r * 0.085 * (1 + 0.15 * Math.sin(T * 12)), true, T * 3);
      }
      if (sad) {
        c.beginPath();
        c.moveTo(ex - s * r * 0.2, -r * 0.46);
        c.lineTo(ex + s * r * 0.3, -r * 0.6);
        c.lineWidth = r * 0.07;
        c.strokeStyle = skin.seam;
        c.stroke();
      }
    }
    // ручьи слёз по щекам: гладкие широкие ленты с бликом и каплями, летящими в стороны
    if (mood === 'cry') {
      for (const s of [-1, 1]) {
        const ex = s * r * 0.37, ey = -r * 0.1;
        c.beginPath();
        c.moveTo(ex, ey + r * 0.12);
        c.bezierCurveTo(ex + s * r * 0.1, ey + r * 0.45, ex + s * r * 0.32, ey + r * 0.6, s * r * 0.46, r * 1.0);
        c.lineWidth = r * 0.17;
        c.strokeStyle = '#2f9be0';
        c.stroke();
        c.lineWidth = r * 0.12;
        c.strokeStyle = '#8fdcff';
        c.stroke();
        c.beginPath();
        c.moveTo(ex - s * r * 0.02, ey + r * 0.2);
        c.bezierCurveTo(ex + s * r * 0.06, ey + r * 0.45, ex + s * r * 0.26, ey + r * 0.58, s * r * 0.42, r * 0.9);
        c.lineWidth = r * 0.035;
        c.strokeStyle = 'rgba(255,255,255,.85)';
        c.stroke();
        // три крупные капли разлетаются дугой в стороны и вниз
        for (let i = 0; i < 3; i++) {
          const p = (T * 1.3 + i / 3 + (s > 0 ? 0.12 : 0)) % 1;
          c.globalAlpha = 1 - p * p;
          tearDrop(c, ex + s * r * (0.15 + 0.95 * p), ey + r * (0.15 + (-0.75 * p + 2.1 * p * p)), r * 0.085 * (1 - p * 0.3));
        }
        c.globalAlpha = 1;
      }
    }
    // носик
    c.beginPath();
    c.moveTo(-r * 0.085, r * 0.2);
    c.lineTo(r * 0.085, r * 0.2);
    c.lineTo(0, r * 0.29);
    c.closePath();
    c.fillStyle = '#ff6f94';
    c.fill();
    c.lineWidth = r * 0.045;
    c.strokeStyle = '#5c1f0a';
    c.beginPath();
    c.moveTo(0, r * 0.29);
    c.lineTo(0, r * 0.34);
    c.stroke();
    // рот
    if (mood === 'happy') {
      c.beginPath();
      c.moveTo(-r * 0.2, r * 0.38);
      c.quadraticCurveTo(0, r * 0.74, r * 0.2, r * 0.38);
      c.quadraticCurveTo(0, r * 0.45, -r * 0.2, r * 0.38);
      c.closePath();
      c.fillStyle = '#7a1d1d';
      c.fill();
      c.stroke();
      c.beginPath();
      c.ellipse(0, r * 0.55, r * 0.09, r * 0.06, 0, 0, TAU);
      c.fillStyle = '#ff8fa8';
      c.fill();
    } else if (mood === 'cry') {
      // широко раскрытый рот, «вопит»: открывается и закрывается
      const w = 0.5 + 0.5 * Math.sin(T * 14);
      c.beginPath();
      c.ellipse(0, r * (0.52 + w * 0.02), r * (0.17 + w * 0.02), r * (0.12 + w * 0.06), 0, 0, TAU);
      c.fillStyle = '#7a1d1d';
      c.fill();
      c.stroke();
      c.beginPath();
      c.ellipse(0, r * (0.6 + w * 0.04), r * 0.09, r * 0.05, 0, 0, TAU);
      c.fillStyle = '#ff8fa8';
      c.fill();
    } else if (mood === 'scared') {
      // рот «О»
      c.beginPath();
      c.ellipse(0, r * 0.5, r * 0.08, r * 0.11, 0, 0, TAU);
      c.fillStyle = '#7a1d1d';
      c.fill();
      c.stroke();
    } else if (mood === 'dizzy') {
      // волнистый растерянный рот
      c.beginPath();
      for (let i = 0; i <= 12; i++) {
        const k = i / 12, x = (k - 0.5) * r * 0.36, y = r * 0.45 + Math.sin(k * TAU * 1.5 + T * 6) * r * 0.035;
        if (i) c.lineTo(x, y); else c.moveTo(x, y);
      }
      c.stroke();
    } else if (mood === 'excited') {
      // открытая улыбка
      c.beginPath();
      c.moveTo(-r * 0.15, r * 0.39);
      c.quadraticCurveTo(0, r * 0.62, r * 0.15, r * 0.39);
      c.closePath();
      c.fillStyle = '#7a1d1d';
      c.fill();
      c.stroke();
    } else if (mood === 'sad') {
      c.beginPath();
      c.moveTo(-r * 0.17, r * 0.5);
      c.quadraticCurveTo(0, r * 0.34, r * 0.17, r * 0.5);
      c.stroke();
    } else {
      c.beginPath();
      c.moveTo(-r * 0.15, r * 0.38);
      c.quadraticCurveTo(-r * 0.04, r * 0.47, 0, r * 0.34);
      c.quadraticCurveTo(r * 0.04, r * 0.47, r * 0.15, r * 0.38);
      c.stroke();
    }
    c.restore();
  }

  // Осколок мяча: сектор от a0 до a1 с фактурой скина и тёмной кромкой разлома.
  function ballShard(c, x, y, r, skin, a0, a1, rot) {
    const size = (SPRITE_R * 2 + 8) * (r / SPRITE_R);
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    const mid = (a0 + a1) / 2, cx = -Math.cos(mid) * r * 0.45, cy = -Math.sin(mid) * r * 0.45;
    c.translate(cx, cy);
    c.beginPath();
    c.moveTo(Math.cos(mid) * r * 0.1, Math.sin(mid) * r * 0.1);
    for (let i = 0; i <= 6; i++) {
      const a = a0 + (a1 - a0) * i / 6;
      const rr2 = r * (i % 2 ? 0.94 : 1);
      c.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2);
    }
    c.closePath();
    c.save();
    c.clip();
    drawSprite(c, sprite('skin-' + skin.id, (g, R) => paintSkin(g, R, skin), true), size);
    drawSprite(c, sprite('light-' + skin.id, (g, R) => paintLight(g, R, skin)), size);
    c.restore();
    c.lineWidth = 4;
    c.lineJoin = 'round';
    c.strokeStyle = skin.seam;
    c.stroke();
    c.restore();
  }

  // Шлейф: плавная сужающаяся лента по пройденному пути. pts — от хвоста к мячу.
  function trail(c, pts, r, skin) {
    if (pts.length < 3) return;
    const head = pts[pts.length - 1], tail = pts[0];
    if (Math.hypot(head[0] - tail[0], head[1] - tail[1]) < r) return;
    const ribbon = (width, color, alpha) => {
      const left = [], right = [], n = pts.length;
      for (let i = 0; i < n; i++) {
        const p = pts[Math.max(0, i - 1)], q = pts[Math.min(n - 1, i + 1)];
        const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        const nx = -(q[1] - p[1]) / d, ny = (q[0] - p[0]) / d;
        const w = width * Math.pow(i / (n - 1), 1.3);
        left.push([pts[i][0] + nx * w, pts[i][1] + ny * w]);
        right.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
      }
      const g = c.createLinearGradient(tail[0], tail[1], head[0], head[1]);
      g.addColorStop(0, color + '00');
      g.addColorStop(1, color + alpha);
      c.beginPath();
      left.concat(right.reverse()).forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1]));
      c.closePath();
      c.fillStyle = g;
      c.fill();
    };
    c.save();
    ribbon(r * 0.92, skin.b, '99');
    c.globalCompositeOperation = 'lighter';
    ribbon(r * 0.62, skin.a, '88');
    ribbon(r * 0.26, '#ffffff', '99');
    c.restore();
  }

  function rimArc(c, x, y, from, to, color) {
    c.beginPath();
    c.ellipse(x, y, 70, 20, 0, from, to);
    c.lineWidth = 13;
    c.strokeStyle = color;
    c.stroke();
  }

  // lag — боковой занос низа сетки (сетка отстаёт от дёрнувшегося щита).
  function netPath(c, x, y, swing, lag = 0) {
    const dx = Math.sin(swing * 18) * swing * 14 + lag, low = y + 96 + swing * 18 + Math.abs(lag) * 0.25;
    c.beginPath();
    for (const i of [-1, -0.5, 0, 0.5, 1]) {
      c.moveTo(x + i * 62, y + 8 + (1 - Math.abs(i)) * 10);
      c.lineTo(x + i * 44 + dx, low + (1 - Math.abs(i)) * 10);
    }
    for (const [k, w] of [[0.4, 57], [0.72, 51], [1, 44]]) {
      const yy = y + 8 + (low - y - 8) * k;
      c.moveTo(x - w + dx * k, yy);
      c.quadraticCurveTo(x + dx * k, yy + 20, x + w + dx * k, yy);
    }
  }

  // Щит у стены (вид сбоку) в той же манере, что и фронтальный.
  // Стена с той стороны, к которой ближе кольцо.
  function wallBoard(c, x, y, flash = 0) {
    const fw = window.Physics ? window.Physics.W : 720;   // ширина поля: 720 или 1280 (горизонтально)
    const left = x <= fw / 2;
    const edge = left ? 0 : fw;
    c.save();
    c.translate(x, y);
    c.scale(left ? 1 : -1, 1);
    const shape = (pts, fill, round) => {
      c.beginPath();
      pts.forEach(([px, py], i) => c[i ? 'lineTo' : 'moveTo'](px, py));
      c.closePath();
      c.lineJoin = 'round';
      c.fillStyle = c.strokeStyle = fill;
      c.fill();
      if (round) {
        c.lineWidth = round;
        c.stroke();
      }
    };
    const line = (pts, color, w) => {
      c.beginPath();
      pts.forEach(([px, py], i) => c[i ? 'lineTo' : 'moveTo'](px, py));
      c.closePath();
      c.lineJoin = 'round';
      c.lineWidth = w;
      c.strokeStyle = color;
      c.stroke();
    };
    // от центра кольца до края поля
    const w = -Math.abs(edge - x);
    // ровный щит сбоку: узкая плита, кольцо крепится к её правой кромке в нижней трети
    const face = [[-100, -96], [-76, -96], [-76, 24], [-100, 24]];
    shape(face.map(([px, py]) => [px, py + 18]), SHADOW, 14);
    // кронштейн к стене на высоте щита
    rr(c, w - 12, -70, Math.max(24, -108 - w + 24), 70, 10);
    c.fillStyle = '#8f7bc4';
    c.fill();
    rr(c, w - 12, -70, 24, 70, 10);
    c.fillStyle = '#b9a8dc';
    c.fill();
    // толщина и белое поле
    shape([[-110, -92], [-100, -96], [-100, 24], [-110, 20]], '#b9a8dc', 14);
    shape(face, grad(c, -100, 24, '#ffffff', '#eae6fb'), 14);
    line([[-94, -86], [-82, -86], [-82, 14], [-94, 14]], '#ff4b45', 6);
    if (flash > 0.01) shape(face, `rgba(255,255,255,${Math.min(0.9, flash)})`, 14);
    // площадка крепления кольца: по центру кромки, чуть заходит на щит
    shape([[-82, -8], [-64, -8], [-64, 8], [-82, 8]], '#d92b3c', 7);
    c.restore();
  }

  // Щит лицом к игроку: простая форма, крупные цвета.
  // Дрожание щита после удара. Кольцо и сетка двигаются вместе со щитом.
  function boardWobble(hit) {
    if (!hit || hit.amp <= 0.01) return 0;
    return hit.amp * Math.exp(-hit.t * 6) * Math.cos(hit.t * 30);
  }
  function applyWobble(c, x, y, wall, hit) {
    const o = boardWobble(hit);
    if (!o) return;
    c.translate(x, y);
    if (wall) { c.translate(hit.dir * o * 34, 0); c.rotate(hit.dir * o * 0.09); }
    else { c.translate(0, o * 16); c.scale(1 + o * 0.04, 1 - o * 0.05); c.rotate(o * 0.04); }
    c.translate(-x, -y);
  }

  function hoopBack(c, x, y, wall, hit) {
    c.save();
    const flash = hit && hit.amp > 0.01 ? hit.amp * Math.exp(-hit.t * 9) : 0;
    applyWobble(c, x, y, wall, hit);
    hoopBack0(c, x, y, wall, flash);
    c.restore();
  }

  function hoopBack0(c, x, y, wall, flash = 0) {
    // тень сетки
    c.save();
    c.globalAlpha = 0.5;
    netPath(c, x, y + 42, 0);
    c.lineWidth = 9;
    c.strokeStyle = SHADOW;
    c.stroke();
    c.restore();

    if (wall) {
      wallBoard(c, x, y, flash);
      rimArc(c, x, y, Math.PI, TAU, '#a8123c');
      return;
    }

    const w = 206, h = 138, left = x - w / 2, top = y - 122;
    // тень, нижняя толщина и белое поле
    rr(c, left, top + 18, w, h, 24);
    c.fillStyle = SHADOW;
    c.fill();
    rr(c, left, top + 7, w, h, 24);
    c.fillStyle = '#b9a8dc';
    c.fill();
    rr(c, left, top, w, h, 24);
    c.fillStyle = grad(c, top, top + h, '#ffffff', '#eae6fb');
    c.fill();
    // красный кант и прицельный квадрат
    c.lineJoin = 'round';
    c.strokeStyle = '#ff4b45';
    rr(c, left + 10, top + 10, w - 20, h - 20, 16);
    c.lineWidth = 8;
    c.stroke();
    rr(c, x - 40, y - 78, 80, 60, 8);
    c.lineWidth = 8;
    c.stroke();
    // площадка крепления кольца
    rr(c, x - 28, y - 22, 56, 24, 7);
    c.fillStyle = '#d92b3c';
    c.fill();

    rimArc(c, x, y, Math.PI, TAU, '#a8123c');
  }

  // sway — занос низа сетки, когда кольцо ездит.
  function hoopFront(c, x, y, swing, wall, hit, sway = 0) {
    c.save();
    applyWobble(c, x, y, wall, hit);
    // сетка запаздывает за щитом: занос в противоположную сторону с задержкой по фазе
    let lag = 0;
    if (hit && hit.amp > 0.01) {
      const ph = hit.amp * Math.exp(-hit.t * 4.5) * Math.sin(hit.t * 26);
      lag = (wall ? -hit.dir * 34 : 10) * ph;
    }
    c.lineCap = 'round';
    netPath(c, x, y, swing, lag + sway);
    c.lineWidth = 7;
    c.strokeStyle = '#fdf3e4';
    c.stroke();
    hoopRim(c, x, y);
    c.restore();
  }

  function hoopRim(c, x, y) {
    rimArc(c, x, y, 0, Math.PI, '#ff2f36');
    c.beginPath();
    c.ellipse(x, y - 3, 70, 20, 0, 0.25, Math.PI - 0.25);
    c.lineWidth = 4;
    c.strokeStyle = '#ff7a6e';
    c.stroke();
  }

  function starPath(c, x, y, r, rot = 0) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = rot - Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 ? r * 0.52 : r;
      c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    c.closePath();
  }

  function star(c, x, y, r, on = true, rot = 0) {
    c.lineJoin = 'round';
    c.lineWidth = r * 0.22;
    starPath(c, x, y + r * 0.2, r, rot);
    c.fillStyle = c.strokeStyle = SHADOW;
    c.fill();
    if (!on) {
      starPath(c, x, y, r, rot);
      c.fillStyle = 'rgba(60,20,90,.45)';
      c.fill();
      return;
    }
    starPath(c, x, y, r, rot);
    c.fillStyle = c.strokeStyle = '#ffb400';
    c.fill();
    c.stroke();
    starPath(c, x - r * 0.04, y - r * 0.06, r * 0.66, rot);
    c.fillStyle = '#ffe027';
    c.fill();
  }

  function coin(c, x, y, r) {
    disc(c, x, y + r * 0.16, r, '#b9690a');
    disc(c, x, y, r, '#ffb300');
    disc(c, x, y, r * 0.74, '#ffd62b');
    starPath(c, x, y, r * 0.46);
    c.fillStyle = '#e08c00';
    c.fill();
  }

  // «Монета» просмотра рекламы: как обычная, только зелёная и с треугольником «играть».
  function adCoin(c, x, y, r) {
    disc(c, x, y + r * 0.16, r, '#2f6a04');
    disc(c, x, y, r, '#63a30c');
    disc(c, x, y, r * 0.74, '#8ccf26');
    c.beginPath();
    c.moveTo(x - r * 0.22, y - r * 0.38);
    c.lineTo(x + r * 0.42, y);
    c.lineTo(x - r * 0.22, y + r * 0.38);
    c.closePath();
    c.fillStyle = '#fff';
    c.fill();
  }

  // Значок «посмотреть рекламу»: белый экран с треугольником «играть» и жёлтая метка AD в углу.
  // light = true — значок стоит на светлом фоне (белое окно): плашка получает тёмную обводку и не сливается
  function adIcon(c, x, y, s, light = false) {
    const w = s * 1.3, h = s * 0.95;
    rr(c, x - w / 2, y - h / 2 + s * 0.08, w, h, s * 0.2);
    c.fillStyle = light ? INK : 'rgba(25,2,42,.35)';
    c.fill();
    rr(c, x - w / 2, y - h / 2, w, h, s * 0.2);
    c.fillStyle = '#fff';
    c.fill();
    if (light) { c.lineWidth = Math.max(3, s * 0.07); c.strokeStyle = INK; c.stroke(); }
    c.beginPath();
    c.moveTo(x - s * 0.14, y - s * 0.26);
    c.lineTo(x + s * 0.3, y);
    c.lineTo(x - s * 0.14, y + s * 0.26);
    c.closePath();
    c.fillStyle = INK;
    c.fill();
    // метка AD
    const bx = x + w / 2 - s * 0.12, by = y - h / 2 - s * 0.02, bw = s * 0.62, bh = s * 0.38;
    rr(c, bx - bw / 2, by - bh / 2 + 2, bw, bh, bh / 2);
    c.fillStyle = '#b9690a';
    c.fill();
    rr(c, bx - bw / 2, by - bh / 2, bw, bh, bh / 2);
    c.fillStyle = '#ffd21f';
    c.fill();
    text(c, 'AD', bx, by + 1, s * 0.3, INK);
  }

  function crown(c, x, y, s) {
    c.beginPath();
    [[-1, 0.5], [-1, -0.5], [-0.5, 0], [0, -0.75], [0.5, 0], [1, -0.5], [1, 0.5]]
      .forEach(([px, py], i) => c[i ? 'lineTo' : 'moveTo'](x + px * s, y + py * s));
    c.closePath();
    c.fillStyle = '#ffc21c';
    c.fill();
    c.fillStyle = '#e8920a';
    c.fillRect(x - s, y + s * 0.62, s * 2, s * 0.24);
  }

  function bomb(c, x, y, r, t) {
    disc(c, x, y + r * 0.5, r, SHADOW);
    const k = 1 + Math.sin(t * 5) * 0.03, R = r * k;
    // корпус: плоский, обводка INK, тёмный низ и светлый блик
    c.beginPath(); c.arc(x, y, R, 0, TAU);
    c.fillStyle = '#4b2a78'; c.fill();
    c.save(); c.clip();
    c.beginPath(); c.arc(x + R * 0.18, y + R * 0.22, R * 1.05, 0, TAU);
    c.arc(x, y, R * 1.6, 0, TAU, true);
    c.fillStyle = 'rgba(15,0,35,.4)'; c.fill('evenodd');
    c.restore();
    c.beginPath(); c.arc(x, y, R, 0, TAU);
    c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
    c.save(); c.translate(x - R * 0.4, y - R * 0.38); c.rotate(-0.7);
    rr(c, -R * 0.22, -R * 0.09, R * 0.44, R * 0.18, R * 0.09); c.fillStyle = 'rgba(255,255,255,.5)'; c.fill(); c.restore();
    // горловина
    const nx = x + r * 0.2, ny = y - r * 0.92;
    c.save(); c.translate(nx, ny); c.rotate(0.35);
    rr(c, -r * 0.3, -r * 0.2, r * 0.6, r * 0.34, 5); c.fillStyle = '#ffc928'; c.fill();
    c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
    c.restore();
    // фитиль
    const sx = nx + r * 0.1, sy = ny - r * 0.15;
    const ex = sx + r * 0.5 + Math.sin(t * 3) * 3, ey = sy - r * 0.55;
    c.lineCap = 'round'; c.beginPath(); c.moveTo(sx, sy);
    c.quadraticCurveTo(sx + r * 0.05, sy - r * 0.5, ex, ey);
    c.lineWidth = 9; c.strokeStyle = INK; c.stroke();
    c.lineWidth = 4; c.strokeStyle = '#ffe9b0'; c.stroke();
    // пламя: плоское, два слоя
    const f = 1 + Math.sin(t * 25) * 0.2 + Math.sin(t * 41) * 0.1;
    c.save(); c.translate(ex, ey); c.rotate(Math.sin(t * 17) * 0.2);
    const flame = (s, col, lw) => { c.beginPath(); c.moveTo(0, -s * 1.7 * f); c.bezierCurveTo(s * 1.1, -s * 0.5, s * 0.9, s * 0.6, 0, s * 0.7);
      c.bezierCurveTo(-s * 0.9, s * 0.6, -s * 1.1, -s * 0.5, 0, -s * 1.7 * f); c.fillStyle = col; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); } };
    flame(r * 0.3, '#ff6a2a', 4); flame(r * 0.17, '#ffd23a');
    c.restore();
    // искры
    for (let i = 0; i < 3; i++) {
      const p = (t * 1.6 + i / 3) % 1, a = i * 2.4 + Math.floor(t * 1.6 + i / 3) * 1.7;
      c.globalAlpha = 1 - p; disc(c, ex + Math.cos(a) * p * r * 0.7, ey - p * r * 0.5 + Math.sin(a) * p * r * 0.3, 3 * (1 - p) + 1, '#ffd34a');
    }
    c.globalAlpha = 1;
  }

  function bombOld(c, x, y, r, t) {
    disc(c, x, y + r * 0.45, r, SHADOW);
    c.strokeStyle = '#f6e3c0';
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x + r * 0.3, y - r * 0.9);
    c.quadraticCurveTo(x + r * 0.45, y - r * 1.45, x + r * 0.95, y - r * 1.2);
    c.stroke();
    star(c, x + r * 0.95, y - r * 1.2, 11 + Math.sin(t * 20) * 3, true, t * 6);
    const k = 1 + Math.sin(t * 5) * 0.04;
    disc(c, x, y, r * k, '#241238');
    c.save();
    c.translate(x + r * 0.28, y - r * 0.95);
    c.rotate(0.35);
    c.fillStyle = '#443058';
    c.fillRect(-11, -6, 22, 16);
    c.restore();
    disc(c, x + r * 0.35, y - r * 0.4, r * 0.2, '#8d6fae');
    disc(c, x + r * 0.62, y - r * 0.12, r * 0.07, '#8d6fae');
  }

  function capsule(c, s, width, color) {
    c.lineCap = 'round';
    for (const [dy, col] of [[16, SHADOW], [0, color]]) {
      c.beginPath();
      c.moveTo(s[0], s[1] + dy);
      c.lineTo(s[2], s[3] + dy);
      c.lineWidth = width;
      c.strokeStyle = col;
      c.stroke();
    }
    c.lineWidth = width * 0.2;
    c.strokeStyle = 'rgba(255,255,255,.4)';
    c.beginPath();
    c.moveTo(s[0], s[1] - width * 0.22);
    c.lineTo(s[2], s[3] - width * 0.22);
    c.stroke();
  }

  // Стенка: спортивный барьер с полосами и металлическими заглушками.
  // Подвесная платформа: барьер + шарнир-болт на оси.
  function swingBar(c, px, py, ex, ey) {
    barrier(c, [ex, ey, px, py]);
    disc(c, px, py + 3, 17, SHADOW);
    disc(c, px, py, 17, '#7d7a96');
    disc(c, px, py, 11, '#c9c5de');
    disc(c, px - 3, py - 3, 4, '#fff');
  }

  function barrier(c, seg) {
    const [x1, y1, x2, y2] = seg;
    const len = Math.hypot(x2 - x1, y2 - y1), h = 30, half = h / 2;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const body = () => rr(c, -half, -half, len + h, h, half);
    c.save();
    c.translate(x1, y1 + 15);
    c.rotate(angle);
    body();
    c.fillStyle = SHADOW;
    c.fill();
    c.restore();

    c.save();
    c.translate(x1, y1);
    c.rotate(angle);
    body();
    c.fillStyle = '#ffc928';
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = '#ff6a2a';
    for (let i = -h; i < len + h; i += 38) {
      c.beginPath();
      c.moveTo(i, half);
      c.lineTo(i + 17, half);
      c.lineTo(i + 17 + h, -half);
      c.lineTo(i + h, -half);
      c.fill();
    }
    // объём: светлый верх и тёмный низ
    c.fillStyle = 'rgba(255,255,255,.45)';
    c.fillRect(-half, -half + 4, len + h, 6);
    c.fillStyle = 'rgba(90,10,60,.28)';
    c.fillRect(-half, half - 9, len + h, 9);
    c.restore();
    body();
    c.lineWidth = 5;
    c.strokeStyle = INK;
    c.stroke();
    for (const ex of [0, len]) {
      c.beginPath();
      c.arc(ex, 0, half + 4, 0, TAU);
      fillStroke(c, '#8f7bc4', 5);
      disc(c, ex - 3, -4, 6, '#d9cdf5');
      disc(c, ex, 0, 4, INK);
    }
    c.restore();
  }

  // Обычная платформа: плоская мятная капсула без деталей.
  // Видимая толщина с обводкой = 28 (капсула столкновения, радиус 14): тело 25 + обводка 5/2 с каждой стороны.
  function block(c, seg) {
    const [x1, y1, x2, y2] = seg;
    const len = Math.hypot(x2 - x1, y2 - y1), h = 25, half = h / 2;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const body = () => rr(c, -half, -half, len + h, h, half);
    c.save();
    c.translate(x1, y1 + 13);
    c.rotate(angle);
    body();
    c.fillStyle = SHADOW;
    c.fill();
    c.restore();

    c.save();
    c.translate(x1, y1);
    c.rotate(angle);
    body();
    c.fillStyle = '#5a4a78';
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = 'rgba(20,0,40,.3)';
    c.fillRect(-half, half - 8, len + h, 8);
    c.fillStyle = 'rgba(255,255,255,.22)';
    c.fillRect(-half, -half, len + h, 5);
    c.restore();
    body();
    c.lineWidth = 5;
    c.strokeStyle = INK;
    c.lineJoin = 'round';
    c.stroke();
    c.restore();
  }

  // Смешать два цвета #rrggbb: k — доля второго.
  function mix(h1, h2, k) {
    const a = parseInt(h1.slice(1), 16), b = parseInt(h2.slice(1), 16), m = (s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
    return `rgb(${m(16)},${m(8)},${m(0)})`;
  }

  // особые кисти: цвет тела и кромки линии
  const BRUSH_BODY = { neon: '#ff6be3', ice: '#c4ecff', confetti: '#fff4e6', chalk: '#f4f1ea', galaxy: '#2b1d72' };
  const BRUSH_EDGE = { neon: '#4a0a5a', fire: '#5c1000', ice: '#2b5f95', confetti: '#5a2450', chalk: '#34314a', galaxy: '#0e0624' };

  // Линия краски: тень, тёмная кромка, тело цвета кисти и глянцевый блик сверху.
  // fx: born — когда появился каждый кусок (свежие «впрыскиваются» толще и вспыхивают),
  // done — когда линию дорисовали (по ней пробегает блеск), now — текущее время.
  function stroke(c, segs, brush, alpha = 1, fx = {}) {
    if (!segs.length) return;
    const { born, done, now = 0 } = fx;
    const rainbow = brush.color === 'rainbow', kind = brush.fx, n = segs.length;
    const body = BRUSH_BODY[kind] || brush.color;
    const segColor = (i) => (rainbow ? `hsl(${(i * 14) % 360} 95% 62%)`
      : kind === 'fire' ? `hsl(${Math.round(2 + 50 * i / Math.max(1, n - 1))} 100% ${Math.round(52 + 10 * i / Math.max(1, n - 1))}%)` : body);
    const edge = BRUSH_EDGE[kind] || (rainbow ? '#4a1760' : mix(brush.color, '#3a0d4a', 0.55));
    const perSeg = rainbow || kind === 'fire';
    c.save();
    c.globalAlpha = alpha;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const trace = (dy) => {
      c.beginPath();
      let px = null, py = null;
      for (const s of segs) {
        if (s[0] !== px || s[1] !== py) c.moveTo(s[0], s[1] + dy);
        c.lineTo(s[2], s[3] + dy);
        px = s[2];
        py = s[3];
      }
      c.stroke();
    };
    const one = (s, dy = 0) => { c.beginPath(); c.moveTo(s[0], s[1] + dy); c.lineTo(s[2], s[3] + dy); c.stroke(); };
    const age = (s) => (born && born.has(s) ? now - born.get(s) : 9);
    const pop = (s) => { const k = age(s) / 0.28; return k < 1 ? (1 - k) * (1 - k) : 0; };
    // постоянное «случайное» число куска: узор линии не дрожит от кадра к кадру
    const H = (s, k = 0) => { const v = Math.sin(s[0] * 12.9898 + s[1] * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
    const mid = (s) => [(s[0] + s[2]) / 2, (s[1] + s[3]) / 2];
    // тень
    c.strokeStyle = 'rgba(35,0,50,.25)';
    c.lineWidth = 21;
    trace(14);
    // неон светится вокруг трубки
    if (kind === 'neon') {
      c.save();
      c.globalCompositeOperation = 'lighter';
      const fl = 0.85 + 0.15 * Math.sin(now * 23) * Math.sin(now * 7);
      c.globalAlpha = alpha * 0.22 * fl;
      c.strokeStyle = '#ff4fd8';
      c.lineWidth = 46;
      trace(0);
      c.globalAlpha = alpha * 0.3 * fl;
      c.strokeStyle = '#b45cff';
      c.lineWidth = 32;
      trace(0);
      c.restore();
    }
    // кромка: свежие куски шире
    c.strokeStyle = edge;
    c.lineWidth = 24;
    trace(0);
    for (const s of segs) { const k = pop(s); if (k) { c.lineWidth = 24 + 14 * k; one(s); } }
    // тело
    c.lineWidth = kind === 'neon' ? 15 : 17;
    if (perSeg) segs.forEach((s, i) => {
      if (kind === 'fire') c.lineWidth = 17 + Math.sin(now * 17 + i * 1.3) * 2;
      c.strokeStyle = segColor(i); one(s);
    });
    else if (kind === 'chalk') {
      // мел: несколько тонких неровных проходов вместо ровной заливки
      for (let p = 0; p < 4; p++) {
        c.strokeStyle = p % 2 ? 'rgba(244,241,234,.75)' : 'rgba(255,253,246,.9)';
        c.lineWidth = 6 + p;
        for (const s of segs) {
          const j1 = (H(s, p) - 0.5) * 9, j2 = (H(s, p + 9) - 0.5) * 9;
          c.beginPath();
          c.moveTo(s[0] + j2 * 0.4, s[1] + j1);
          c.lineTo(s[2] - j1 * 0.4, s[3] + j2);
          c.stroke();
        }
      }
    } else { c.strokeStyle = body; trace(0); }
    segs.forEach((s, i) => { const k = pop(s); if (k) { c.lineWidth = 17 + 14 * k; c.strokeStyle = segColor(i); one(s); } });
    // узоры поверх тела
    if (kind === 'chalk') {
      // крошки и проплешины мела
      for (const s of segs) for (let k = 0; k < 3; k++) {
        const t = H(s, k + 20), [x, y] = [s[0] + (s[2] - s[0]) * t, s[1] + (s[3] - s[1]) * t];
        const ox = (H(s, k + 30) - 0.5) * 14, oy = (H(s, k + 40) - 0.5) * 14;
        c.fillStyle = H(s, k + 50) < 0.5 ? edge : '#fffdf6';
        c.fillRect(x + ox, y + oy, 2.5, 2.5);
      }
    } else if (kind === 'galaxy') {
      // туманность: фиолетово-голубая сердцевина и мерцающие звёзды
      c.lineWidth = 8;
      c.strokeStyle = 'rgba(160,90,255,.55)';
      trace(1);
      c.lineWidth = 3;
      c.strokeStyle = 'rgba(120,230,255,.35)';
      trace(-3);
      segs.forEach((s) => {
        for (let k = 0; k < 2; k++) {
          if (H(s, k) > 0.45) continue;
          const t = H(s, k + 3), [x, y] = [s[0] + (s[2] - s[0]) * t, s[1] + (s[3] - s[1]) * t];
          const oy = (H(s, k + 5) - 0.5) * 9, ox = (H(s, k + 6) - 0.5) * 6;
          const tw = 0.4 + 0.6 * Math.abs(Math.sin(now * 3 + H(s, k + 7) * 20));
          const r = (1.5 + H(s, k + 8) * 3) * (0.6 + tw * 0.6);
          c.fillStyle = ['#ffffff', '#ffd9fb', '#bff4ff'][Math.floor(H(s, k + 9) * 3)];
          c.globalAlpha = alpha * tw;
          c.beginPath();
          c.moveTo(x + ox, y + oy - r * 2); c.lineTo(x + ox + r * 0.5, y + oy); c.lineTo(x + ox, y + oy + r * 2); c.lineTo(x + ox - r * 0.5, y + oy);
          c.closePath();
          c.moveTo(x + ox - r * 2, y + oy); c.lineTo(x + ox, y + oy - r * 0.5); c.lineTo(x + ox + r * 2, y + oy); c.lineTo(x + ox, y + oy + r * 0.5);
          c.closePath();
          c.fill();
        }
      });
      c.globalAlpha = alpha;
    } else if (kind === 'confetti') {
      // цветные чёрточки-посыпка поперёк линии
      const cols = ['#ff3d8b', '#ffc21f', '#2fb8ff', '#4fd84a', '#9b5cff', '#ff7a1a'];
      c.lineWidth = 3.6;
      segs.forEach((s) => {
        for (let k = 0; k < 2; k++) {
          const t = H(s, k), [x, y] = [s[0] + (s[2] - s[0]) * t, s[1] + (s[3] - s[1]) * t];
          const oy = (H(s, k + 2) - 0.5) * 8, a = H(s, k + 4) * Math.PI, l = 3.5;
          c.strokeStyle = cols[Math.floor(H(s, k + 6) * cols.length)];
          c.beginPath();
          c.moveTo(x - Math.cos(a) * l, y + oy - Math.sin(a) * l);
          c.lineTo(x + Math.cos(a) * l, y + oy + Math.sin(a) * l);
          c.stroke();
        }
      });
    }
    // блик: у неона — белая жилка по центру трубки, у мела и галактики блика нет
    if (kind === 'neon' || kind === 'ice') {
      c.strokeStyle = kind === 'neon' ? 'rgba(255,240,255,.95)' : 'rgba(255,255,255,.9)';
      c.lineWidth = kind === 'neon' ? 4 : 5;
      trace(kind === 'neon' ? 0 : -3);
    } else if (kind === 'fire') {
      c.strokeStyle = 'rgba(255,250,200,.7)';
      c.lineWidth = 5;
      trace(-3);
    } else if (kind !== 'chalk' && kind !== 'galaxy') {
      c.strokeStyle = 'rgba(255,255,255,.5)';
      c.lineWidth = 5;
      trace(-4);
    }
    if (kind === 'ice') {
      // снежинки вдоль линии медленно поворачиваются
      c.lineCap = 'round';
      segs.forEach((s) => {
        if (H(s) > 0.28) return;
        const [x, y] = mid(s), r = 5 + H(s, 1) * 4, a0 = now * 0.6 + H(s, 2) * 6;
        for (const [w, col] of [[4.2, '#3f7fb8'], [2, '#ffffff']]) {
          c.lineWidth = w;
          c.strokeStyle = col;
          c.beginPath();
          for (let k = 0; k < 3; k++) {
            const a = a0 + (k * Math.PI) / 3;
            c.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
            c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
          }
          c.stroke();
        }
      });
    } else if (kind === 'fire') {
      // угольки поднимаются над линией и гаснут
      segs.forEach((s, i) => {
        if (H(s) > 0.35) return;
        const [x, y] = mid(s), ph = (now * (0.8 + H(s, 1)) + H(s, 2)) % 1;
        c.globalAlpha = alpha * (1 - ph);
        c.fillStyle = ph < 0.4 ? '#fff3a0' : '#ff8a1c';
        c.beginPath();
        c.arc(x + Math.sin(now * 5 + i) * 4, y - 10 - ph * 34, 3.4 * (1 - ph * 0.6), 0, TAU);
        c.fill();
      });
      c.globalAlpha = alpha;
    }
    // вспышка у только что нарисованного
    segs.forEach((s) => { const k = pop(s); if (k) { c.strokeStyle = `rgba(255,255,255,${0.75 * k})`; c.lineWidth = 15 + 10 * k; one(s); } });
    // блеск пробегает по линии от начала к концу, когда её дорисовали
    if (done !== undefined && now - done < 0.5) {
      const head = ((now - done) / 0.5) * 1.3 - 0.15, n = segs.length;
      segs.forEach((s, i) => {
        const v = Math.exp(-Math.pow((i / Math.max(1, n - 1) - head) * 7, 2));
        if (v < 0.05) return;
        c.strokeStyle = `rgba(255,255,255,${0.85 * v})`;
        c.lineWidth = 11 + 6 * v;
        one(s, -1);
      });
    }
    c.restore();
  }

  // Свечение на кончике пера, пока ведут линию.
  function penTip(c, x, y, brush, t) {
    const col = brush.color === 'rainbow' ? `hsl(${(t * 300) % 360} 95% 62%)` : brush.fx === 'fire' ? '#ffc21f' : brush.color;
    const r = 22 + Math.sin(t * 18) * 3;
    c.save();
    c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(x, y, 0, x, y, r * 1.8);
    g.addColorStop(0, 'rgba(255,255,255,.75)');
    g.addColorStop(0.35, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalAlpha = 0.55;
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r * 1.8, 0, TAU);
    c.fill();
    c.restore();
    disc(c, x, y, 7, '#fff');
  }

  // Значки улучшений в магазине: объёмные, с обводкой и бликами, как мячи на витрине.
  function upgradeIcon(c, id, x, y, r, t) {
    const shade = (y0, y1, a, b) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
    const paint = (fill) => { c.fillStyle = fill; c.fill(); c.lineWidth = r * 0.07; c.strokeStyle = INK; c.stroke(); };
    const gloss = (gx, gy, rx, ry, a) => { c.beginPath(); c.ellipse(gx, gy, rx, ry, a, 0, TAU); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill(); };
    const bg = { ink: ['#e6f9ff', '#9fe3ff'], magnet: ['#fff0f6', '#ffb6d6'], chest: ['#fff8dc', '#ffd978'] }[id];
    c.save();
    c.translate(x, y);
    c.lineJoin = c.lineCap = 'round';
    // светлый кружок с медленными лучами
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.fillStyle = shade(-r, r, bg[0], bg[1]);
    c.fill();
    c.save();
    c.clip();
    c.rotate(t * 0.35);
    c.fillStyle = 'rgba(255,255,255,.45)';
    for (let k = 0; k < 8; k++) { c.rotate(TAU / 8); c.beginPath(); c.moveTo(0, 0); c.lineTo(r * 1.2, -r * 0.18); c.lineTo(r * 1.2, r * 0.18); c.fill(); }
    c.restore();
    c.translate(0, Math.sin(t * 2.4) * r * 0.04);

    if (id === 'ink') {
      // капля краски с мордочкой
      c.beginPath();
      c.moveTo(0, -r * 0.78);
      c.bezierCurveTo(r * 0.2, -r * 0.45, r * 0.58, -r * 0.1, r * 0.58, r * 0.22);
      c.bezierCurveTo(r * 0.58, r * 0.88, -r * 0.58, r * 0.88, -r * 0.58, r * 0.22);
      c.bezierCurveTo(-r * 0.58, -r * 0.1, -r * 0.2, -r * 0.45, 0, -r * 0.78);
      paint(shade(-r * 0.7, r * 0.7, '#6fe3ff', '#1479e0'));
      gloss(-r * 0.27, -r * 0.04, r * 0.1, r * 0.2, 0.6);
      for (const sx of [-1, 1]) {
        disc(c, sx * r * 0.2, r * 0.24, r * 0.11, INK);
        disc(c, sx * r * 0.2 - r * 0.035, r * 0.2, r * 0.04, '#fff');
        disc(c, sx * r * 0.37, r * 0.4, r * 0.07, 'rgba(255,110,170,.7)');
      }
      c.beginPath();
      c.arc(0, r * 0.35, r * 0.1, 0.15, Math.PI - 0.15);
      c.lineWidth = r * 0.055;
      c.strokeStyle = INK;
      c.stroke();
    } else if (id === 'magnet') {
      // подкова-магнит тянет к себе звезду
      c.save();
      c.translate(-r * 0.08, r * 0.1);
      c.rotate(0.65);
      c.beginPath();
      c.moveTo(-r * 0.52, -r * 0.5);
      c.lineTo(-r * 0.52, r * 0.05);
      c.arc(0, r * 0.05, r * 0.52, Math.PI, 0, true);
      c.lineTo(r * 0.52, -r * 0.5);
      c.lineTo(r * 0.2, -r * 0.5);
      c.lineTo(r * 0.2, r * 0.05);
      c.arc(0, r * 0.05, r * 0.2, 0, Math.PI, false);
      c.lineTo(-r * 0.2, -r * 0.5);
      c.closePath();
      paint(shade(-r * 0.5, r * 0.6, '#ff6b6b', '#d3143c'));
      for (const px of [-r * 0.52, r * 0.2]) { rr(c, px, -r * 0.54, r * 0.32, r * 0.25, r * 0.05); paint(shade(-r * 0.54, -r * 0.29, '#ffffff', '#aab4d0')); }
      gloss(-r * 0.4, r * 0.05, r * 0.05, r * 0.17, 0);
      c.restore();
      const pull = (t * 0.9) % 1;
      star(c, r * (0.52 - pull * 0.14), -r * (0.5 - pull * 0.14), r * (0.27 - pull * 0.05), true, Math.sin(t * 3) * 0.3);
    } else {
      // закрытый сундук — тот же, что выпадает в игре (chest), только маленький
      chest(c, 0, -r * 0.015, r * 1.05, 0);
    }
    // искорки
    for (let k = 0; k < 2; k++) {
      const a = Math.max(0, Math.sin(t * 3 + k * 2.6)), sx = k ? r * 0.66 : -r * 0.68, sy = k ? r * 0.34 : -r * 0.4, s = r * 0.14 * a;
      c.beginPath();
      c.moveTo(sx, sy - s); c.quadraticCurveTo(sx, sy, sx + s, sy); c.quadraticCurveTo(sx, sy, sx, sy + s);
      c.quadraticCurveTo(sx, sy, sx - s, sy); c.quadraticCurveTo(sx, sy, sx, sy - s);
      c.fillStyle = '#fff';
      c.fill();
    }
    c.restore();
  }

  function icon(c, name, x, y, s, color = '#fff') {
    c.save();
    c.translate(x, y);
    c.strokeStyle = c.fillStyle = color;
    c.lineWidth = s * 0.17;
    c.lineCap = c.lineJoin = 'round';
    if (name === 'ad') {
      // экран с кнопкой «играть»
      rr(c, -s * 0.7, -s * 0.5, s * 1.4, s * 1, s * 0.16);
      c.lineWidth = s * 0.12;
      c.stroke();
      c.beginPath();
      c.moveTo(-s * 0.16, -s * 0.24);
      c.lineTo(s * 0.28, 0);
      c.lineTo(-s * 0.16, s * 0.24);
      c.closePath();
      c.fill();
      c.restore();
      return;
    }
    if (name === 'gear') {
      for (let i = 0; i < 8; i++) {
        c.rotate(TAU / 8);
        rr(c, -s * 0.13, -s * 0.68, s * 0.26, s * 0.3, s * 0.07);
        c.fill();
      }
      c.lineWidth = s * 0.28;
      c.beginPath();
      c.arc(0, 0, s * 0.34, 0, TAU);
      c.stroke();
      c.restore();
      return;
    }
    const path = (pts) => {
      c.beginPath();
      pts.forEach(([px, py], i) => c[i ? 'lineTo' : 'moveTo'](px * s, py * s));
    };
    if (name === 'menu') {
      for (const k of [-0.5, 0, 0.5]) { path([[-0.65, k], [0.65, k]]); c.stroke(); }
    } else if (name === 'retry') {
      // кольцо с просветом сверху; наконечник стоит на конце дуги и смотрит по касательной
      const r = 0.5, cy = 0.06, a0 = -Math.PI * 0.36, a1 = Math.PI * 1.2;
      c.beginPath();
      c.arc(0, cy * s, r * s, a0, a1);
      c.stroke();
      const ex = Math.cos(a1) * r, ey = cy + Math.sin(a1) * r, tx = -Math.sin(a1), ty = Math.cos(a1), nx = Math.cos(a1), ny = Math.sin(a1);
      c.save();
      c.lineJoin = 'round';
      c.lineWidth = s * 0.08;
      path([[ex + tx * 0.34, ey + ty * 0.34], [ex + nx * 0.27 - tx * 0.04, ey + ny * 0.27 - ty * 0.04], [ex - nx * 0.27 - tx * 0.04, ey - ny * 0.27 - ty * 0.04]]);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    } else if (name === 'sound' || name === 'mute') {
      path([[-0.65, -0.22], [-0.35, -0.22], [0.02, -0.58], [0.02, 0.58], [-0.35, 0.22], [-0.65, 0.22]]);
      c.closePath();
      c.fill();
      if (name === 'sound') {
        for (const k of [0.3, 0.6]) {
          c.beginPath();
          c.arc(0.05 * s, 0, s * k, -0.8, 0.8);
          c.stroke();
        }
      } else {
        path([[0.28, -0.25], [0.72, 0.25]]); c.stroke();
        path([[0.72, -0.25], [0.28, 0.25]]); c.stroke();
      }
    } else if (name === 'back') {
      path([[0.2, -0.5], [-0.32, 0], [0.2, 0.5]]);
      c.stroke();
    } else if (name === 'bulb') {
      // лампочка-подсказка: колба, цоколь, лучики
      c.beginPath();
      c.arc(0, -0.1 * s, 0.3 * s, Math.PI * 0.8, Math.PI * 2.2);
      c.lineTo(0.12 * s, 0.25 * s);
      c.lineTo(-0.12 * s, 0.25 * s);
      c.closePath();
      c.fill();
      c.lineWidth = s * 0.09;
      c.beginPath(); c.moveTo(-0.12 * s, 0.34 * s); c.lineTo(0.12 * s, 0.34 * s); c.stroke();
      c.beginPath(); c.moveTo(-0.08 * s, 0.43 * s); c.lineTo(0.08 * s, 0.43 * s); c.stroke();
      for (const a of [-2.4, -1.57, -0.74]) {
        c.beginPath();
        c.moveTo(Math.cos(a) * 0.4 * s, -0.1 * s + Math.sin(a) * 0.4 * s);
        c.lineTo(Math.cos(a) * 0.52 * s, -0.1 * s + Math.sin(a) * 0.52 * s);
        c.stroke();
      }
    } else if (name === 'next') {
      path([[-0.2, -0.5], [0.32, 0], [-0.2, 0.5]]);
      c.stroke();
    } else if (name === 'close') {
      path([[-0.45, -0.45], [0.45, 0.45]]); c.stroke();
      path([[0.45, -0.45], [-0.45, 0.45]]); c.stroke();
    } else if (name === 'shop') {
      path([[-0.62, -0.08], [0.62, -0.08], [0.45, 0.65], [-0.45, 0.65]]);
      c.closePath();
      c.stroke();
      path([[-0.35, -0.08], [-0.05, -0.62]]); c.stroke();
      path([[0.35, -0.08], [0.05, -0.62]]); c.stroke();
    } else if (name === 'brush') {
      c.rotate(0.7);
      rr(c, -s * 0.17, -s * 0.8, s * 0.34, s * 0.85, s * 0.17);
      c.fill();
      path([[-0.24, 0.16], [0.24, 0.16], [0.2, 0.45], [0, 0.72], [-0.2, 0.45]]);
      c.closePath();
      c.fill();
    } else if (name === 'gift') {
      rr(c, -s * 0.55, -s * 0.15, s * 1.1, s * 0.75, s * 0.1);
      c.stroke();
      path([[-0.68, -0.2], [0.68, -0.2]]); c.stroke();
      path([[0, -0.2], [0, 0.6]]); c.stroke();
      path([[0, -0.25], [-0.38, -0.62], [-0.2, -0.25], [0, -0.25], [0.38, -0.62], [0.2, -0.25]]); c.stroke();
    } else if (name === 'grid') {
      for (const ix of [-0.55, 0.1]) for (const iy of [-0.55, 0.1]) {
        rr(c, ix * s, iy * s, s * 0.45, s * 0.45, s * 0.1);
        c.fill();
      }
    } else if (name === 'record') {
      crown(c, 0, 0, s * 0.65);
    } else if (name === 'tasks') {
      rr(c, -s * 0.55, -s * 0.68, s * 1.1, s * 1.36, s * 0.14);
      c.stroke();
      for (const k of [-0.3, 0.05, 0.4]) {
        path([[-0.3, k], [-0.18, k + 0.1], [0.0, k - 0.1]]); c.stroke();
        path([[0.12, k], [0.32, k]]); c.stroke();
      }
    } else if (name === 'eraser') {
      c.rotate(-0.6);
      rr(c, -s * 0.6, -s * 0.3, s * 1.2, s * 0.6, s * 0.12);
      c.stroke();
      rr(c, -s * 0.6, -s * 0.3, s * 0.45, s * 0.6, s * 0.12);
      c.fill();
    } else if (name === 'ink') {
      c.beginPath();
      c.moveTo(0, -s * 0.7);
      c.bezierCurveTo(s * 0.55, -s * 0.05, s * 0.55, s * 0.6, 0, s * 0.6);
      c.bezierCurveTo(-s * 0.55, s * 0.6, -s * 0.55, -s * 0.05, 0, -s * 0.7);
      c.fill();
    } else if (name === 'skip') {
      path([[-0.5, -0.45], [-0.05, 0], [-0.5, 0.45]]); c.stroke();
      path([[0.05, -0.45], [0.5, 0], [0.05, 0.45]]); c.stroke();
    } else if (name === 'lock') {
      rr(c, -s * 0.48, -s * 0.1, s * 0.96, s * 0.72, s * 0.12);
      c.fill();
      c.beginPath();
      c.arc(0, -s * 0.12, s * 0.3, Math.PI, TAU);
      c.stroke();
    } else if (name === 'up') {
      path([[0, 0.55], [0, -0.45]]); c.stroke();
      path([[-0.4, -0.08], [0, -0.55], [0.4, -0.08]]); c.stroke();
    } else if (name === 'cal') {
      rr(c, -s * 0.6, -s * 0.48, s * 1.2, s * 1.08, s * 0.14);
      c.stroke();
      path([[-0.6, -0.15], [0.6, -0.15]]); c.stroke();
      path([[-0.3, -0.7], [-0.3, -0.35]]); c.stroke();
      path([[0.3, -0.7], [0.3, -0.35]]); c.stroke();
      starPath(c, 0, s * 0.22, s * 0.26, 0);
      c.fill();
    }
    c.restore();
  }

  const COLORS = {
    green: ['#63a30c', '#4a7d06'],
    yellow: ['#f08a00', '#bd6600'],
    blue: ['#2378e6', '#1759b4'],
    pink: ['#9b2cf5', '#7618c2'],
    gray: ['#8f8a9e', '#6c6779'],
    lime: ['#8fb81c', '#708f10'],
    teal: ['#19c3b1', '#0f9082'],
    red: ['#f0508c', '#b82f66'],
    close: ['#ff3b3b', '#b8222a'],
    white: ['#ffffff', '#b9b3cc'],
    dark: ['#3b2a6b', '#241846'],
    sky: ['#5fd4ff', '#2c9fd0'],
  };

  function button(c, b, pressed) {
    const { x, y, w, h, color = 'green' } = b;
    const [face, edge] = COLORS[color];
    const off = pressed ? 5 : 0;
    const r = b.round ? Math.min(w, h) / 2 : Math.min(26, h / 4);
    rr(c, x, y + 7, w, h, r);
    c.fillStyle = edge;
    c.fill();
    rr(c, x, y + off, w, h, r);
    c.fillStyle = face;
    c.fill();
  }

  // Белая карточка с тёмной шапкой, как окна оригинала.
  function panel(c, x, y, w, h, header = 0) {
    rr(c, x, y + 12, w, h, 40);
    c.fillStyle = SHADOW;
    c.fill();
    rr(c, x, y, w, h, 40);
    c.fillStyle = '#fff';
    c.fill();
    if (!header) return;
    c.save();
    c.clip();
    const g = c.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#0e0d0f');
    g.addColorStop(1, '#47454c');
    c.fillStyle = g;
    c.fillRect(x, y, w, header);
    c.restore();
  }

  // Грустная мордочка поверх мяча: брови домиком, глаза вниз, слеза.
  function sadFace(c, x, y, r, t) {
    c.save();
    c.translate(x, y);
    c.lineCap = 'round';
    for (const s of [-1, 1]) {
      disc(c, s * r * 0.32, -r * 0.1, r * 0.2, '#fff');
      disc(c, s * r * 0.3, -r * 0.04, r * 0.11, INK);
      disc(c, s * r * 0.33, -r * 0.08, r * 0.035, '#fff');
      c.beginPath();
      c.moveTo(s * r * 0.14, -r * 0.46);
      c.lineTo(s * r * 0.52, -r * 0.32);
      c.lineWidth = r * 0.09;
      c.strokeStyle = INK;
      c.stroke();
    }
    c.beginPath();
    c.arc(0, r * 0.55, r * 0.27, Math.PI * 1.18, Math.PI * 1.82);
    c.lineWidth = r * 0.1;
    c.strokeStyle = INK;
    c.stroke();
    // слеза набухает, стекает и тает
    const k = (t * 0.6) % 1;
    const ty = r * (0.14 + k * 0.7), tr = r * 0.09 * Math.min(1, k * 4);
    c.globalAlpha = Math.min(1, (1 - k) * 3);
    disc(c, r * 0.42, ty, tr, '#6fd0ff');
    c.beginPath();
    c.moveTo(r * 0.42 - tr * 0.9, ty - tr * 0.4);
    c.lineTo(r * 0.42, ty - tr * 2.2);
    c.lineTo(r * 0.42 + tr * 0.9, ty - tr * 0.4);
    c.fillStyle = '#6fd0ff';
    c.fill();
    c.restore();
  }

  // Сундук (вариант Codex v2): один силуэт с одной тёмной обводкой, крышка-купол на задней петле.
  // open 0..1 — крышка откидывается назад до ~110°, видна её внутренняя сторона (доски темнее),
  // в проёме горкой поднимаются монеты и золотое свечение; в закрытом сундуке монет нет.
  function chest(c, x, y, s, open = 0) {
    open = Math.max(0, Math.min(1, Number(open) || 0));
    const INK = '#4a1d3f';
    const OUTLINE = 2.6;
    const hingeY = -40;
    const seamY = -4;
    const angle = open * Math.PI * 110 / 180;
    const projected = Math.cos(angle) - 0.6 * Math.sin(angle);
    const reveal = open * open * (3 - 2 * open);
    c.save();
    c.translate(x, y);
    c.scale(s / 100, s / 100);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const fill = (color) => { c.fillStyle = color; c.fill(); };
    const stroke = (color = INK, width = OUTLINE) => { c.strokeStyle = color; c.lineWidth = width; c.stroke(); };
    function bodyPath() {
      c.beginPath();
      // верхние углы почти прямые: крышка (закрытая и открытая) прилегает без щелей
      c.moveTo(-46, -35);
      c.quadraticCurveTo(-46, -40, -41, -40);
      c.lineTo(41, -40);
      c.quadraticCurveTo(46, -40, 46, -35);
      c.lineTo(46, 35);
      c.quadraticCurveTo(46, 48, 33, 48);
      c.lineTo(-33, 48);
      c.quadraticCurveTo(-46, 48, -46, 35);
      c.closePath();
    }
    function frontPath() {
      c.beginPath();
      c.moveTo(-46, seamY);
      c.lineTo(46, seamY);
      c.lineTo(46, 35);
      c.quadraticCurveTo(46, 48, 33, 48);
      c.lineTo(-33, 48);
      c.quadraticCurveTo(-46, 48, -46, 35);
      c.closePath();
    }
    // открытая крышка: рисуется ДО корпуса, нижний край прячется за задней стенкой (крышка «сидит» на петлях)
    const drawOpenLid = () => {
      // открытая крышка: откинута назад за вертикаль. Ровный край — у петли (верх корпуса), купол — сверху,
      // дальний край чуть уже (наклон от камеры). Видна внутренняя сторона: тёмные доски, кромка толщины по куполу.
      const k = Math.min(1, -projected / 0.9);
      const y1 = hingeY - 40 * k, dome = 9 * k;
      const shape = (inset) => {
        const hw0 = 46 - inset, hw1 = 43 - inset, top = y1 + inset * 0.9;
        c.beginPath();
        c.moveTo(-hw0, hingeY + 8);
        c.lineTo(-hw1, top + 6 * k);
        c.quadraticCurveTo(-hw1, top - dome, -hw1 + 18, top - dome);
        c.lineTo(hw1 - 18, top - dome);
        c.quadraticCurveTo(hw1, top - dome, hw1, top + 6 * k);
        c.lineTo(hw0, hingeY + 8);
        c.closePath();
      };
      // кромка (толщина крышки) — светлое дерево снаружи
      shape(0);
      fill('#f3a235');
      // внутренняя сторона: темнее, к петле ещё темнее (тень)
      shape(5);
      const ig = c.createLinearGradient(0, y1 - dome, 0, hingeY);
      ig.addColorStop(0, '#b7642f');
      ig.addColorStop(1, '#7c3a26');
      c.fillStyle = ig;
      c.fill();
      c.save();
      shape(5);
      c.clip();
      // доски
      for (const f of [0.38, 0.7]) {
        const yy = hingeY - (hingeY - (y1 - dome)) * f;
        c.beginPath();
        c.moveTo(-46, yy);
        c.lineTo(46, yy);
        stroke('#6a2f22', 1.3);
      }
      // ремни изнутри — приглушённое золото
      for (const xx of [-33, 23]) {
        c.fillStyle = '#d9962c';
        c.fillRect(xx, y1 - dome - 4, 10, hingeY - y1 + dome + 4);
        c.fillStyle = '#f0bd4a';
        c.fillRect(xx, y1 - dome - 4, 2.2, hingeY - y1 + dome + 4);
      }
      // свет из сундука падает на нижнюю часть крышки
      const lg = c.createLinearGradient(0, hingeY, 0, hingeY - 22);
      lg.addColorStop(0, `rgba(255,214,90,${0.45 * reveal})`);
      lg.addColorStop(1, 'rgba(255,214,90,0)');
      c.fillStyle = lg;
      c.fillRect(-46, hingeY - 22, 92, 22);
      c.restore();
      shape(0);
      stroke();
    };
    if (projected < -0.018) drawOpenLid();
    // корпус: единый силуэт, тёмное нутро без вложенных рамок
    bodyPath();
    fill('#a9572c');
    c.save();
    bodyPath();
    c.clip();
    c.beginPath();
    c.moveTo(-41, 4);
    c.lineTo(-41, -25);
    c.quadraticCurveTo(-41, -35, -30, -35);
    c.lineTo(30, -35);
    c.quadraticCurveTo(41, -35, 41, -25);
    c.lineTo(41, 4);
    c.closePath();
    fill('#352035');
    if (open > 0) {
      c.save();
      c.globalAlpha *= reveal;
      const glow = c.createRadialGradient(0, -8, 2, 0, -8, 36);
      glow.addColorStop(0, 'rgba(255,211,73,.7)');
      glow.addColorStop(1, 'rgba(255,173,32,0)');
      c.fillStyle = glow;
      c.fillRect(-41, -35, 82, 40);
      // горка монет поднимается из-за передней стенки
      c.translate(0, (1 - reveal) * 24);
      for (const [mx, my, r] of [[-29, -6, 7], [-17, -12, 8], [-3, -16, 8], [12, -13, 8], [27, -7, 7], [-24, 1, 8], [-9, -3, 9], [8, -2, 9], [23, 2, 8]]) coin(c, mx, my, r);
      c.restore();
    }
    c.restore();
    // передняя стенка
    frontPath();
    fill('#e77c25');
    c.save();
    frontPath();
    c.clip();
    c.fillStyle = '#ce6026';
    c.fillRect(-46, 30, 92, 18);
    for (const yy of [13, 30]) {
      c.beginPath();
      c.moveTo(-44, yy);
      c.lineTo(44, yy);
      stroke('#a94b2b', 1.3);
    }
    for (const xx of [-33, 23]) {
      c.fillStyle = '#ffc438';
      c.fillRect(xx, seamY, 10, 52);
      c.fillStyle = '#ffe17a';
      c.fillRect(xx, seamY, 2.2, 49);
      disc(c, xx + 5, 35, 1.7, '#ac622b');
    }
    c.restore();
    bodyPath();
    stroke();
    // единственный шов между крышкой и передней стенкой
    c.beginPath();
    c.moveTo(-45, seamY);
    c.lineTo(45, seamY);
    stroke();
    // петли: металлические накладки на стыке задней стенки и крышки (видны, когда крышка открыта)
    if (projected < -0.018) {
      const k = Math.min(1, -projected / 0.9);
      for (const hx of [-30, 30]) {
        rr(c, hx - 7, hingeY - 9 * k, 14, 9 * k + 7, 3);
        fill('#8d8aa6');
        stroke(INK, 2);
        c.beginPath();
        c.moveTo(hx - 7, hingeY);
        c.lineTo(hx + 7, hingeY);
        stroke(INK, 1.6);
        disc(c, hx, hingeY - 4.5 * k, 1.6, '#4a4660');
        disc(c, hx, hingeY + 3.5, 1.6, '#4a4660');
      }
    }
    // крышка вокруг неподвижной задней петли; проецируем координаты, а не контекст — толщина контура постоянна
    const ly = (v) => hingeY + v * projected;
    const move = (px, v) => c.moveTo(px, ly(v));
    const line = (px, v) => c.lineTo(px, ly(v));
    const quad = (qx, qv, px, v) => c.quadraticCurveTo(qx, ly(qv), px, ly(v));
    function lidPath() {
      c.beginPath();
      move(-46, 36);
      line(-46, 12);
      quad(-46, -4, -28, -4);
      line(28, -4);
      quad(46, -4, 46, 12);
      line(46, 36);
      c.closePath();
    }
    function lidRect(px, v, w, h, color) {
      c.beginPath();
      move(px, v);
      line(px + w, v);
      line(px + w, v + h);
      line(px, v + h);
      c.closePath();
      fill(color);
    }
    if (projected > 0.018) {
      const inside = false;
      lidPath();
      fill(inside ? '#b96b32' : '#f3a235');
      c.save();
      lidPath();
      c.clip();
      // доски: внутри чуть темнее
      lidRect(-46, 10, 92, 13, inside ? '#c57a39' : '#f8af3c');
      lidRect(-46, 23, 92, 13, inside ? '#ac5b2e' : '#e88a29');
      for (const v of [10, 23]) {
        c.beginPath();
        move(-46, v);
        line(46, v);
        stroke(inside ? '#86422d' : '#be622b', 1.2);
      }
      // два ремня
      for (const xx of [-33, 23]) {
        lidRect(xx, -5, 10, 42, inside ? '#efb337' : '#ffc438');
        lidRect(xx, -5, 2.2, 42, '#ffe17a');
        c.beginPath();
        c.ellipse(xx + 5, ly(27), 1.6, Math.max(0.3, 1.6 * Math.abs(projected)), 0, 0, Math.PI * 2);
        fill('#ac622b');
      }
      // короткий блик только на наружной стороне
      if (!inside) {
        c.beginPath();
        move(-17, 3);
        line(10, 3);
        stroke('#ffd575', 1.7);
      }
      c.restore();
      lidPath();
      stroke();
    } else if (projected < -0.018) {
      // открытая крышка нарисована раньше корпуса (позади него)
    } else {
      // вид ребром — одна тёмная линия
      c.beginPath();
      c.moveTo(-46, hingeY);
      c.lineTo(46, hingeY);
      stroke();
    }
    // замок на корпусе, закрывает середину шва
    rr(c, -8, -9, 16, 22, 4);
    fill('#ffcd43');
    stroke(INK, 2);
    c.beginPath();
    c.moveTo(-4, -5);
    c.lineTo(4, -5);
    stroke('#ffe998', 1.6);
    disc(c, 0, 1, 2.5, INK);
    c.beginPath();
    c.moveTo(-1.3, 2);
    c.lineTo(-2, 7);
    c.lineTo(2, 7);
    c.lineTo(1.3, 2);
    c.closePath();
    fill(INK);
    c.restore();
  }

  // Палец-подсказка.
  function hand(c, x, y) {
    c.save();
    c.translate(x, y);
    c.rotate(-0.5);
    rr(c, -24, 16, 48, 128, 24);
    c.fillStyle = SHADOW;
    c.fill();
    const g = c.createLinearGradient(0, 0, 0, 150);
    g.addColorStop(0, '#ffbe9c');
    g.addColorStop(0.55, '#f7a181');
    g.addColorStop(1, 'rgba(247,161,129,0)');
    rr(c, -27, -6, 54, 160, 27);
    c.fillStyle = g;
    c.fill();
    rr(c, -16, 3, 32, 40, 15);
    c.fillStyle = '#ffd9cc';
    c.fill();
    c.restore();
  }

  // Шипы: металлическая планка с треугольными зубьями в обводке.
  // Зубья смотрят влево от направления отрезка (слева направо — вверх, сверху вниз — вправо).
  // Балка пресса: крепление на стене, два гидроцилиндра со штоками до планки шипов.
  function pressBeam(c, s, base, len, ang) {
    const o = Math.hypot(s[0] - base[0], s[1] - base[1]);
    const d = o + 44;   // до стены (база стоит у края экрана)
    const draw = (dy, shadow) => {
      c.save();
      c.translate(s[0], s[1] + dy);
      c.rotate(ang);
      for (const u of [0.22, 0.78]) {
        const x = len * u;
        // шток
        rr(c, x - 6, 6, 12, d - 6, 5);
        if (shadow) { c.fillStyle = SHADOW; c.fill(); }
        else {
          fillStroke(c, '#d9d3ea', 4);
          c.fillStyle = 'rgba(255,255,255,.6)';
          c.fillRect(x - 3, 10, 3, d - 14);
        }
        // цилиндр у стены
        rr(c, x - 13, d - 46, 26, 52, 8);
        if (shadow) { c.fillStyle = SHADOW; c.fill(); }
        else fillStroke(c, '#6b5a99', 5);
      }
      // балка-крепление на стене
      rr(c, -14, d - 8, len + 28, 26, 9);
      if (shadow) { c.fillStyle = SHADOW; c.fill(); }
      else {
        fillStroke(c, '#8f7bc4', 5);
        for (const x of [4, len - 4]) disc(c, x, d + 5, 4, '#d9cdf5');
      }
      c.restore();
    };
    draw(14, true);
    draw(0, false);
  }

  // base — исходная планка пресса (s со сдвигом и периодом): за планкой рисуется балка-поршень до стены.
  function spikes(c, s, base) {
    const [x1, y1, x2, y2] = s;
    const len = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1);
    if (base && base[5]) pressBeam(c, s, base, len, ang);
    const n = Math.max(2, Math.round(len / 28)), step = len / n;
    const tooth = (a) => {
      c.beginPath();
      c.moveTo(a + 1, -2);
      c.lineTo(a + step / 2, -24);
      c.lineTo(a + step - 1, -2);
      c.closePath();
    };
    const draw = (dy, shadow) => {
      c.save();
      c.translate(x1, y1 + dy);
      c.rotate(ang);
      c.lineJoin = 'round';
      c.lineCap = 'round';
      if (shadow) {
        rr(c, -8, -4, len + 16, 16, 8);
        for (let i = 0; i < n; i++) {
          const a = i * step;
          c.moveTo(a + 1, -2);
          c.lineTo(a + step / 2, -24);
          c.lineTo(a + step - 1, -2);
          c.closePath();
        }
        c.fillStyle = SHADOW;
        c.fill();
        c.restore();
        return;
      }
      // зубья: светлая грань, тёмная грань, ребро посередине, обводка и острый блик
      for (let i = 0; i < n; i++) {
        const a = i * step, tip = a + step / 2;
        tooth(a);
        c.fillStyle = '#e4f3ff';
        c.fill();
        c.beginPath();
        c.moveTo(tip, -24);
        c.lineTo(a + step - 1, -2);
        c.lineTo(a + step * 0.43, -2);
        c.closePath();
        c.fillStyle = '#8a80ac';
        c.fill();
        c.beginPath();
        c.moveTo(tip, -24);
        c.lineTo(a + step * 0.62, -2);
        c.lineTo(a + step * 0.43, -2);
        c.closePath();
        c.fillStyle = '#b7c6e0';
        c.fill();
        tooth(a);
        c.strokeStyle = INK;
        c.lineWidth = 4;
        c.stroke();
        c.beginPath();
        c.moveTo(tip - step * 0.035, -18);
        c.lineTo(a + step * 0.27, -6);
        c.lineTo(a + step * 0.39, -7);
        c.closePath();
        c.fillStyle = '#ffffff';
        c.fill();
      }
      // планка: фиолетовый металл
      rr(c, -8, -4, len + 16, 16, 8);
      c.fillStyle = '#6b5a99';
      c.fill();
      c.save();
      c.clip();
      c.fillStyle = '#45345f';
      c.fillRect(-8, 7, len + 16, 5);
      c.fillStyle = '#b9a8e0';
      c.fillRect(-8, -4, len + 16, 3);
      c.restore();
      rr(c, -8, -4, len + 16, 16, 8);
      c.strokeStyle = INK;
      c.lineWidth = 5;
      c.stroke();
      c.restore();
    };
    draw(14, true);
    draw(0, false);
  }

  // Батут: упругое бирюзовое полотно на раме с ножками и пружинами.
  // dip 0..1 — полотно прогибается после отскока.
  function trampoline(c, s, dip = 0) {
    // полотно всегда сверху: точки упорядочены слева направо
    const [x1, y1, x2, y2] = s[0] <= s[2] ? s : [s[2], s[3], s[0], s[1]];
    const len = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1);
    c.save();
    c.translate(x1, y1);
    c.rotate(ang);
    c.lineCap = c.lineJoin = 'round';
    // тень
    rr(c, -18, 28, len + 36, 22, 11);
    c.fillStyle = SHADOW;
    c.fill();
    // пружины между рамой и полотном
    const springs = Math.max(3, Math.round(len / 40));
    for (let i = 0; i <= springs; i++) {
      const sx = 8 + (len - 16) * i / springs;
      c.beginPath();
      c.moveTo(sx, 16);
      for (let k = 1; k <= 4; k++) c.lineTo(sx + (k % 2 ? 6 : -6), 16 - k * 4 + dip * k * 1.6);
      c.lineWidth = 9; c.strokeStyle = INK; c.stroke();
      c.lineWidth = 5; c.strokeStyle = '#ffc928'; c.stroke();
    }
    // рама
    rr(c, -18, 12, len + 36, 22, 11);
    fillStroke(c, '#8f7bc4', 5);
    c.fillStyle = 'rgba(255,255,255,.35)';
    c.fillRect(-8, 16, len + 16, 5);
    // полотно: толстое, прогибается дугой
    const sag = dip * 20;
    const mat = () => {
      c.beginPath();
      c.moveTo(-6, -18);
      c.quadraticCurveTo(len / 2, -18 + sag * 2, len + 6, -18);
      c.lineTo(len + 6, 0);
      c.quadraticCurveTo(len / 2, sag * 2, -6, 0);
      c.closePath();
    };
    mat();
    fillStroke(c, '#2fe0d0', 5);
    c.save();
    mat();
    c.clip();
    c.fillStyle = '#1fb5a8';
    c.fillRect(-10, -6 + sag, len + 20, 10);
    c.restore();
    c.beginPath();
    c.moveTo(12, -12);
    c.quadraticCurveTo(len / 2, -12 + sag * 2, len - 12, -12);
    c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.75)'; c.stroke();
    for (const ex of [-8, len + 8]) {
      c.beginPath(); c.arc(ex, -8, 12, 0, TAU);
      fillStroke(c, '#ffc928', 5);
      disc(c, ex - 3, -11, 4, '#fff3b0');
    }
    c.restore();
  }

  // Курсор: белая мультяшная стрелка со скруглёнными углами, толстой обводкой и объёмом. Кончик в (x, y).
  function marker(c, x, y, color, press = 0) {
    const k = 1.55 * (1 - press * 0.14);
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    c.rotate(-0.08);
    const arrow = () => {
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, 27);
      c.quadraticCurveTo(0, 30, 3, 28);
      c.lineTo(8, 23);
      c.lineTo(12.5, 32);
      c.quadraticCurveTo(14, 34.5, 16.5, 33.2);
      c.lineTo(18.5, 32.2);
      c.quadraticCurveTo(21, 31, 19.8, 28.4);
      c.lineTo(15.5, 19.8);
      c.lineTo(22, 19.6);
      c.quadraticCurveTo(25, 19.4, 23, 17);
      c.closePath();
    };
    c.lineJoin = 'round';
    // тень
    c.save(); c.translate(2.5, 4.5); arrow(); c.fillStyle = SHADOW; c.fill(); c.restore();
    arrow();
    c.lineWidth = 4.2;
    c.strokeStyle = INK;
    c.stroke();
    c.fillStyle = grad(c, 0, 34, '#ffffff', '#e4dcf7');
    c.fill();
    // блик
    c.beginPath();
    c.moveTo(3, 6);
    c.lineTo(3, 18);
    c.lineWidth = 2.4;
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(255,255,255,.95)';
    c.stroke();
    c.restore();
  }

  // Пунктирная дуга-стрелка из точки a в точку b через опорную точку q.
  function arrow(c, a, q, b, offset = 0) {
    c.setLineDash([34, 15]);
    c.lineDashOffset = -offset;
    c.lineWidth = 12;
    c.lineCap = 'butt';
    c.strokeStyle = '#fff';
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.quadraticCurveTo(q[0], q[1], b[0], b[1]);
    c.stroke();
    c.setLineDash([]);
    const ang = Math.atan2(b[1] - q[1], b[0] - q[0]);
    c.save();
    c.translate(b[0], b[1]);
    c.rotate(ang);
    c.beginPath();
    c.moveTo(28, 0);
    c.lineTo(-2, -20);
    c.lineTo(-2, 20);
    c.fillStyle = '#fff';
    c.fill();
    c.restore();
  }

  // ---------- механики миров ----------
  // Те же правила, что у барьеров и батутов: плотные объекты, обводка INK 5px,
  // тень SHADOW сдвинута вниз, палитра — жёлтый, фиолетовый металл, бирюза.
  const box = (r) => [Math.min(r[0], r[2]), Math.min(r[1], r[3]), Math.abs(r[2] - r[0]), Math.abs(r[3] - r[1])];
  const outlined = (c, draw, fill, lw = 5) => { draw(); c.fillStyle = fill; c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); };

  // Ветер: полупрозрачная зона, по ней бегут белые шевроны по направлению ветра.
  function wind(c, r, t) {
    const [x, y, w, h] = box(r);
    const ax = r[4], ay = r[5], ang = Math.atan2(ay, ax);
    c.save();
    rr(c, x, y, w, h, 28);
    c.fillStyle = 'rgba(160,220,255,.13)';
    c.fill();
    c.setLineDash([18, 14]);
    c.lineDashOffset = -t * 30;
    c.lineWidth = 4;
    c.strokeStyle = 'rgba(200,235,255,.45)';
    c.stroke();
    c.setLineDash([]);
    c.clip();
    const step = 90, run = (t * 160) % step;
    const cx = x + w / 2, cy = y + h / 2, R = Math.hypot(w, h) / 2 + step;
    c.translate(cx, cy);
    c.rotate(ang);
    c.lineWidth = 7;
    c.lineCap = c.lineJoin = 'round';
    for (let u = -R; u < R; u += step) for (let v = -R; v < R; v += 80) {
      const off = ((v / 80) % 2) * 40, px = u + run + off;
      c.globalAlpha = 0.55;
      c.strokeStyle = '#ffffff';
      c.beginPath();
      c.moveTo(px - 12, v - 14);
      c.lineTo(px + 6, v);
      c.lineTo(px - 12, v + 14);
      c.stroke();
    }
    c.restore();
    // вентилятор на краю, откуда дует ветер
    const fx = cx - Math.cos(ang) * (Math.abs(Math.cos(ang)) * w / 2 + Math.abs(Math.sin(ang)) * h / 2);
    const fy = cy - Math.sin(ang) * (Math.abs(Math.cos(ang)) * w / 2 + Math.abs(Math.sin(ang)) * h / 2);
    fan(c, fx, fy, t);
  }

  function fan(c, x, y, t) {
    disc(c, x, y + 8, 34, SHADOW);
    c.beginPath(); c.arc(x, y, 34, 0, TAU);
    fillStroke(c, '#8f7bc4', 5);
    c.save();
    c.translate(x, y);
    c.rotate(t * 14);
    c.fillStyle = '#e8e2fb';
    for (let i = 0; i < 3; i++) {
      c.rotate(TAU / 3);
      c.beginPath();
      c.ellipse(0, -14, 9, 15, 0.3, 0, TAU);
      c.fill();
    }
    c.restore();
    disc(c, x, y, 7, INK);
  }

  // Вода: простая литая чаша без крышки (буквой U), вода с волной и пузырями.
  // Средний уровень воды — y + 22, как P.waterTop в physics.js.
  // Волна поверхности: два слоя + круги от падения мяча (opt.ripples: { x, age, amp }).
  function waterWave(r, t, opt) {
    const [x] = box(r);
    const top = box(r)[1] + 22, left = x + 11;
    const rip = (opt && opt.ripples) || [];
    return (px, back = false) => {
      const u = px - left;
      let v = back
        ? -1.2 + Math.sin(u / 35 + t * 1.65 + 1.9) * 3.2 + Math.sin(u / 19 - t * 1.1) * 1.1
        : Math.sin(u / 39 - t * 2.05) * 3.5 + Math.sin(u / 21 + t * 1.35) * 1.5;
      for (const q of rip) {
        const d = Math.abs(px - q.x), front = q.age * 260;
        if (d > front + 40) continue;
        v += Math.sin(d / 13 - q.age * 15) * 9 * q.amp * Math.exp(-q.age * 1.8) * Math.exp(-d / 150) * (back ? 0.6 : 1);
      }
      // мяч у поверхности вытесняет воду: ямка под ним и небольшой горб вокруг
      const b = opt && opt.ball;
      if (b && Math.abs(b.y - top) < 70) {
        const k = 1 - Math.abs(b.y - top) / 70, dx = (px - b.x) / 46;
        v += k * (14 * Math.exp(-dx * dx) - 6 * Math.exp(-dx * dx / 6)) * (back ? 0.5 : 1);
      }
      return top + v;
    };
  }

  // Передний слой воды поверх мяча, когда он в бассейне: мяч виден сквозь толщу.
  function waterFront(c, r, t, opt = {}) {
    const [x, y, w, h] = box(r);
    if (w < 40 || h < 48) return;
    const left = x + 11, right = x + w - 11, bottom = y + h - 14, span = right - left;
    const wave = waterWave(r, t, opt), steps = Math.ceil(span / 7);
    c.save();
    rr(c, left, y + 7, span, h - 21, 13);
    c.clip();
    // opt.clip = [x, y, r] — накрыть водой только этот круг (звезда под водой)
    if (opt.clip) { c.beginPath(); c.arc(opt.clip[0], opt.clip[1], opt.clip[2], 0, TAU); c.clip(); }
    c.beginPath();
    for (let i = 0; i <= steps; i++) { const px = left + span * i / steps; if (i) c.lineTo(px, wave(px)); else c.moveTo(px, wave(px)); }
    c.lineTo(right, bottom + 1);
    c.lineTo(left, bottom + 1);
    c.closePath();
    c.fillStyle = grad(c, y + 22, bottom, 'rgba(32,226,213,.38)', 'rgba(23,100,206,.55)');
    c.fill();
    c.beginPath();
    for (let i = 0; i <= steps; i++) { const px = left + span * i / steps; if (i) c.lineTo(px, wave(px)); else c.moveTo(px, wave(px)); }
    c.lineCap = c.lineJoin = 'round';
    c.strokeStyle = '#c4fbf3';
    c.lineWidth = 3;
    c.stroke();
    c.restore();
  }

  function water(c, r, t, opt = {}) {
    const [x, y, w, h] = box(r);
    if (w < 40 || h < 48) return;
    t = Number.isFinite(t) ? t : 0;
    const left = x + 11, right = x + w - 11, bottom = y + h - 14, span = right - left;
    const steps = Math.ceil(span / 7);
    const fract = (v) => v - Math.floor(v);
    const hash = (i) => fract(Math.sin(i * 127.1 + 311.7) * 43758.5453);
    const wave = waterWave(r, t, opt);
    c.save();
    c.lineCap = c.lineJoin = 'round';
    c.setLineDash([]);
    // тень
    rr(c, x + 3, y + 10, w - 6, h, 22);
    c.fillStyle = SHADOW;
    c.fill();
    // простая литая чаша без крышки: одна деталь буквой U, сверху открыта
    c.beginPath();
    c.moveTo(x, y + 6);
    c.lineTo(x, y + h - 22);
    c.arcTo(x, y + h, x + 22, y + h, 22);
    c.lineTo(x + w - 22, y + h);
    c.arcTo(x + w, y + h, x + w, y + h - 22, 22);
    c.lineTo(x + w, y + 6);
    c.arcTo(x + w, y, x + w - 6, y, 6);
    c.lineTo(right + 6, y);
    c.arcTo(right, y, right, y + 6, 6);
    c.lineTo(right, bottom - 13);
    c.arcTo(right, bottom, right - 13, bottom, 13);
    c.lineTo(left + 13, bottom);
    c.arcTo(left, bottom, left, bottom - 13, 13);
    c.lineTo(left, y + 6);
    c.arcTo(left, y, left - 6, y, 6);
    c.lineTo(x + 6, y);
    c.arcTo(x, y, x, y + 6, 6);
    c.closePath();
    fillStroke(c, grad(c, y, y + h, '#8ff0dd', '#3fb3b8'), 5);
    // вода внутри чаши
    c.save();
    c.beginPath();
    c.moveTo(left, y - 40);
    c.lineTo(left, bottom - 13);
    c.arcTo(left, bottom, left + 13, bottom, 13);
    c.lineTo(right - 13, bottom);
    c.arcTo(right, bottom, right, bottom - 13, 13);
    c.lineTo(right, y - 40);
    c.closePath();
    c.clip();
    const surface = (close) => {
      c.beginPath();
      for (let i = 0; i <= steps; i++) { const px = left + span * i / steps; if (i) c.lineTo(px, wave(px)); else c.moveTo(px, wave(px)); }
      if (close) { c.lineTo(right, bottom + 1); c.lineTo(left, bottom + 1); c.closePath(); }
    };
    surface(true);
    c.fillStyle = grad(c, y + 22, bottom, '#2fdcd6', '#1a7fd6');
    c.fill();
    // пузыри поднимаются к поверхности
    const bubbles = Math.min(8, Math.max(3, Math.round(span / 60)));
    for (let i = 0; i < bubbles; i++) {
      const seed = hash(i + 200), period = 3.4 + hash(i + 220) * 3.1;
      const p = fract(t / period + seed);
      if (p >= 0.9) continue;
      const q = p / 0.9;
      const bx = left + 15 + (span - 30) * hash(i + 240) + Math.sin(t * 1.6 + seed * TAU) * 5;
      const radius = 2.8 + hash(i + 260) * 3;
      const by = bottom - 6 - q * (bottom - 12 - wave(bx));
      c.beginPath();
      c.arc(bx, by, radius, 0, TAU);
      c.strokeStyle = `rgba(220,255,255,${Math.min(1, q * 6) * 0.6})`;
      c.lineWidth = 1.5;
      c.stroke();
    }
    c.restore();
    // светлая линия поверхности
    surface(false);
    c.strokeStyle = '#c4fbf3';
    c.lineWidth = 3;
    c.stroke();
    c.restore();
  }

  // Портал (Codex): светящийся мультяшный вихрь, без табличек. Вход — оранжевый, затягивает; выход — голубой, выбрасывает.
  function portal(c, x, y, r, t, out) {
    if (!(r > 0)) return;
    const hot = out ? '#28ceff' : '#ffab19';
    const mid = out ? '#1874e8' : '#f05a14';
    const pale = out ? '#d9ffff' : '#fff2bf';
    const dir = out ? -1 : 1;
    const pulse = 0.5 + 0.5 * Math.sin(t * 4.2 + (out ? 1.4 : 0));
    c.save();
    c.translate(x, y);
    c.scale(r, r);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.setLineDash([]);
    const alpha = c.globalAlpha;
    // Compact additive bloom; everything stays inside a 2.2r diameter.
    c.globalCompositeOperation = 'lighter';
    const bloom = c.createRadialGradient(0, 0, 0.6, 0, 0, 1.55);
    bloom.addColorStop(0, hot + '00');
    bloom.addColorStop(0.25, hot + 'cc');
    bloom.addColorStop(0.55, hot + '55');
    bloom.addColorStop(1, hot + '00');
    c.globalAlpha = alpha * (0.65 + pulse * 0.35);
    disc(c, 0, 0, 1.55, bloom);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = alpha;
    disc(c, 0, 0, 0.96, INK);
    const rim = c.createLinearGradient(-0.7, -0.85, 0.65, 0.9);
    rim.addColorStop(0, pale);
    rim.addColorStop(0.28, hot);
    rim.addColorStop(0.7, mid);
    rim.addColorStop(1, hot);
    disc(c, 0, 0, 0.895, rim);
    disc(c, 0, 0, 0.755, INK);
    const tunnel = c.createRadialGradient(0, 0, 0.02, 0, 0, 0.72);
    tunnel.addColorStop(0, '#080516');
    tunnel.addColorStop(0.35, '#120922');
    tunnel.addColorStop(0.72, out ? '#122b62' : '#4d1938');
    tunnel.addColorStop(1, mid);
    disc(c, 0, 0, 0.72, tunnel);
    c.save();
    c.beginPath();
    c.arc(0, 0, 0.72, 0, TAU);
    c.clip();
    c.globalCompositeOperation = 'lighter';
    // Traveling rings disappear into the throat or expand out of it.
    for (let i = 0; i < 4; i++) {
      const phase = ((t * 0.65 + i / 4) % 1 + 1) % 1;
      const depth = out ? phase : 1 - phase;
      const radius = 0.07 + 0.65 * depth * depth;
      c.globalAlpha = alpha * Math.sin(depth * Math.PI) * 0.48;
      c.strokeStyle = hot;
      c.lineWidth = 0.012 + depth * 0.018;
      c.beginPath();
      c.arc(0, 0, radius, 0, TAU);
      c.stroke();
    }
    // Broad tapered arms share the particles' spiral trajectory.
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      for (let j = 0; j <= 10; j++) {
        const s = j / 10;
        const radius = 0.075 + s * 0.69;
        const angle = i * TAU / 3 + dir * t * 2.3 + s * 3.4;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        if (j === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.globalAlpha = alpha * (0.32 + pulse * 0.12);
      c.strokeStyle = hot;
      c.lineWidth = 0.095;
      c.stroke();
      c.globalAlpha = alpha * 0.65;
      c.strokeStyle = pale;
      c.lineWidth = 0.022;
      c.stroke();
    }
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = alpha;
    const throat = c.createRadialGradient(0, 0, 0.045, 0, 0, 0.31);
    throat.addColorStop(0, '#080516');
    throat.addColorStop(0.4, '#080516ee');
    throat.addColorStop(1, '#08051600');
    disc(c, 0, 0, 0.31, throat);
    c.restore();
    // A bright filament inside the ink silhouette.
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = alpha * (0.65 + pulse * 0.25);
    c.strokeStyle = hot;
    c.lineWidth = 0.055;
    c.beginPath();
    c.arc(0, 0, 0.825, 0, TAU);
    c.stroke();
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = alpha * 0.95;
    c.strokeStyle = pale;
    c.lineWidth = 0.048;
    c.beginPath();
    c.arc(0, 0, 0.845, -2.55, -1.72);
    c.stroke();
    c.lineWidth = 0.027;
    c.beginPath();
    c.arc(0, 0, 0.845, -1.55, -1.39);
    c.stroke();
    // Seeded motes: inward corkscrews or outward bursts, with short tails.
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 10; i++) {
      const seed = ((i * 73 + 19) % 101) / 101;
      const speed = 0.48 + seed * 0.28;
      const phase = ((t * speed + i * 0.618034) % 1 + 1) % 1;
      const travel = out ? phase : 1 - phase;
      const radius = 0.13 + travel * 0.91;
      const angle = i * 2.399963 + dir * t * 1.4 + travel * 3.4;
      const tailTravel = Math.max(0, Math.min(1, travel - (out ? 0.045 : -0.045)));
      const tailRadius = 0.13 + tailTravel * 0.91;
      const tailAngle = angle - dir * 0.07 + (tailTravel - travel) * 3.4;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      const size = 0.018 + seed * 0.013;
      c.globalAlpha = alpha * Math.sin(phase * Math.PI) * 0.85;
      c.strokeStyle = hot;
      c.lineWidth = size;
      c.beginPath();
      c.moveTo(Math.cos(tailAngle) * tailRadius, Math.sin(tailAngle) * tailRadius);
      c.lineTo(px, py);
      c.stroke();
      disc(c, px, py, size, pale);
    }
    // Four crisp cartoon stars orbit the rim.
    c.strokeStyle = pale;
    c.lineWidth = 0.018;
    for (let i = 0; i < 4; i++) {
      const angle = i * TAU / 4 + dir * t * 0.85;
      const px = Math.cos(angle) * 0.94;
      const py = Math.sin(angle) * 0.94;
      const twinkle = 0.5 + 0.5 * Math.sin(t * 6 + i * 2.1);
      const size = 0.027 + twinkle * 0.025;
      c.globalAlpha = alpha * (0.4 + twinkle * 0.6);
      c.beginPath();
      c.moveTo(px - size, py);
      c.lineTo(px + size, py);
      c.moveTo(px, py - size);
      c.lineTo(px, py + size);
      c.stroke();
    }
    c.restore();
  }

  // Магнит: крупная подкова в обводке; поле — пунктирные кольца, бегущие внутрь.
  // ball — мяч, когда игра идёт: в поле магнит светится, дрожит и тянет к мячу бегущие волны
  function magnet(c, x, y, R, t, ball) {
    const d = ball ? Math.hypot(ball.x - x, ball.y - y) : 1e9, k = d < R ? 1 - d / R : 0;
    disc(c, x, y, R, `rgba(255,90,120,${0.06 + 0.16 * Math.min(1, k * 2.5)})`);
    if (k > 0) {
      const a = Math.atan2(ball.y - y, ball.x - x), len = d - 40;
      c.save(); c.translate(x, y); c.rotate(a); c.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const u = 1 - ((t * 2.2 + i / 4) % 1), r = 40 + u * len, w = 22 + u * 30;
        c.globalAlpha = Math.min(1, 0.35 + k * 1.6) * Math.sin(u * Math.PI);
        c.lineWidth = 7; c.strokeStyle = '#ff5c86';
        c.beginPath(); c.arc(-r * 0.15, 0, r, -w / r, w / r); c.stroke();
      }
      c.restore(); c.globalAlpha = 1;
      x += Math.sin(t * 70) * 4 * Math.min(1, k * 3); y += Math.cos(t * 83) * 3 * Math.min(1, k * 3);
    }
    c.save();
    c.setLineDash([14, 16]);
    c.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      const p = 1 - ((t * 0.5 + i / 3) % 1);
      c.globalAlpha = 0.45 * Math.sin(p * Math.PI);
      c.strokeStyle = '#ffb0c0';
      c.lineDashOffset = t * 30;
      c.beginPath(); c.arc(x, y, 50 + p * (R - 50), 0, TAU); c.stroke();
    }
    c.restore();
    c.globalAlpha = 1;
    const shoe = (dy, col, lw) => {
      c.beginPath();
      c.moveTo(-30, 30 + dy);
      c.lineTo(-30, dy);
      c.arc(0, dy, 30, Math.PI, TAU);
      c.lineTo(30, 30 + dy);
      c.lineWidth = lw;
      c.strokeStyle = col;
      c.stroke();
    };
    c.save();
    c.translate(x, y - 6);
    c.lineCap = 'butt';
    shoe(14, SHADOW, 30);
    shoe(0, INK, 32);
    shoe(0, '#ff3d4f', 22);
    c.beginPath(); c.arc(0, 0, 30, Math.PI * 1.15, Math.PI * 1.5);
    c.lineWidth = 6; c.strokeStyle = 'rgba(255,255,255,.5)'; c.stroke();
    for (const sx of [-30, 30]) {
      rr(c, sx - 14, 26, 28, 20, 5);
      fillStroke(c, '#e8e2fb', 5);
    }
    c.restore();
  }

  // Пила: паз-направляющая в обводке, по нему ходит зубчатый диск со ступицей.
  function saw(c, s, pos, r, t) {
    if (s[4] && (s[2] || s[3])) {
      const x1 = s[0] - s[2], y1 = s[1] - s[3], x2 = s[0] + s[2], y2 = s[1] + s[3];
      c.lineCap = 'round';
      for (const [lw, col, dy] of [[24, SHADOW, 12], [24, INK, 0], [14, '#262335', 0]]) {
        c.beginPath(); c.moveTo(x1, y1 + dy); c.lineTo(x2, y2 + dy);
        c.lineWidth = lw; c.strokeStyle = col; c.stroke();
      }
      for (const [ex, ey] of [[x1, y1], [x2, y2]]) {
        c.beginPath(); c.arc(ex, ey, 11, 0, TAU);
        fillStroke(c, '#8f7bc4', 4);
      }
    }
    const [x, y] = pos;
    disc(c, x, y + 14, r * 1.05, SHADOW);
    c.save();
    c.translate(x, y);
    c.rotate(t * 10);
    c.beginPath();
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU, rad = i % 2 ? r * 0.82 : r * 1.1;
      c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rad, Math.sin(a) * rad);
    }
    c.closePath();
    fillStroke(c, '#e2def0', 5);
    c.beginPath(); c.arc(0, 0, r * 0.66, 0, TAU);
    c.fillStyle = '#ff4b45'; c.fill();
    c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
    // прорези
    c.fillStyle = '#b0192c';
    for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); c.fillRect(r * 0.2, -4, r * 0.36, 8); }
    c.beginPath(); c.arc(0, 0, r * 0.24, 0, TAU);
    fillStroke(c, '#8f7bc4', 4);
    disc(c, -3, -3, 4, '#d9cdf5');
    c.restore();
    // блик скорости
    c.beginPath(); c.arc(x, y, r * 0.9, -2.4, -1.6);
    c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineCap = 'round'; c.stroke();
  }

  window.Art = {
    INK, SHADOW, SKINS, BRUSHES, brushSpark, upgradeIcon, rr, disc, text, logo, background, ball, hoopBack, hoopFront, star, coin,
    crown, bomb, swingBar, capsule, trail, barrier, stroke, icon, button, panel, hand, arrow, fillStroke, grad,
    wind, water, waterFront, portal, magnet, saw, starPath, penTip, ballShard, marker, spikes, trampoline, block, sadFace, chest, adCoin, adIcon, popText,
  };
})();
