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
  const VID_HEX = { a: '#2b7fff', b: '#f6339a' };

  const state = { tab: 'a', dynSel: 'all', seg: 'all', dynMetric: 'arousal', emos: new Set(['happy', 'surprise', 'anger']), emo1: 'happy', heatT: 3, kf: 0, packI: 0 };
  /* zones are marked by the person, after the report is ready: four equal ones to start with */
  const evenZones = () => { const d = R.duration, cuts = [0, 1, 2, 3, 4].map((k) => Math.round((k * d) / 4)); return cuts.slice(0, 4).map((from, i) => ({ id: i + 1, name: `Зона ${i + 1}`, from, to: cuts[i + 1], pack: false })); };
  const zonesOf = Object.fromEntries(R.videos.map((v) => [v.id, evenZones()]));
  let zid = 10;
  // "+25%" against the norm: shorter and plainer than "×1,25"
  const vsNorm = (r) => (Math.abs(r - 1) < 0.005 ? '0%' : `${r > 1 ? '+' : '−'}${Math.round(Math.abs(r - 1) * 100)}%`);
  const mean = R.mean;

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
  const ratio = (v, k) => mean(v.d[k]) / R.norm[k];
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
  tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (!b || b.dataset.tab === state.tab) return; state.tab = b.dataset.tab; movePill(); swap(); });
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
        <div class="pctl"><i style="left:${p}%"></i></div>
        <small class="${better ? 'up' : 'down'}">${p >= 50 ? 'Выше' : 'Ниже'} ${p >= 50 ? p : 100 - p}% видео</small>
      </div>`;
    };
    return blk('s12', 'sum', 'spark', 'c-accent', 'Агрегированные средние значения по всему видео', '',
      'Средние за всё видео, от первой до последней секунды. Перцентиль показывает место видео среди всех видео базы того же типа: 50 — как у среднего видео, 80 — выше, чем у 80% видео. У нагрузки лучше меньше: видео легче понять.',
      `<div class="kpis">${['arousal', 'valence', 'load'].map(kpi).join('')}</div>`);
  }

  /* ---------- emotional profile (quadrants) ---------- */
  const basePts = (() => { let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); return Array.from({ length: 46 }, () => [8 + r() * 84, 8 + r() * 84]); })();
  /* shared chart-card footer: white tiles, swatch + label over a value (doubles as the legend) */
  const tiles = (items) => `<div class="tiles">${items.map((t) => `<div class="tile-s"><span class="tl"><i style="background:${t.c}"></i>${t.label}</span><span class="tv">${t.value}</span></div>`).join('')}</div>`;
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
        ${vs.map((v) => `<i class="pt own" style="left:${v.p.valence}%;bottom:${v.p.arousal}%;--c:${VID_HEX[v.id]}" title="${v.name}: знак ${v.p.valence}, сила ${v.p.arousal}"></i>`).join('')}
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
    const ratios = keys.map((k) => ratio(v, k));
    const max = Math.max(2, Math.ceil(Math.max(...ratios) * 2) / 2);
    const ang = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / keys.length;
    const pt = (i, r) => [CX + Math.cos(ang(i)) * r, CY + Math.sin(ang(i)) * r];
    const poly = (vals) => vals.map((r, i) => pt(i, r).map((n) => n.toFixed(1)).join(',')).join(' ');
    const rs = ratios.map((r) => (r / max) * Rr), c = VID_HEX[v.id];
    const svg = `<svg class="chart radar" viewBox="0 0 360 280" role="img" aria-label="Диаграмма эмоций: ${keys.map((k, i) => `${EMO[k].label} ${vsNorm(ratios[i])} к норме`).join(', ')}">
      ${[0.25, 0.5, 0.75, 1].map((f) => `<polygon points="${poly(keys.map(() => Rr * f))}" class="web"/>`).join('')}
      ${keys.map((_, i) => `<line class="web" x1="${CX}" y1="${CY}" x2="${pt(i, Rr)[0]}" y2="${pt(i, Rr)[1]}"/>`).join('')}
      <polygon points="${poly(rs)}" fill="${c}" fill-opacity=".2" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>
      <polygon points="${poly(keys.map(() => Rr / max))}" class="base"/>
      ${rs.map((r, i) => `<circle cx="${pt(i, r)[0]}" cy="${pt(i, r)[1]}" r="4" fill="${c}" stroke="var(--surface)" stroke-width="2"/>`).join('')}
      ${keys.map((k, i) => { const [x, y] = pt(i, Rr); return `<text x="${x}" y="${i ? y + 20 : y - 10}" text-anchor="middle">${EMO[k].label}</text>`; }).join('')}
    </svg>`;
    const foot = tiles(keys.map((k, i) => {
      const r = ratios[i], sig = r > 1.3 ? 'up' : r < 0.75 ? 'down' : null, good = (k === 'anger') === (sig === 'down');
      return { c: EMO[k].hex, label: EMO[k].label, value: `${vsNorm(r)}<em class="chip-d ${sig ? (good ? 'good' : 'bad') : ''}">${sig ? (sig === 'up' ? 'выше нормы' : 'ниже нормы') : 'в норме'}</em>` };
    }));
    return blk('s6', 'radar', 'radar', 'c-rose', 'Диаграмма эмоций', '',
      'Пунктир — норма базы для видео этого типа. Точка за пунктиром — эмоция сильнее обычного, внутри — слабее. Число показывает, насколько эмоция сильнее или слабее нормы. Цветом отмечены статистически значимые отличия.',
      svg + foot);
  }

  /* ---------- dynamics ---------- */
  // on a phone the chart is drawn narrower, so it keeps its height and its labels stay readable
  const W = matchMedia('(max-width: 760px)').matches ? 560 : 1200, H = 214, PL = 8, PR = 8, PT = 10, PB = 26, CW = W - PL - PR, CH = H - PT - PB;
  const xi = (i) => PL + (i / (R.duration - 1)) * CW;
  // a zone border sits between two seconds
  const bx = (t) => (t <= 0 ? PL : t >= R.duration ? W - PR : (xi(t - 1) + xi(t)) / 2);
  const pctX = (t) => (bx(t) / W) * 100;
  const clockS = (t) => `0:${String(Math.min(30, t)).padStart(2, '0')}`;
  function lines(series) {
    const all = series.flatMap((s) => s.vals);
    let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo) * 0.12 || 0.01; lo -= pad; hi += pad;
    const y = (v) => PT + CH - ((v - lo) / (hi - lo)) * CH;
    const path = (vals) => {
      const p = vals.map((v, i) => [xi(i), y(v)]);
      return p.map(([x, yy], i) => {
        if (!i) return `M${x.toFixed(1)},${yy.toFixed(1)}`;
        const [x0, y0] = p[i - 1], [xm, ym] = p[i - 2] || p[i - 1], [x2, y2] = p[i + 1] || p[i];
        const c1x = x0 + (x - xm) / 6, c1y = y0 + (yy - ym) / 6, c2x = x - (x2 - x0) / 6, c2y = yy - (y2 - y0) / 6;
        return `C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${x.toFixed(1)},${yy.toFixed(1)}`;
      }).join('');
    };
    return { y, path, lo, hi };
  }
  /* several videos: one version at a time or all of them on one chart. With all of them,
     separate emotions go one at a time, otherwise the lines are unreadable.
     Videos of different length share the axis of the longest one; a shorter line just ends */
  const shown = (vs) => (vs.length > 1 && state.dynSel !== 'all' ? vs.filter((v) => v.id === state.dynSel) : vs);
  const metricOf = () => state.dynMetric;
  const avg = (arr, z) => mean(arr.slice(z.from, z.to));
  function seriesOf(vs) {
    const metric = metricOf(), many = vs.length > 1, out = [];
    if (metric === 'emo') {
      if (many) {
        const k = state.emo1;
        vs.forEach((v) => out.push({ vals: v.d[k], color: VID_HEX[v.id], label: `${v.name}`, key: v.id, v }));
        out.push({ vals: R.norms[k], color: '#737373', norm: true, label: `Норма: ${EMO[k].label.toLowerCase()}` });
      } else state.emos.forEach((k) => {
        out.push({ vals: vs[0].d[k], color: EMO[k].hex, label: EMO[k].label, key: k, v: vs[0] });
        out.push({ vals: R.norms[k], color: EMO[k].hex, norm: true });
      });
    } else {
      vs.forEach((v) => out.push({ vals: v.d[metric], color: many ? VID_HEX[v.id] : AGG[metric].hex, label: many ? v.name : AGG[metric].label, key: v.id, v }));
      out.push({ vals: R.norms[metric], color: '#737373', norm: true, label: 'Норма базы' });
    }
    return out;
  }
  // zones belong to one video; with both versions on, the first one's zones are shown
  const zoneVid = (vs) => vs[0].id;
  function zoneStats(vs, z) {
    const metric = metricOf();
    const rows = metric === 'emo'
      ? (vs.length > 1 ? vs.map((v) => [VID_HEX[v.id], avg(v.d[state.emo1], z) / avg(R.norms[state.emo1], z)]) : [...state.emos].map((k) => [EMO[k].hex, avg(vs[0].d[k], z) / avg(R.norms[k], z)]))
      : vs.map((v) => [vs.length > 1 ? VID_HEX[v.id] : AGG[metric].hex, metric === 'valence' ? null : avg(v.d[metric], z) / avg(R.norms[metric], z), avg(v.d[metric], z)]);
    return rows.map(([c, r, raw]) => `<span class="zs-v"><i style="background:${c}"></i>${r === null ? AGG.valence.fmt(raw) : vsNorm(r)}</span>`).join('');
  }
  /* every video has its own zones: with all versions on the chart, each gets its own strip,
     marked by the version colour, because their scenes and packshots fall on different seconds */
  function stripHTML(v, many) {
    const zs = zonesOf[v.id];
    return `<div class="zstrip" data-vid="${v.id}" role="group" aria-label="Зоны: ${v.name}">
        ${zs.map((z, i) => `<button class="zone-b ${z.pack ? 'pack' : ''}" type="button" data-z="${z.id}" style="left:${pctX(z.from)}%;width:${pctX(z.to) - pctX(z.from)}%" aria-haspopup="menu" title="${many ? v.name + ': ' : ''}${z.name}, ${clockS(z.from)}–${clockS(z.to)}"><b>${many ? `<i class="vdot" style="background:${VID_HEX[v.id]}"></i>` : ''}${z.pack ? SM.icon('grid') : ''}<span class="zn">${z.name}</span></b></button>
          ${i ? `<span class="zh" role="separator" tabindex="0" aria-orientation="vertical" aria-label="${many ? v.name + ', граница' : 'Граница'}: ${zs[i - 1].name} и ${z.name}" aria-valuenow="${z.from}" aria-valuemin="0" aria-valuemax="${R.duration}" data-zh="${i}" style="left:${pctX(z.from)}%"></span>` : ''}`).join('')}
      </div>`;
  }
  const zonesHTML = (vs) => `<div class="zstrips">${vs.map((v) => stripHTML(v, vs.length > 1)).join('')}</div>`;
  function dynamics(all) {
    const vs = shown(all), many = vs.length > 1, metric = metricOf();
    const series = seriesOf(vs);
    const { path } = lines(series);
    const zs = many ? [] : zonesOf[vs[0].id];
    const ticks = W < 800 ? [0, 10, 20, 29] : [0, 5, 10, 15, 20, 25, 29];
    const svg = `<svg class="chart" id="dynSvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Динамика по секундам">
      ${zs.slice(1).map((z) => `<line class="zsep" x1="${bx(z.from)}" x2="${bx(z.from)}" y1="${PT}" y2="${PT + CH}"/>`).join('')}
      ${zs.filter((z) => z.pack).map((z) => `<rect class="zpack" x="${bx(z.from)}" y="${PT}" width="${bx(z.to) - bx(z.from)}" height="${CH}"/>`).join('')}
      ${[0, .5, 1].map((f) => `<line class="gridl" x1="${PL}" x2="${W - PR}" y1="${PT + CH * f}" y2="${PT + CH * f}"/>`).join('')}
      ${series.map((s) => `<path class="${s.norm ? 'norm' : 'ln'}" d="${path(s.vals)}" stroke="${s.color}"/>`).join('')}
      ${ticks.map((t, i) => `<text x="${xi(t)}" y="${H - 6}" text-anchor="${i ? (i === ticks.length - 1 ? 'end' : 'middle') : 'start'}">0:${String(t === 29 ? 30 : t).padStart(2, '0')}</text>`).join('')}
      <line class="cross" id="cross" x1="0" x2="0" y1="${PT}" y2="${PT + CH}"/>
      <rect id="dynHit" x="${PL}" y="${PT}" width="${CW}" height="${CH}" fill="transparent"/>
    </svg>`;
    const opts = [['arousal', 'Сила эмоций'], ['valence', 'Знак эмоций'], ['load', 'Нагрузка'], ['emo', 'Отдельные эмоции']];
    const legend = metric === 'emo' && !many ? '' : `<div class="legend-row">${series.map((s) => `<span><i class="${s.norm ? 'dash' : ''}" style="border-color:${s.color}"></i>${s.label}</span>`).join('')}</div>`;
    const explain = (metric === 'emo' ? 'Каждая линия — доля зрителей с этой эмоцией в данную секунду. Пунктир — норма базы.' : AGG[metric].explain + ' Пунктир — среднее по базе видео.')
      + ' Над графиком — зоны видео: перетащите границу, нажмите на зону, чтобы переименовать её, разделить или отметить пэкшот. Под графиком — средние по зонам относительно нормы.';
    return blk('s12', 'dyn', 'pulse', 'c-accent', 'Динамика по секундам', '', explain, `
      <div class="dyn-tools">
        ${all.length > 1 ? `<div class="seg" id="dynVid" role="group" aria-label="Что на графике"><button type="button" data-v="all" aria-pressed="${state.dynSel === 'all'}">Все</button>${all.map((v) => `<button type="button" data-v="${v.id}" aria-pressed="${state.dynSel === v.id}"><i class="vdot" style="background:${VID_HEX[v.id]}"></i>${v.name}</button>`).join('')}</div>` : ''}
        <div class="seg" id="dynSeg">${opts.map(([k, l]) => `<button type="button" data-m="${k}" aria-pressed="${k === metric}">${l}</button>`).join('')}</div>
        ${metric === 'emo' ? `<div class="emo-toggles" ${many ? 'role="radiogroup" aria-label="Эмоция"' : ''}>${Object.entries(EMO).map(([k, e]) => `<button class="emo-t" style="--c:${e.hex}" data-emo="${k}" ${many ? `role="radio" aria-checked="${state.emo1 === k}"` : ''} aria-pressed="${many ? state.emo1 === k : state.emos.has(k)}"><i></i>${e.label}</button>`).join('')}</div>` : ''}
      </div>
      <div class="dyn-wrap">
        <div class="dyn-chart">${zonesHTML(vs)}${svg}</div>
        ${many ? '' : `<div class="zstats">${zs.map((z) => `<div class="zs" style="left:${pctX(z.from)}%;width:${pctX(z.to) - pctX(z.from)}%"><small>${clockS(z.from)}–${clockS(z.to)}</small>${zoneStats(vs, z)}</div>`).join('')}</div>`}
        <div class="frames">${Array.from({ length: 10 }, (_, i) => `<img alt="" src="${SM.frameURL(i * 3 + 1.5, 96, 54, vs[0].id)}">`).join('')}</div>
      </div>
      ${many ? '<p class="hint zone-note">У каждой версии свои зоны, полосы над графиком. Средние по зонам видны, когда выбрана одна версия</p>' : ''}
      ${legend}`);
  }

  /* zone menu: rename, split, delete, mark as packshot */
  const zMenu = Object.assign(document.createElement('div'), { className: 'pop zmenu', role: 'menu' });
  document.body.append(zMenu);
  let zFor = null;
  const closeZ = () => { zMenu.classList.remove('open'); zFor = null; };
  function openZ(btn, vid) {
    const zs = zonesOf[vid], z = zs.find((x) => x.id === +btn.dataset.z);
    zFor = { vid, z, btn }; zVid = vid;
    zMenu.innerHTML = `<label class="zm-name"><span class="hint">Название</span><input class="input" value="${z.name.replace(/"/g, '&quot;')}" maxlength="32" aria-label="Название зоны"></label>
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
      SM.toast(`${z.name} удалена`, { label: 'Вернуть', run: () => { zonesOf[vid].splice(0, Infinity, ...was); zonesChanged(); } });
    }
    const keep = b.dataset.za === 'del' ? null : z.id;
    closeZ(); zonesChanged(keep);
  });
  document.addEventListener('click', (e) => { if (zFor && !zMenu.contains(e.target) && !e.target.closest('[data-z]')) { const id = zFor.z.id; closeZ(); zonesChanged(id, true); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && zFor) { const id = zFor.z.id; closeZ(); zonesChanged(id); } });
  window.addEventListener('resize', closeZ);
  // the chart, its zone figures and the packshot block follow the zones
  let zVid = null;
  function zonesChanged(focusId, noFocus) {
    rerender('dyn', curVs); rerenderPack();
    const c = $('#b-cmp'); if (c && curVs.length > 1) c.outerHTML = comparison(curVs);
    if (focusId && !noFocus) $(`#b-dyn [data-vid="${zVid}"] [data-z="${focusId}"]`)?.focus({ preventScroll: true });
  }

  function wireStrip(box, strip, many) {
    const vid = strip.dataset.vid, zs = zonesOf[vid];
    strip.addEventListener('click', (e) => { const b = e.target.closest('[data-z]'); if (b) { e.stopPropagation(); zFor?.btn === b ? closeZ() : openZ(b, vid); } });
    const moveBorder = (i, t) => {
      const a = zs[i - 1], b = zs[i];
      t = Math.max(a.from + 1, Math.min(b.to - 1, t));
      if (t === b.from) return false;
      a.to = t; b.from = t;
      [[strip.querySelector(`[data-z="${a.id}"]`), a], [strip.querySelector(`[data-z="${b.id}"]`), b]].forEach(([el, z]) => { el.style.left = pctX(z.from) + '%'; el.style.width = (pctX(z.to) - pctX(z.from)) + '%'; el.title = `${z.name}, ${clockS(z.from)}–${clockS(z.to)}`; });
      const h = strip.querySelector(`[data-zh="${i}"]`); h.style.left = pctX(t) + '%'; h.setAttribute('aria-valuenow', t);
      if (!many) { const line = box.querySelectorAll('.zsep')[i - 1]; line.setAttribute('x1', bx(t)); line.setAttribute('x2', bx(t)); }
      return true;
    };
    strip.querySelectorAll('[data-zh]').forEach((h) => {
      const i = +h.dataset.zh;
      h.addEventListener('keydown', (e) => {
        if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
        e.preventDefault();
        if (moveBorder(i, zs[i].from + (e.key === 'ArrowRight' ? 1 : -1))) { clearTimeout(h._t); h._t = setTimeout(() => { zonesChanged(); $(`#b-dyn [data-vid="${vid}"] [data-zh="${i}"]`)?.focus(); }, 500); }
      });
      h.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault(); h.setPointerCapture(e.pointerId); h.classList.add('drag'); strip.classList.add('dragging');
        const r = strip.getBoundingClientRect();
        const at = (ev) => { const x = ((ev.clientX - r.left) / r.width) * W; return Math.round(((x - PL) / CW) * (R.duration - 1) + 0.5); };
        const move = (ev) => moveBorder(i, at(ev));
        const up = () => { h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); zonesChanged(); };
        h.addEventListener('pointermove', move); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
      });
    });
  }
  function wireDynamics(all) {
    const box = $('#b-dyn'); if (!box) return;
    const vs = shown(all), many = vs.length > 1;
    box.querySelector('#dynVid')?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]'); if (!b) return;
      const id = b.dataset.v; if (id === state.dynSel) return;
      state.dynSel = id; rerender('dyn', all); $(`#dynVid [data-v="${id}"]`).focus();
    });
    box.querySelector('#dynSeg').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (!b) return; state.dynMetric = b.dataset.m; rerender('dyn', all); $(`#dynSeg [data-m="${b.dataset.m}"]`).focus(); });
    box.querySelectorAll('[data-emo]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.emo;
      if (many) state.emo1 = k; else if (state.emos.has(k)) { if (state.emos.size > 1) state.emos.delete(k); } else state.emos.add(k);
      rerender('dyn', all); $(`#b-dyn [data-emo="${k}"]`).focus();
    }));
    // zones: a click opens the menu, a border is dragged or moved with arrows. One strip per video
    box.querySelectorAll('.zstrip').forEach((strip) => wireStrip(box, strip, many));
    const svg = box.querySelector('#dynSvg'), hit = svg.querySelector('#dynHit'), cross = svg.querySelector('#cross'), tip = $('#tip');
    const frames = {};
    const metric = metricOf();
    hit.addEventListener('mousemove', (e) => {
      const r = svg.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * W;
      const i = Math.max(0, Math.min(R.duration - 1, Math.round(((x - PL) / CW) * (R.duration - 1))));
      cross.setAttribute('x1', xi(i)); cross.setAttribute('x2', xi(i));
      const key = vs[0].id + i;
      frames[key] ||= SM.frameURL(i + 0.5, 184, 104, vs[0].id);
      let rows;
      if (metric === 'emo') rows = many ? vs.map((v) => [VID_HEX[v.id], v.name, (v.d[state.emo1][i] * 100).toFixed(1) + '%']) : [...state.emos].map((k) => [EMO[k].hex, EMO[k].label, (vs[0].d[k][i] * 100).toFixed(1) + '%']);
      else rows = vs.map((v) => [many ? VID_HEX[v.id] : AGG[metric].hex, many ? v.name : AGG[metric].label, AGG[metric].fmt(v.d[metric][i])])
        .concat([['#a3a3a3', 'Норма', AGG[metric].fmt(R.norms[metric][i])]]);
      const z = !many && zonesOf[vs[0].id].find((k) => i >= k.from && i < k.to);
      tip.innerHTML = `<img alt="" src="${frames[key]}"><div class="t">${i + 1}-я секунда${z ? ` · ${z.name}` : ''}${many && metric === 'emo' ? ` · ${EMO[state.emo1].label.toLowerCase()}` : ''}</div>` + rows.map(([c, l, v]) => `<div class="row"><span><i style="background:${c}"></i>${l}</span><b>${v}</b></div>`).join('');
      const left = Math.min(window.innerWidth - 216, Math.max(8, e.clientX - 100));
      tip.style.left = left + 'px'; tip.style.top = (e.clientY - tip.offsetHeight - 16) + 'px';
      tip.classList.add('show');
    });
    hit.addEventListener('mouseleave', () => tip.classList.remove('show'));
  }

  /* ---------- heatmaps ---------- */
  function heatmaps(v) {
    return blk('s6', 'heat', 'heat', 'c-orange', 'Тепловые карты', '',
      'Цвет показывает, куда смотрит большинство: красный — ключевые зоны, жёлтый — важные, зелёный — умеренное внимание. Прокрутите видео или выберите ключевой кадр.',
      `<div class="heat-main"><canvas id="heatCanvas" width="1280" height="720"></canvas></div>
       <div class="heat-ctl">
         <button class="btn btn-sm btn-icon" id="heatPlay" aria-label="Воспроизвести">${SM.icon('play')}</button>
         <input type="range" id="heatT" min="0" max="29.9" step="0.1" value="${state.heatT}" aria-label="Время в видео">
         <span class="time" id="heatTime"></span>
       </div>
       <div class="kf">${R.keyframes.map((k, i) => `<button data-kf="${i}" aria-pressed="${i === state.kf}" aria-label="Кадр ${k.id}"><canvas width="320" height="180"></canvas><b>${k.id}</b><small>${k.t} с</small></button>`).join('')}</div>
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
    spotsAt(t).forEach(([x, y, r]) => {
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
    const draw = () => { drawHeat(cv, state.heatT, v.id); time.textContent = `0:${String(Math.floor(state.heatT)).padStart(2, '0')} / 0:30`; range.value = state.heatT; };
    box.querySelectorAll('.kf canvas').forEach((c, i) => drawHeat(c, R.keyframes[i].t, v.id));
    draw();
    range.addEventListener('input', () => { stop(); state.heatT = +range.value; draw(); });
    box.querySelectorAll('[data-kf]').forEach((b) => b.addEventListener('click', () => {
      stop(); state.kf = +b.dataset.kf; state.heatT = R.keyframes[state.kf].t;
      box.querySelectorAll('[data-kf]').forEach((x) => x.setAttribute('aria-pressed', x === b)); draw();
    }));
    let last;
    const stop = () => { cancelAnimationFrame(heatRaf); heatRaf = null; play.innerHTML = SM.icon('play'); play.setAttribute('aria-label', 'Воспроизвести'); };
    const loop = (now) => { state.heatT = (state.heatT + (now - last) / 1000) % 30; last = now; draw(); heatRaf = requestAnimationFrame(loop); };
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
  const packT = (vs) => { const ps = packsOf(vs), z = ps[Math.min(state.packI, ps.length - 1)]; return z ? Math.min(29.5, (z.from + z.to) / 2) : R.packshot.t; };
  function packshot(vs) {
    const P2 = R.packshot, max = 3.2, cmp = vs.length > 1, ps = packsOf(vs);
    if (!ps.length) return blk(cmp ? 's12' : 's6', 'pack', 'grid', 'c-violet', 'Анализ пэкшота', '', '',
      `<div class="pack-empty"><span class="ico c-violet">${SM.icon('grid')}</span><div><b>Отметьте пэкшот на графике динамики</b>
        <p>Нажмите на зону над графиком и выберите «Это пэкшот». Покажем, куда смотрят на последних кадрах и замечают ли логотип и слоганы</p></div>
        <button class="btn btn-sm" type="button" data-topack>К графику</button></div>`);
    state.packI = Math.min(state.packI, ps.length - 1);
    const pv = packVid(vs), dash = '<b class="na">—</b>';
    const num = (x) => x.toFixed(2).replace('.', ',');
    const letter = (v) => v.name.slice(-1);
    const rows = P2.zones.map((z) => `<div class="zone" data-zone="${z.id}"><span>${z.label}</span>
        <span class="zone-bars">${vs.map((v, i) => `<span class="zone-bar"><span class="meter"><span style="background:${ZC[z.id]};width:${(z[v.id] / max) * 100}%;opacity:${i ? .45 : 1}"></span><i style="left:${(P2.threshold / max) * 100}%"></i></span><span>${cmp ? `<small>${letter(v)}</small>` : ''}${hasPack(v) ? `<b>${num(z[v.id])}</b>` : dash}</span></span>`).join('')}</span></div>`).join('');
    const mark = (ok, label) => `<span class="m ${ok ? 'c-green' : 'c-red'}" role="img" aria-label="${label}${ok ? 'да' : 'нет'}">${SM.icon(ok ? 'check' : 'x')}</span>`;
    const crit = P2.criteria.map((c) => `<div class="crit"><span>${c.text}</span>${vs.map((v) => (hasPack(v) ? mark(c[v.id], cmp ? v.name + ': ' : '') : `<span class="m na" title="Пэкшот не отмечен">—</span>`)).join('')}</div>`).join('');
    return blk(cmp ? 's12' : 's6', 'pack', 'grid', 'c-violet', 'Анализ пэкшота', '',
      'Тепловая карта на кадре пэкшота: красный — куда смотрит большинство. Плотность взглядов — сколько внимания получает зона с учётом её площади. Засечка на полосе — порог 2,5: правее него зона работает. Проверку пэкшота пока проводят наши аналитики.',
      `${cmp ? `<p class="hint pack-for">${vs.filter((v) => !hasPack(v)).map((v) => `У ${v.name.replace('Версия', 'версии')} пэкшот не отмечен — отметьте его на полосе зон этой версии над графиком. `).join('')}Кадр: ${pv.name}</p>` : ''}${ps.length > 1 ? `<div class="seg pack-seg" id="packSeg" role="group" aria-label="Пэкшот">${ps.map((z, i) => `<button type="button" data-pk="${i}" aria-pressed="${i === state.packI}">${z.name} · ${clockS(z.from)}–${clockS(z.to)}</button>`).join('')}</div>` : ''}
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
      ['Радость к норме', (v) => ratio(v, 'happy'), 'max', vsNorm],
      ['Раздражение к норме', (v) => ratio(v, 'anger'), 'min', vsNorm],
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
       <table class="cmp-table"><thead><tr><th>Показатель</th>${vs.map((v) => `<th><i style="background:${VID_HEX[v.id]}"></i>${v.name}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>`);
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
})();
