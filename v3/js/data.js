/* Mock report data. Shape mirrors the real export: per-second values of 6 client-facing
   emotions (+ neutral, hidden) and 3 aggregates, each with a base norm and percentile.
   Numbers are synthetic. The test itself (name, videos, audience) comes from the project. */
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

  const P = SM.projects.get(new URLSearchParams(location.search).get('id')) || SM.projects.get('utro') || SM.projects.all().find((p) => p.done);
  const many = P.videos.length > 1, n = many && P.mode === 'one' ? P.each || Math.round(P.n / P.videos.length) : P.n;
  const K = [0, 1, 1.3, 0.4, 1.8], HARD = [0, 0, 0.012, 0.02, -0.01];
  const PCT = [{ arousal: 31, valence: 18, load: 62 }, { arousal: 58, valence: 54, load: 55 }, { arousal: 66, valence: 61, load: 71 }, { arousal: 44, valence: 39, load: 58 }, { arousal: 72, valence: 68, load: 43 }];
  const ONE = { arousal: 64, valence: 71, load: 47 };
  const scaleKf = (dur) => [0.18, 0.3, 0.5, 0.7, 0.87].map((f, i) => ({ id: 'АБВГД'[i], t: Math.round(dur * f * 10) / 10 }));
  const videos = P.videos.map((v, i) => ({
    id: 'abcde'[i], look: SM.lookOf(P, i), name: many ? `Версия ${'АБВГД'[i]}` : 'Видео', file: v.name, dur: v.dur,
    data: makeVideo('abcde'[i], many ? K[i] : 1.6, v.dur, many ? HARD[i] : -0.003), percentile: many ? PCT[i] : ONE,
    keyframes: scaleKf(v.dur),
  }));
  /* people by gender and age: only the groups that were ordered */
  const g = { m: P.gender.includes('m') ? (P.gender.length > 1 ? 0.46 : 1) : 0, f: 0 }; g.f = 1 - g.m;
  const W = [0.19, 0.22, 0.32, 0.27, 0.22], sumW = P.ages.reduce((a, i) => a + W[i], 0), ages = W.map((w, i) => (P.ages.includes(i) ? w / sumW : 0)), young = ages[0] + ages[1];
  const m = Math.round(n * g.m), my = Math.round(m * young), fy = Math.round((n - m) * young);
  const cells = { my, fy, mo: m - my, fo: n - m - fy };
  const segments = [{ id: 'all', label: 'Все', n }];
  if (P.gender.length > 1) segments.push({ id: 'm', label: 'Мужчины', n: m }, { id: 'f', label: 'Женщины', n: n - m });
  const yo = P.ages.filter((i) => i < 2), ol = P.ages.filter((i) => i > 1), span = (l) => `${SM.AGES[l[0]].split('–')[0]}–${SM.AGES[l.at(-1)].split('–')[1]}`;
  if (yo.length && ol.length) segments.push({ id: 'y', label: span(yo), n: my + fy }, { id: 'o', label: span(ol), n: n - my - fy });
  const Z = (id, label, box, d) => ({ id, label, box, ...Object.fromEntries(d.map((x, i) => ['abcde'[i], x])) });

  window.REPORT = {
    study: { name: P.name, n: P.n, each: many && P.mode === 'one' ? n : 0, finished: P.done ? P.date : 'сегодня', audience: SM.audience(P) },
    norm: { happy: 0.028, surprise: 0.037, anger: 0.031, sad: 0.055, fear: 0.014, disgust: 0.01, arousal: 0.276, valence: -0.022, load: 0.459 },
    segments, videos, cells, ages, mean,
    segmentShift: { all: 0, m: -0.12, f: 0.1, y: 0.15, o: -0.08 },
    /* where people look, by the second of the film */
    spots: [
      { t: 2, spots: [[0.63, 0.55, 0.16], [0.3, 0.6, 0.08]] },
      { t: 5.5, spots: [[0.47, 0.52, 0.15], [0.84, 0.66, 0.1]] },
      { t: 9, spots: [[0.73, 0.46, 0.13], [0.37, 0.54, 0.12]] },
      { t: 12.5, spots: [[0.3, 0.46, 0.13], [0.7, 0.43, 0.11]] },
      { t: 15, spots: [[0.47, 0.48, 0.17]] },
      { t: 17, spots: [[0.54, 0.46, 0.17]] },
      { t: 19, spots: [[0.7, 0.43, 0.14], [0.3, 0.46, 0.1]] },
      { t: 21.5, spots: [[0.52, 0.4, 0.12], [0.51, 0.7, 0.11]] },
      { t: 24, spots: [[0.5, 0.42, 0.13], [0.5, 0.8, 0.12]] },
      { t: 26.5, spots: [[0.27, 0.42, 0.17], [0.7, 0.42, 0.09], [0.15, 0.13, 0.06]] },
      { t: 29, spots: [[0.5, 0.62, 0.17], [0.48, 0.18, 0.09]] },
    ],
    packshot: {
      t: 26, threshold: 2.5,
      zones: [
        Z('claim1', 'Слоган', [0.08, 0.29, 0.43, 0.27], many ? [2.2, 2.7, 2.4, 2.1, 2.9] : [2.84]),
        Z('claim2', 'Кнопка', [0.08, 0.64, 0.37, 0.14], many ? [2.46, 2.3, 1.9, 2.0, 2.6] : [2.1]),
        Z('screen', 'Телефон', [0.63, 0.13, 0.25, 0.85], many ? [0.6, 1.4, 1.1, 0.9, 1.5] : [1.2]),
        Z('logo', 'Логотип', [0.08, 0.07, 0.22, 0.14], many ? [0.9, 1.8, 2.6, 1.2, 2.7] : [2.62]),
      ],
      criteria: [
        { text: 'Не больше трёх ключевых зон', a: true, b: true, c: true, d: true, e: true },
        { text: 'Вовлечение растёт', a: !many, b: true, c: true, d: false, e: true },
        { text: 'Голос за кадром дублирует картинку', a: many, b: true, c: false, d: true, e: true },
      ],
    },
  };
})();
