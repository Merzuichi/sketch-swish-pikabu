// Звуки «по названию»: всплеск, сетка, взрыв, звезда, щит, обод, пила, шипы. Синтез написан с помощью Codex.
window.SfxSynth = function (ctx, out, noiseBuf) {
  // синус со скольжением высоты и затуханием
  function tone(t, f, to, dur, amp, attack = 0.003) {
    const s = ctx.createOscillator(), g = ctx.createGain();
    s.frequency.setValueAtTime(f, t);
    s.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(amp, t + attack);
    g.gain.exponentialRampToValueAtTime(0.00001, t + dur);
    g.gain.linearRampToValueAtTime(0, t + dur + 0.004);
    s.connect(g).connect(out);
    s.start(t);
    s.stop(t + dur + 0.006);
  }
  // порция отфильтрованного шума; drive > 0 — перегруз
  function noise(t, dur, amp, hp, lp, drive = 0, attack = 0.002) {
    const s = ctx.createBufferSource(), g = ctx.createGain();
    const hi = ctx.createBiquadFilter(), lo = ctx.createBiquadFilter();
    s.buffer = noiseBuf;
    s.loop = true;
    hi.type = 'highpass';
    hi.frequency.value = hp;
    hi.Q.value = 0.5;
    lo.type = 'lowpass';
    lo.frequency.value = lp;
    lo.Q.value = 0.5;
    s.connect(hi).connect(lo);
    if (drive) {
      const sh = ctx.createWaveShaper(), curve = new Float32Array(1025);
      for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(drive * (2 * i / 1024 - 1));
      sh.curve = curve;
      sh.oversample = '2x';
      lo.connect(sh).connect(g);
    } else lo.connect(g);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(amp, t + attack);
    g.gain.exponentialRampToValueAtTime(0.00001, t + dur);
    g.gain.linearRampToValueAtTime(0, t + dur + 0.004);
    g.connect(out);
    s.start(t, Math.random() * noiseBuf.duration);
    s.stop(t + dur + 0.006);
  }
  const now = () => ctx.currentTime + 0.005;
  const strength = (v) => 0.4 + 0.6 * Math.sqrt(Math.max(0, Math.min(1, (v - 120) / 1480)));

  // Мяуканье: пила с плавной высотой, вибрато и дыханием проходит через три полосовых фильтра,
  // чьи центры уезжают от «и» к «а» и «о» — получается «мя-а-ау».
  // kind: 'happy' — радостное, 'sad' — протяжное грустное, 'chirp' — короткое «мрр».
  function meow(kind = 'happy') {
    const P = {
      happy: { dur: 0.5, f: [[0, 560], [0.3, 800], [0.65, 720], [1, 560]], f1: [[0, 380], [0.35, 850], [1, 520]], f2: [[0, 2300], [0.35, 1500], [1, 1000]], vib: 6, att: 0.05 },
      sad: { dur: 0.9, f: [[0, 430], [0.25, 580], [0.6, 400], [1, 290]], f1: [[0, 400], [0.3, 800], [1, 450]], f2: [[0, 2200], [0.3, 1300], [1, 850]], vib: 5, att: 0.08 },
      chirp: { dur: 0.2, f: [[0, 620], [0.4, 930], [1, 700]], f1: [[0, 520], [1, 720]], f2: [[0, 1800], [1, 1500]], vib: 24, att: 0.015 },
    }[kind] || null;
    if (!P) return;
    const t = now(), d = P.dur, pitch = 0.94 + Math.random() * 0.14;
    const curve = (param, pts, k = 1) => {
      param.setValueAtTime(pts[0][1] * k, t);
      for (const [u, v] of pts.slice(1)) param.linearRampToValueAtTime(v * k, t + u * d);
    };
    const src = ctx.createOscillator(), lfo = ctx.createOscillator(), lfoG = ctx.createGain();
    src.type = 'sawtooth';
    curve(src.frequency, P.f, pitch);
    lfo.frequency.value = P.vib;
    lfoG.gain.value = 9;
    lfo.connect(lfoG).connect(src.frequency);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(0.3, t + P.att);
    env.gain.setValueAtTime(0.3, t + d * 0.6);
    env.gain.linearRampToValueAtTime(0, t + d);
    // формантные фильтры: чем выше номер, тем тише
    const mix = ctx.createGain();
    mix.gain.value = 1;
    [[P.f1, 7, 1], [P.f2, 9, 0.55], [[[0, 3100], [1, 3000]], 10, 0.25]].forEach(([pts, q, gain]) => {
      const bp = ctx.createBiquadFilter(), g = ctx.createGain();
      bp.type = 'bandpass';
      bp.Q.value = q;
      curve(bp.frequency, pts);
      g.gain.value = gain;
      src.connect(bp).connect(g).connect(mix);
    });
    // дыхание
    const br = ctx.createBufferSource(), bf = ctx.createBiquadFilter(), bg = ctx.createGain();
    br.buffer = noiseBuf;
    br.loop = true;
    bf.type = 'bandpass';
    bf.frequency.value = 2600;
    bf.Q.value = 0.8;
    bg.gain.value = 0.05;
    br.connect(bf).connect(bg).connect(mix);
    mix.connect(env).connect(out);
    for (const n of [src, lfo, br]) n.start(t);
    for (const n of [src, lfo, br]) n.stop(t + d + 0.03);
  }

  // Гавканье: короткий «гав» — пила с падающей высотой через формантные фильтры и всплеск шума; скулёж — плавная нота.
  function bark(kind = 'happy') {
    const t0 = now();
    const woof = (t, f0, f1, d, vol) => {
      const src = ctx.createOscillator(), env = ctx.createGain(), mix = ctx.createGain();
      src.type = 'sawtooth';
      src.frequency.setValueAtTime(f0, t);
      src.frequency.exponentialRampToValueAtTime(f1, t + d);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(vol, t + 0.012);
      env.gain.exponentialRampToValueAtTime(0.001, t + d);
      for (const [fr, q, g] of [[680, 5, 1], [1150, 6, 0.6], [2400, 7, 0.2]]) {
        const bp = ctx.createBiquadFilter(), gg = ctx.createGain();
        bp.type = 'bandpass';
        bp.frequency.value = fr;
        bp.Q.value = q;
        gg.gain.value = g;
        src.connect(bp).connect(gg).connect(mix);
      }
      mix.connect(env).connect(out);
      src.start(t);
      src.stop(t + d + 0.02);
      noise(t, d * 0.8, vol * 0.5, 600, 3500, 1, 0.004);
    };
    if (kind === 'sad') {
      // скулёж: тянущаяся нота с вибрато, высота идёт вверх и падает
      const src = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), env = ctx.createGain();
      src.type = 'triangle';
      src.frequency.setValueAtTime(620, t0);
      src.frequency.linearRampToValueAtTime(900, t0 + 0.25);
      src.frequency.linearRampToValueAtTime(520, t0 + 0.75);
      lfo.frequency.value = 7;
      lg.gain.value = 14;
      lfo.connect(lg).connect(src.frequency);
      env.gain.setValueAtTime(0, t0);
      env.gain.linearRampToValueAtTime(0.22, t0 + 0.06);
      env.gain.setValueAtTime(0.22, t0 + 0.5);
      env.gain.linearRampToValueAtTime(0, t0 + 0.8);
      src.connect(env).connect(out);
      src.start(t0);
      lfo.start(t0);
      src.stop(t0 + 0.82);
      lfo.stop(t0 + 0.82);
    } else if (kind === 'chirp') woof(t0, 560, 380, 0.1, 0.28);
    else { woof(t0, 360, 220, 0.14, 0.34); woof(t0 + 0.2, 400, 240, 0.14, 0.34); }
  }

  return {
    meow, bark,
    bomb() {
      const t = now();
      noise(t, 0.035, 0.16, 900, 11000, 2);
      tone(t, 155, 39, 0.78, 0.25, 0.009);
      tone(t + 0.008, 73, 30, 0.95, 0.075, 0.014);
      noise(t + 0.006, 1.08, 0.22, 35, 1350, 5, 0.018);
      noise(t + 0.025, 0.38, 0.065, 180, 3200, 2, 0.008);
      [0.085, 0.16, 0.27, 0.43, 0.62].forEach((d, i) =>
        noise(t + d + Math.random() * 0.015, 0.025 + i * 0.006, 0.045 / (1 + i * 0.4), 700, 4600, 2));
    },
    // Старый взрыв, улучшенный: тот же характер (удар + гул + обломки), но чище и короче.
    // Резкая атака с щелчком, плотный «тело»-удар 80–160 Гц без низкого мутного гула,
    // хвост 0,55 с вместо 1,1 с, обломки звонче и ближе к удару, лёгкое эхо в конце.
    bombPlus() {
      const t = now();
      noise(t, 0.022, 0.32, 1500, 13000, 3, 0.0005);        // щелчок-атака
      tone(t, 210, 62, 0.34, 0.34, 0.004);                    // основной удар
      tone(t + 0.004, 120, 48, 0.45, 0.16, 0.008);            // тело взрыва
      noise(t + 0.004, 0.55, 0.2, 70, 2200, 4, 0.006);        // огненный гул, короче и без инфранизов
      noise(t + 0.015, 0.2, 0.09, 600, 5200, 2, 0.004);       // треск
      [0.06, 0.11, 0.18, 0.27, 0.38].forEach((d, i) =>        // обломки
        noise(t + d + Math.random() * 0.01, 0.03 + i * 0.005, 0.06 / (1 + i * 0.45), 1200, 7000, 2, 0.001));
      tone(t + 0.16, 160, 70, 0.3, 0.035, 0.02);              // глухое эхо
    },
    // Варианты звука «мяч разорвало»: выбираются в дев-панели (Sfx.burstVariants).
    // 1 — мультяшный «БУМ»: плотный низкий удар с быстрым спадом, без долгого гула
    burstToon() {
      const t = now();
      tone(t, 180, 45, 0.32, 0.42, 0.004);
      tone(t, 95, 38, 0.4, 0.25, 0.006);
      noise(t, 0.16, 0.3, 120, 5200, 3, 0.002);
      noise(t + 0.01, 0.07, 0.12, 2500, 12000, 0, 0.001);
    },
    // 2 — хлопок воздушного шарика: резкий щелчок и шлепок резинки
    burstBalloon() {
      const t = now();
      noise(t, 0.045, 0.55, 600, 14000, 4, 0.0005);
      tone(t, 900, 200, 0.05, 0.12, 0.001);
      noise(t + 0.03, 0.09, 0.12, 200, 2200, 1, 0.003);
      tone(t + 0.035, 220, 90, 0.08, 0.1, 0.002);
    },
    // 3 — «ПУФ» и искорки: мягкий воздушный выдох и звонкие блёстки
    burstPoof() {
      const t = now();
      noise(t, 0.28, 0.32, 150, 1800, 0, 0.02);
      tone(t, 140, 60, 0.22, 0.2, 0.01);
      [0.06, 0.11, 0.17, 0.24].forEach((d, i) => {
        const f = 1800 + i * 420;
        tone(t + d, f, f * 1.02, 0.12, 0.05, 0.001);
      });
    },
    // 4 — «БАХ» и осколки: короткий взрыв и россыпь звонких кусочков
    burstCrack() {
      const t = now();
      noise(t, 0.08, 0.45, 300, 9000, 4, 0.001);
      tone(t, 130, 50, 0.22, 0.32, 0.003);
      [0.07, 0.12, 0.16, 0.22, 0.29, 0.37].forEach((d, i) => {
        const f = 2400 + ((i * 733) % 1600);
        tone(t + d, f, f * 0.9, 0.06, 0.06 / (1 + i * 0.3), 0.001);
        noise(t + d, 0.02, 0.04 / (1 + i * 0.3), 3000, 11000, 0, 0.001);
      });
    },
    // сбор звезды: колокольчики, чем дальше звезда, тем выше
    star(n = 1) {
      n = Math.max(1, Math.min(3, Math.round(n)));
      const t = now(), root = 880 * Math.pow(2, (n - 1) / 4);
      [1, 1.25, 1.5].forEach((r, i) => {
        const at = t + i * 0.055, f = root * r;
        tone(at, f, f, 0.65, 0.16, 0.002);
        tone(at, f * 2.76, f * 2.76, 0.32, 0.052, 0.002);
        tone(at, f * 5.4, f * 5.4, 0.15, 0.016, 0.002);
        tone(at + 0.012, f * 2.003, f * 2.003, 0.48, 0.028, 0.008);
      });
      noise(t + 0.06, 0.22, 0.018, 4800, 10500, 0, 0.012);
    },
    // звезда долетела до счётчика: короткий «дзинь»
    starLand(n = 1) {
      const t = now(), f = 1319 * Math.pow(2, (Math.max(1, Math.min(3, n)) - 1) / 4);
      tone(t, f, f, 0.35, 0.14, 0.002);
      tone(t, f * 2.76, f * 2.76, 0.16, 0.04, 0.002);
    },
    board(v = 700) {
      const t = now(), a = strength(v) * 1.15; // громкость удара в щит
      noise(t, 0.045, 0.13 * a, 280, 4300, 1.8);
      tone(t, 155, 91, 0.13, 0.16 * a);
      [[122, 0.22, 0.11], [213, 0.16, 0.075], [387, 0.105, 0.055], [716, 0.065, 0.025]]
        .forEach(([f, d, g]) => tone(t + 0.003, f, f * 0.985, d, g * a));
      noise(t + 0.012, 0.095, 0.035 * a, 80, 850);
    },
    rim(v = 700) {
      const t = now(), a = strength(v), detune = 0.985 + Math.random() * 0.03;
      tone(t, 150, 76, 0.12, 0.15 * a);
      noise(t, 0.045, 0.14 * a, 550, 6800, 2);
      [[283, 0.39, 0.08], [461, 0.29, 0.065], [739, 0.2, 0.05], [1187, 0.11, 0.035], [1931, 0.055, 0.018]]
        .forEach(([f, d, g]) => tone(t, f * detune, f * detune, d, g * a, 0.002));
    },
    // мяч катится по ободу: короткие глухие касания, повторяются каждые 70 мс
    roll(v = 350) {
      const t = now();
      const a = (0.55 + 0.45 * Math.max(0, Math.min(1, (v - 120) / 1480))) * (0.88 + Math.random() * 0.12);
      const r = 0.9 + Math.random() * 0.2;
      tone(t, 115 * r, 82 * r, 0.065, 0.045 * a, 0.004);
      tone(t, 310 * r, 302 * r, 0.045, 0.025 * a);
      noise(t, 0.074, 0.05 * a, 180, 1900, 1.5, 0.004);
    },
    splash() {
      const t = now();
      noise(t, 0.065, 0.28, 250, 7500, 2, 0.001);
      noise(t + 0.025, 0.18, 0.12, 90, 1700);
      tone(t + 0.008, 190, 48, 0.23, 0.2, 0.002);
      // брызги
      for (let i = 0; i < 32; i++) {
        const d = 0.045 + i / 32 * 0.55 + Math.random() * 0.018;
        const f = 850 + Math.random() * 2400;
        const a = (0.025 + Math.random() * 0.025) * (1 - d);
        noise(t + d, 0.012 + Math.random() * 0.025, a, 1300, 8500);
        tone(t + d, f, f * 0.55, 0.025, a * 0.55);
      }
      // пузыри
      for (let i = 0; i < 6; i++) {
        const d = 0.1 + i * 0.075 + Math.random() * 0.025;
        const f = 230 + Math.random() * 350;
        tone(t + d, f, f * 2.1, 0.065, 0.065 - i * 0.006, 0.004);
      }
    },
    swish(clean) {
      const t = now(), dur = clean ? 0.52 : 0.34;
      const s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noiseBuf;
      s.loop = true;
      hp.type = 'highpass';
      hp.frequency.value = 850;
      bp.type = 'bandpass';
      bp.Q.value = 0.65;
      bp.frequency.setValueAtTime(clean ? 6500 : 4300, t);
      bp.frequency.exponentialRampToValueAtTime(1300, t + dur);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(clean ? 0.36 : 0.3, t + 0.022);
      g.gain.exponentialRampToValueAtTime(0.025, t + dur * 0.8);
      g.gain.linearRampToValueAtTime(0, t + dur);
      s.connect(hp).connect(bp).connect(g).connect(out);
      s.start(t, Math.random() * noiseBuf.duration);
      s.stop(t + dur);
      // щелчки нитей сетки
      for (let i = 0; i < (clean ? 27 : 18); i++) {
        const d = 0.012 + Math.random() * dur * 0.86;
        noise(t + d, 0.009 + Math.random() * 0.013, 0.025 + Math.random() * 0.025, 2200, clean ? 11000 : 7500, 0, 0.001);
      }
    },
    saw() {
      const t = now(), dur = 0.45;
      const blade = ctx.createOscillator(), teeth = ctx.createOscillator();
      const depth = ctx.createGain(), am = ctx.createGain(), lp = ctx.createBiquadFilter(), env = ctx.createGain();
      blade.type = 'sawtooth';
      blade.frequency.setValueAtTime(1100, t);
      blade.frequency.exponentialRampToValueAtTime(1850, t + 0.09);
      blade.frequency.exponentialRampToValueAtTime(650, t + dur);
      teeth.frequency.setValueAtTime(150, t);
      teeth.frequency.linearRampToValueAtTime(95, t + dur);
      depth.gain.value = 0.43;
      am.gain.value = 0.55;
      lp.type = 'lowpass';
      lp.frequency.value = 6500;
      lp.Q.value = 0.5;
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(0.24, t + 0.008);
      env.gain.setValueAtTime(0.24, t + 0.35);
      env.gain.linearRampToValueAtTime(0, t + dur);
      teeth.connect(depth).connect(am.gain);
      blade.connect(am).connect(lp).connect(env).connect(out);
      blade.start(t);
      teeth.start(t);
      blade.stop(t + dur);
      teeth.stop(t + dur);
      noise(t, 0.055, 0.16, 700, 9500, 4);
      for (let i = 0; i < 12; i++) noise(t + 0.015 + i * 0.032, 0.045, 0.09, 450, 4800, 5, 0.001);
    },
    // мяч лопается на шипе: хлопок, шипение воздуха, вялый шлепок резины
    spike() {
      const t = now();
      noise(t, 0.028, 0.38, 180, 12000, 5, 0.0006);
      tone(t + 0.001, 240, 65, 0.045, 0.11, 0.001);
      for (let i = 0; i < 7; i++) noise(t + 0.018 + i * 0.019, 0.045, 0.1 * Math.exp(-i * 0.42), 1900 - i * 220, 10000 - i * 1100, 0, 0.003);
      noise(t + 0.07, 0.035, 0.1, 100, 950, 2);
      tone(t + 0.073, 145, 42, 0.065, 0.075, 0.003);
      noise(t + 0.112, 0.028, 0.055, 80, 650, 1);
    },
  };
};
