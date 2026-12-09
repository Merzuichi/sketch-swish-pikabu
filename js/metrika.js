// Яндекс Метрика версии для Пикабу: цели с параметрами визита («Отчёты → Параметры визитов» → цель → уровень).
// Номер счётчика подставляет сборка (tools/build.js, METRIKA_ID). Пока он 0 — ничего не отправляется.
// Локально события пишутся в консоль, чтобы не портить статистику тестами. Без имени и ID игрока.
(function () {
  const ID = window.METRIKA_ID || 0;
  const DEV = location.protocol === 'file:' || /^(localhost|127\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)$/.test(location.hostname);
  const live = ID > 0 && !DEV;
  if (live) {
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = window.ym.l || Date.now();
    // SDK Пикабу мог уже загрузить tag.js для своего счётчика
    if (![...document.scripts].some((s) => s.src.includes('mc.yandex.ru/metrika/tag.js'))) {
      const s = document.createElement('script');
      s.async = true; s.src = 'https://mc.yandex.ru/metrika/tag.js?id=' + ID;
      document.head.appendChild(s);
    }
    window.ym(ID, 'init', { ssr: false, clickmap: false, trackLinks: false, accurateTrackBounce: true, webvisor: false, defer: true, params: { platform: 'pikabu' } });
    window.ym(ID, 'hit', location.pathname || '/');
  }
  window.Metrics = {
    send(name, tree) {
      const params = { [name]: tree || 1 };
      if (DEV) console.info('[metrics]', name, JSON.stringify(params));
      if (live) try { window.ym(ID, 'reachGoal', name, params); } catch (e) { /* метрика не должна ломать игру */ }
    },
  };
  let lastErr = -1e9;
  window.addEventListener('error', () => {
    if (performance.now() - lastErr < 10000) return;
    lastErr = performance.now();
    window.Metrics.send('game_error');
  });
})();
