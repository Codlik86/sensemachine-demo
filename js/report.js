/* Report: insight first, charts on demand, every metric explained in place. */
(() => {
  const R = window.REPORT, $ = (s, r = document) => r.querySelector(s);
  const EMO = {
    happy: { label: 'Радость', c: 'var(--e-happy)', hex: '#7ccf00' },
    surprise: { label: 'Удивление', c: 'var(--e-surprise)', hex: '#fdc700' },
    anger: { label: 'Раздражение', c: 'var(--e-anger)', hex: '#ff2056' },
    sad: { label: 'Грусть', c: 'var(--e-sad)', hex: '#00a6f4' },
    fear: { label: 'Страх', c: 'var(--e-fear)', hex: '#c27aff' },
    disgust: { label: 'Отвращение', c: 'var(--e-disgust)', hex: '#ff8904' },
  };
  const AGG = {
    arousal: { label: 'Сила эмоций', icon: 'pulse', color: 'c-accent', hex: '#2b7fff', fmt: (v) => v.toFixed(2),
      explain: 'Насколько сильно зрители реагируют, неважно, позитивно или негативно. Высокая сила — видео цепляет; низкая — смотрят равнодушно.' },
    valence: { label: 'Знак эмоций', icon: 'face', color: 'c-teal', hex: '#00bba7', fmt: (v) => (v > 0 ? '+' : '') + v.toFixed(3),
      explain: 'Баланс позитивных и негативных эмоций. Выше нуля — зрителям скорее приятно, ниже — скорее неприятно.' },
    load: { label: 'Когнитивная нагрузка', icon: 'brain', color: 'c-orange', hex: '#ff6900', fmt: (v) => v.toFixed(2),
      explain: 'Сколько усилий уходит на понимание. Пики уместны в момент ключевого сообщения; долгая высокая нагрузка значит, что видео сложно считывать.' },
  };
  const VID_HEX = { a: '#2b7fff', b: '#f6339a', c: '#e17100', d: '#00bba7', e: '#ad46ff' };

  const state = { tab: 'a', open: new Set(R.videos.slice(0, 2).map((v) => v.id)), seg: 'all', dynMetric: 'arousal', emo: 'happy', heatT: null, kf: 0, packI: 0 };
  /* zones are marked by the person, after the report is ready: four equal ones to start with */
  const evenZones = (d) => { const cuts = [0, 1, 2, 3, 4].map((k) => Math.round((k * d) / 4)); return cuts.slice(0, 4).map((from, i) => ({ id: i + 1, name: `Зона ${i + 1}`, from, to: cuts[i + 1], pack: false })); };
  const zonesOf = Object.fromEntries(R.videos.map((v) => [v.id, evenZones(v.dur)]));
  let zid = 10;
  const mean = R.mean;
  const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- data with screener filter ---------- */
  function get(id) {
    const v = R.videos.find((x) => x.id === id);
    const s = R.segmentShift[state.seg];
    const d = {};
    for (const [k, arr] of Object.entries(v.data)) {
      const f = k === 'anger' || k === 'disgust' ? 1 - s * 0.6 : k === 'load' ? 1 + s * 0.1 : 1 + s * 0.5;
      d[k] = k === 'valence' ? arr.map((x) => x + s * 0.012) : arr.map((x) => x * f);
    }
    const p = Object.fromEntries(Object.entries(v.percentile).map(([k, x]) => [k, Math.round(Math.max(3, Math.min(97, x + s * (k === 'load' ? 10 : 45))))]));
    return { ...v, d, p };
  }
  /* an emotion's place among the videos of the base; 50 is the dashed norm line on the chart */
  const normCdf = (z) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), q = 0.3989423 * Math.exp(-z * z / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - q : q; };
  const emoP = (v, k) => Math.round(Math.max(3, Math.min(97, 100 * normCdf(Math.log(mean(v.d[k]) / R.norm[k]) / 0.3))));
  const place = (p) => `${p >= 50 ? 'Выше' : 'Ниже'} ${p >= 50 ? p : 100 - p}% видео`;
  /* ---------- header ---------- */
  $('#title').textContent = R.study.name;
  $('#crumbName').textContent = R.study.name;
  $('#meta').innerHTML = [
    ['users', `${R.study.n} респондентов`], ['film', `${R.videos.length} видео`], ['target', R.study.type],
    ['globe', R.study.sources.join(', ')], ['clock', `Завершено ${R.study.finished}`],
  ].map(([i, t]) => `<span class="badge badge-muted">${SM.icon(i)}${t}</span>`).join('');

  SM.popover($('#exportBtn'), $('#exportPop'), { align: 'right' });
  $('#exportPop').addEventListener('click', (e) => {
    const b = e.target.closest('[data-exp]'); if (!b) return;
    $('#exportPop').classList.remove('open');
    const what = { PDF: 'PDF для презентации', PNG: 'Архив с графиками', Excel: 'Файл с сырыми данными' }[b.dataset.exp];
    SM.toast(`${what} скачан`);
  });

  /* ---------- tabs + segments ---------- */
  const tabs = $('#tabs');
  tabs.innerHTML = `<span class="pill"></span>` + R.videos.map((v) =>
    `<button role="tab" data-tab="${v.id}"><img alt="" src="${SM.frameURL(6, 64, 36, v.id)}">${v.name}</button>`).join('') +
    (R.videos.length > 1 ? `<button role="tab" data-tab="cmp">${SM.icon('compare')}Сравнение</button>` : '') +
    `<button role="tab" data-tab="ans">${SM.icon('checks')}Ответы</button>`;
  const movePill = () => {
    const b = tabs.querySelector(`[data-tab="${state.tab}"]`); const pill = tabs.querySelector('.pill');
    pill.style.width = b.offsetWidth + 'px'; pill.style.transform = `translateX(${b.offsetLeft - 3}px)`; pill.style.left = '3px';
    tabs.querySelectorAll('button').forEach((x) => x.setAttribute('aria-selected', x === b));
  };
  tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (!b || b.dataset.tab === state.tab) return; state.tab = b.dataset.tab; state.kf = 0; state.heatT = null; movePill(); swap(); });
  const MIN_N = 100, SMALL = `Меньше ${MIN_N} человек. Эмоции в таком сегменте могут быть неустойчивыми: для эмоционального отклика рекомендуем от ${MIN_N}.`;
  $('#segs').innerHTML = R.segments.map((s) => `<button type="button" data-seg="${s.id}" aria-pressed="${s.id === state.seg}" ${s.n < MIN_N ? `class="few" aria-description="${SMALL}"` : ''}>${s.label}<small>${s.n}</small></button>`).join('');
  const segTip = (b) => {
    const tip = $('#tip'); if (!b) { tip.classList.remove('show', 'note'); return; }
    tip.innerHTML = `<div class="t">Малая выборка</div><p>${SMALL}</p>`; tip.classList.add('note');
    const r = b.getBoundingClientRect();
    tip.style.left = `${Math.min(window.innerWidth - tip.offsetWidth - 8, Math.max(8, r.left + r.width / 2 - tip.offsetWidth / 2))}px`;
    tip.style.top = `${r.bottom + 8}px`; tip.classList.add('show');
  };
  $('#segs').addEventListener('pointerover', (e) => segTip(e.target.closest('.few')));
  $('#segs').addEventListener('pointerleave', () => segTip(null));
  $('#segs').addEventListener('focusin', (e) => segTip(e.target.closest('.few')));
  $('#segs').addEventListener('focusout', () => segTip(null));
  $('#segs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-seg]'); if (!b || b.dataset.seg === state.seg) return;
    state.seg = b.dataset.seg; $('#segs').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); swap();
  });
  const bento = $('#bento');
  function swap() { bento.classList.add('swap'); setTimeout(() => { render(); bento.classList.remove('swap'); }, 160); }

  /* ---------- block shell ---------- */
  const blk = (span, id, icon, color, title, sub, explain, body) => `
    <section class="card blk ${span}" id="b-${id}">
      <div class="card-head">
        <h2 class="h-sm">${title}</h2>
        <div class="actions">
          ${explain ? `<button class="icon-btn" data-explain aria-expanded="false" aria-label="Как читать">${SM.icon('info')}</button>` : ''}
          <button class="icon-btn" data-png aria-label="Сохранить картинкой">${SM.icon('download')}</button>
        </div>
      </div>
      ${explain ? `<div class="explain"><div><p>${explain}</p></div></div>` : ''}
      ${body}
    </section>`;
  bento.addEventListener('click', (e) => {
    const ex = e.target.closest('[data-explain]');
    if (ex) { const box = ex.closest('.blk').querySelector('.explain'); const o = box.classList.toggle('open'); ex.setAttribute('aria-expanded', o); }
    if (e.target.closest('[data-png]')) SM.toast('График сохранён картинкой');
  });

  /* ---------- summary ---------- */
  function summary(v) {
    const kpi = (k) => {
      const m = mean(v.d[k]), n = R.norm[k], p = v.p[k];
      const better = k === 'load' ? p < 50 : p >= 50; // less effort to understand is better
      return `<div class="kpi">
        <div class="kpi-top"><span class="${AGG[k].color.replace('c-', 'c-')}" style="background:none">${SM.icon(AGG[k].icon)}</span>${AGG[k].label}</div>
        <div class="kpi-val"><b>${p}</b><span>из 100</span></div>
        <div class="pctl ${k === 'load' ? 'rev' : ''}"><i style="left:${p}%"></i></div>
        <small class="${better ? 'up' : 'down'}">${place(p)}</small>
      </div>`;
    };
    return blk('s12', 'sum', 'spark', 'c-accent', 'Агрегированные средние значения по всему видео', '',
      'Средние за всё видео, от первой до последней секунды. Перцентиль показывает место видео среди всех видео базы того же типа: 50 — как у среднего видео, 80 — выше, чем у 80% видео. У нагрузки лучше меньше: видео легче понять.',
      `<div class="kpis">${['arousal', 'valence', 'load'].map(kpi).join('')}</div>`);
  }

  /* ---------- emotional profile (quadrants) ---------- */
  const basePts = (() => { let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); return Array.from({ length: 46 }, () => [8 + r() * 84, 8 + r() * 84]); })();
  /* shared chart-card footer: white tiles, swatch + label over a value (doubles as the legend) */
  const tiles = (items) => `<div class="tiles ${items.length > 4 ? 'many' : ''}">${items.map((t) => `<div class="tile-s"><span class="tl"><i style="background:${t.c}"></i>${t.label}</span><span class="tv">${t.value}</span></div>`).join('')}</div>`;
  const letter = (v) => v.name.slice(-1);
  const quadrant = (p) => `${p.arousal >= 50 ? 'Активное' : 'Пассивное'} ${p.valence >= 50 ? 'позитивное' : 'негативное'}`;

  // demo: every example plays our Sber video until real ones are picked
  const EXAMPLES = [
    { q: 'Активное позитивное', x: 80, y: 82, v: 'a' },
    { q: 'Активное негативное', x: 20, y: 76, v: 'b' },
    { q: 'Пассивное позитивное', x: 74, y: 22, v: 'a' },
    { q: 'Пассивное негативное', x: 26, y: 18, v: 'b' },
  ];
  const exPop = Object.assign(document.createElement('div'), { className: 'pop ex-pop', role: 'dialog' });
  document.body.append(exPop);
  let exRaf, exFor = null;
  function closeEx() { cancelAnimationFrame(exRaf); exPop.classList.remove('open'); exFor?.setAttribute('aria-expanded', 'false'); exFor = null; }
  function openEx(btn) {
    const x = EXAMPLES[+btn.dataset.ex];
    if (exFor === btn) return closeEx();
    closeEx(); exFor = btn; btn.setAttribute('aria-expanded', 'true');
    exPop.innerHTML = `<div class="ex-video"><canvas width="640" height="360"></canvas></div>
      <div class="ex-text"><b>${x.q}</b><small>Пример видео из базы · сила ${x.y}, знак ${x.x}</small></div>
      <button class="icon-btn ex-x" type="button" aria-label="Закрыть">${SM.icon('x')}</button>`;
    const r = btn.getBoundingClientRect(), w = 300;
    const left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2));
    const below = r.top < 260;
    exPop.style.width = w + 'px'; exPop.style.left = left + 'px';
    exPop.style.top = (below ? r.bottom + window.scrollY + 8 : r.top + window.scrollY - 8) + 'px';
    exPop.style.setProperty('--origin', below ? 'top center' : 'bottom center');
    exPop.classList.toggle('above', !below);
    const ctx = exPop.querySelector('canvas').getContext('2d'), t0 = performance.now();
    const draw = (now) => { SM.drawFrame(ctx, 640, 360, ((now - t0) / 1000) % 30, x.v); exRaf = requestAnimationFrame(draw); };
    exRaf = requestAnimationFrame(draw);
    requestAnimationFrame(() => exPop.classList.add('open'));
    exPop.querySelector('.ex-x').focus({ preventScroll: true });
  }
  exPop.addEventListener('click', (e) => { if (e.target.closest('.ex-x')) { const b = exFor; closeEx(); b?.focus(); } });
  document.addEventListener('click', (e) => { if (exFor && !exPop.contains(e.target) && !e.target.closest('[data-ex]')) closeEx(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && exFor) { const b = exFor; closeEx(); b.focus(); } });

  function profile(vs) {
    const ticks = [0, 25, 50, 75, 100];
    const plot = `<div class="scatter" role="img" aria-label="Эмоциональный профиль: ${vs.map((v) => `${v.name} — ${quadrant(v.p).toLowerCase()}`).join(', ')}">
      <div class="plot">
        ${ticks.map((t) => `<i class="gx ${t === 50 ? 'mid' : ''}" style="left:${t}%"></i><i class="gy ${t === 50 ? 'mid' : ''}" style="bottom:${t}%"></i>
          <span class="tx" style="left:${t}%">${t}</span><span class="ty" style="bottom:${t}%">${t}</span>`).join('')}
        <span class="qd" style="left:8px;top:6px">Активное негативное</span><span class="qd" style="right:8px;top:6px">Активное позитивное</span>
        <span class="qd" style="left:8px;bottom:6px">Пассивное негативное</span><span class="qd" style="right:8px;bottom:6px">Пассивное позитивное</span>
        ${basePts.map(([a, b]) => `<i class="pt" style="left:${a}%;bottom:${b}%"></i>`).join('')}
        ${EXAMPLES.map((x, i) => `<button class="pt ex" type="button" data-ex="${i}" style="left:${x.x}%;bottom:${x.y}%" aria-label="Пример видео: ${x.q.toLowerCase()}"></button>`).join('')}
        ${vs.map((v) => `<i class="pt own" style="left:${v.p.valence}%;bottom:${v.p.arousal}%;--c:${VID_HEX[v.id]}" ${vs.length > 1 ? `data-l="${letter(v)}"` : ''} title="${v.name}: знак ${v.p.valence}, сила ${v.p.arousal}"></i>`).join('')}
      </div>
      <div class="ax"><span>↑ Сила эмоций</span><span>Знак эмоций →</span></div>
    </div>`;
    return blk('s6', 'prof', 'target', 'c-teal', 'Эмоциональный профиль', 'Где видео среди всех видео базы',
      'Каждая серая точка — видео из базы. Чем правее, тем позитивнее реакция; чем выше, тем она сильнее. Шкалы — перцентили: 50 — среднее видео базы. Фиолетовые точки — примеры: нажмите, чтобы посмотреть видео из этой зоны.',
      plot + tiles([...vs.map((v) => ({ c: VID_HEX[v.id], label: v.name, value: quadrant(v.p) })), { c: '#ad46ff', label: 'Примеры', value: 'по одному на зону' }, { c: '#d4d4d4', label: 'База', value: `${basePts.length} видео` }]));
  }

  /* ---------- radar ---------- */
  function radar(v) {
    const keys = ['happy', 'surprise', 'anger'], CX = 180, CY = 176, Rr = 148;
    const ps = keys.map((k) => emoP(v, k));
    const ang = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / keys.length;
    const pt = (i, r) => [CX + Math.cos(ang(i)) * r, CY + Math.sin(ang(i)) * r];
    const poly = (vals) => vals.map((r, i) => pt(i, r).map((n) => n.toFixed(1)).join(',')).join(' ');
    const rs = ps.map((r) => (r / 100) * Rr), c = VID_HEX[v.id];
    const svg = `<svg class="chart radar" viewBox="0 0 360 280" role="img" aria-label="Диаграмма эмоций: ${keys.map((k, i) => `${EMO[k].label.toLowerCase()} ${ps[i]} из 100, ${place(ps[i]).toLowerCase()} базы`).join(', ')}">
      ${[0.25, 0.5, 0.75, 1].map((f) => `<polygon points="${poly(keys.map(() => Rr * f))}" class="web"/>`).join('')}
      ${keys.map((_, i) => `<line class="web" x1="${CX}" y1="${CY}" x2="${pt(i, Rr)[0]}" y2="${pt(i, Rr)[1]}"/>`).join('')}
      <polygon points="${poly(rs)}" fill="${c}" fill-opacity=".2" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>
      <polygon points="${poly(keys.map(() => Rr * 0.5))}" class="base"/>
      ${rs.map((r, i) => `<circle cx="${pt(i, r)[0]}" cy="${pt(i, r)[1]}" r="4" fill="${c}" stroke="var(--surface)" stroke-width="2"/>`).join('')}
      ${keys.map((k, i) => { const [x, y] = pt(i, Rr); return `<text x="${x}" y="${i ? y + 20 : y - 10}" text-anchor="middle">${EMO[k].label}</text>`; }).join('')}
    </svg>`;
    const foot = tiles(keys.map((k, i) => {
      const good = k === 'anger' ? ps[i] < 50 : ps[i] >= 50; // less irritation is better
      return { c: EMO[k].hex, label: EMO[k].label, value: `${ps[i]}<span class="of">из 100</span><small class="${ps[i] === 50 ? '' : good ? 'up' : 'down'}">${place(ps[i])}</small>` };
    }));
    return blk('s6', 'radar', 'radar', 'c-rose', 'Диаграмма эмоций', '',
      'Перцентиль показывает место видео среди всех видео базы того же типа: 64 — эмоция сильнее, чем у 64% видео. Пунктир — норма, 50. Точка за пунктиром — эмоция сильнее обычного, внутри — слабее. У раздражения лучше меньше.',
      svg + foot);
  }

  /* ---------- dynamics ---------- */
  // on a phone the chart is drawn narrower, so it keeps its height and its labels stay readable
  const W = matchMedia('(max-width: 760px)').matches ? 560 : 1200, H = 214, PL = 8, PR = 8, PT = 10, PB = 26, CW = W - PL - PR, CH = H - PT - PB;
  /* one time scale for every version: a second takes the same width, a shorter video just ends earlier */
  const AXIS = Math.max(...R.videos.map((v) => v.dur));
  const bx = (t, ax) => PL + (t / ax) * CW;
  const pctX = (t, ax) => (bx(t, ax) / W) * 100;
  const clockS = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const ticksOf = (dur, ax) => {
    const step = [5, 10, 20, 30, 60].find((k) => ax / k <= (W < 800 ? 3 : 6)) || 60;
    return [...Array.from({ length: Math.ceil(dur / step) }, (_, i) => i * step).filter((t) => dur - t > step * 0.45), dur];
  };
  // versions stand one under another, so they share the vertical scale too
  function scaleOf(all) {
    const vals = all.flatMap((v) => v.d[keyOf()]).concat(R.norm[keyOf()]);
    let lo = Math.min(...vals), hi = Math.max(...vals); const pad = (hi - lo) * 0.12 || 0.01; lo -= pad; hi += pad;
    return (v) => PT + CH - ((v - lo) / (hi - lo)) * CH;
  }
  const pathOf = (vals, y, ax) => {
      const p = vals.map((v, i) => [bx(i + 0.5, ax), y(v)]);
      return p.map(([x, yy], i) => {
        if (!i) return `M${x.toFixed(1)},${yy.toFixed(1)}`;
        const [x0, y0] = p[i - 1], [xm, ym] = p[i - 2] || p[i - 1], [x2, y2] = p[i + 1] || p[i];
        const c1x = x0 + (x - xm) / 6, c1y = y0 + (yy - ym) / 6, c2x = x - (x2 - x0) / 6, c2y = yy - (y2 - y0) / 6;
        return `C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${x.toFixed(1)},${yy.toFixed(1)}`;
      }).join('');
  };
  const keyOf = () => (state.dynMetric === 'emo' ? state.emo : state.dynMetric);
  /* every video has its own zones: scenes and packshots fall on different seconds */
  function stripHTML(v, many, ax) {
    const zs = zonesOf[v.id], w = (z) => pctX(z.to, ax) - pctX(z.from, ax);
    const short = (z) => (W < 800 && w(z) < 17 ? z.name.replace(/^Зона (\d+)$/, '$1') : z.name); // a short video on a phone: only the number fits
    return `<div class="zstrip" data-vid="${v.id}" role="group" aria-label="Зоны: ${v.name}">
        ${zs.map((z, i) => `<button class="zone-b ${z.pack ? 'pack' : ''}" type="button" data-z="${z.id}" style="left:${pctX(z.from, ax)}%;width:${w(z)}%" aria-haspopup="menu" aria-label="${esc(z.name)}" title="${esc(z.name)}, ${clockS(z.from)}–${clockS(z.to)}"><b>${z.pack ? SM.icon('grid') : ''}<span class="zn">${esc(short(z))}</span></b></button>
          ${i ? `<span class="zh" role="separator" tabindex="0" aria-orientation="vertical" aria-label="${many ? v.name + ', граница' : 'Граница'}: ${esc(zs[i - 1].name)} и ${esc(z.name)}" aria-valuenow="${z.from}" aria-valuetext="${clockS(z.from)}" aria-valuemin="0" aria-valuemax="${v.dur}" data-zh="${i}" style="left:${pctX(z.from, ax)}%"></span>` : ''}`).join('')}
      </div>`;
  }
  const colorOf = (v, many) => (many ? VID_HEX[v.id] : state.dynMetric === 'emo' ? EMO[state.emo].hex : AGG[state.dynMetric].hex);
  function laneHTML(v, many, ax, y) {
    const zs = zonesOf[v.id], end = bx(v.dur, ax), ticks = ticksOf(v.dur, ax), key = keyOf(), n = Math.max(3, Math.round((10 * v.dur) / ax));
    return `<div class="dyn-chart">${stripHTML(v, many, ax)}<svg class="chart" data-dyn="${v.id}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${v.name}, ${clockS(v.dur)}: ${labelOf().toLowerCase()} по секундам">
        ${zs.slice(1).map((z) => `<line class="zsep" x1="${bx(z.from, ax)}" x2="${bx(z.from, ax)}" y1="${PT}" y2="${PT + CH}"/>`).join('')}
        ${zs.filter((z) => z.pack).map((z) => `<rect class="zpack" x="${bx(z.from, ax)}" y="${PT}" width="${bx(z.to, ax) - bx(z.from, ax)}" height="${CH}"/>`).join('')}
        ${[0, .5, 1].map((f) => `<line class="gridl" x1="${PL}" x2="${end}" y1="${PT + CH * f}" y2="${PT + CH * f}"/>`).join('')}
        <line class="norm" x1="${PL}" x2="${end}" y1="${y(R.norm[key])}" y2="${y(R.norm[key])}" stroke="#737373"/>
        <path class="ln" d="${pathOf(v.d[key], y, ax)}" stroke="${colorOf(v, many)}"/>
        ${ticks.map((t, i) => `<text x="${bx(t, ax)}" y="${H - 6}" text-anchor="${i ? (i === ticks.length - 1 ? 'end' : 'middle') : 'start'}">${clockS(t)}</text>`).join('')}
        <line class="cross" x1="0" x2="0" y1="${PT}" y2="${PT + CH}"/>
        <rect class="hit" x="${PL}" y="${PT}" width="${end - PL}" height="${CH}" fill="transparent"/>
      </svg></div>
      <div class="frames" style="--n:${n};--n2:${Math.ceil(n / 2)};width:${(v.dur / ax) * 100}%">${Array.from({ length: n }, (_, i) => `<img alt="" src="${SM.frameURL(((i + 0.5) * v.dur) / n, 96, 54, v.id)}">`).join('')}</div>`;
  }
  const labelOf = () => (state.dynMetric === 'emo' ? EMO[state.emo].label : AGG[state.dynMetric].label);
  function dynamics(vs) {
    const many = vs.length > 1, metric = state.dynMetric, y = scaleOf(vs);
    const opts = [['arousal', 'Сила эмоций'], ['valence', 'Знак эмоций'], ['load', 'Нагрузка'], ['emo', 'Отдельные эмоции']];
    const explain = (metric === 'emo' ? 'Линия — доля зрителей с этой эмоцией в данную секунду. Пунктир — норма базы, у каждой эмоции она своя.' : AGG[metric].explain + ' Пунктир — среднее по базе видео.')
      + ' Над графиком — зоны видео: перетащите границу, нажмите на зону, чтобы переименовать её, разделить или отметить пэкшот.'
      + (many ? ' У всех версий одинаковый масштаб по высоте и по времени. Лишние графики можно свернуть.' : '');
    const lanes = many ? vs.map((v) => { const o = state.open.has(v.id); return `<section class="lane">
        <button class="lane-h" type="button" data-lane="${v.id}" aria-expanded="${o}"><i class="vdot" style="background:${VID_HEX[v.id]}"></i><b>${v.name}</b><small>${clockS(v.dur)}</small>${SM.icon('down')}</button>
        ${o ? `<div class="lane-b">${laneHTML(v, true, AXIS, y)}</div>` : ''}</section>`; }).join('') : laneHTML(vs[0], false, vs[0].dur, y);
    return blk('s12', 'dyn', 'pulse', 'c-accent', 'Динамика по секундам', '', explain, `
      <div class="dyn-tools">
        <div class="seg" id="dynSeg">${opts.map(([k, l]) => `<button type="button" data-m="${k}" aria-pressed="${k === metric}">${l}</button>`).join('')}</div>
        ${metric === 'emo' ? `<div class="emo-toggles" role="group" aria-label="Эмоция">${Object.entries(EMO).map(([k, e]) => `<button class="emo-t" type="button" style="--c:${e.hex}" data-emo="${k}" aria-pressed="${state.emo === k}"><i></i>${e.label}</button>`).join('')}</div>` : ''}
      </div>
      <div class="${many ? 'lanes' : 'dyn-wrap'}">${lanes}</div>
      <div class="legend-row">${many ? '' : `<span><i style="border-color:${colorOf(vs[0], false)}"></i>${labelOf()}</span>`}<span><i class="dash" style="border-color:#737373"></i>Норма${metric === 'emo' ? `: ${EMO[state.emo].label.toLowerCase()}` : ' базы'}</span></div>`);
  }

  /* zone menu: rename, split, delete, mark as packshot */
  const zMenu = Object.assign(document.createElement('div'), { className: 'pop zmenu', role: 'menu' });
  document.body.append(zMenu);
  let zFor = null;
  const closeZ = () => { zMenu.classList.remove('open'); zFor = null; };
  function openZ(btn, vid) {
    const zs = zonesOf[vid], z = zs.find((x) => x.id === +btn.dataset.z);
    zFor = { vid, z, btn }; zVid = vid;
    zMenu.innerHTML = `<label class="zm-name"><span class="hint">Название</span><input class="input" value="${esc(z.name)}" maxlength="32" aria-label="Название зоны"></label>
      <button class="menu-item" role="menuitemcheckbox" aria-checked="${z.pack}" data-za="pack"><span class="ico ico-sm c-violet">${SM.icon('grid')}</span><span>Это пэкшот<small>Откроет анализ пэкшота ниже</small></span><span class="tick">${SM.icon('check')}</span></button>
      <button class="menu-item" role="menuitem" data-za="split" ${z.to - z.from < 2 ? 'disabled' : ''}><span class="ico ico-sm">${SM.icon('plus')}</span>Разделить пополам</button>
      <button class="menu-item" role="menuitem" data-za="del" ${zs.length < 2 ? 'disabled' : ''}><span class="ico ico-sm">${SM.icon('trash')}</span>Удалить зону</button>`;
    const r = btn.getBoundingClientRect();
    zMenu.style.left = `${Math.max(8, Math.min(window.innerWidth - 260, r.left))}px`;
    zMenu.style.top = `${r.bottom + window.scrollY + 6}px`;
    requestAnimationFrame(() => zMenu.classList.add('open'));
    zMenu.querySelector('input').focus(); zMenu.querySelector('input').select();
  }
  zMenu.addEventListener('input', (e) => {
    if (!zFor || !e.target.matches('input')) return;
    zFor.z.name = e.target.value.trim() || `Зона ${zFor.z.id}`;
    zFor.btn.querySelector('.zn').textContent = zFor.z.name;
  });
  zMenu.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input')) { const id = zFor.z.id; closeZ(); zonesChanged(id); } });
  zMenu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-za]'); if (!b || !zFor) return;
    const { vid, z } = zFor, zs = zonesOf[vid], i = zs.indexOf(z);
    if (b.dataset.za === 'pack') z.pack = !z.pack;
    if (b.dataset.za === 'split') { const mid = Math.round((z.from + z.to) / 2); zs.splice(i + 1, 0, { id: ++zid, name: `Зона ${zs.length + 1}`, from: mid, to: z.to, pack: false }); z.to = mid; }
    if (b.dataset.za === 'del') {
      const was = zs.map((x) => ({ ...x }));
      zs.splice(i, 1); if (i > 0) zs[i - 1].to = z.to; else zs[0].from = z.from;
      SM.toast(`${esc(z.name)} удалена`, { label: 'Вернуть', run: () => { zonesOf[vid].splice(0, Infinity, ...was); zonesChanged(); } });
    }
    const keep = b.dataset.za === 'del' ? null : z.id;
    closeZ(); zonesChanged(keep);
  });
  document.addEventListener('click', (e) => { if (zFor && !zMenu.contains(e.target) && !e.target.closest('[data-z]')) { const id = zFor.z.id; closeZ(); zonesChanged(id, true); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && zFor) { const id = zFor.z.id; closeZ(); zonesChanged(id); } });
  window.addEventListener('resize', closeZ);
  // the chart, the comparison table and the packshot block follow the zones
  let zVid = null;
  function zonesChanged(focusId, noFocus) {
    rerender('dyn', curVs); rerenderPack();
    const c = $('#b-cmp'); if (c && curVs.length > 1) c.outerHTML = comparison(curVs);
    if (focusId && !noFocus) $(`#b-dyn [data-vid="${zVid}"] [data-z="${focusId}"]`)?.focus({ preventScroll: true });
  }

  /* the frame under a second: on hover over the chart and while a zone border moves */
  const frames = {};
  let tipTimer;
  const hideTip = () => { clearTimeout(tipTimer); $('#tip').classList.remove('show'); };
  function showTip(v, t, title, rows, x, top, bottom) {
    const tip = $('#tip'), key = v.id + t;
    clearTimeout(tipTimer); tip.classList.remove('note');
    frames[key] ||= SM.frameURL(Math.min(t, v.dur - 0.5), 184, 104, v.id);
    tip.innerHTML = `<img alt="" src="${frames[key]}"><div class="t">${title}</div>${rows}`;
    tip.style.left = `${Math.min(window.innerWidth - 208, Math.max(8, x - 100))}px`;
    const h = tip.offsetHeight;
    tip.style.top = `${top - h - 12 < 8 ? bottom + 12 : top - h - 12}px`;
    tip.classList.add('show');
  }
  function wireStrip(box, v, ax) {
    const vid = v.id, zs = zonesOf[vid], strip = box.querySelector(`.zstrip[data-vid="${vid}"]`), svg = box.querySelector(`[data-dyn="${vid}"]`);
    strip.addEventListener('click', (e) => { const b = e.target.closest('[data-z]'); if (b) { e.stopPropagation(); zFor?.btn === b ? closeZ() : openZ(b, vid); } });
    const moveBorder = (i, t) => {
      const a = zs[i - 1], b = zs[i];
      t = Math.max(a.from + 1, Math.min(b.to - 1, t));
      if (t === b.from) return false;
      a.to = t; b.from = t;
      [a, b].forEach((z) => { const el = strip.querySelector(`[data-z="${z.id}"]`); el.style.left = pctX(z.from, ax) + '%'; el.style.width = (pctX(z.to, ax) - pctX(z.from, ax)) + '%'; el.title = `${z.name}, ${clockS(z.from)}–${clockS(z.to)}`; });
      const h = strip.querySelector(`[data-zh="${i}"]`); h.style.left = pctX(t, ax) + '%'; h.setAttribute('aria-valuenow', t); h.setAttribute('aria-valuetext', clockS(t));
      const line = svg.querySelectorAll('.zsep')[i - 1]; line.setAttribute('x1', bx(t, ax)); line.setAttribute('x2', bx(t, ax));
      return true;
    };
    // the frame is the first one of the zone on the right: this is how the start of the packshot is found
    const borderTip = (i) => {
      const r = strip.querySelector(`[data-zh="${i}"]`).getBoundingClientRect(), t = zs[i].from;
      showTip(v, t, clockS(t), `<div class="tip-z"><span>${esc(zs[i - 1].name)}</span>${SM.icon('chevron')}<span>${esc(zs[i].name)}</span></div>`, r.left + r.width / 2, r.top, r.bottom);
    };
    strip.querySelectorAll('[data-zh]').forEach((h) => {
      const i = +h.dataset.zh;
      h.addEventListener('keydown', (e) => {
        if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
        e.preventDefault();
        const moved = moveBorder(i, zs[i].from + (e.key === 'ArrowRight' ? 1 : -1));
        borderTip(i); tipTimer = setTimeout(hideTip, 1600);
        if (moved) { clearTimeout(h._t); h._t = setTimeout(() => { zonesChanged(); $(`#b-dyn [data-vid="${vid}"] [data-zh="${i}"]`)?.focus({ preventScroll: true }); }, 500); }
      });
      h.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault(); closeZ(); h.setPointerCapture(e.pointerId); h.classList.add('drag'); strip.classList.add('dragging');
        borderTip(i);
        const r = strip.getBoundingClientRect();
        const move = (ev) => { if (moveBorder(i, Math.round(((((ev.clientX - r.left) / r.width) * W - PL) / CW) * ax))) borderTip(i); };
        const up = () => { h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); hideTip(); zonesChanged(); };
        h.addEventListener('pointermove', move); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
      });
    });
  }
  function wireChart(box, v, many, ax) {
    const svg = box.querySelector(`[data-dyn="${v.id}"]`), hit = svg.querySelector('.hit'), cross = svg.querySelector('.cross');
    hit.addEventListener('mousemove', (e) => {
      const r = svg.getBoundingClientRect(), key = keyOf();
      const i = Math.max(0, Math.min(v.dur - 1, Math.floor(((((e.clientX - r.left) / r.width) * W - PL) / CW) * ax)));
      cross.setAttribute('x1', bx(i + 0.5, ax)); cross.setAttribute('x2', bx(i + 0.5, ax));
      const fmt = state.dynMetric === 'emo' ? (x) => (x * 100).toFixed(1).replace('.', ',') + '%' : AGG[key].fmt;
      const z = zonesOf[v.id].find((k) => i >= k.from && i < k.to);
      showTip(v, i + 0.5, `${i + 1}-я секунда · ${esc(z.name)}`, [[colorOf(v, many), labelOf(), fmt(v.d[key][i])], ['#a3a3a3', 'Норма', fmt(R.norm[key])]]
        .map(([c, l, x]) => `<div class="row"><span><i style="background:${c}"></i>${l}</span><b>${x}</b></div>`).join(''), e.clientX, e.clientY - 4, e.clientY + 4);
    });
    hit.addEventListener('mouseleave', hideTip);
  }
  function wireDynamics(all) {
    const box = $('#b-dyn'); if (!box) return;
    const many = all.length > 1;
    box.querySelector('#dynSeg').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (!b) return; state.dynMetric = b.dataset.m; rerender('dyn', all); $(`#dynSeg [data-m="${b.dataset.m}"]`).focus({ preventScroll: true }); });
    box.querySelectorAll('[data-emo]').forEach((b) => b.addEventListener('click', () => { state.emo = b.dataset.emo; rerender('dyn', all); $(`#b-dyn [data-emo="${state.emo}"]`).focus({ preventScroll: true }); }));
    box.querySelectorAll('[data-lane]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.lane; state.open.has(id) ? state.open.delete(id) : state.open.add(id);
      rerender('dyn', all); $(`#b-dyn [data-lane="${id}"]`).focus({ preventScroll: true });
    }));
    all.filter((v) => !many || state.open.has(v.id)).forEach((v) => { const ax = many ? AXIS : v.dur; wireStrip(box, v, ax); wireChart(box, v, many, ax); });
  }

  /* ---------- heatmaps ---------- */
  const kfOf = (v) => v.keyframes || R.keyframes;
  function heatmaps(v) {
    state.heatT ??= kfOf(v)[0].t;
    return blk('s6', 'heat', 'heat', 'c-orange', 'Тепловые карты', '',
      'Цвет показывает, куда смотрит большинство: красный — ключевые зоны, жёлтый — важные, зелёный — умеренное внимание. Прокрутите видео или выберите ключевой кадр.',
      `<div class="heat-main"><canvas id="heatCanvas" width="1280" height="720"></canvas></div>
       <div class="heat-ctl">
         <button class="btn btn-sm btn-icon" id="heatPlay" aria-label="Воспроизвести">${SM.icon('play')}</button>
         <input type="range" id="heatT" min="0" max="${v.dur - 0.1}" step="0.1" value="${state.heatT}" aria-label="Время в видео">
         <span class="time" id="heatTime"></span>
       </div>
       <div class="kf">${kfOf(v).map((k, i) => `<button data-kf="${i}" aria-pressed="${i === state.kf}" aria-label="Кадр ${k.id}"><canvas width="320" height="180"></canvas><b>${k.id}</b><small>${clockS(k.t)}</small></button>`).join('')}</div>
       <div class="heat-scale"><span>меньше внимания</span><i></i><span>больше внимания</span></div>`);
  }
  function spotsAt(t) {
    const kfs = R.keyframes; let k = kfs[0];
    for (const x of kfs) if (Math.abs(x.t - t) < Math.abs(k.t - t)) k = x;
    return k.spots.map(([x, y, r], i) => [x + Math.sin(t * 1.3 + i) * 0.015, y + Math.cos(t * 1.1 + i) * 0.012, r]);
  }
  function drawHeat(canvas, t, video) {
    const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    SM.drawFrame(ctx, w, h, t, video);
    ctx.fillStyle = 'rgba(10,10,20,.12)'; ctx.fillRect(0, 0, w, h);
    const off = document.createElement('canvas'); off.width = w / 4; off.height = h / 4;
    const o = off.getContext('2d');
    spotsAt(SM.srcTime(video, t)).forEach(([x, y, r]) => {
      const g = o.createRadialGradient(x * off.width, y * off.height, 0, x * off.width, y * off.height, r * off.width);
      g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      o.fillStyle = g; o.fillRect(0, 0, off.width, off.height);
    });
    const img = o.getImageData(0, 0, off.width, off.height), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3] / 255; if (!a) continue;
      const [r, g, b] = a < 0.5 ? mix([54, 194, 110], [243, 210, 58], a / 0.5) : mix([243, 210, 58], [239, 75, 60], (a - 0.5) / 0.5);
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = Math.min(200, a * 230);
    }
    o.putImageData(img, 0, 0);
    ctx.imageSmoothingQuality = 'high'; ctx.drawImage(off, 0, 0, w, h);
  }
  const mix = (a, b, f) => a.map((x, i) => Math.round(x + (b[i] - x) * f));
  let heatRaf;
  function wireHeat(v) {
    const box = $('#b-heat'); if (!box) return;
    const cv = box.querySelector('#heatCanvas'), range = box.querySelector('#heatT'), time = box.querySelector('#heatTime'), play = box.querySelector('#heatPlay');
    const draw = () => { drawHeat(cv, state.heatT, v.id); time.textContent = `${clockS(state.heatT)} / ${clockS(v.dur)}`; range.value = state.heatT; };
    box.querySelectorAll('.kf canvas').forEach((c, i) => drawHeat(c, kfOf(v)[i].t, v.id));
    draw();
    range.addEventListener('input', () => { stop(); state.heatT = +range.value; draw(); });
    box.querySelectorAll('[data-kf]').forEach((b) => b.addEventListener('click', () => {
      stop(); state.kf = +b.dataset.kf; state.heatT = kfOf(v)[state.kf].t;
      box.querySelectorAll('[data-kf]').forEach((x) => x.setAttribute('aria-pressed', x === b)); draw();
    }));
    let last;
    const stop = () => { cancelAnimationFrame(heatRaf); heatRaf = null; play.innerHTML = SM.icon('play'); play.setAttribute('aria-label', 'Воспроизвести'); };
    const loop = (now) => { state.heatT = (state.heatT + (now - last) / 1000) % v.dur; last = now; draw(); heatRaf = requestAnimationFrame(loop); };
    play.addEventListener('click', () => {
      if (heatRaf) return stop();
      play.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>';
      play.setAttribute('aria-label', 'Пауза'); last = performance.now(); heatRaf = requestAnimationFrame(loop);
    });
  }

  /* ---------- packshot ---------- */
  const ZC = { claim1: '#2b7fff', claim2: '#00bba7', screen: '#ff6900', logo: '#f6339a' };
  // the packshot is known only once the person marks it on the dynamics chart
  // each video has its own packshot; the frame shows the first video that has one marked
  const hasPack = (v) => zonesOf[v.id].some((z) => z.pack);
  const packVid = (vs) => vs.find(hasPack) || vs[0];
  const packsOf = (vs) => zonesOf[packVid(vs).id].filter((z) => z.pack);
  const packT = (vs) => { const ps = packsOf(vs), z = ps[Math.min(state.packI, ps.length - 1)]; return (z.from + z.to) / 2; };
  function packshot(vs) {
    const P2 = R.packshot, max = 3.2, cmp = vs.length > 1, ps = packsOf(vs);
    if (!ps.length) return blk(cmp ? 's12' : 's6', 'pack', 'grid', 'c-violet', 'Анализ пэкшота', '', '',
      `<div class="pack-empty"><span class="ico c-violet">${SM.icon('grid')}</span><div><b>Отметьте пэкшот на графике динамики</b>
        <p>Нажмите на зону над графиком и выберите «Это пэкшот». Покажем, куда смотрят на последних кадрах и замечают ли логотип и слоганы</p></div>
        <button class="btn btn-sm" type="button" data-topack>К графику</button></div>`);
    state.packI = Math.min(state.packI, ps.length - 1);
    const pv = packVid(vs), dash = '<b class="na">—</b>';
    const num = (x) => x.toFixed(2).replace('.', ',');
    const rows = P2.zones.map((z) => `<div class="zone" data-zone="${z.id}"><span>${z.label}</span>
        <span class="zone-bars">${vs.map((v, i) => `<span class="zone-bar"><span class="meter"><span style="background:${ZC[z.id]};width:${hasPack(v) ? (z[v.id] / max) * 100 : 0}%;opacity:${[1, .6, .4, .28, .2][i]}"></span><i style="left:${(P2.threshold / max) * 100}%"></i></span><span>${cmp ? `<small>${letter(v)}</small>` : ''}${hasPack(v) ? `<b>${num(z[v.id])}</b>` : dash}</span></span>`).join('')}</span></div>`).join('');
    const mark = (ok, label) => `<span class="m ${ok ? 'c-green' : 'c-red'}" role="img" aria-label="${label}${ok ? 'да' : 'нет'}">${SM.icon(ok ? 'check' : 'x')}</span>`;
    const crit = P2.criteria.map((c) => `<div class="crit"><span>${c.text}</span>${vs.map((v) => (hasPack(v) ? mark(c[v.id], cmp ? v.name + ': ' : '') : `<span class="m na" title="Пэкшот не отмечен">—</span>`)).join('')}</div>`).join('');
    return blk(cmp ? 's12' : 's6', 'pack', 'grid', 'c-violet', 'Анализ пэкшота', '',
      'Тепловая карта на кадре пэкшота: красный — куда смотрит большинство. Плотность взглядов — сколько внимания получает зона с учётом её площади. Засечка на полосе — порог 2,5: правее него зона работает. Проверку пэкшота пока проводят наши аналитики.',
      `${cmp ? `<p class="hint pack-for">${vs.filter((v) => !hasPack(v)).map((v) => `${v.name}: пэкшот не отмечен. `).join('')}Кадр: ${pv.name}</p>` : ''}${ps.length > 1 ? `<div class="seg pack-seg" id="packSeg" role="group" aria-label="Пэкшот">${ps.map((z, i) => `<button type="button" data-pk="${i}" aria-pressed="${i === state.packI}">${z.name} · ${clockS(z.from)}–${clockS(z.to)}</button>`).join('')}</div>` : ''}
      <div class="pack">
        <div class="pack-frame"><canvas id="packCanvas" width="1280" height="720"></canvas>
          ${P2.zones.map((z) => `<div class="aoi" data-aoi="${z.id}" style="--c:${ZC[z.id]};left:${z.box[0] * 100}%;top:${z.box[1] * 100}%;width:${z.box[2] * 100}%;height:${z.box[3] * 100}%"></div>`).join('')}
        </div>
        <div class="rows"><div class="rows-head"><span>Плотность взглядов</span><span class="thr-k"><i></i>порог 2,5</span></div>${rows}</div>
        <div class="rows"><div class="rows-head"><span>Проверка пэкшота</span>${cmp ? `<span class="ab">${vs.map((v) => `<b>${letter(v)}</b>`).join('')}</span>` : `<span>${P2.criteria.filter((c) => c[vs[0].id]).length} из ${P2.criteria.length}</span>`}</div>${crit}</div>
      </div>`);
  }
  function wirePack(vs) {
    const box = $('#b-pack'); if (!box) return;
    if (!box.querySelector('#packCanvas')) return;
    drawHeat(box.querySelector('#packCanvas'), packT(vs), packVid(vs).id); // where people look on the packshot
    box.querySelector('#packSeg')?.addEventListener('click', (e) => { const b = e.target.closest('[data-pk]'); if (!b) return; state.packI = +b.dataset.pk; rerenderPack(); });
    box.querySelectorAll('[data-zone]').forEach((r) => {
      const a = box.querySelector(`[data-aoi="${r.dataset.zone}"]`);
      r.addEventListener('mouseenter', () => a.classList.add('hot'));
      r.addEventListener('mouseleave', () => a.classList.remove('hot'));
    });
  }

  /* ---------- comparison ---------- */
  function comparison(vs) {
    const rows = [
      ['Сила эмоций, перцентиль', (v) => v.p.arousal, 'max'],
      ['Знак эмоций, перцентиль', (v) => v.p.valence, 'max'],
      ['Когнитивная нагрузка, перцентиль', (v) => v.p.load, 'min'],
      ['Радость, перцентиль', (v) => emoP(v, 'happy'), 'max'],
      ['Раздражение, перцентиль', (v) => emoP(v, 'anger'), 'min'],
      ['Внимание к логотипу', (v) => (hasPack(v) ? R.packshot.zones.find((z) => z.id === 'logo')[v.id] : null), 'max', (x) => (x === null ? '—' : x.toFixed(2).replace('.', ','))],
    ];
    const score = Object.fromEntries(vs.map((v) => [v.id, 0]));
    const body = rows.map(([l, f, best, fmt = (x) => x]) => {
      const vals = vs.map(f), real = vals.filter((x) => x !== null);
      const b = real.length < 2 ? undefined : best === 'max' ? Math.max(...real) : Math.min(...real);
      vs.forEach((v, i) => { if (vals[i] === b) score[v.id]++; });
      return `<tr><td>${l}</td>${vals.map((x) => `<td class="${x === b ? 'best' : ''}">${fmt(x)}</td>`).join('')}</tr>`;
    }).join('');
    const win = vs.reduce((a, b) => (score[b.id] > score[a.id] ? b : a));
    return blk('s6', 'cmp', 'compare', 'c-green', 'Сравнение версий', '', '',
      `<div class="lead"><span>Лучший результат</span><div><b>${win.name}</b><em class="chip-d good">${score[win.id]} из ${rows.length} показателей</em></div></div>
       <div class="cmp-wrap"><table class="cmp-table"><thead><tr><th>Показатель</th>${vs.map((v) => `<th><i style="background:${VID_HEX[v.id]}"></i>${v.name.replace(/^Версия /, '<span class="vw">$&</span>')}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`);
  }

  /* ---------- answers: every question of the path, in the order it was asked ---------- */
  const IN_SEG = { all: () => true, m: (c) => c[0] === 'm', f: (c) => c[0] === 'f', y: (c) => c[1] === 'y', o: (c) => c[1] === 'o' };
  const cellsNow = () => Object.entries(R.cells).filter(([c]) => IN_SEG[state.seg](c));
  // whole people: rounding keeps the total
  const split = (n, w) => {
    const sum = w.reduce((a, b) => a + b, 0), raw = w.map((x) => n * x / sum), out = raw.map(Math.floor);
    let left = n - out.reduce((a, b) => a + b, 0);
    raw.map((x, i) => [x - out[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left-- > 0) out[i]++; });
    return out;
  };
  function countsOf(x) {
    const len = x.type === 'scale' ? x.w.length : x.options.length, total = Array(len).fill(0);
    cellsNow().forEach(([c, n]) => {
      const female = c[0] === 'f', young = c[1] === 'y';
      const w = x.by === 'gender' ? (female ? [0, 1] : [1, 0]) : x.by === 'age' ? (young ? [45, 55, 0, 0] : [0, 0, 56, 44])
        : x.w.map((k, i) => { const t = x.tilt?.[i] || (x.type === 'scale' ? [(i - 4.5) * 0.03, (i - 4.5) * 0.02] : [0, 0]); return Math.max(0, k * (1 + (young ? 1 : -1) * t[0] + (female ? 1 : -1) * t[1])); });
      (x.type === 'multi' ? w.map((k) => Math.round(n * Math.min(1, k))) : split(n, w)).forEach((k, i) => { total[i] += k; });
    });
    return total;
  }
  const ansKind = { single: 'Один вариант', multi: 'Можно несколько', scale: 'Шкала 1–10', open: 'Открытый вопрос' };
  function answerCard(x) {
    const asked = cellsNow().reduce((a, [, n]) => a + n, 0);
    const src = x.after && R.answers.flatMap((g) => g.qs).find((k) => k.id === x.after.id);
    const n = src ? countsOf(src).slice(0, x.after.max).reduce((a, b) => a + b, 0) : asked;
    const sub = `<p class="ans-sub"><span>${ansKind[x.type]}</span><span>${n} ${SM.plural(n, 'ответ', 'ответа', 'ответов')}</span>${src ? `<span>Если оценка не больше ${x.after.max}</span>` : ''}</p>`;
    const pct = (k) => Math.round(k / Math.max(1, n) * 100);
    let body;
    if (x.type === 'open') {
      const mine = x.quotes.filter(([c]) => IN_SEG[state.seg](c)).slice(0, 4);
      body = `<div class="rows ans-quotes">${mine.map(([, t]) => `<p>${t}</p>`).join('')}</div>${n > mine.length ? `<p class="ans-more">Ещё ${n - mine.length} в выгрузке Excel</p>` : ''}`;
    } else {
      const c = countsOf(x), top = Math.max(...c);
      if (x.type === 'scale') {
        const avg = c.reduce((a, k, i) => a + k * (i + 1), 0) / Math.max(1, n);
        body = `<div class="rows ans-scale"><div class="ans-avg"><b>${avg.toFixed(1).replace('.', ',')}</b><span>средняя оценка из 10</span></div>
          <div class="ans-cols" role="img" aria-label="${c.map((k, i) => `${i + 1}: ${pct(k)}%`).join(', ')}">${c.map((k, i) => `<span><small>${pct(k)}%</small><i style="height:${Math.round(k / Math.max(1, top) * 72)}px"></i><em>${i + 1}</em></span>`).join('')}</div>
          <div class="ans-ends"><span>${x.from}</span><span>${x.to}</span></div></div>`;
      } else {
        body = `<div class="rows ans-rows">${x.options.map((t, i) => `<div><span>${t}</span><span class="meter"><span style="width:${pct(c[i])}%"></span></span><b>${pct(c[i])}%</b><small>${c[i]}</small></div>`).join('')}</div>`;
      }
    }
    return blk('s6', `ans-${R.answers.flatMap((g) => g.qs).indexOf(x)}`, '', '', x.text, '', '', sub + body);
  }
  // MVP: only the screener, the survey comes back once it is part of the setup
  const answers = () => R.answers.filter((g) => g.label === 'Скринер').map((g) => `<h2 class="ans-group">${g.label}</h2>${g.qs.map(answerCard).join('')}`).join('');

  /* ---------- render ---------- */
  let curVs = [];
  function rerenderPack() {
    const old = $('#b-pack'); if (!old) return;
    old.outerHTML = packshot(curVs); wirePack(curVs);
  }
  bento.addEventListener('click', (e) => { const ex = e.target.closest('[data-ex]'); if (ex) { e.stopPropagation(); openEx(ex); } });
  bento.addEventListener('click', (e) => { if (e.target.closest('[data-topack]')) { const d = $('#b-dyn'); d.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); d.querySelector('[data-z]')?.focus({ preventScroll: true }); } });
  function render() {
    cancelAnimationFrame(heatRaf); heatRaf = null; closeZ?.(); closeEx?.();
    $('#tip').classList.remove('show');
    if (state.tab === 'ans') {
      bento.innerHTML = answers();
    } else if (state.tab === 'cmp') {
      const vs = R.videos.map((v) => get(v.id)); curVs = vs;
      bento.innerHTML = comparison(vs) + profile(vs) + dynamics(vs) + packshot(vs);
      wireDynamics(vs); wirePack(vs);
    } else {
      const v = get(state.tab); curVs = [v];
      bento.innerHTML = summary(v) + profile([v]) + radar(v) + dynamics([v]) + heatmaps(v) + packshot([v]);
      wireDynamics([v]); wireHeat(v); wirePack([v]);
    }
  }
  function rerender(id, vs) {
    const html = dynamics(vs); const old = $('#b-' + id);
    const openExplain = old.querySelector('.explain.open');
    old.outerHTML = html;
    if (openExplain) { $('#b-' + id).querySelector('.explain').classList.add('open'); $('#b-' + id).querySelector('[data-explain]').setAttribute('aria-expanded', true); }
    wireDynamics(vs);
  }

  /* keep chart text at true px size regardless of how far the SVG is stretched */
  const fitCharts = () => document.querySelectorAll('svg.chart').forEach((c) => { const b = c.viewBox.baseVal, cw = c.clientWidth, ch = c.clientHeight; if (b.width && cw && ch) c.style.setProperty('--k', Math.max(b.width / cw, b.height / ch).toFixed(3)); });
  new ResizeObserver(fitCharts).observe(document.body);
  new MutationObserver(fitCharts).observe(document.body, { childList: true, subtree: true });
  render();
  window.addEventListener('sm-frames', () => render());
  requestAnimationFrame(movePill);
  window.addEventListener('resize', movePill);
  // the same chat goes on from the collection screen (?from=…) to the report
  const qs = new URLSearchParams(location.search);
  SM.chat.mount({ study: { id: qs.get('from') || qs.get('study') || 'sber-ldsp', name: R.study.name }, stage: 'report' });
})();
