// Решатель уровней: общий для Node (tools/) и браузера (редактор уровней).
// Ищет прямую линию-решение, ставит три звезды по пути и оценивает, нужна ли каждая механика.
(function (root) {
  const P = typeof module !== 'undefined' ? require('./physics.js') : root.Physics;

  function run(level, line, bp) {
    const sim = P.createSim(level, bp);
    if (line) sim.lines.push(line);
    sim.started = true;
    const trail = [];
    let portal = false;
    while (!sim.result) {
      P.step(sim);
      for (const e of sim.events) if (e.type === 'portal') portal = true;
      sim.events.length = 0;
      trail.push([sim.ball.x, sim.ball.y]);
    }
    return { sim, trail, portal };
  }

  function makeRnd(seed) {
    return (a, b) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
  }

  const segDist = (px, py, l) => {
    const dx = l[2] - l[0], dy = l[3] - l[1];
    const u = Math.max(0, Math.min(1, ((px - l[0]) * dx + (py - l[1]) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(px - l[0] - dx * u, py - l[1] - dy * u);
  };

  // Линия не должна касаться мяча в старте, кольца, порталов.
  function valid(L, l) {
    const inside = (x, y) => x >= 10 && x <= P.W - 10 && y >= P.MIN_Y && y <= P.H - 60;
    return inside(l[0], l[1]) && inside(l[2], l[3]) &&
      segDist(L.ball[0], L.ball[1], l) > P.BALL_R + 25 &&
      segDist(L.hoop[0], L.hoop[1], l) > P.RIM_HALF + 20 &&
      (L.portals || []).every((p) => segDist(p[0], p[1], l) > P.PORTAL_R + 10 && segDist(p[2], p[3], l) > P.PORTAL_R + 10) &&
      // подсказка не проходит сквозь бассейн
      (L.water || []).every((w) => {
        for (let k = 0; k <= 20; k++) {
          const x = l[0] + (l[2] - l[0]) * k / 20, y = l[1] + (l[3] - l[1]) * k / 20;
          if (x > Math.min(w[0], w[2]) - 12 && x < Math.max(w[0], w[2]) + 12 && y > Math.min(w[1], w[3]) - 12 && y < Math.max(w[1], w[3]) + 12) return false;
        }
        return true;
      });
  }

  // Три звезды вдоль траектории, равномерно по длине пути и не ближе 110 друг к другу.
  function placeStars(trail, L) {
    const side = 135 + (L.move ? L.move.ax : 0);
    const onHoop = (p) => Math.abs(p[0] - L.hoop[0]) < side && p[1] > L.hoop[1] - 155 && p[1] < L.hoop[1] + 130;
    const things = shapesOf(L).filter((o) => o.k !== 'water');
    const nearThing = (p) => things.some((o) => gapOf(o, { s: [p[0], p[1], p[0], p[1]], r: P.STAR_R }) < 8) || (L.portals || []).some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 95 || Math.hypot(p[0] - q[2], p[1] - q[3]) < 95) ||
      (L.magnets || []).some((m) => Math.hypot(p[0] - m[0], p[1] - m[1]) < 80) ||
      // звезда не внутри бассейна
      (L.water || []).some((w) => p[0] > Math.min(w[0], w[2]) - 40 && p[0] < Math.max(w[0], w[2]) + 40 && p[1] > Math.min(w[1], w[3]) - 30 && p[1] < Math.max(w[1], w[3]) + 40);
    const len = [0];
    for (let i = 1; i < trail.length; i++) {
      const d = Math.hypot(trail[i][0] - trail[i - 1][0], trail[i][1] - trail[i - 1][1]);
      len.push(len[i - 1] + (d > 60 ? 0 : d)); // прыжок через портал не считается путём
    }
    const total = len[len.length - 1];
    const picked = [];
    for (const want of [0.25, 0.52, 0.78]) {
      const order = trail.map((p, i) => i).sort((a, b) => Math.abs(len[a] / total - want) - Math.abs(len[b] / total - want));
      const i = order.find((k) => !onHoop(trail[k]) && !nearThing(trail[k]) && Math.hypot(trail[k][0] - L.ball[0], trail[k][1] - L.ball[1]) > 140 && trail[k][0] > 40 && trail[k][0] < P.W - 40 && trail[k][1] > P.MIN_Y + 40 && trail[k][1] < P.H - 100 &&
        picked.every((q) => Math.hypot(q[0] - trail[k][0], q[1] - trail[k][1]) >= 110));
      if (i === undefined) throw new Error('некуда поставить звезду');
      picked.push(trail[i].map(Math.round));
    }
    return picked;
  }

  // Случайный поиск прямых линий-решений.
  function findWins(L, opt = {}) {
    const rnd = makeRnd(opt.seed || 12345);
    const budget = opt.budget || 150000, want = opt.want || 120;
    const wins = [];
    let tries = 0;
    // траектория мяча без линии: линии ставим и у старта, и вдоль свободного полёта (мяч может лететь снизу и сбоку)
    const free = run(L, null, opt.bp).trail;
    const reach = Math.min(free.length - 1, 170);
    for (; tries < budget && wins.length < want; tries++) {
      let x = L.ball[0] + rnd(-90, 90), y = L.ball[1] + rnd(80, 600);
      if (rnd(0, 1) < 0.55) {
        const p = free[Math.floor(rnd(8, Math.max(9, reach)))];
        x = p[0] + rnd(-140, 140); y = p[1] + rnd(20, 260);
      }
      const len = rnd(140, L.ink - 20);
      const a = rnd(-0.9, 0.9) + (rnd(0, 1) < 0.5 ? 0 : Math.PI);
      const cx = x + Math.cos(a) * len * rnd(-0.1, 0.5), cy = y + Math.sin(a) * len * rnd(-0.1, 0.5);
      const l = [cx - Math.cos(a) * len / 2, cy - Math.sin(a) * len / 2, cx + Math.cos(a) * len / 2, cy + Math.sin(a) * len / 2].map(Math.round);
      if (valid(L, l) && run(L, l, opt.bp).sim.result === 'win') wins.push(l);
    }
    return { wins, tries };
  }

  // ---- Правило 1: помощник (батут, ветер, вода, магнит, портал) нужен для трёх звёзд ----
  const HELP = ['pads', 'winds', 'water', 'magnets', 'portals'];
  const has = (L, k) => Array.isArray(L[k]) && L[k].length > 0;
  const without = (L, k) => { const c = JSON.parse(JSON.stringify(L)); delete c[k]; return c; };
  const stars3 = (L, l) => { const { sim } = run(L, l); return sim.result === 'win' && sim.stars.length > 0 && sim.stars.every(Boolean); };

  // Линия, которая без механики k побеждает и собирает все три звезды уровня L (или null).
  function bypass(L, k, budget = 40000) {
    const bare = without(L, k);
    const { wins } = findWins(bare, { budget, want: 400, seed: 777 });
    return wins.find((l) => stars3(bare, l)) || null;
  }

  // С какого шага траектория расходится с полётом без механики k (там механика уже сработала); -1 — не расходится.
  function splitIndex(L, k, line) {
    const a = run(L, line).trail, b = run(without(L, k), line).trail;
    for (let i = 0; i < a.length; i++) {
      const q = b[Math.min(i, b.length - 1)];
      if (Math.hypot(a[i][0] - q[0], a[i][1] - q[1]) > 30) return i;
    }
    return -1;
  }

  // Бассейн не перекрывает кольцо: не стоит над ним и рядом, на пути подлёта (зона над кольцом и по бокам).
  const waterClear = (L) => (L.water || []).every((w) => {
    const hx = L.hoop[0], hy = L.hoop[1], m = P.RIM_HALF + 70 + (L.move ? L.move.ax : 0);
    return Math.max(w[0], w[2]) < hx - m || Math.min(w[0], w[2]) > hx + m || Math.min(w[1], w[3]) > hy + 130 || Math.max(w[1], w[3]) < hy - 420;
  });

  // Помехи не стоят в бассейне и на его стенках: бомбы, пилы (по всему размаху), шипы и пресс (по всему ходу).
  function hazardsDry(L) {
    const pts = [];
    for (const m of L.bombs || []) pts.push([m[0], m[1], P.BOMB_R]);
    for (const sw of L.saws || []) for (let k = -1; k <= 1; k += 0.25) pts.push([sw[0] + sw[2] * k, sw[1] + sw[3] * k, P.SAW_R]);
    for (const sp of L.spikes || []) for (const o of sp[5] ? [0, 0.5, 1] : [0]) for (let u = 0; u <= 1; u += 0.125) {
      const dx = (sp[4] || 0) * o;
      pts.push([sp[0] + dx + (sp[2] - sp[0]) * u, sp[1] + (sp[3] - sp[1]) * u, P.SPIKE_H]);
    }
    return (L.water || []).every((w) => pts.every(([x, y, r]) => {
      const m = r + 15;
      return x < Math.min(w[0], w[2]) - m || x > Math.max(w[0], w[2]) + m || y < Math.min(w[1], w[3]) - m || y > Math.max(w[1], w[3]) + m;
    }));
  }

  // Бассейн нужен как вода, а не как стеклянная стенка: мяч хотя бы раз погружается наполовину.
  const dives = (L, trail) => trail.some((p) => (L.water || []).some((w) => P.waterDepth(w, { x: p[0], y: p[1] }) >= 0.5));

  // ---- Правило 2: помеха (бомба, пила, шипы, пресс) стоит рядом с путём решения ----
  const NEAR = 45;   // мяч проходит не дальше стольких px от поверхности помехи
  // Неподвижные шипы вдоль края экрана — «стены»: каждая по отдельности не обязана быть на пути,
  // но если других помех на уровне нет, путь должен пройти рядом хотя бы с одной из них.
  const edgeSpike = (s) => !s[5] && Math.abs(s[0] - s[2]) < 4 && (s[0] < 20 || s[0] > P.W - 20);
  function hazards(L) {
    const out = [];
    (L.bombs || []).forEach((m, i) => out.push({ key: 'bombs', i, gap: (x, y) => Math.hypot(x - m[0], y - m[1]) - P.BALL_R - P.BOMB_R }));
    (L.saws || []).forEach((s, i) => out.push({ key: 'saws', i, gap: (x, y, t) => { const p = P.sawPos(s, t); return Math.hypot(x - p[0], y - p[1]) - P.BALL_R - P.SAW_R; } }));
    (L.spikes || []).forEach((s, i) => out.push({ key: 'spikes', i, edge: edgeSpike(s), gap: (x, y, t) => segDist(x, y, P.spikePos(s, t)) - P.BALL_R - P.SPIKE_H }));
    return out;
  }
  // Помехи, мимо которых траектория проходит дальше NEAR: [{ key, i, gap }].
  function farHazards(L, trail) {
    const all = hazards(L).map((h) => {
      let g = Infinity;
      for (let i = 0; i < trail.length; i++) g = Math.min(g, h.gap(trail[i][0], trail[i][1], (i + 1) * P.DT));
      return { key: h.key, i: h.i, edge: h.edge, gap: Math.round(g) };
    });
    const far = all.filter((h) => !h.edge && h.gap > NEAR);
    const edges = all.filter((h) => h.edge);
    if (edges.length && edges.length === all.length && edges.every((h) => h.gap > NEAR)) {
      const best = edges.reduce((a, b) => (a.gap <= b.gap ? a : b));
      far.push({ key: 'spikes', i: best.i, edge: true, gap: best.gap });
    }
    return far;
  }

  // Звёзды для линии l по обоим правилам: { stars } или { why }.
  function fitStars(L, l, opt = {}) {
    const base = { ...L }; delete base.stars; delete base.hint;
    const trail = run(base, l).trail;
    const far = opt.skipHazard ? [] : farHazards(base, trail);
    if (far.length) return { why: 'помеха в стороне: ' + far.map((h) => h.key + '#' + h.i).join(', ') };
    const keys = HELP.filter((k) => has(base, k));
    if (keys.includes('water') && !dives(base, trail)) return { why: 'не ныряет в воду' };
    let from = 0;
    for (const k of keys) {
      const i = splitIndex(base, k, l);
      if (i < 0) return { why: 'не использует ' + k };
      from = Math.max(from, i);
    }
    if (trail.length - from < 20) return { why: 'короткий путь после механики' };
    let stars;
    try { stars = placeStars(trail.slice(from), base); } catch (e) { return { why: 'некуда поставить звёзды' }; }
    const cand = { ...base, stars };
    if (!stars3(cand, l)) return { why: 'звёзды не собираются' };
    if (opt.need !== false) for (const k of keys) if (bypass(cand, k, opt.needBudget)) return { why: '3 звезды и без ' + k };
    return { stars };
  }

  // Решение: { stars, hint, wins, tries, score, lines } или null.
  // Звёзды ставятся на участок пути после механик-помощников, и без любой из них все три не собрать;
  // путь решения проходит рядом с каждой помехой. opt.need === false — без дорогой проверки обхода (редактор).
  function solveLevel(L, opt = {}) {
    if (!waterClear(L)) { if (opt.why) opt.why('бассейн над кольцом'); return null; }
    if (!hazardsDry(L)) { if (opt.why) opt.why('помеха в бассейне'); return null; }
    const { wins, tries } = findWins(L, opt);
    if (!wins.length) return null;
    // самое устойчивое решение (соседние линии тоже попадают), для которого выполняются правила
    const ranked = wins.map((l) => {
      let score = 0;
      for (let k = 0; k < 4; k++) for (const d of [-10, 10]) {
        const m = l.slice(); m[k] += d;
        if (run(L, m).sim.result === 'win') score++;
      }
      return { l, score };
    }).sort((p, q) => q.score - p.score);
    let checked = 0, why = '';
    for (const { l, score } of ranked) {
      const r = fitStars(L, l, opt);
      if (r.stars) return { stars: r.stars, hint: l, wins: wins.length, tries, score, lines: wins };
      why = r.why;
      if (/без /.test(r.why) && ++checked >= (opt.maxNeed || 12)) break;   // обход дорогой — не больше maxNeed попыток
    }
    if (opt.why) opt.why(why);
    return null;
  }

  // ---- Подсказка под характер мяча (P.BALLS): прямая, которая этим мячом берёт все звёзды уровня ----
  const stars3b = (L, l, bp) => { const { sim } = run(L, l, bp); return sim.result === 'win' && sim.stars.length > 0 && sim.stars.every(Boolean); };
  // Ищет рядом с классической подсказкой (сдвиги, поворот, длина — всё шире), потом, если opt.global, по всему полю.
  // Из найденных берёт самую устойчивую (соседние линии тоже берут 3 звезды). Возвращает линию или null.
  function ballHint(L, bp, opt = {}) {
    if (!L.hint) return null;
    if (stars3b(L, L.hint, bp)) return L.hint;
    const rnd = makeRnd(opt.seed || 4242);
    const budget = opt.budget || 3000, want = opt.want || 6;
    const [x1, y1, x2, y2] = L.hint;
    const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, len0 = Math.hypot(x2 - x1, y2 - y1), a0 = Math.atan2(y2 - y1, x2 - x1);
    const found = [];
    for (let t = 0; t < budget && found.length < want; t++) {
      const k = Math.min(1, 0.15 + t / budget * 1.5);   // радиус поиска растёт
      const a = a0 + rnd(-0.6, 0.6) * k, len = Math.min(L.ink - 4, Math.max(100, len0 * (1 + rnd(-0.4, 0.4) * k)));
      const mx = cx + rnd(-160, 160) * k, my = cy + rnd(-160, 160) * k;
      const l = [mx - Math.cos(a) * len / 2, my - Math.sin(a) * len / 2, mx + Math.cos(a) * len / 2, my + Math.sin(a) * len / 2].map(Math.round);
      if (valid(L, l) && stars3b(L, l, bp)) found.push(l);
    }
    if (!found.length && opt.global) {
      const { wins } = findWins(L, { bp, budget: opt.global, want: 300, seed: 991 });
      for (const l of wins) if (stars3b(L, l, bp)) { found.push(l); if (found.length >= want) break; }
    }
    if (!found.length) return null;
    let best = null, bestScore = -1;
    for (const l of found) {
      let score = 0;
      for (let k = 0; k < 4; k++) for (const d of [-8, 8]) { const m = l.slice(); m[k] += d; if (stars3b(L, m, bp)) score++; }
      if (score > bestScore) { best = l; bestScore = score; }
    }
    return best;
  }

  // Отпечаток уровня для таблицы подсказок под мячи (js/ball-hints.js): уровень изменился — запись устарела.
  function hintKey(L) {
    const str = JSON.stringify(L);
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
    return h.toString(36) + str.length.toString(36);
  }

  const MECH = {
    // помощники: без них решения перестают работать
    winds: { kind: 'help', name: 'ветер' },
    water: { kind: 'help', name: 'вода' },
    magnets: { kind: 'help', name: 'магнит' },
    pads: { kind: 'help', name: 'батут' },
    portals: { kind: 'portal', name: 'портал' },
    // помехи: без них решений становится заметно больше
    bombs: { kind: 'hazard', name: 'бомба' },
    saws: { kind: 'hazard', name: 'пила' },
    spikes: { kind: 'hazard', name: 'шипы' },
    walls: { kind: 'hazard', name: 'стенка' },
    blocks: { kind: 'hazard', name: 'платформа' },
    fade: { kind: 'hazard', name: 'тающая краска' },
  };

  const strip = (L, key) => { const c = JSON.parse(JSON.stringify(L)); delete c[key]; delete c.stars; delete c.hint; return c; };

  // Насколько нужна каждая механика уровня. Возвращает { ключ: доля 0..1 }:
  //  помощник/портал — доля найденных решений, которые ломаются без него (или не проходят через портал);
  //  помеха — доля решений уровня без помехи, которые она ломает.
  function usefulness(L, opt = {}) {
    const lines = opt.lines || findWins(L, { budget: opt.budget || 20000, want: 40, seed: opt.seed }).wins;
    const out = {};
    for (const key of Object.keys(MECH)) {
      if (!L[key] || (Array.isArray(L[key]) && !L[key].length)) continue;
      const m = MECH[key];
      if (m.kind === 'help') {
        const bare = strip(L, key);
        out[key] = lines.length ? lines.filter((l) => run(bare, l).sim.result !== 'win').length / lines.length : 0;
      } else if (m.kind === 'portal') {
        out[key] = lines.length ? lines.filter((l) => run(L, l).portal).length / lines.length : 0;
      } else {
        const bare = strip(L, key);
        const free = findWins(bare, { budget: opt.budget || 20000, want: 40, seed: (opt.seed || 7) + 1 }).wins;
        out[key] = free.length ? free.filter((l) => run(L, l).sim.result !== 'win').length / free.length : 0;
      }
    }
    return out;
  }

  // ---- Правило: предметы не налезают друг на друга (ни на кольцо, ни на старт мяча, ни на звёзды) ----
  // Каждый предмет — капсула (отрезок + радиус; точка — отрезок нулевой длины) или прямоугольник (бассейн).
  // Пила — капсула вдоль всего размаха, пресс — его положения от покоя до полного выдвижения.
  const segSeg = (a, b) => {
    const cross = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
    const A1 = [a[0], a[1]], A2 = [a[2], a[3]], B1 = [b[0], b[1]], B2 = [b[2], b[3]];
    const d1 = cross(B1, B2, A1), d2 = cross(B1, B2, A2), d3 = cross(A1, A2, B1), d4 = cross(A1, A2, B2);
    if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return 0;
    return Math.min(segDist(a[0], a[1], b), segDist(a[2], a[3], b), segDist(b[0], b[1], a), segDist(b[2], b[3], a));
  };
  const rectPt = (r, x, y) => Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - y, 0, y - r[3]));
  const segRect = (s, r) => {
    const inside = (x, y) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
    if (inside(s[0], s[1]) || inside(s[2], s[3])) return 0;
    const edges = [[r[0], r[1], r[2], r[1]], [r[2], r[1], r[2], r[3]], [r[2], r[3], r[0], r[3]], [r[0], r[3], r[0], r[1]]];
    return Math.min(...edges.map((e) => segSeg(s, e)));
  };
  const rectRect = (a, b) => Math.hypot(Math.max(a[0] - b[2], 0, b[0] - a[2]), Math.max(a[1] - b[3], 0, b[1] - a[3]));
  const normRect = (w) => [Math.min(w[0], w[2]), Math.min(w[1], w[3]), Math.max(w[0], w[2]), Math.max(w[1], w[3])];
  function shapesOf(L) {
    const out = [];
    const cap = (k, i, s, r) => out.push({ k, i, s, r });
    for (const [i, m] of (L.bombs || []).entries()) cap('bombs', i, [m[0], m[1], m[0], m[1]], P.BOMB_R);
    for (const [i, m] of (L.magnets || []).entries()) cap('magnets', i, [m[0], m[1], m[0], m[1]], 44);
    for (const [i, s] of (L.saws || []).entries()) cap('saws', i, [s[0] - s[2], s[1] - s[3], s[0] + s[2], s[1] + s[3]], P.SAW_R);
    for (const [i, p] of (L.portals || []).entries()) { cap('portals', i, [p[0], p[1], p[0], p[1]], P.PORTAL_R); cap('portals', i, [p[2], p[3], p[2], p[3]], P.PORTAL_R); }
    // стенка-качалка: при ударе поворачивается, поэтому запас толще
    for (const [i, s] of (L.walls || []).entries()) cap('walls', i, s, 18);
    for (const [i, s] of (L.blocks || []).entries()) cap('blocks', i, s, 14);
    for (const [i, s] of (L.pads || []).entries()) cap('pads', i, s, 18);
    for (const [i, s] of (L.spikes || []).entries()) for (const o of s[5] ? [0, 0.5, 1] : [0]) {
      const dx = (s[4] || 0) * o;
      cap('spikes', i, [s[0] + dx, s[1], s[2] + dx, s[3]], P.SPIKE_H);
    }
    for (const [i, w] of (L.water || []).entries()) out.push({ k: 'water', i, rect: normRect(w) });
    // горизонтальный мир: под счётом, звёздами и полоской краски по центру сверху висит надпись уровня — туда ничего не ставим
    if (L.land) {
      out.push({ k: 'hud', i: 0, rect: [P.W / 2 - 270, 0, P.W / 2 + 270, L.fade ? 296 : 262] });
      // кнопки «?» и «заново» по бокам
      out.push({ k: 'hud', i: 1, rect: [26, 136, 106, 226] }, { k: 'hud', i: 2, rect: [1172, 136, 1244, 226] });
    }
    return out;
  }
  function gapOf(a, b) {
    if (a.rect && b.rect) return rectRect(a.rect, b.rect);
    if (a.rect) return segRect(b.s, a.rect) - b.r;
    if (b.rect) return segRect(a.s, b.rect) - a.r;
    return segSeg(a.s, b.s) - a.r - b.r;
  }
  // Список наложений: пустой — всё в порядке. gap — минимальный просвет между предметами, px.
  function overlaps(L, gap = 12) {
    const sh = shapesOf(L), bad = [];
    const name = (o) => o.k + '#' + o.i;
    for (let a = 0; a < sh.length; a++) for (let b = a + 1; b < sh.length; b++) {
      if (sh[a].k === sh[b].k && sh[a].i === sh[b].i) continue;
      if (gapOf(sh[a], sh[b]) < gap) bad.push(name(sh[a]) + ' ↔ ' + name(sh[b]));
    }
    // кольцо (с размахом движения) и щит
    const ax = L.move ? L.move.ax : 0, [hx, hy] = L.hoop;
    const hoop = { k: 'hoop', i: 0, rect: [hx - P.BOARD_X - 16 - ax, hy - 140, hx + P.BOARD_X + 16 + ax, hy + 100] };
    const ball = { k: 'ball', i: 0, s: [L.ball[0], L.ball[1], L.ball[0], L.ball[1]], r: P.BALL_R };
    for (const o of sh) {
      // неподвижные шипы у края экрана могут стоять рядом с кольцом у стены
      if (!(o.k === 'spikes' && L.wall && !L.move && edgeSpike(L.spikes[o.i])) && gapOf(o, hoop) < 0) bad.push(name(o) + ' ↔ кольцо');
      if (gapOf(o, ball) < (o.k === 'hud' ? 4 : 30)) bad.push(name(o) + ' ↔ мяч');
    }
    for (const [i, st] of (L.stars || []).entries()) {
      const s = { k: 'star', i, s: [st[0], st[1], st[0], st[1]], r: P.STAR_R };
      for (const o of sh) if (o.k !== 'water' && gapOf(o, s) < 0) bad.push(name(o) + ' ↔ звезда#' + i);
    }
    return [...new Set(bad)];
  }

  const api = { ballHint, hintKey, run, findWins, solveLevel, valid, placeStars, segDist, usefulness, MECH, HELP, stars3, bypass, splitIndex, farHazards, fitStars, dives, waterClear, hazardsDry, NEAR, overlaps, shapesOf, gapOf };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Solver = api;
})(this);
