// Пикабу Игры: реклама, облачные сохранения, запуск. Документация: https://games.pikabu.ru/sdk/docs
// Подключается сборкой `node tools/build.js pikabu` вместо js/platform.js. Сначала поднимает SDK и берёт
// сохранение из облака, потом загружает саму игру (window.GAME_SCRIPTS).
(function () {
  const SDK_URL = 'https://games.pikabu.ru/sdk/sdk.js';
  const LOCAL_KEY = 'dunk-doodle-v1', CLOUD_KEY = 'save';
  const AD_GAP = 120000;       // реклама между уровнями — не чаще раза в 2 минуты
  const FIRST_AD = 30000;      // и не в первые полминуты
  const DEV = location.protocol === 'file:' || /^(localhost|127\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)$/.test(location.hostname);
  // SDK работает только во фрейме Пикабу; локально — лишь по ?sdk=1
  const USE_SDK = DEV ? /[?&]sdk=1\b/.test(location.search) : window.parent !== window;
  const timeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('нет ответа')), ms))]);
  const script = (src) => new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = src; s.async = true; s.onload = ok; s.onerror = () => no(new Error(src));
    document.head.appendChild(s);
  });
  const read = (get) => { try { return get() || null; } catch (e) { return null; } };
  const track = (...a) => { if (window.Metrics) window.Metrics.send(...a); };
  const started = Date.now();
  let sdk = null, pid = null, conflict = false, busy = false, lastAd = 0;

  // ---------- сохранения ----------
  window.Cloud = {
    data: null,   // сохранение, с которым стартует игра
    save(s) {
      if (pid) s.pid = pid;
      if (sdk && !conflict) try { sdk.storage.set(CLOUD_KEY, JSON.parse(JSON.stringify(s))); } catch (e) { /* облако недоступно — остаётся локальная копия */ }
    },
  };
  const flush = () => { if (sdk && !conflict) try { Promise.resolve(sdk.storage.flush()).catch(() => {}); } catch (e) { /* уходим со страницы */ } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  window.addEventListener('pagehide', flush);

  // прогресс изменён на другом устройстве: дальше не пишем, предлагаем перезагрузить
  function askReload(text) {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;z-index:99;background:#150c3aee;color:#fff;display:flex;flex-direction:column;gap:24px;align-items:center;justify-content:center;text-align:center;padding:24px;font:700 22px Rubik,sans-serif';
    const b = document.createElement('button');
    b.textContent = 'Перезагрузить';
    b.style.cssText = 'font:700 22px Rubik,sans-serif;padding:14px 28px;border:0;border-radius:18px;background:#63a30c;color:#fff;cursor:pointer';
    b.onclick = () => location.reload();
    d.append(text, b);
    document.body.appendChild(d);
  }

  function pickSave() {
    const cloud = read(() => sdk.storage.get(CLOUD_KEY));
    let local = read(() => JSON.parse(localStorage.getItem(LOCAL_KEY)));
    if (local && local.pid && pid && local.pid !== pid) local = null;   // другой игрок в этом браузере
    if (cloud && typeof cloud === 'object') return local && (local.t || 0) > (cloud.t || 0) ? local : cloud;
    return local || {};
  }

  // ---------- реклама ----------
  const can = async (type) => {
    try { const ad = sdk.ads[type]; return ad.isSupported !== false && (await timeout(ad.canShow(), 3000)) === true; } catch (e) { return false; }
  };
  // пауза на время рекламы: кадры игры откладываются, клавиши не доходят
  let paused = false, waiting = [];
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => (paused ? (waiting.push(f), 0) : raf(f));
  for (const type of ['keydown', 'keyup']) window.addEventListener(type, (e) => { if (paused) e.stopImmediatePropagation(); }, true);
  function pause(on) {
    paused = on;
    if (window.Sfx) window.Sfx.hold(on);   // при загрузке звука ещё может не быть
    if (!on) { const q = waiting; waiting = []; q.forEach((f) => raf(f)); }
  }
  async function show(type) {
    pause(true);
    try { return await sdk.ads[type].show(); } catch (e) { return null; } finally { pause(false); }
  }
  function makeAds() {
    return {
      rewarded: !!sdk && sdk.ads.rewarded.isSupported !== false,   // false — кнопки «за рекламу» скрыты
      async showRewarded(done, place) {
        if (busy) return;
        busy = true;
        let ok = false, shown = false;
        try {
          if (sdk && await can('rewarded')) {
            const r = await show('rewarded');
            shown = !!(r && r.rendered !== false);
            ok = !!(r && r.reward === true);   // награда только за досмотренный ролик
          }
        } finally { busy = false; }
        if (ok) lastAd = Date.now();
        track('ad_rewarded', { [ok ? 'watched' : 'not_watched']: { [place || 'other']: 1 } });
        done(ok, !shown);
      },
      async between(go) {
        const now = Date.now();
        if (!sdk || busy || now - lastAd < AD_GAP || now - started < FIRST_AD) { go(); return; }
        busy = true;
        try {
          if (await can('fullscreen')) {
            lastAd = now;
            const r = await show('fullscreen');
            track('ad_interstitial', { [r && r.rendered ? 'shown' : 'not_shown']: 1 });
          }
        } finally { busy = false; go(); }
      },
    };
  }

  // ---------- запуск ----------
  async function connect() {
    if (!USE_SDK) return;
    try {
      await timeout(script(SDK_URL), 8000);
      sdk = await timeout(window.PkbSDK.init(), 8000);
    } catch (e) { sdk = null; console.warn('[Пикабу] SDK недоступен, игра без рекламы и облака', e); return; }
    pid = (sdk.player && sdk.player.id) || null;
    try {
      sdk.on('storageSaveError', (why) => {
        if (why === 'REVISION_CONFLICT' && !conflict) { conflict = true; askReload('Прогресс изменён в другой вкладке или на другом устройстве.'); }
      });
      sdk.on('userAuthorized', () => {
        const id = sdk.player.id;
        if (id === pid) return;
        pid = id;
        const cloud = read(() => sdk.storage.get(CLOUD_KEY));
        if (cloud && cloud.pid === id) { conflict = true; askReload('Нашли твой прогресс в аккаунте Пикабу.'); } else if (window.Cloud.now) window.Cloud.save(window.Cloud.now());
      });
    } catch (e) { /* старый SDK без событий */ }
    window.Cloud.data = pickSave();
  }

  (async () => {
    await connect();
    if (sdk || !DEV) window.Ads = makeAds();   // локально без SDK остаётся заглушка рекламы
    // реклама при загрузке (только на телефонах, до gameStarted): идёт одновременно с загрузкой игры,
    // игра и звук на паузе, пока она на экране; если показать нельзя — игра стартует без задержки
    const preloader = (async () => {
      if (!sdk || !(await can('preloader'))) return;
      busy = true;
      pause(true);
      try {
        const r = await timeout(sdk.ads.preloader.show(), 60000);
        track('ad_preloader', { [r && r.rendered ? 'shown' : 'not_shown']: 1 });
      } catch (e) { /* не показалась или зависла — просто играем */ } finally { busy = false; pause(false); }
    })();
    for (const src of window.GAME_SCRIPTS) await script(src);
    if (paused && window.Sfx) window.Sfx.hold(true);   // звук появился, пока реклама ещё на экране
    const fonts = document.fonts ? Promise.all([700, 900].map((w) => document.fonts.load(w + ' 40px Rubik', 'AЖ'))) : null;
    await timeout(Promise.resolve(fonts), 2500).catch(() => {});
    await preloader;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (sdk) try { sdk.gameStarted(); } catch (e) { console.warn('[Пикабу]', e); }
      track('game_loaded', { load: Math.round((Date.now() - started) / 1000) + 's' });
    }));
  })();
})();
