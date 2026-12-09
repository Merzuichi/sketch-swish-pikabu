// Редактор уровней (режим разработчика). Включается: ?dev в адресе или 5 нажатий по логотипу в меню.
// Уровень рисуется на игровом холсте; панель инструментов и свойств — HTML поверх, справа.
// Сохранение пишет tools/design.json через локальный сервер и пересчитывает js/levels.js.
(function () {
  const P = window.Physics, A = window.Art, Sol = window.Solver;
  const TAU = Math.PI * 2;
  const E = { design: null, index: 0, sel: null, tool: 'move', drag: null, dirty: false, check: null, msg: '', game: null };

  // ---------- инструменты ----------
  const TOOLS = [
    ['move', '✋ Двигать'], ['ball', '🏀 Мяч'], ['hoop', '🥅 Кольцо'], ['walls', '▬ Стенка'], ['pads', '⏏ Батут'],
    ['spikes', '▲ Шипы'], ['bombs', '💣 Бомба'], ['saws', '⚙ Пила'], ['winds', '💨 Ветер'], ['water', '💧 Вода'],
    ['portals', '◎ Портал'], ['magnets', 'U Магнит'],
  ];
  const snap = (v) => Math.round(v / 10) * 10;
  const DEFAULTS = {
    walls: (x, y) => [x - 90, y, x + 90, y],
    pads: (x, y) => [x - 90, y, x + 90, y],
    spikes: (x, y) => [x - 90, y, x + 90, y],
    bombs: (x, y) => [x, y],
    saws: (x, y) => [x, y, 120, 0, 2.4],
    winds: (x, y) => [x - 130, y - 110, x + 130, y + 110, 1800, 0],
    water: (x, y) => [x - 150, y - 90, x + 150, y + 90],
    portals: (x, y) => [x, y, x, Math.max(260, y - 360)],
    magnets: (x, y) => [x, y],
  };
  const SEG = ['walls', 'pads', 'spikes'], RECT = ['winds', 'water'], PT = ['bombs', 'magnets'];
  const L = () => E.design[E.index];

  // Ручки для перетаскивания: точка + как её двигать.
  function handles(lv) {
    const h = [];
    const pt = (key, i, ix, iy, part) => h.push({ key, i, part, get: () => { const o = i < 0 ? lv[key] : lv[key][i]; return [o[ix], o[iy]]; },
      set: (x, y) => { const o = i < 0 ? lv[key] : lv[key][i]; o[ix] = x; o[iy] = y; } });
    pt('ball', -1, 0, 1, 'c');
    pt('hoop', -1, 0, 1, 'c');
    for (const key of SEG.concat(RECT)) (lv[key] || []).forEach((s, i) => {
      pt(key, i, 0, 1, 'a');
      pt(key, i, 2, 3, 'b');
      h.push({ key, i, part: 'mid', get: () => [(s[0] + s[2]) / 2, (s[1] + s[3]) / 2],
        set: (x, y) => { const dx = x - (s[0] + s[2]) / 2, dy = y - (s[1] + s[3]) / 2; s[0] += dx; s[2] += dx; s[1] += dy; s[3] += dy; } });
    });
    for (const key of PT) (lv[key] || []).forEach((s, i) => pt(key, i, 0, 1, 'c'));
    (lv.portals || []).forEach((s, i) => { pt('portals', i, 0, 1, 'in'); pt('portals', i, 2, 3, 'out'); });
    (lv.saws || []).forEach((s, i) => {
      pt('saws', i, 0, 1, 'c');
      h.push({ key: 'saws', i, part: 'amp', get: () => [s[0] + s[2], s[1] + s[3]], set: (x, y) => { s[2] = x - s[0]; s[3] = y - s[1]; } });
    });
    return h;
  }

  // ---------- рисование ----------
  function draw(c, time) {
    const lv = E.design && L();
    if (!lv) { A.text(c, E.msg || 'Загрузка уровней…', 360, 640, 34); return; }
    A.background(c, 1, time, { x0: -400, y0: -400, x1: 1120, y1: 1680 });
    // сетка
    c.strokeStyle = 'rgba(255,255,255,.05)';
    c.lineWidth = 1;
    for (let x = 0; x <= 720; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 1280); c.stroke(); }
    for (let y = 0; y <= 1280; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(720, y); c.stroke(); }
    c.fillStyle = 'rgba(255,60,80,.12)';
    c.fillRect(0, 0, 720, P.MIN_Y);
    A.text(c, 'зона интерфейса — рисовать нельзя', 360, P.MIN_Y - 20, 20, 'rgba(255,255,255,.4)');

    for (const w of lv.water || []) A.water(c, w, time);
    for (const w of lv.winds || []) A.wind(c, w, time);
    for (const m of lv.magnets || []) A.magnet(c, m[0], m[1], P.MAGNET_R, time);
    A.hoopBack(c, lv.hoop[0], lv.hoop[1], lv.wall);
    for (const p of lv.portals || []) { A.portal(c, p[0], p[1], P.PORTAL_R, time, false); A.portal(c, p[2], p[3], P.PORTAL_R, time, true); }
    for (const s of lv.saws || []) A.saw(c, s, P.sawPos(s, time), P.SAW_R, time);
    for (const s of lv.blocks || []) A.block(c, s);
    for (const s of lv.walls || []) A.swingBar(c, s[0], s[1], s[2], s[3]);
    for (const p of lv.pads || []) A.trampoline(c, p, 0);
    for (const s of lv.spikes || []) A.spikes(c, P.spikePos(s, time), s);
    for (const m of lv.bombs || []) A.bomb(c, m[0], m[1], P.BOMB_R, time);
    const chk = E.check;
    if (chk && chk.stars) chk.stars.forEach((s) => A.star(c, s[0], s[1], P.STAR_R, true));
    if (chk && chk.hint) {
      const [x1, y1, x2, y2] = chk.hint;
      A.arrow(c, [x1, y1], [(x1 + x2) / 2, (y1 + y2) / 2], [x2, y2], time * 40);
    }
    if (chk && chk.trail) {
      c.setLineDash([6, 10]);
      c.strokeStyle = 'rgba(255,255,255,.5)';
      c.lineWidth = 3;
      c.beginPath();
      chk.trail.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
      c.stroke();
      c.setLineDash([]);
    }
    A.ball(c, lv.ball[0], lv.ball[1], P.BALL_R, A.SKINS[0]);
    A.hoopFront(c, lv.hoop[0], lv.hoop[1], 0, lv.wall, null);
    if (lv.move) {
      c.setLineDash([10, 10]);
      c.strokeStyle = '#ffd21f';
      c.lineWidth = 4;
      c.beginPath(); c.moveTo(lv.hoop[0] - lv.move.ax, lv.hoop[1] + 30); c.lineTo(lv.hoop[0] + lv.move.ax, lv.hoop[1] + 30); c.stroke();
      c.setLineDash([]);
    }
    // ручки
    for (const hd of handles(lv)) {
      const [x, y] = hd.get();
      const on = E.sel && E.sel.key === hd.key && E.sel.i === hd.i;
      c.beginPath();
      c.arc(x, y, hd.part === 'mid' ? 8 : 11, 0, TAU);
      c.fillStyle = on ? '#ffd21f' : hd.part === 'mid' ? 'rgba(255,255,255,.5)' : '#fff';
      c.fill();
      c.lineWidth = 3;
      c.strokeStyle = '#3a0d4a';
      c.stroke();
    }
    // длина «краски» от мяча — для ориентира
    c.beginPath();
    c.arc(lv.ball[0], lv.ball[1], lv.ink, 0, TAU);
    c.setLineDash([4, 14]);
    c.strokeStyle = 'rgba(255,255,255,.18)';
    c.lineWidth = 2;
    c.stroke();
    c.setLineDash([]);
  }

  // ---------- ввод на холсте ----------
  function pointer(type, p) {
    if (!E.design) return;
    const lv = L();
    const x = snap(p.x), y = snap(p.y);
    if (type === 'down') {
      if (E.tool === 'ball') { lv.ball = [x, y]; changed(); return; }
      if (E.tool === 'hoop') { lv.hoop = [x, y]; changed(); return; }
      if (DEFAULTS[E.tool]) {
        (lv[E.tool] = lv[E.tool] || []).push(DEFAULTS[E.tool](x, y));
        E.sel = { key: E.tool, i: lv[E.tool].length - 1 };
        E.tool = 'move';
        changed();
        return;
      }
      // выбор ближайшей ручки
      let best = null, bd = 30;
      for (const hd of handles(lv)) {
        const [hx, hy] = hd.get(), d = Math.hypot(hx - p.x, hy - p.y);
        if (d < bd) { bd = d; best = hd; }
      }
      E.sel = best ? { key: best.key, i: best.i } : null;
      E.drag = best;
      panel();
    } else if (type === 'move' && E.drag) {
      E.drag.set(x, y);
      E.dirty = true;
      E.check = null;
    } else if (type === 'up') {
      if (E.drag) changed();
      E.drag = null;
    }
  }

  function changed() {
    E.dirty = true;
    E.check = null;
    const lv = L();
    if (lv.chapter) lv.edited = true;
    panel();
  }

  // ---------- HTML-панель ----------
  let box = null;
  const css = `
  #ed{position:fixed;top:0;right:0;width:340px;height:100%;overflow:auto;background:#1d1b20ee;color:#fff;font:14px/1.35 "Segoe UI",Rubik,sans-serif;padding:12px;box-sizing:border-box;z-index:5}
  #ed h3{margin:12px 0 6px;font-size:13px;color:#d9a6e6;text-transform:uppercase;letter-spacing:.05em}
  #ed button{background:#9b2cf5;color:#fff;border:0;border-radius:10px;padding:7px 10px;margin:2px;font:600 13px inherit;cursor:pointer;box-shadow:0 3px 0 #7618c2}
  #ed button.on{background:#63a30c;box-shadow:0 3px 0 #4a7d06}
  #ed button.gray{background:#6c6779;box-shadow:0 3px 0 #4b4757}
  #ed button.red{background:#d92b3c;box-shadow:0 3px 0 #9b1626}
  #ed select,#ed input,#ed textarea{background:#2c2833;color:#fff;border:1px solid #47454c;border-radius:8px;padding:5px;font:13px inherit;box-sizing:border-box}
  #ed label{display:flex;justify-content:space-between;align-items:center;margin:4px 0;gap:8px}
  #ed label input{width:120px}
  #ed .row{display:flex;flex-wrap:wrap}
  #ed pre{white-space:pre-wrap;background:#2c2833;padding:8px;border-radius:8px;font-size:12px;margin:6px 0}
  #ed .good{color:#9df25a}#ed .bad{color:#ff7a6e}`;

  // поле игры сужается, чтобы панель его не закрывала
  function showPanel(on) {
    if (box) box.style.display = on ? '' : 'none';
    document.getElementById('game').style.width = on ? 'calc(100% - 340px)' : '';
    window.dispatchEvent(new Event('resize'));
  }

  function el(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  function levelName(lv, i) {
    if (lv.daily) return `#${i + 1} день`;
    if (lv.chapter) return `#${i + 1} гл.${lv.chapter} ${lv.mech || ''}${lv.edited ? ' ✎' : ''}`;
    return `#${i + 1} ручной`;
  }

  function panel() {
    if (!box) return;
    const lv = E.design && L();
    if (!lv) { box.innerHTML = `<b>Редактор уровней</b><pre>${esc(E.msg || 'Загрузка…')}</pre><button class="gray" data-a="exit">Выйти</button>`; return; }
    const opts = E.design.map((q, i) => `<option value="${i}" ${i === E.index ? 'selected' : ''}>${esc(levelName(q, i))}</option>`).join('');
    const tools = TOOLS.map(([id, name]) => `<button data-tool="${id}" class="${E.tool === id ? 'on' : ''}">${name}</button>`).join('');
    let selHtml = '<i>Ничего не выбрано. Нажми на ручку объекта.</i>';
    if (E.sel && E.sel.key !== 'ball' && E.sel.key !== 'hoop') {
      const o = lv[E.sel.key][E.sel.i];
      const field = (label, k, step = 10) => `<label>${label}<input type="number" step="${step}" data-sel="${k}" value="${o[k]}"></label>`;
      selHtml = `<b>${esc(Sol.MECH[E.sel.key] ? Sol.MECH[E.sel.key].name : E.sel.key)} ${E.sel.i + 1}</b>`;
      if (E.sel.key === 'winds') selHtml += field('сила X', 4, 100) + field('сила Y (вверх < 0)', 5, 100);
      if (E.sel.key === 'saws') selHtml += field('ход X', 2) + field('ход Y', 3) + field('период, с (0 = стоит)', 4, 0.1);
      if (E.sel.key === 'spikes') selHtml += '<div>Зубья смотрят влево от направления A→B.</div><button data-a="flip">Развернуть зубья</button>';
      selHtml += `<div><button class="red" data-a="del">Удалить</button></div>`;
    } else if (E.sel) selHtml = `<b>${E.sel.key === 'ball' ? 'Мяч' : 'Кольцо'}</b>`;

    const chk = E.check;
    let chkHtml = '';
    if (chk && chk.busy) chkHtml = '<pre>Считаю…</pre>';
    else if (chk && chk.fail) chkHtml = `<pre class="bad">${esc(chk.fail)}</pre>`;
    else if (chk) {
      const use = Object.entries(chk.use || {}).map(([k, v]) => {
        const need = { help: 0.75, portal: 0.8, hazard: 0.4 }[Sol.MECH[k].kind];
        return `<span class="${v >= need ? 'good' : 'bad'}">${Sol.MECH[k].name}: ${Math.round(v * 100)}%</span>`;
      }).join('<br>');
      chkHtml = `<pre>Решений: ${chk.wins} из ${chk.tries} попыток\nУстойчивость: ${chk.score}/8\n${chk.noLine ? '<span class="bad">Проходится БЕЗ линии!</span>' : '<span class="good">Без линии не проходится</span>'}</pre>` +
        (use ? `<pre>Польза механик (сколько решений ломает):\n${use}</pre>` : '');
    }

    box.innerHTML = `
      <div class="row"><b style="flex:1">Редактор уровней</b><button class="gray" data-a="exit">Выйти</button></div>
      <h3>Уровень</h3>
      <div class="row"><button data-a="prev">◀</button><select data-a="pick" style="flex:1">${opts}</select><button data-a="next">▶</button></div>
      <div class="row"><button data-a="new">+ Новый</button><button data-a="dup">Копия</button><button data-a="up">↑</button><button data-a="down">↓</button><button class="red" data-a="remove">Удалить</button></div>
      <h3>Свойства уровня</h3>
      <label>Краска<input type="number" step="10" data-lv="ink" value="${lv.ink}"></label>
      <label>Подсказка<input type="text" data-lv="tip" value="${esc(lv.tip || '')}"></label>
      <label>Тающая краска, с<input type="number" step="0.1" data-lv="fade" value="${lv.fade || ''}" placeholder="нет"></label>
      <label>Щит у стены<input type="checkbox" data-lv="wall" ${lv.wall ? 'checked' : ''} style="width:auto"></label>
      <label>Кольцо ездит, ход<input type="number" step="10" data-lv="moveax" value="${lv.move ? lv.move.ax : ''}" placeholder="нет"></label>
      <label>…период, с<input type="number" step="0.5" data-lv="moveperiod" value="${lv.move ? lv.move.period : ''}"></label>
      <h3>Добавить объект</h3>
      <div class="row">${tools}</div>
      <div style="font-size:12px;color:#aaa">Выбери инструмент и нажми на поле. Ручки двигаются мышкой, шаг сетки 10.</div>
      <h3>Выбрано</h3>${selHtml}
      <h3>Проверка</h3>
      <div class="row"><button data-a="check">Проверить решателем</button><button data-a="test">▶ Сыграть</button></div>
      ${chkHtml}
      <h3>Сохранение</h3>
      <div class="row"><button data-a="save" class="${E.dirty ? 'on' : 'gray'}">${E.dirty ? '💾 Сохранить всё' : 'Сохранено'}</button></div>
      <pre>${esc(E.msg || 'Сохранение пишет tools/design.json и пересчитывает звёзды и подсказки (js/levels.js). После этого страница перезагрузится.')}</pre>
      <h3>JSON уровня</h3>
      <textarea data-a="json" rows="8" style="width:100%">${esc(JSON.stringify(lv))}</textarea>
      <button data-a="applyjson">Применить JSON</button>`;
  }

  function onClick(e) {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.tool) { E.tool = t.dataset.tool; panel(); return; }
    const a = t.dataset.a, lv = L();
    if (a === 'exit') { if (E.dirty && !confirm('Есть несохранённые правки. Выйти без сохранения?')) return; close(); }
    else if (a === 'prev') select(Math.max(0, E.index - 1));
    else if (a === 'next') select(Math.min(E.design.length - 1, E.index + 1));
    else if (a === 'new') { E.design.splice(E.index + 1, 0, { ball: [560, 330], hoop: [156, 900], ink: 640, wall: true, tip: 'Новый уровень' }); select(E.index + 1); changed(); }
    else if (a === 'dup') { const q = JSON.parse(JSON.stringify(lv)); delete q.slot; delete q.intro; E.design.splice(E.index + 1, 0, q); select(E.index + 1); changed(); }
    else if (a === 'up' && E.index > 0) { E.design.splice(E.index - 1, 0, E.design.splice(E.index, 1)[0]); select(E.index - 1); changed(); }
    else if (a === 'down' && E.index < E.design.length - 1) { E.design.splice(E.index + 1, 0, E.design.splice(E.index, 1)[0]); select(E.index + 1); changed(); }
    else if (a === 'remove') { if (E.design.length > 1 && confirm('Удалить уровень ' + (E.index + 1) + '?')) { E.design.splice(E.index, 1); select(Math.min(E.index, E.design.length - 1)); changed(); } }
    else if (a === 'del' && E.sel) { lv[E.sel.key].splice(E.sel.i, 1); if (!lv[E.sel.key].length) delete lv[E.sel.key]; E.sel = null; changed(); }
    else if (a === 'flip' && E.sel) { const s = lv.spikes[E.sel.i]; lv.spikes[E.sel.i] = [s[2], s[3], s[0], s[1], ...s.slice(4)]; changed(); }
    else if (a === 'check') check();
    else if (a === 'test') test();
    else if (a === 'save') saveAll();
    else if (a === 'applyjson') {
      try { E.design[E.index] = JSON.parse(box.querySelector('[data-a=json]').value); E.sel = null; changed(); }
      catch (err) { alert('Ошибка в JSON: ' + err.message); }
    }
  }

  function onInput(e) {
    const t = e.target, lv = L();
    if (t.dataset.a === 'pick') { select(Number(t.value)); return; }
    if (t.dataset.sel !== undefined && E.sel) { lv[E.sel.key][E.sel.i][Number(t.dataset.sel)] = Number(t.value); E.dirty = true; E.check = null; return; }
    const k = t.dataset.lv;
    if (!k) return;
    if (k === 'ink') lv.ink = Number(t.value) || 600;
    else if (k === 'tip') lv.tip = t.value;
    else if (k === 'fade') { if (Number(t.value) > 0) lv.fade = Number(t.value); else delete lv.fade; }
    else if (k === 'wall') lv.wall = t.checked || undefined;
    else if (k === 'moveax' || k === 'moveperiod') {
      const ax = Number(box.querySelector('[data-lv=moveax]').value), per = Number(box.querySelector('[data-lv=moveperiod]').value) || 4;
      if (ax > 0) lv.move = { ax, period: per }; else delete lv.move;
    }
    if (lv.chapter) lv.edited = true;
    E.dirty = true;
    E.check = null;
    if (t.type === 'checkbox') panel();
  }

  function select(i) { E.index = i; E.sel = null; E.check = null; panel(); }

  // Решатель в браузере: решение, звёзды, польза каждой механики.
  function check() {
    const lv = JSON.parse(JSON.stringify(L()));
    E.check = { busy: true };
    panel();
    setTimeout(() => {
      const noLine = Sol.run(lv, null).sim.result === 'win';
      const r = Sol.solveLevel(lv, { budget: 40000, want: 50, needBudget: 8000, maxNeed: 4 });
      if (!r) { E.check = { fail: 'Решение не найдено (прямой линией). Уровень, скорее всего, непроходим — или нужна кривая линия.' }; panel(); return; }
      const use = Sol.usefulness(lv, { lines: r.lines, budget: 15000 });
      E.check = { ...r, use, noLine, trail: Sol.run(lv, r.hint).trail.filter((p, i) => i % 3 === 0) };
      panel();
    }, 30);
  }

  // Сыграть уровень в игре; по окончании вернуться в редактор.
  function test() {
    const lv = JSON.parse(JSON.stringify(L()));
    if (E.check && E.check.stars) { lv.stars = E.check.stars; lv.hint = E.check.hint; }
    showPanel(false);
    E.game.test(lv, (res) => {
      showPanel(true);
      E.msg = `Тест: ${res.result === 'win' ? 'ПОПАЛ' : 'мимо'} (${res.reason || ''}), звёзд ${res.stars}`;
      panel();
    });
  }

  async function saveAll() {
    // в design.json — только дизайн, без звёзд и подсказок (их считает tools/solve.js)
    const clean = E.design.map((q) => { const o = { ...q }; delete o.stars; delete o.hint; return o; });
    E.msg = 'Сохраняю и пересчитываю звёзды… (может занять минуту)';
    panel();
    try {
      const r = await fetch('/api/design', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(clean) });
      const j = await r.json();
      E.msg = (j.ok ? 'Сохранено.\n' : 'ОШИБКА — design.json записан, но пересчёт не удался:\n') + j.log;
      if (j.ok) { E.dirty = false; sessionStorage.setItem('dd-editor', String(E.index)); setTimeout(() => location.reload(), 900); }
    } catch (err) {
      E.msg = 'Сервер недоступен. Запусти node tools/serve.js и открой http://localhost:8123/?dev';
    }
    panel();
  }

  async function open(game, startIndex) {
    E.game = game;
    if (!box) {
      const st = document.createElement('style');
      st.textContent = css;
      document.head.appendChild(st);
      box = el('<div id="ed"></div>');
      box.addEventListener('click', onClick);
      box.addEventListener('input', onInput);
      box.addEventListener('change', onInput);
      document.body.appendChild(box);
    }
    showPanel(true);
    E.active = true;
    panel();
    if (!E.design) {
      try { E.design = await (await fetch('/api/design')).json(); }
      catch (err) { E.msg = 'Редактору нужен локальный сервер: node tools/serve.js, затем http://localhost:8123/?dev'; panel(); return; }
    }
    const saved = sessionStorage.getItem('dd-editor');
    if (saved != null) { sessionStorage.removeItem('dd-editor'); startIndex = Number(saved); }
    E.index = Math.max(0, Math.min(E.design.length - 1, startIndex || 0));
    panel();
  }

  function close() {
    E.active = false;
    showPanel(false);
    E.game.exit();
  }

  window.addEventListener('keydown', (e) => {
    if (!E.active || !E.sel || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    if (e.key === 'Delete' || e.key === 'Backspace') {
      const lv = L();
      if (E.sel.key === 'ball' || E.sel.key === 'hoop') return;
      lv[E.sel.key].splice(E.sel.i, 1);
      if (!lv[E.sel.key].length) delete lv[E.sel.key];
      E.sel = null;
      changed();
    }
  });

  window.Editor = { open, draw, pointer, get active() { return E.active; }, resume() { E.active = true; if (box) box.style.display = ''; } };
})();
