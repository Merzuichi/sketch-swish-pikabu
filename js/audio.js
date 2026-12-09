// Звуки синтезируются на лету, файлов нет. Стиль — мультяшный: пружинки, звон, «вжух».
(function () {
  let ctx = null, noiseBuf = null, master = null, sfxBus = null, musicBus = null;
  let synth = null;
  let loud = null;   // тот же синтез через усиление: мяч рвётся на куски (бомба, пила, шипы) — громче остального
  let timer = null, step = 0, nextAt = 0;

  // ---------- фоновая музыка: несколько треков из js/music.js ----------
  const TRACKS = window.MUSIC_TRACKS || [];
  // фон уровней — запись «LOOP ONE» (MarcVittorini, Pixabay), зациклена в assets/music/bg-loop-one.mp3
  // вся музыка игры — «Dancing Friend» (SunixMuz, CC BY 4.0), 40 секунд, зациклен; подпись автора — в окне настроек
  const GAME_BG = { id: 'game-bg', name: 'Dancing Friend (SunixMuz)', file: 'assets/music/sunix/dancing-friend.mp3', info: 'запись, SunixMuz, CC BY 4.0' };
  let fileSrc = null;
  function stopFile() {
    if (fileSrc) { try { fileSrc.stop(); } catch (e) { /* уже остановлен */ } fileSrc = null; }
  }
  function startFile(t) {
    if (!ctx || !t.file) return;
    const go = () => {
      if (cur !== t || !timer) return;
      stopFile();
      fileSrc = ctx.createBufferSource();
      fileSrc.buffer = t.buf;
      fileSrc.loop = true;
      fileSrc.connect(musicBus);
      fileSrc.start();
    };
    if (t.buf) go();
    else if (!t.loading) {
      t.loading = true;
      fetch(t.file).then((r) => r.arrayBuffer()).then((ab) => ctx.decodeAudioData(ab)).then((b) => { t.buf = b; go(); }).catch(() => { t.loading = false; });
    }
  }
  let cur = TRACKS[0], playIdx = -1, scene = '', EIGHTH = 60 / 92 / 2;
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function note(freq, t, dur, type, vol, slideTo) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(musicBus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  function hat(t, vol) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf;
    f.type = 'highpass';
    f.frequency.value = 7000;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    s.connect(f).connect(g).connect(musicBus);
    s.start(t, Math.random() * 0.5);
    s.stop(t + 0.05);
  }
  function playStep(i, t) {
    const T = cur, chord = T.chords[Math.floor(i / 8) % 4], k = i % 8, d = EIGHTH;
    if (T.bassPattern[k]) note(hz(chord[0]), t, d * 1.6, 'triangle', 0.32);
    if (T.chordHits[k]) for (const m of chord.slice(1)) note(hz(m), t, d * 0.9, 'triangle', 0.07);
    if (T.kick[k]) note(130, t, 0.14, 'sine', 0.4, 45);
    if (T.hat[k]) hat(t, 0.1 * T.hat[k]);
    const m = T.melody[i % T.melody.length];
    if (m) { note(hz(m), t, d * 1.7, T.lead, 0.13); note(hz(m + 12), t, d * 0.6, 'sine', 0.03); }
  }
  function schedule() {
    if (!ctx || ctx.state !== 'running' || cur.file) return;
    if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
    while (nextAt < ctx.currentTime + 0.2) {
      playStep(step, nextAt);
      // свинг: нечётные восьмые чуть запаздывают
      nextAt += EIGHTH * (1 + (step % 2 ? -1 : 1) * cur.swing);
      step = (step + 1) % 32;
    }
  }
  function setTrack(t) {
    if (!t || t === cur) return;
    stopFile();
    cur = t;
    if (t.bpm) EIGHTH = 60 / t.bpm / 2;
    step = 0;
    nextAt = 0;
    A.track = { name: t.name, info: t.file ? t.info : t.bpm + ' уд/мин · синтез, js/music.js' };
    startFile(t);
  }

  // голоса котика и пёсика: настоящие записи (Mixkit, свободная лицензия); пока не загрузились или не играют — синтез из sfx.js
  const PET_FILES = {
    // котик: один тихий «Sweet kitty meow» на все настроения, выше на 30% — звучит как котёнок
    meow: { happy: 'meow-happy-mixkit-93', chirp: 'meow-happy-mixkit-93', sad: 'meow-happy-mixkit-93' },
    // пёсик: один тихий щенячий «гаф» (короткий тявк из записи Mixkit «happy puppy barks», смягчён и поднят по тону) на все случаи
    bark: { happy: 'bark-puppy-cute', chirp: 'bark-puppy-cute', sad: 'bark-puppy-cute' },
  };
  const PET_TUNE = { meow: { rate: 1.3, vol: 0.3 }, bark: { rate: 1, vol: 0.5 } };
  const petBufs = {};
  function petVoice(animal, kind) {
    if (!ctx || !sfxBus) return false;
    const mood = kind === 'sad' || kind === 'cry' ? 'sad' : kind === 'happy' ? 'happy' : 'chirp';
    const name = PET_FILES[animal][mood], hit = petBufs[name];
    if (hit && hit.buf) {
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = hit.buf;
      const tune = PET_TUNE[animal];
      src.playbackRate.value = tune.rate * (0.97 + Math.random() * 0.06);
      g.gain.value = tune.vol;
      src.connect(g); g.connect(sfxBus);
      src.start();
      return true;
    }
    if (!hit) {
      petBufs[name] = {};
      fetch('assets/sfx/' + name + '.mp3').then((r) => r.arrayBuffer()).then((ab) => ctx.decodeAudioData(ab))
        .then((b) => { petBufs[name].buf = b; }).catch(() => { delete petBufs[name]; });
    }
    return false;
  }

  const nets = {};   // настоящие записи: буфер, где начинается звук и во сколько раз поднять громкость

  function loadNet() {
    for (const [name, data] of Object.entries(window.SWISH_DATA || {})) {
      const bytes = Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0));
      ctx.decodeAudioData(bytes.buffer, (buf) => {
        const d = buf.getChannelData(0);
        let peak = 0, i = 0;
        for (let j = 0; j < d.length; j++) peak = Math.max(peak, Math.abs(d[j]));
        while (i < d.length && Math.abs(d[i]) < peak * 0.08) i++;
        // тишину в начале пропускаем, чтобы удар совпал с картинкой; тихие записи подтягиваем
        nets[name] = { buf, start: Math.max(0, i / buf.sampleRate - 0.005), gain: Math.min(20, 0.9 / (peak || 1)) };
      }, () => { /* не декодировалась — останется синтез */ });
    }
  }

  // Варианты попадания: две семьи — чистая запись и запись с мультяшным «чпоком».
  // rate — скорость записи; bass — удар низом; high — подъём верха, дБ; echo — повторы; double — второй слой;
  // pop — чпоки: [высота, сколько, громкость].
  const NET_VARIANTS = [
    { name: 'Swish: оригинал' },
    { name: 'Swish: мульт «чпок»', rate: 1.15, bass: 0.3, pop: [1, 2, 0.35], vol: 0.8 },
    { name: 'Оригинал: ниже и мягче', rate: 0.85 },
    { name: 'Оригинал: звонче', rate: 1.2, high: 7 },
    { name: 'Оригинал: с басом', bass: 0.5 },
    { name: 'Оригинал: с эхом', echo: 0.35 },
    { name: 'Оригинал: двойной', double: 1.18 },
    { name: 'Чпок: низкий пузырь', rate: 1.05, bass: 0.35, pop: [0.6, 2, 0.4] },
    { name: 'Чпок: высокий', rate: 1.25, pop: [1.6, 2, 0.28] },
    { name: 'Чпок: тройной', rate: 1.15, bass: 0.25, pop: [0.9, 3, 0.3] },
    { name: 'Чпок: один мягкий', rate: 1.05, pop: [0.85, 1, 0.22] },
    { name: 'Чпок: с эхом', rate: 1.15, bass: 0.3, echo: 0.35, pop: [1, 2, 0.35] },
  ];
  // отдельно: влетел на скорости, мягко закатился, попал после щита или обода
  const picks = { clean: 0, soft: 10, dirty: 1 };
  // варианты звука взрыва мяча (функции в sfx.js); по умолчанию — улучшенный старый взрыв
  const BURSTS = [
    { name: 'Старый взрыв, улучшенный', fn: 'bombPlus' },
    { name: 'Мультяшный БУМ', fn: 'burstToon' },
    { name: 'Хлопок шарика', fn: 'burstBalloon' },
    { name: 'ПУФ и искорки', fn: 'burstPoof' },
    { name: 'БАХ и осколки', fn: 'burstCrack' },
    { name: 'Старый взрыв', fn: 'bomb' },
  ];
  let burstPick = 0;
  try { const v = Number(localStorage.getItem('dd-burst2')); if (BURSTS[v]) burstPick = v; } catch (e) { /* без хранилища */ }
  for (const k of Object.keys(picks)) {
    try { const n = Number(localStorage.getItem('dd-net-' + k) ?? picks[k]); if (NET_VARIANTS[n]) picks[k] = n; } catch (e) { /* без хранилища */ }
  }

  function playNet(kind) {
    const clean = kind === 'clean';
    const v = NET_VARIANTS[picks[kind]], n = nets.swish;
    const t = ctx.currentTime + 0.005;
    const bus = ctx.createGain(), high = ctx.createBiquadFilter();
    high.type = 'highshelf';
    high.frequency.value = 3500;
    high.gain.value = v.high || 0;
    bus.gain.value = { clean: 0.15, soft: 0.15, dirty: 0.15 }[kind] * (v.vol || 1);   // громкость трёх звуков попадания
    bus.connect(high).connect(sfxBus);
    if (v.echo) {
      const delay = ctx.createDelay(), back = ctx.createGain(), wet = ctx.createGain();
      delay.delayTime.value = 0.13;
      back.gain.value = 0.38;
      wet.gain.value = v.echo * 1.6;
      high.connect(delay).connect(wet).connect(sfxBus);
      delay.connect(back).connect(delay);
      // повторы затухли — разрываем петлю, чтобы узлы не копились
      setTimeout(() => back.disconnect(), 2000);
    }
    const layer = (rate, after, vol) => {
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = n.buf;
      s.playbackRate.value = rate;
      g.gain.value = n.gain * vol;
      s.connect(g).connect(bus);
      s.start(t + after, n.start);
      if (clean) {
        // чистое попадание — короткий «свиш»: хвост плавно срезаем
        g.gain.setValueAtTime(n.gain * vol, t + after + 0.15);
        g.gain.linearRampToValueAtTime(0, t + after + 0.27);
        s.stop(t + after + 0.28);
      }
    };
    layer(v.rate || 1, 0, 1);
    if (v.double) layer((v.rate || 1) * v.double, 0.06, 0.7);

    const sine = (from, to, vol, dur, after = 0) => {
      const o = ctx.createOscillator(), a = ctx.createGain(), at = t + after;
      o.frequency.setValueAtTime(from, at);
      o.frequency.exponentialRampToValueAtTime(to, at + dur);
      a.gain.setValueAtTime(0, at);
      a.gain.linearRampToValueAtTime(vol, at + 0.008);
      a.gain.exponentialRampToValueAtTime(0.001, at + dur);
      o.connect(a).connect(bus);
      o.start(at);
      o.stop(at + dur + 0.02);
    };
    if (v.bass) sine(150, 55, v.bass * 0.35, 0.18);   // бас и чпоки не должны выпирать
    if (v.pop) {
      const [pitch, count, vol] = v.pop;
      // каждый следующий пузырь выше и тише
      for (let i = 0; i < count; i++) sine(260 * pitch * (1 + i * 0.8), 1150 * pitch * (1 + i * 0.3), vol * 0.5 / (1 + i * 0.9), 0.09 - i * 0.012, i * 0.09);
    }
  }
  // Затухающий тон удара: частота сползает from → to за glide, громкость amp, затухание decay (с).
  function hitMode(t, from, to, amp, decay, type = 'sine', glide = 0.03) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + glide);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(Math.max(0.0001, amp), t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.00001, t + decay);
    o.connect(g).connect(sfxBus);
    o.start(t);
    o.stop(t + decay + 0.02);
  }
  // Голоса ударов по мячам: k — сила удара 0..1, a — громкость (как у классического A.bounce), t — время.
  const BALL_HITS = {
    // котик: мягкий плюшевый «пух»
    cat: (k, a, t) => { hitMode(t, 210 + 40 * k, 120, a * 0.8, 0.11); A.noise(0.05, a * 0.35, 700, 300, 0.7, 0, 0.004); },
    // пёсик: резиновый «бонк» с подскоком тона
    dog: (k, a, t) => { hitMode(t, 170, 260 + 60 * k, a * 0.8, 0.14, 'sine', 0.05); hitMode(t, 520, 330, a * 0.25, 0.08, 'triangle'); A.noise(0.02, a * 0.25, 2200, 1800, 0.8, 0, 0.001); },
    // пончик: мягкий липкий «шмяк»
    donut: (k, a, t) => { A.noise(0.09, a * 0.7, 1100, 280, 0.8, 0, 0.003); hitMode(t, 130, 70, a * 0.6, 0.08); },
    // Земля: низкий гул и космическое эхо
    earth: (k, a, t) => {
      hitMode(t, 95 + 20 * k, 55, a * 0.9, 0.45);
      for (let i = 1; i <= 3; i++) hitMode(t + i * 0.11, 880 * (1 + 0.5 * (i % 2)), 840, a * 0.12 / i, 0.3);
      A.noise(0.35, a * 0.12, 300, 2400, 4, 0.02, 0.05);
    },
    // тыква: глухой полый деревянный «тук»
    pumpkin: (k, a, t) => { hitMode(t, 185, 165, a * 0.9, 0.12); hitMode(t, 410, 380, a * 0.35, 0.06, 'triangle'); A.noise(0.015, a * 0.4, 1500, 1500, 2, 0, 0.001); },
    // боулинг: тяжёлый глухой «бум», пол дрожит
    bowling: (k, a, t) => { hitMode(t, 75 + 15 * k, 42, a * 1.1, 0.38); hitMode(t, 150, 110, a * 0.35, 0.2); A.noise(0.12, a * 0.45, 320, 110, 0.8, 0, 0.002); },
    // капсула: пластиковый высокий «клак»
    capsule: (k, a, t) => { hitMode(t, 1250, 1150, a * 0.35, 0.035, 'triangle'); hitMode(t, 2350, 2200, a * 0.18, 0.025); hitMode(t, 390, 300, a * 0.5, 0.06); A.noise(0.015, a * 0.4, 3600, 3600, 3, 0, 0.001); },
    // волейбол: звонкий шлепок ладони
    volley: (k, a, t) => { A.noise(0.045, a * 0.85, 2300, 900, 0.7, 0, 0.001); hitMode(t, 310, 190, a * 0.55, 0.07); },
    // арбуз: сочный мокрый шлепок с «бульк»
    melon: (k, a, t) => { A.noise(0.12, a * 0.75, 750, 240, 0.9, 0, 0.002); hitMode(t, 115, 60, a * 0.8, 0.14); A.tone(300, 0.07, 'sine', a * 0.18, 260, 0.03); },
    // диско: стеклянный звон зеркалец поверх мягкого удара
    disco: (k, a, t) => {
      hitMode(t, 160, 80, a * 0.5, 0.1);
      [1568, 2349, 3136, 3951].forEach((f, i) => hitMode(t + i * 0.012, f * (1 + 0.003 * Math.random()), f, a * (0.16 - i * 0.03), 0.35 - i * 0.05));
    },
  };
  // Подписи мячей при попадании в кольцо.
  const BALL_SCORES = {
    donut: (t) => { [2093, 2637].forEach((f, i) => hitMode(t + i * 0.07, f, f, 0.07, 0.4)); },
    earth: (t) => { [523, 784, 1047, 1568].forEach((f, i) => hitMode(t + i * 0.08, f, f * 1.01, 0.06, 0.6)); A.noise(0.6, 0.05, 400, 3000, 5, 0, 0.1); },
    pumpkin: (t) => { hitMode(t, 185, 165, 0.25, 0.12); hitMode(t + 0.13, 200, 175, 0.2, 0.12); },
    bowling: (t) => {   // стук кеглей
      for (let i = 0; i < 6; i++) { const d = 0.04 + i * 0.035 + Math.random() * 0.02; hitMode(t + d, 700 + Math.random() * 500, 600, 0.12, 0.07, 'triangle'); A.noise(0.03, 0.08, 1800, 1400, 2, d); }
    },
    capsule: (t) => { hitMode(t, 1400, 1300, 0.1, 0.04, 'triangle'); hitMode(t + 0.08, 1700, 1600, 0.1, 0.04, 'triangle'); },
    shield: (t) => { [262, 523, 786].forEach((f, i) => hitMode(t, f, f, 0.08 / (i + 1), 1.2)); },
    volley: (t) => { A.noise(0.04, 0.18, 2300, 900, 0.7); A.noise(0.04, 0.15, 2300, 900, 0.7, 0.12); },
    melon: (t) => { A.tone(260, 0.1, 'sine', 0.14, 300); A.tone(320, 0.1, 'sine', 0.1, 320, 0.11); },
    disco: (t) => { [523, 659, 784, 1047, 1319].forEach((f, i) => hitMode(t + i * 0.05, f, f, 0.06, 0.5, 'triangle')); },
  };

  const A = {
    on: true,
    musicOn: true,
    soundVol: 1,
    musicVol: 0.4,
    override: null,   // плеер дев-панели: true — играть, false — молчать, null — как в настройках
    track: { name: TRACKS[0].name, info: TRACKS[0].bpm + ' уд/мин · синтез, js/music.js' },
    tracks: TRACKS,
    // сцена: 'menu' — музыка главного меню, 'play' — музыка фона игры
    setScene(sc) {
      if (sc === scene) return;
      scene = sc;
      // один трек и в меню, и на уровнях: при переходе между экранами музыка не прерывается
      setTrack(GAME_BG);
    },
    // реклама на экране: звук молчит
    held: false,
    hold(on) { A.held = on; if (ctx) { if (on || document.hidden) ctx.suspend(); else ctx.resume(); } },
    get playing() { return !!timer; },
    // применить переключатели и громкости; музыка стартует после первого касания
    apply() {
      if (!ctx) return;
      sfxBus.gain.value = A.soundVol;
      musicBus.gain.value = (A.override ? Math.max(0.6, A.musicVol) : A.musicVol) * 1.3;
      const play = A.override ?? (A.musicOn && A.musicVol > 0);
      if (play && !timer) { step = 0; nextAt = 0; if (cur.bpm) EIGHTH = 60 / cur.bpm / 2; timer = setInterval(schedule, 40); startFile(cur); }
      else if (!play && timer) { clearInterval(timer); timer = null; stopFile(); }
    },
    unlock() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!ctx && AC) {
        ctx = new AC();
        master = ctx.createDynamicsCompressor();
        master.threshold.value = -14;
        master.ratio.value = 4;
        master.connect(ctx.destination);
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        sfxBus = ctx.createGain();
        sfxBus.connect(master);
        musicBus = ctx.createGain();
        musicBus.connect(master);
        synth = window.SfxSynth(ctx, sfxBus, noiseBuf);
        const boost = ctx.createGain();
        boost.gain.value = 2.4;
        boost.connect(sfxBus);
        loud = window.SfxSynth(ctx, boost, noiseBuf);
        A.apply();
        loadNet();
        // свёрнутая вкладка молчит
        document.addEventListener('visibilitychange', () => { if (document.hidden || A.held) ctx.suspend(); else ctx.resume(); });
      }
      if (ctx && ctx.state === 'suspended' && !A.held) ctx.resume();
    },
    tone(freq, dur, type = 'sine', vol = 0.2, slide = 0, delay = 0, attack = 0) {
      if (!ctx || !A.on) return;
      const t = ctx.currentTime + delay;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
      if (attack) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); }
      else g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(sfxBus);
      o.start(t);
      o.stop(t + dur + 0.02);
      return o;
    },
    // Тон с вибрато: «пружинка», «боинг».
    wobble(freq, dur, vol, rate, depth, slide = 0, delay = 0, type = 'sine') {
      if (!ctx || !A.on) return;
      const o = A.tone(freq, dur, type, vol, slide, delay);
      const t = ctx.currentTime + delay;
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.setValueAtTime(rate, t);
      lg.gain.setValueAtTime(depth, t);
      lg.gain.exponentialRampToValueAtTime(1, t + dur);
      lfo.connect(lg).connect(o.frequency);
      lfo.start(t);
      lfo.stop(t + dur + 0.02);
    },
    // Шум через полосовой фильтр, частота среза едет от f1 к f2.
    noise(dur, vol, f1, f2, q = 1, delay = 0, attack = 0.005) {
      if (!ctx || !A.on) return;
      const t = ctx.currentTime + delay;
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noiseBuf;
      f.type = 'bandpass';
      f.Q.value = q;
      f.frequency.setValueAtTime(f1, t);
      f.frequency.exponentialRampToValueAtTime(Math.max(40, f2), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + attack);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      s.connect(f).connect(g).connect(sfxBus);
      s.start(t, Math.random() * 0.5);
      s.stop(t + dur + 0.02);
    },

    click() { A.tone(520, 0.08, 'triangle', 0.2, 260); A.noise(0.04, 0.08, 3000, 1500, 2); },
    // резиновый баскетбольный мяч о твёрдое: низкий «бум», звон воздуха внутри и шлепок
    bounce(v) {
      if (!ctx || !A.on) return;
      const k = Math.max(0, Math.min(1, (v - 120) / 1480));
      const t = ctx.currentTime + 0.002;
      const amp = 0.12 + 0.4 * Math.pow(k, 0.7);
      const mode = (from, to, level, decay) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.setValueAtTime(from, t);
        o.frequency.exponentialRampToValueAtTime(to, t + 0.028);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(amp * level, t + 0.0015);
        g.gain.exponentialRampToValueAtTime(0.00001, t + decay);
        o.connect(g).connect(sfxBus);
        o.start(t);
        o.stop(t + decay + 0.01);
      };
      mode(155 + 55 * k, 62 + 12 * k, 1, 0.16 + 0.07 * k);
      mode(440 + 45 * k, 365, 0.28, 0.13 + 0.05 * k);
      mode(735 + 65 * k, 620, 0.1 + 0.08 * k, 0.085);
      A.noise(0.025, amp * (0.2 + 0.25 * k), 1300 + 2600 * k, 1300 + 2600 * k, 0.65, 0, 0.001);
    },
    // металлический щит о твёрдое: короткий удар и звенящие негармоничные обертоны, долго затухают
    clang(v) {
      if (!ctx || !A.on) return;
      const k = Math.max(0, Math.min(1, (v - 120) / 1480));
      const t = ctx.currentTime + 0.002, amp = 0.06 + 0.22 * Math.pow(k, 0.7);
      for (const [f, level, decay] of [[523, 1, 0.9], [1187, 0.6, 0.7], [1964, 0.4, 0.5], [2871, 0.25, 0.35], [3920, 0.15, 0.22]]) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f * (1 + 0.004 * Math.random()), t);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(amp * level, t + 0.002);
        g.gain.exponentialRampToValueAtTime(0.00001, t + decay * (0.6 + 0.6 * k));
        o.connect(g).connect(sfxBus);
        o.start(t);
        o.stop(t + decay * 1.3 + 0.02);
      }
      A.noise(0.02, amp * 0.6, 4500, 3000, 1.2, 0, 0.001);
    },
    // Удар мяча с характером скина (P.BALLS): kind — bounce (линия, стенка, платформа), board, rim, pad.
    // О щит, обод и батут поверх их собственного звука звучит голос мяча потише.
    ballHit(id, kind, v) {
      if (!ctx || !A.on) return;
      const layer = kind === 'bounce' ? 1 : kind === 'pad' ? 0.6 : 0.45;
      if (id === 'classic' || !BALL_HITS[id]) { if (kind === 'bounce') A.bounce(v); return; }
      if (id === 'shield') { A.clang(v * (kind === 'bounce' ? 1 : 0.7)); return; }
      const k = Math.max(0, Math.min(1, (v - 120) / 1480));
      BALL_HITS[id](k, (0.12 + 0.4 * Math.pow(k, 0.7)) * layer, ctx.currentTime + 0.002);
    },
    // мяч влетел в кольцо: короткая подпись мяча поверх «свиша»
    ballScore(id) {
      if (!ctx || !A.on) return;
      if (id === 'cat') A.meow('happy');
      else if (id === 'dog') A.bark('happy');
      else if (BALL_SCORES[id]) BALL_SCORES[id](ctx.currentTime + 0.05);
    },
    // зерно скрипа карандаша: повторяется, пока игрок ведёт линию; speed 0..1
    pencil(speed) {
      if (!ctx || !A.on) return;
      const s = Math.max(0, Math.min(1, speed));
      const t = ctx.currentTime + 0.002;
      const n = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
      n.buffer = noiseBuf;
      hp.type = 'highpass';
      hp.frequency.value = 900 + 900 * s;
      lp.type = 'lowpass';
      lp.frequency.value = 3500 + 3500 * s;
      const a = 0.03 + 0.05 * s;
      g.gain.setValueCurveAtTime(new Float32Array([0, a * 0.65, a, a * 0.45, a * 0.8, a * 0.35, a * 0.6, a * 0.2, 0]), t, 0.06);
      n.connect(hp).connect(lp).connect(g).connect(sfxBus);
      n.start(t, Math.random() * 0.9);
      n.stop(t + 0.065);
    },
    pad() { A.wobble(180, 0.45, 0.22, 18, 60, 640, 0, 'square'); A.tone(90, 0.25, 'sine', 0.3, -40); },
    // монетка в счётчик: «дзинь», каждая следующая в серии чуть выше
    coin(n = 1) {
      const k = Math.pow(1.045, Math.min(14, n - 1));
      A.tone(1250 * k, 0.09, 'square', 0.05);
      A.tone(1870 * k, 0.16, 'triangle', 0.08, 0, 0.05);
      A.noise(0.06, 0.03, 9000, 6000, 3);
    },
    win() { [523, 659, 784, 1047].forEach((f, i) => A.tone(f, 0.3, 'triangle', 0.2, 0, i * 0.09)); },
    lose() { A.wobble(330, 0.5, 0.14, 7, 20, -200, 0, 'sawtooth'); },
    portal() { A.wobble(300, 0.35, 0.18, 30, 80, 900); A.noise(0.3, 0.12, 1000, 5000, 3); },
    fade() { A.tone(900, 0.3, 'sine', 0.1, -500); A.noise(0.25, 0.08, 4000, 800, 2); },
    erase() { A.noise(0.08, 0.06, 2500, 1200, 2); },
    // эти звуки лежат в js/sfx.js
    meow(x) { if (A.on && !petVoice('meow', x) && synth) synth.meow(x); },
    bark(x) { if (A.on && !petVoice('bark', x) && synth) synth.bark(x); },
    // взрыв мяча: вариант выбирается в дев-панели и запоминается
    bomb(x) { if (loud && A.on) loud[BURSTS[burstPick].fn](x); },
    get burstVariants() { return BURSTS.map((v) => v.name); },
    get burstPick() { return burstPick; },
    setBurstPick(i) {
      if (!BURSTS[i]) return;
      burstPick = i;
      try { localStorage.setItem('dd-burst2', i); } catch (e) { /* без хранилища */ }
    },
    star(x) { if (synth && A.on) synth.star(x); },
    starLand(x) { if (synth && A.on) synth.starLand(x); },
    board(x) { if (synth && A.on) synth.board(x); },
    rim(x) { if (synth && A.on) synth.rim(x); },
    roll(x) { if (synth && A.on) synth.roll(x); },
    splash(x) { if (synth && A.on) synth.splash(x); },
    get netVariants() { return NET_VARIANTS.map((v) => v.name); },
    netPick(kind) { return picks[kind]; },
    setNetPick(kind, i) {
      if (!NET_VARIANTS[i] || !(kind in picks)) return;
      picks[kind] = i;
      try { localStorage.setItem('dd-net-' + kind, i); } catch (e) { /* без хранилища */ }
    },
    swish(kind = 'clean') {
      if (!synth || !A.on) return;
      const k = kind === true ? 'clean' : kind in picks ? kind : 'dirty';
      if (nets.swish) playNet(k);
      else synth.swish(k === 'clean');
    },
    saw(x) { if (loud && A.on) loud.saw(x); },
    spike(x) { if (loud && A.on) loud.spike(x); },
  };
  window.Sfx = A;
  // браузер разрешает звук только после действия игрока: ловим любое, где бы оно ни было
  for (const e of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(e, () => A.unlock(), true);
})();
