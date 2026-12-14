// Перевод интерфейса. Игра пишет по-русски, а Art.text перед выводом заменяет строку.
(function () {
  const EN = {
    'ВЕТЕР': 'WIND', 'Ветер сносит мяч, поток поднимает вверх': 'Wind pushes the ball, updrafts lift it',
    'ПОРТАЛЫ': 'PORTALS', 'Влетай в любой портал — вылетишь из другого': 'Enter either portal, exit the other',
    'ШИПЫ': 'SPIKES', 'Коснёшься шипов — мяч лопнет': 'Touch a spike and the ball pops',
    'ПИЛЫ': 'SAWS', 'Пилы качаются — выбери путь': 'Saws swing — pick your path',
    'БАТУТЫ': 'TRAMPOLINES', 'Батут подбрасывает мяч выше': 'Trampolines bounce the ball higher',
    'Обойди бомбу': 'Go around the bomb', 'Обойди преграду': 'Get past the obstacle', 'Отскочи от батута': 'Bounce off the trampoline',
    'Прыжок с батута': 'Trampoline jump', 'Мяч вылетает снизу': 'The ball launches from below', 'Поймай летящий мяч': 'Catch the flying ball',
    'Мяч летит сбоку': 'The ball flies in from the side', 'Поймай бросок': 'Catch the shot',
    'ВОДА': 'WATER', 'Мяч ныряет и выпрыгивает вверх': 'The ball dives and pops up', 'Мяч всплывает': 'The ball floats up',
    'МАГНИТЫ': 'MAGNETS', 'Магнит тянет мяч к себе': 'Magnets pull the ball',
    'ТАЮЩАЯ КРАСКА': 'FADING INK', 'Линия исчезает через пару секунд': 'Your line vanishes in seconds',
    'ВПЕРЕМЕШКУ': 'MIXED', 'Все механики вместе': 'Everything at once',
    'ПЛОЩАДКА': 'THE COURT',
    'Запас краски': 'Ink supply', 'Звёздный магнит': 'Star magnet', 'Щедрый сундук': 'Rich chest', 'Ловит звёзды дальше': 'Longer star reach', '+6 монет в сундуке': '+6 coins per chest', '+6% краски': '+6% ink', 'Монеты за уровень': 'Level coins', '+25% монет': '+25% coins',
    'Пройди уровень дня': 'Beat the daily level', 'ЗАДАНИЕ ВЫПОЛНЕНО!': 'TASK COMPLETE!', 'Не хватает монет': 'Not enough coins',
    'БОИНГ!': 'BOING!', 'ПРИТЯГИВАЕТ!': 'PULLING!', 'Перелети стенку': 'Fly over the wall', 'Узкая щель': 'Narrow gap', 'Между бомб': 'Between the bombs', 'Отскок от бруска': 'Bounce off the bar', 'Кольцо едет': 'Moving hoop', 'Высокое кольцо': 'High hoop', 'БОНК!': 'BONK!', 'ТУК!': 'THUD!', 'БАМ!': 'BAM!', 'ДЗЫНЬ!': 'CLANG!', 'БУМ!': 'BOOM!',
    'ПОП!': 'POP!', 'ВЖИК!': 'ZIP!', 'ВЖУХ!': 'WHOOSH!', 'ЧИСТО!': 'SWISH!', 'СУПЕР!': 'SUPER!', 'ЕСТЬ!': 'NICE!',
    'КИСТИ': 'BRUSHES', 'НАСТРОЙКИ': 'SETTINGS', 'Настройки': 'Settings', 'МУЗЫКА': 'MUSIC', 'ЗВУКИ': 'SOUNDS',
    'ЯЗЫК': 'LANGUAGE', 'ВКЛ': 'ON', 'ВЫКЛ': 'OFF', 'ГОТОВО': 'DONE',
    'РЕЖИМ РАЗРАБОТЧИКА': 'DEVELOPER MODE', 'РЕЖИМ ВЫКЛЮЧЕН': 'MODE OFF', 'РЕДАКТОР': 'EDITOR',
    'ИГРАТЬ': 'PLAY', 'РЕКОРД': 'RECORD', 'УРОВНИ': 'LEVELS', 'ЗАДАНИЯ': 'TASKS', 'ПОДАРОК': 'GIFT',
    'ГЛАВА ЗАКРЫТА': 'CHAPTER LOCKED', 'Пройди прошлую главу': 'Beat the previous chapter', 'Нужно звёзд:': 'Stars needed:',
    'МАГАЗИН': 'SHOP', 'МЯЧИ': 'BALLS', 'УЛУЧШЕНИЯ': 'UPGRADES', 'ВЫБРАНО': 'EQUIPPED', 'ВЗЯТЬ': 'EQUIP', 'ОТКРЫТЬ': 'UNLOCK', 'МАКС': 'MAX',
    'ЛАСТИК: ВЕДИ ПАЛЬЦЕМ ПО ЛИНИИ': 'ERASER: SWIPE OVER A LINE', 'Назад': 'Back', 'Меню': 'Menu', 'ТЕСТ': 'TEST', 'ДЕНЬ': 'DAILY',
    '+40% КРАСКИ': '+40% INK', 'ОТПУСТИ, КОГДА КОЛЬЦО В ЦЕНТРЕ И ЕДЕТ ВПРАВО': 'RELEASE WHEN THE HOOP IS CENTERED, MOVING RIGHT',
    'ЛИНИИ ТАЮТ ЧЕРЕЗ 5 СЕКУНД': 'LINES FADE AFTER 5 SECONDS', 'ЗАНОВО': 'RESTART', 'МЕНЮ': 'MENU', 'ДАЛЬШЕ': 'NEXT',
    'Глава пройдена! Награда +200': 'Chapter cleared! Reward +200', 'Уровень дня пройден!': 'Daily level cleared!',
    'Сундук открыт: +100!': 'Chest opened: +100!', 'СУНДУК!': 'CHEST!', 'Подсказка': 'Hint', 'Получить подсказку?': 'Get a hint?', 'ДА': 'YES', 'НЕТ': 'NO', 'Нажми, чтобы забрать': 'Tap to collect', 'В МЕНЮ': 'MENU', 'ЕЩЁ РАЗ': 'RETRY', 'К УРОВНЯМ': 'LEVELS',
    'ПОДСКАЗКА': 'HINT', 'ПРОПУСТИТЬ': 'SKIP', 'МИМО!': 'MISSED!', 'Новый рекорд!': 'New record!',
    'Реклама недоступна': 'Ad not available', 'Почти получилось!': 'So close!', 'Подарок дня': 'Daily gift', 'ЗАБРАТЬ': 'CLAIM', 'РЕКЛАМА': 'AD', 'ГОРИЗОНТ': 'LANDSCAPE', 'Горизонтальный уровень': 'Landscape level', 'Уровень пройден!': 'Level cleared!', 'Реклама': 'Ad', 'Здесь будет реклама': 'Your ad here', 'ДО ЗАВТРА': 'TOMORROW',
    'Задания дня': 'Daily tasks', 'УРОВЕНЬ ДНЯ': 'DAILY LEVEL', 'новый каждый день': 'new every day',
    'БОНУС ПОЛУЧЕН': 'BONUS CLAIMED', 'ВСЕ ТРИ: +100': 'ALL THREE: +100', 'НОВАЯ МЕХАНИКА': 'NEW MECHANIC', 'ВПЕРЁД!': "LET'S GO!",
    'Классика': 'Classic', 'Пончик': 'Donut', 'Земля': 'Earth', 'Тыква': 'Pumpkin', 'Боулинг': 'Bowling', 'Волейбол': 'Volleyball', 'Арбуз': 'Watermelon', 'Диско': 'Disco', 'Капсула': 'Capsule', 'Звёздный щит': 'Star Shield', 'Котик': 'Kitty', 'Пёсик': 'Doggy', 'Мятный': 'Mint', 'Ягодка': 'Berry', 'Космос': 'Cosmos', 'Золотой': 'Golden', 'Ураган': 'Storm',
    'Портал': 'Portal', 'Шестерня': 'Gear', 'Белая': 'White', 'Яд': 'Toxic', 'Оранжевая': 'Orange', 'Небо': 'Sky',
    'Радуга': 'Rainbow', 'Неон': 'Neon', 'Пламя': 'Blaze', 'Лёд': 'Ice', 'Конфетти': 'Confetti', 'Мел': 'Chalk', 'Галактика': 'Galaxy', 'Золото': 'Gold', 'ВЫХОД': 'OUT', 'ВХОД': 'IN',
    'ПАУЗА': 'PAUSE', 'НАДЕТ': 'IN USE', 'НАВСЕГДА': 'FOREVER', 'НА 3 УРОВНЯ': 'FOR 3 LEVELS',
    // подсказки уровней
    'Нарисуй горку к кольцу': 'Draw a ramp to the hoop', 'Собери все звёзды': 'Collect all the stars',
    'Обойди балку': 'Get around the beam', 'Не задень бомбу!': "Don't touch the bomb!", 'Стена на пути': 'A wall in the way',
    'Батут подбросит мяч': 'The trampoline launches the ball', 'Кольцо двигается': 'The hoop is moving',
    'Хитрый маршрут': 'Tricky route', 'Две бомбы': 'Two bombs', 'Меткий бросок': 'Sharp shot', 'Резко влево': 'Hard left',
    'Две полки': 'Two shelves', 'Выше обычного': 'Higher than usual', 'Мимо столба': 'Past the post', 'С батута': 'Off the trampoline',
    'Лови момент': 'Seize the moment', 'Узкий проход': 'Narrow gap', 'Горка из бомб': 'Bomb hill', 'Крутой рикошет': 'Steep ricochet',
    'Прямо вниз?': 'Straight down?', 'Длинный путь': 'The long way', 'Береги краску': 'Save your ink', 'Зигзаг': 'Zigzag', 'Чуть дальше': 'A bit further',
    'Прыжок через стену': 'Jump the wall', 'Быстрое кольцо': 'Fast hoop', 'Мины на пути': 'Mines ahead', 'Крыша': 'The roof',
    'Тройная защита': 'Triple guard', 'Точный расчёт': 'Precise math', 'Финал': 'Finale', 'Воздушный лифт': 'Air lift',
    'Поймай попутный ветер': 'Catch the tailwind', 'Учитывай ветер': 'Mind the wind', 'Поток тянет вверх': 'The updraft lifts',
    'Ветер сносит мяч': 'The wind pushes the ball', 'Пролети через портал': 'Fly through the portal', 'Вход и выход': 'In and out',
    'Телепорт': 'Teleport', 'Шипы на пути': 'Spikes ahead', 'Не задень шипы': "Don't touch the spikes", 'Острые края': 'Sharp edges',
    'Выбери момент': 'Pick your moment', 'Берегись пилы': 'Beware the saw', 'Проскочи пилу': 'Slip past the saw',
    'Вода тормозит мяч': 'Water slows the ball', 'Через бассейн': 'Across the pool', 'Нырок': 'Dive',
    'Магнитный поворот': 'Magnetic turn', 'Магнит тянет мяч': 'The magnet pulls', 'Обмани магнит': 'Fool the magnet',
    'Краска быстро тает': 'Ink fades fast', 'Линия исчезнет': 'The line will vanish', 'Быстрый бросок': 'Quick shot',
  };
  // строки с числами
  const RULES = [
    [/^Пройди (\d+) уровня$/, 'Beat $1 levels'], [/^Собери (\d+) звёзд$/, 'Collect $1 stars'],
    [/^(\d+) уровня на 3 звезды$/, '3 stars on $1 levels'], [/^Забей (\d+) в рекорде$/, 'Score $1 in Record'],
    [/^(\d+) раза в кольцо без касания$/, '$1 clean shots'], [/^УРОВЕНЬ (.+)$/, 'LEVEL $1'],
    [/^ГЛАВА (\d+)$/, 'CHAPTER $1'], [/^Пройди главу (\d+)$/, 'Beat chapter $1'], [/^ГЛ\. (\d+)$/, 'CH. $1'],
    [/^КРАСКА: (.+) С$/, 'INK: $1 S'], [/^До сундука: (\d+)$/, 'Chest in: $1'], [/^Счёт: (\d+)$/, 'Score: $1'],
    [/^Рекорд: (\d+)$/, 'Record: $1'], [/^День (\d+)$/, 'Day $1'], [/^РЕКОРД (\d+)$/, 'RECORD $1'],
  ];
  // подписи, набранные в игре заглавными (toUpperCase), находим без учёта регистра
  const UPPER = {};
  for (const k of Object.keys(EN)) UPPER[k.toUpperCase()] = EN[k].toUpperCase();

  window.I18n = {
    lang: 'ru',
    t(str) {
      if (this.lang !== 'en') return str;
      if (EN[str] !== undefined) return EN[str];
      if (UPPER[str] !== undefined) return UPPER[str];
      for (const [re, to] of RULES) if (re.test(str)) return str.replace(re, to);
      return str;
    },
  };
})();
