/* Mock report data. Shape mirrors the real export: per-second values of 6 client-facing
   emotions (+ neutral, hidden) and 3 aggregates, each with a base norm and percentile.
   Numbers are synthetic, modelled on the Sber "long-term savings" example. */
(() => {
  const DUR = 30;
  const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  // every video has its own length; a cut takes its values from the scenes it keeps
  let len = DUR, at = (i) => i + 1;
  function series(fn, seed, noise) {
    const r = rnd(seed);
    return Array.from({ length: len }, (_, i) => fn(at(i)) + (r() - 0.5) * noise);
  }
  const bump = (t, c, w, h) => h * Math.exp(-((t - c) ** 2) / (2 * w * w));

  function makeVideo(id, k, dur = DUR, hard = 0) {
    len = dur; at = (i) => SM.srcTime(id, i + 0.5) + 0.5;
    // k shifts the alt cut: version B has a warmer intro and a shorter dialogue
    return {
      happy: series((t) => 0.018 + bump(t, 6, 1.1, 0.05 + k * 0.03) + bump(t, 25, 2, k * 0.025), 11 + k, 0.006),
      surprise: series((t) => 0.03 + bump(t, 2, 1.2, 0.03 + k * 0.03) + bump(t, 23, 1.5, 0.02 + k * 0.02), 21 + k, 0.008),
      anger: series((t) => 0.03 + bump(t, 15, 4, 0.016 - k * 0.012) + (t > 10 && t < 20 ? 0.01 : 0), 31 + k, 0.007),
      sad: series((t) => 0.05 + bump(t, 13, 3, 0.012), 41 + k, 0.006),
      fear: series((t) => 0.012 + bump(t, 17, 2, 0.006), 51 + k, 0.003),
      disgust: series((t) => 0.009 + bump(t, 16, 3, 0.005 - k * 0.003), 61 + k, 0.003),
      arousal: series((t) => 0.27 + bump(t, 6, 1.5, 0.05 + k * 0.03) - (t > 9 && t < 21 ? 0.035 - k * 0.015 : 0) + bump(t, 24, 2, 0.03), 71 + k, 0.012),
      valence: series((t) => -0.035 + bump(t, 6, 1.3, 0.06 + k * 0.03) - (t > 10 && t < 20 ? 0.02 - k * 0.012 : 0) + bump(t, 25, 2, 0.02 + k * 0.02), 81 + k, 0.01),
      load: series((t) => 0.42 + hard + bump(t, 14, 3, 0.12) + bump(t, 26, 1.5, 0.08), 91 + k, 0.02),
    };
  }
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;

  window.REPORT = {
    study: {
      name: 'Сбер — Программа долгосрочных сбережений',
      finished: '12 декабря 2026',
      n: 212, rejected: 9, language: 'RU', sources: ['OMI', 'OnIn'], type: 'Рекламное видео',
    },
    norm: { happy: 0.028, surprise: 0.037, anger: 0.031, sad: 0.055, fear: 0.014, disgust: 0.01, arousal: 0.276, valence: -0.022, load: 0.459 },
    segments: [
      { id: 'all', label: 'Все', n: 212 },
      { id: 'm', label: 'Мужчины', n: 98 },
      { id: 'f', label: 'Женщины', n: 114 },
      { id: 'y', label: '18–34', n: 87 },
      { id: 'o', label: '35–55', n: 125 },
    ],
    videos: [
      { id: 'a', name: 'Версия А', dur: DUR, file: 'sber_ldsp_30s_A.mp4', data: makeVideo('a', 0),
        percentile: { arousal: 31, valence: 18, load: 62 } },
      { id: 'b', name: 'Версия Б', dur: DUR, file: 'sber_ldsp_30s_B.mp4', data: makeVideo('b', 1),
        percentile: { arousal: 58, valence: 54, load: 55 } },
      { id: 'c', name: 'Версия В', dur: 15, file: 'sber_ldsp_15s.mp4', data: makeVideo('c', 1.3, 15, 0.012), percentile: { arousal: 66, valence: 61, load: 71 },
        keyframes: [{ id: 'А', t: 1.5 }, { id: 'Б', t: 4 }, { id: 'В', t: 7 }, { id: 'Г', t: 9 }, { id: 'Д', t: 13 }] },
    ],
    segmentShift: { all: 0, m: -0.12, f: 0.1, y: 0.15, o: -0.08 },
    keyframes: [
      { id: 'А', t: 3, spots: [[0.52, 0.6, 0.16], [0.5, 0.36, 0.08]] },
      { id: 'Б', t: 9, spots: [[0.45, 0.32, 0.14], [0.5, 0.58, 0.08]] },
      { id: 'В', t: 14, spots: [[0.33, 0.33, 0.12], [0.68, 0.33, 0.11]] },
      { id: 'Г', t: 21, spots: [[0.42, 0.42, 0.13], [0.66, 0.38, 0.1]] },
      { id: 'Д', t: 26, spots: [[0.3, 0.42, 0.16], [0.27, 0.7, 0.1], [0.75, 0.46, 0.07]] },
    ],
    packshot: {
      t: 26, threshold: 2.5,
      zones: [
        { id: 'claim1', label: 'Клейм 1', box: [0.09, 0.27, 0.42, 0.34], a: 2.2, b: 2.7, c: 2.4 },
        { id: 'claim2', label: 'Клейм 2', box: [0.09, 0.65, 0.36, 0.12], a: 2.46, b: 2.3, c: 1.9 },
        { id: 'screen', label: 'Экран', box: [0.63, 0.13, 0.25, 0.73], a: 0.6, b: 1.4, c: 1.1 },
        { id: 'logo', label: 'Логотип', box: [0.09, 0.08, 0.22, 0.13], a: 0.9, b: 1.8, c: 2.6 },
      ],
      criteria: [
        { text: 'Не больше трёх ключевых зон', a: true, b: true, c: true },
        { text: 'Вовлечение растёт', a: false, b: true, c: true },
        { text: 'Голос за кадром дублирует картинку', a: true, b: true, c: false },
      ],
    },
    mean,
  };

  /* ---------- answers to the questions of the path, in path order ----------
     cells: people by gender and age, so the screener filter gives consistent counts.
     w — shares per option; tilt — how much an option gains with young people and with women */
  window.REPORT.cells = { my: 40, fy: 47, mo: 58, fo: 67 };
  const SCORE = (v, text, w) => ({ id: `score-${v}`, type: 'scale', text, w, from: 'Совсем не понравилось', to: 'Очень понравилось' });
  const SCREENER = { label: 'Скринер', qs: [
    { type: 'single', text: 'Ваш пол', by: 'gender', options: ['Мужской', 'Женский'] },
    { type: 'single', text: 'Сколько вам лет?', by: 'age', options: ['18–24', '25–34', '35–44', '45–55'] },
  ] };
  const MEMORY = { type: 'multi', text: 'Что запомнилось из видео?', options: ['Машина из будущего', 'Диалог о накоплениях', 'Экран телефона с приложением', 'Ставка до 25%', 'Ничего из этого'], w: [0.71, 0.38, 0.22, 0.29, 0.06], tilt: [[0.1, 0], [-0.2, 0.1], [0.15, 0], [-0.1, -0.05], [0, 0]] };
  const QUOTES = [
    ['mo', 'Слишком долго говорят, я потерял нить примерно на середине.'],
    ['fy', 'Не поняла, при чём тут машина, если речь о вкладе.'],
    ['fo', 'Мелкий текст внизу не успела прочитать.'],
    ['my', 'Начало крутое, а потом обычная реклама банка.'],
    ['fo', 'Про условия ничего толком не сказали, только ставка.'],
    ['mo', 'Диалог какой-то неживой.'],
    ['my', 'Узнал отсылку к фильму, но про сам продукт не запомнил.'],
    ['fy', 'Темно, лица плохо видно.'],
  ];
  window.REPORT.answers = [
    SCREENER,
    { label: 'Версия А', qs: [
      SCORE('a', 'Насколько вам понравилось видео?', [0.04, 0.06, 0.09, 0.12, 0.15, 0.17, 0.15, 0.12, 0.06, 0.04]),
      { type: 'open', text: 'Что не понравилось?', after: { id: 'score-a', max: 5 }, quotes: QUOTES },
    ] },
    { label: 'Версия Б', qs: [
      SCORE('b', 'Насколько вам понравилось видео?', [0.01, 0.02, 0.04, 0.06, 0.09, 0.14, 0.2, 0.22, 0.13, 0.09]),
      { type: 'open', text: 'Что не понравилось?', after: { id: 'score-b', max: 5 }, quotes: [
        ['fo', 'Концовка обрывается, хотелось больше про условия.'],
        ['mo', 'Музыка громче голоса.'],
        ['fy', 'Машина понравилась, а банк будто из другой истории.'],
        ['my', 'Мелкий шрифт на последнем кадре.'],
        ['fo', 'Не поняла, на какой срок вклад.'],
        ['mo', 'Много вспышек, глазам неприятно.'],
      ] },
    ] },
    { label: 'Опрос', qs: [
      { type: 'single', text: 'Какая версия понравилась больше?', options: ['Версия А', 'Версия Б', 'Обе одинаково'], w: [0.24, 0.55, 0.21], tilt: [[-0.1, 0], [0.1, 0.1], [0, 0]] },
      MEMORY,
    ] },
  ];

  /* second case: one video, nothing to compare (report.html?study=sber-vklad) */
  if (new URLSearchParams(location.search).get('study') === 'sber-vklad') {
    const R = window.REPORT, data = makeVideo('a', 1.6);
    data.anger = data.anger.map((x) => x * 0.5);
    data.arousal = data.arousal.map((x) => x + 0.015);
    data.valence = data.valence.map((x) => x + 0.012);
    data.load = data.load.map((x) => x - 0.003);
    R.study = { ...R.study, name: 'Сбер — Вклад «Забота о будущем»', finished: '14 декабря 2026', n: 106, rejected: 4, sources: ['OnIn'] };
    R.segments = [['all', 'Все', 106], ['m', 'Мужчины', 51], ['f', 'Женщины', 55], ['y', '18–34', 44], ['o', '35–55', 62]].map(([id, label, n]) => ({ id, label, n }));
    R.videos = [{ id: 'a', name: 'Видео', dur: DUR, file: 'sber_zabota_30s.mp4', data, percentile: { arousal: 64, valence: 71, load: 47 } }];
    R.cells = { my: 21, fy: 23, mo: 30, fo: 32 };
    R.answers = [SCREENER, { label: 'Опрос', qs: [
      SCORE('a', 'Насколько вам понравилось видео?', [0.01, 0.02, 0.04, 0.05, 0.1, 0.13, 0.19, 0.23, 0.14, 0.09]),
      { type: 'open', text: 'Что не понравилось?', after: { id: 'score-a', max: 5 }, quotes: QUOTES.slice(1, 7) },
      MEMORY,
    ] }];
    const density = { claim1: 2.1, claim2: 2.84, screen: 1.2, logo: 2.62 };
    R.packshot.zones.forEach((z) => { z.a = density[z.id]; });
    R.packshot.criteria.forEach((c, i) => { c.a = [true, true, false][i]; });
  }
})();
