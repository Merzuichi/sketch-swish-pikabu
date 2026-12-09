// Физика без зависимостей: работает и в браузере, и в Node (для проверки уровней).
(function (root) {
  const P = {
    W: 720, H: 1280, BALL_R: 42, GRAVITY: 1500, DT: 1 / 120,
    LINE_R: 9, RIM_R: 9, RIM_HALF: 66, BOARD_X: 86, STAR_R: 30, BOMB_R: 36, MIN_Y: 170,
    PORTAL_R: 48, MAGNET_R: 270, MAGNET_PULL: 2600, SAW_R: 40, SPIKE_H: 22,
  };

  // Механики уровней (все необязательные):
  //  winds:   [[x1,y1,x2,y2,ax,ay]] — зона ветра, ускорение мяча внутри прямоугольника
  //  water:   [[x1,y1,x2,y2]]       — бассейн: мяч тонет, всплывает и выпрыгивает из воды
  //  portals: [[ax,ay,bx,by]]       — вход A, выход B, скорость сохраняется
  //  magnets: [[x,y]]               — тянет мяч к себе в радиусе MAGNET_R
  //  saws:    [[x,y,ax,ay,period]]  — пила качается после старта мяча, касание = проигрыш
  //  spikes:  [[x1,y1,x2,y2,dx,period]] — шипы на платформе или у края экрана, касание = проигрыш;
  //                                   с dx и period — пресс: планка ездит к центру на dx и обратно
  //  fade:    секунды              — линии игрока исчезают через столько секунд после старта
  P.sawPos = function (s, t) {
    const k = s[4] ? Math.sin((t / s[4]) * Math.PI * 2) : 0;
    return [s[0] + s[2] * k, s[1] + s[3] * k];
  };
  // Шипы-пресс: [x1,y1,x2,y2,dx,period] — планка ездит по x на dx (к центру) и обратно, начиная от стены.
  P.spikePos = function (s, t) {
    if (!s[5]) return s;
    const o = s[4] * (1 - Math.cos((t / s[5]) * Math.PI * 2)) / 2;
    return [s[0] + o, s[1], s[2] + o, s[3]];
  };
  // Вода: поверхность чуть ниже верха бассейна (там рисуется волна).
  P.WATER_LIFT = 3.2; P.WATER_DRAG = 1.0; P.WATER_DRAG_X = 0.3;
  P.waterTop = (w) => Math.min(w[1], w[3]) + 22;
  // Насколько мяч погружён (0..1); 0 — мяч вне воды.
  P.waterDepth = function (w, b) {
    if (b.x < Math.min(w[0], w[2]) || b.x > Math.max(w[0], w[2]) || b.y > Math.max(w[1], w[3])) return 0;
    return Math.max(0, Math.min(1, (b.y + P.BALL_R - P.waterTop(w)) / (2 * P.BALL_R)));
  };
  const inRect = (b, r) => b.x > Math.min(r[0], r[2]) && b.x < Math.max(r[0], r[2]) && b.y > Math.min(r[1], r[3]) && b.y < Math.max(r[1], r[3]);

  function mkSwing(s, dLo, dHi) {
    const len = Math.hypot(s[2] - s[0], s[3] - s[1]), a0 = Math.atan2(s[3] - s[1], s[2] - s[0]);
    return { px: s[0], py: s[1], len, a0, a: a0, w: 0, lo: a0 + dLo, hi: a0 + dHi };
  }

  // Характер мяча (по скину). Всё относительно классики:
  //  bounce — множитель упругости отскока; mass — сила, с которой мяч толкает качели и стенки;
  //  roll — добавка к трению качения за шаг (минус — катится дальше); drag — сопротивление воздуха, 1/с;
  //  grav — множитель гравитации; spin — как быстро вращение догоняет качение (1 — сразу, меньше — инерция).
  P.BALLS = {
    classic: {},
    cat: { bounce: 0.93, mass: 0.8 },
    dog: { bounce: 1.05 },
    donut: { bounce: 0.85, mass: 0.9, roll: 0.004, spin: 0.5 },
    earth: { grav: 0.93, spin: 0.6 },
    pumpkin: { bounce: 0.8, mass: 1.6, roll: 0.002, spin: 0.5 },
    bowling: { bounce: 0.6, mass: 2.5, roll: -0.0004, spin: 0.25 },
    capsule: { bounce: 1.08, mass: 0.7 },
    shield: { mass: 1.8, roll: -0.0004 },
    volley: { bounce: 1.15, mass: 0.6, drag: 0.15 },
    melon: { bounce: 0.7, mass: 1.7, roll: 0.002, spin: 0.5 },
    disco: { bounce: 0.95, mass: 1.3 },
  };
  // bp — id скина или объект параметров; без него — классический мяч.
  // soften 0..1 — насколько приблизить характер к классике (уровень, который этим мячом иначе не взять на 3 звезды).
  P.ballParams = function (bp, soften = 0) {
    const def = { bounce: 1, mass: 1, roll: 0, drag: 0, grav: 1, spin: 1 };
    const p = Object.assign({}, def, typeof bp === 'string' ? P.BALLS[bp] : bp || {});
    if (soften) for (const k in def) p[k] += (def[k] - p[k]) * soften;
    return p;
  };

  P.createSim = function (level, bp, soften) {
    return {
      level, bp: P.ballParams(bp, soften),
      // vel — стартовая скорость: мяч вылетает «из пушки» сбоку или снизу, как только игрок отпустит палец
      ball: { x: level.ball[0], y: level.ball[1], vx: level.vel ? level.vel[0] : 0, vy: level.vel ? level.vel[1] : 0, rot: 0 },
      // Все стены и полки подвижные: шарнир в первой точке, пружина возвращает в покой.
      swings: [
        ...(level.swings || []).map((s) => mkSwing(s, -0.75, 0.2)),
        ...(level.walls || []).map((s) => mkSwing(s, -0.6, 0.6)),
      ],
      lines: [], started: false, t: 0, phase: 0, rest: 0, normal: 0,
      stars: (level.stars || []).map(() => false),
      result: null, reason: '', events: [], warp: 0, faded: false,
    };
  };

  // Подвижная платформа: шарнир на одном конце, пружина возвращает в покой, в покое слегка покачивается.
  P.swingTarget = (s, t) => s.a0 + 0.05 * Math.sin(t * 2.4);
  P.swingEnd = (s) => [s.px + Math.cos(s.a) * s.len, s.py + Math.sin(s.a) * s.len];

  P.hoopPos = function (sim) {
    const L = sim.level, m = L.move;
    const k = m ? Math.sin(((sim.t + sim.phase) / m.period) * Math.PI * 2) : 0;
    return { x: L.hoop[0] + (m ? m.ax * k : 0), y: L.hoop[1] };
  };

  // Отталкивает мяч от отрезка (капсулы). Возвращает силу удара.
  function hitSegment(sim, x1, y1, x2, y2, radius, bounce, kick) {
    const b = sim.ball;
    const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy;
    let u = len2 ? ((b.x - x1) * dx + (b.y - y1) * dy) / len2 : 0;
    u = Math.max(0, Math.min(1, u));
    const px = x1 + dx * u, py = y1 + dy * u;
    let nx = b.x - px, ny = b.y - py;
    const d = Math.hypot(nx, ny), min = P.BALL_R + radius;
    if (d >= min) return 0;
    if (d > 0.0001) { nx /= d; ny /= d; } else { nx = 0; ny = -1; }
    b.x = px + nx * min;
    b.y = py + ny * min;
    const vn = b.vx * nx + b.vy * ny;
    if (vn >= 0) return 0;
    const tx = -ny, ty = nx;
    const vt = (b.vx * tx + b.vy * ty) * (0.9995 - sim.bp.roll);
    let out = -vn * Math.min(0.95, bounce * sim.bp.bounce);
    if (-vn < 90) out = 0;
    sim.normal = Math.atan2(ny, nx);
    if (kick) out = Math.max(out, kick);
    b.vx = tx * vt + nx * out;
    b.vy = ty * vt + ny * out;
    return -vn;
  }

  P.step = function (sim) {
    if (!sim.started || sim.result) return;
    const dt = P.DT, b = sim.ball, L = sim.level;
    sim.t += dt;
    const prevX = b.x, prevY = b.y;
    b.vy += P.GRAVITY * sim.bp.grav * dt;
    if (sim.bp.drag) { const kd = Math.exp(-sim.bp.drag * dt); b.vx *= kd; b.vy *= kd; }
    for (const w of L.winds || []) if (inRect(b, w)) { b.vx += w[4] * dt; b.vy += w[5] * dt; }
    // вода: мяч уходит под воду, архимедова сила выталкивает его обратно, и он выпрыгивает, как настоящий мяч
    let wet = false;
    for (const w of L.water || []) {
      const f = P.waterDepth(w, b);
      if (!f) continue;
      wet = true;
      const k = Math.exp(-P.WATER_DRAG * f * dt);
      b.vx *= Math.exp(-P.WATER_DRAG_X * f * dt); b.vy *= k;
      b.vy -= P.GRAVITY * P.WATER_LIFT * f * dt;
      // медленное покачивание на поверхности быстро гаснет: мяч без скорости просто лежит на воде
      if (f < 1 && Math.abs(b.vy) < 260) { b.vy *= Math.exp(-7 * dt); b.vx *= Math.exp(-2.5 * dt); }
      if (!sim.wet && f > 0.15) { sim.wet = true; sim.events.push({ type: 'splash', x: b.x, y: P.waterTop(w) }); }
    }
    if (sim.wet && !wet) { sim.wet = false; sim.events.push({ type: 'splash', x: b.x, y: b.y, out: true }); }
    for (const m of L.magnets || []) {
      const dx = m[0] - b.x, dy = m[1] - b.y, d = Math.hypot(dx, dy);
      if (d < P.MAGNET_R && d > 1) {
        const a = P.MAGNET_PULL * (1 - d / P.MAGNET_R);
        b.vx += (dx / d) * a * dt; b.vy += (dy / d) * a * dt;
      }
    }
    if (L.fade && !sim.faded && sim.t > L.fade) {
      sim.faded = true;
      sim.lines.length = 0;
      sim.events.push({ type: 'fade', x: b.x, y: b.y });
    }
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > 1800) { b.vx *= 1800 / sp; b.vy *= 1800 / sp; }
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    const bump = (v, x, y, kind, solid) => { if (v > 120) sim.events.push({ type: kind, x, y, v, a: sim.normal, solid }); };
    for (const s of sim.lines) bump(hitSegment(sim, s[0], s[1], s[2], s[3], P.LINE_R, 0.48), b.x, b.y + P.BALL_R, 'bounce');
    for (const s of L.pads || []) {
      const v = hitSegment(sim, s[0], s[1], s[2], s[3], 16, 0.85, 1000);
      if (v) bump(v, b.x, b.y + P.BALL_R, 'pad');
    }
    // бассейн — стеклянная ванна: стенки и дно твёрдые, попасть в воду и выбраться можно только сверху
    for (const w of L.water || []) {
      const xa = Math.min(w[0], w[2]), xb = Math.max(w[0], w[2]), ya = Math.min(w[1], w[3]) + 6, yb = Math.max(w[1], w[3]);
      bump(hitSegment(sim, xa, yb, xb, yb, 6, 0.3), b.x, b.y + P.BALL_R, 'bounce', true);
      bump(hitSegment(sim, xa, ya, xa, yb, 6, 0.3), b.x, b.y, 'bounce', true);
      bump(hitSegment(sim, xb, ya, xb, yb, 6, 0.3), b.x, b.y, 'bounce', true);
    }
    // обычные платформы: неподвижные, не пружинят и не качаются
    for (const s of L.blocks || []) bump(hitSegment(sim, s[0], s[1], s[2], s[3], 14, 0.4), b.x, b.y + P.BALL_R, 'bounce', true);
    for (const s of sim.swings) {
      s.w += (40 * (P.swingTarget(s, sim.t) - s.a) - 3 * s.w) * dt;
      s.a += s.w * dt;
      if (s.a < s.lo) { s.a = s.lo; s.w = Math.max(0, s.w); }
      if (s.a > s.hi) { s.a = s.hi; s.w = Math.min(0, s.w); }
      const [ex, ey] = P.swingEnd(s);
      const v = hitSegment(sim, s.px, s.py, ex, ey, 14, 0.4);
      const k = 0.5 / (s.len * s.len * 0.33);
      const rx = b.x - s.px, ry = b.y - s.py;
      if (v) {
        const J = v * 1.4 * sim.bp.mass;
        s.w += (rx * -Math.sin(sim.normal) * J - ry * -Math.cos(sim.normal) * J) * k;
        bump(v, b.x, b.y + P.BALL_R, 'bounce');
      }
      // вес лежащего мяча прогибает платформу
      const px = Math.max(0, Math.min(s.len, rx * Math.cos(s.a) + ry * Math.sin(s.a)));
      const cx = s.px + Math.cos(s.a) * px, cy = s.py + Math.sin(s.a) * px;
      if (Math.hypot(b.x - cx, b.y - cy) < P.BALL_R + 14 + 3) s.w += rx * P.GRAVITY * dt * k;
    }
    const h = P.hoopPos(sim);
    // воронка: мяч, который центром попал в кольцо и летит вниз, пролетает прямо сквозь обод
    const funnel = b.vy > 0 && Math.abs(b.x - h.x) < P.RIM_HALF - 10 && b.y < h.y + 40;
    for (const side of funnel ? [] : [-1, 1]) {
      const x = h.x + side * P.RIM_HALF;
      const v = hitSegment(sim, x, h.y, x, h.y, P.RIM_R, 0.48);
      if (v) sim.rimHits = (sim.rimHits || 0) + 1;
      if (v > 120) bump(v, x, h.y, 'rim');
      // мяч катится по ободу: частые слабые касания — дребезг
      else if (Math.hypot(b.x - x, b.y - h.y) < P.BALL_R + P.RIM_R + 3 && sim.t - (sim.rollT || -1) > 0.07) {
        sim.rollT = sim.t;
        sim.events.push({ type: 'roll', x, y: h.y, v: Math.hypot(b.vx, b.vy) });
      }
    }
    // щит у стены отбивает мяч (фронтальный стоит позади и не мешает)
    if (L.wall) {
      const bx = h.x + (h.x <= P.W / 2 ? -P.BOARD_X : P.BOARD_X);
      const hit = hitSegment(sim, bx, h.y - 130, bx, h.y + 20, 12, 0.55);
      if (hit) sim.rimHits = (sim.rimHits || 0) + 1;   // после щита попадание уже не «чистое»
      bump(hit, bx, b.y, 'board');
    }
    // боковые края экрана
    if ((b.x < P.BALL_R && b.vx < 0) || (b.x > P.W - P.BALL_R && b.vx > 0)) {
      const v = Math.abs(b.vx);
      sim.normal = b.vx < 0 ? 0 : Math.PI;
      b.x = Math.max(P.BALL_R, Math.min(P.W - P.BALL_R, b.x));
      b.vx *= -Math.min(0.95, 0.55 * sim.bp.bounce);
      bump(v, b.x, b.y, 'bounce');
    }
    (L.stars || []).forEach((s, i) => {
      if (!sim.stars[i] && Math.hypot(b.x - s[0], b.y - s[1]) < P.BALL_R + P.STAR_R + (sim.reach || 0)) {
        sim.stars[i] = true;
        sim.events.push({ type: 'star', x: s[0], y: s[1], n: sim.stars.filter(Boolean).length });
      }
    });
    // портал двусторонний: мяч входит в любой из пары и появляется у другого с той же скоростью.
    // Портал, из которого мяч только что вышел, не срабатывает, пока мяч из него не выкатится.
    sim.warp = Math.max(0, sim.warp - dt);
    if (sim.warpLock && Math.hypot(b.x - sim.warpLock[0], b.y - sim.warpLock[1]) > P.PORTAL_R) sim.warpLock = null;
    for (const p of L.portals || []) {
      if (sim.warp) break;
      for (const [ax, ay, bx, by] of [[p[0], p[1], p[2], p[3]], [p[2], p[3], p[0], p[1]]]) {
        if (sim.warpLock && sim.warpLock[0] === ax && sim.warpLock[1] === ay) continue;
        if (Math.hypot(b.x - ax, b.y - ay) < P.PORTAL_R - 14) {
          sim.events.push({ type: 'portal', x: ax, y: ay, x2: bx, y2: by });
          b.x = bx; b.y = by;
          sim.warp = 0.35; sim.warpLock = [bx, by];
          break;
        }
      }
    }
    // шипы: планка с зубьями, касание — проигрыш. Зубья смотрят влево от направления отрезка.
    for (const s0 of L.spikes || []) {
      const s = P.spikePos(s0, sim.t);
      const dx = s[2] - s[0], dy = s[3] - s[1], len2 = dx * dx + dy * dy;
      const u = Math.max(0, Math.min(1, ((b.x - s[0]) * dx + (b.y - s[1]) * dy) / len2));
      if (Math.hypot(b.x - s[0] - dx * u, b.y - s[1] - dy * u) < P.BALL_R + P.SPIKE_H - 4) {
        sim.result = 'lose'; sim.reason = 'spike';
        sim.events.push({ type: 'spike', x: s[0] + dx * u, y: s[1] + dy * u });
        return;
      }
    }
    for (const s of L.saws || []) {
      const [sx, sy] = P.sawPos(s, sim.t);
      if (Math.hypot(b.x - sx, b.y - sy) < P.BALL_R + P.SAW_R - 8) {
        sim.result = 'lose'; sim.reason = 'saw';
        sim.events.push({ type: 'saw', x: sx, y: sy });
        return;
      }
    }
    for (const m of L.bombs || []) {
      if (Math.hypot(b.x - m[0], b.y - m[1]) < P.BALL_R + P.BOMB_R - 6) {
        sim.result = 'lose'; sim.reason = 'bomb';
        sim.events.push({ type: 'bomb', x: m[0], y: m[1] });
        return;
      }
    }

    if (b.vy > 0 && prevY < h.y && b.y >= h.y && Math.abs(b.x - h.x) < P.RIM_HALF - 8) {
      sim.result = 'win';
      sim.events.push({ type: 'score', x: h.x, y: h.y, clean: !sim.rimHits, speed: Math.hypot(b.vx, b.vy) });
      return;
    }

    // вращение — по тому, на сколько мяч на самом деле сдвинулся, а не по скорости:
    // зажатый между линиями мяч дрожит (скорость скачет), но не катится — и не крутится
    const roll = (b.x - prevX) / P.BALL_R / dt;
    b.w = sim.bp.spin >= 1 ? roll : (b.w || 0) + (roll - (b.w || 0)) * Math.min(1, dt * 10 * sim.bp.spin);
    b.rot += b.w * dt;

    sim.rest = Math.hypot(b.vx, b.vy) < 30 ? sim.rest + dt : 0;
    // застрял: за 0,7 с мяч не отошёл от одной точки дальше чем на 10 px (дрожит в «ловушке» или лежит)
    if (!sim.anchor || Math.hypot(b.x - sim.anchor.x, b.y - sim.anchor.y) > 10) sim.anchor = { x: b.x, y: b.y, t: sim.t };
    const stuck = sim.rest > 1.5 || sim.t - sim.anchor.t > 0.7;
    // вниз мяч проваливается: ждём, пока он уйдёт за экран
    if (b.y > P.H + 200 || stuck || sim.t > 12) {
      sim.result = 'lose';
      sim.reason = stuck ? 'stuck' : 'out';
    }
  };

  // Мяч застрял, катается туда-сюда, качается на воде или прыгает на месте? Игра зовёт это раз в кадр.
  // При подозрении просчитываем полёт до конца на копии: если мяч всё равно не попадёт — sim.doomed
  // (игра показывает палец на «заново»), и через P.DOOM секунд — проигрыш. Верный бросок так не отнять.
  P.DOOM = 0.7;
  P.watch = function (sim) {
    if (!sim.started || sim.result) return;
    const b = sim.ball, H = sim.hist || (sim.hist = []);
    if (sim.seenLines !== sim.lines.length) { sim.seenLines = sim.lines.length; sim.doomed = 0; sim.checkAt = 0; }   // дорисовали линию — всё может измениться
    if (sim.doomed) {
      if (sim.t - sim.doomed > P.DOOM) { sim.result = 'lose'; sim.reason = 'stuck'; }
      return;
    }
    if (H.length && sim.t - H[H.length - 1][0] < 0.08) return;
    H.push([sim.t, b.x, b.y]);
    while (sim.t - H[0][0] > 1.2) H.shift();
    if (sim.t < (sim.checkAt || 0)) return;
    const box = (sec) => {
      const p = H.filter((q) => sim.t - q[0] <= sec + 0.02);
      if (sim.t - p[0][0] < sec - 0.12) return null;
      const xs = p.map((q) => q[1]), ys = p.map((q) => q[2]);
      return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
    };
    const short = box(0.5), long = box(1.1);
    const slow = (short && short[0] < 45 && short[1] < 45) || (long && long[0] < 330 && long[1] < 230) || sim.t > 4;
    if (!slow) return;
    sim.checkAt = sim.t + 0.4;
    const { hist, events, ...rest } = sim, probe = JSON.parse(JSON.stringify(rest)), t0 = sim.t;
    probe.events = [];
    while (!probe.result) { P.step(probe); probe.events.length = 0; }
    // обречён и сам закончит нескоро; если до конца меньше секунды — пусть долетает сам
    if (probe.result !== 'win' && probe.t - t0 > 0.5) sim.doomed = sim.t;
  };

  if (typeof module !== 'undefined') module.exports = P;
  else root.Physics = P;
})(this);
