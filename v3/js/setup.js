/* Setup: blocks open one after another, everything stays editable, the price follows */
(() => {
  const $ = (s, r = document) => r.querySelector(s), esc = SM.esc;
  const today = new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  const id = new URLSearchParams(location.search).get('id');
  const S = (id && SM.projects.get(id)) || { id: 'p' + Date.now().toString(36), name: '', videos: [], mode: 'all', type: 'Рекламное видео', gender: ['m', 'f'], ages: [0, 1, 2, 3], geo: 'ru', regions: [], use: 'any', what: '', n: 200, date: today, open: 1 };
  S.regions ||= [];
  if (S.paidAt || S.done) { location.replace(SM.projects.link(S)); return; }
  const REG = ['Москва и область', 'Санкт-Петербург и область', 'Центр', 'Северо-Запад', 'Юг', 'Поволжье', 'Урал', 'Сибирь', 'Дальний Восток'];
  const LET = 'АБВГД', urls = {};

  /* blocks: «show» lives only while there is something to choose */
  const BL = [
    { k: 'video', t: 'Видео', ok: () => S.videos.length > 0, need: 'Добавьте видео' },
    { k: 'show', t: 'Показ', on: () => S.videos.length > 1, ok: () => true },
    { k: 'aud', t: 'Аудитория', ok: () => !audErr(), need: 'Проверьте аудиторию' },
    { k: 'num', t: 'Количество респондентов', ok: () => true },
  ];
  const audErr = () => (!S.gender.length ? 'Выберите пол' : !S.ages.length ? 'Выберите хотя бы один возраст' : S.geo === 'reg' && !S.regions.length ? 'Выберите хотя бы один регион' : S.use !== 'any' && !S.what.trim() ? 'Напишите, потребители чего нужны' : '');
  const seen = () => BL.filter((b) => !b.on || b.on());
  const opened = () => { const last = S.open; return seen().filter((b) => BL.indexOf(b) < last); };
  const ready = () => opened().length === seen().length && seen().every((b) => b.ok());

  /* price: base for a standard audience, more for a narrow one. Rates are conditional */
  const people = () => (S.mode === 'one' && S.videos.length > 1 ? S.n * S.videos.length : S.n);
  function price() {
    const v = Math.max(1, S.videos.length), n = people(), rows = [];
    rows.push([`${SM.fmt(n)} ${SM.plural(n, 'респондент', 'респондента', 'респондентов')}`, n * 120]);
    if (v > 1 && S.mode === 'all') rows.push([`Ещё ${v - 1} видео в показе`, n * 40 * (v - 1)]);
    let k = 0;
    if (S.gender.length === 1) k += 0.1;
    if (S.ages.length === 1) k += 0.25; else if (S.ages.length === 2) k += 0.1;
    if (S.geo === 'mln') k += 0.1; if (S.geo === 'reg') k += 0.15;
    if (S.use !== 'any') k += 0.25;
    if (k) rows.push(['Узкая аудитория', Math.round(n * 120 * k)]);
    rows.push([v > 1 ? `Обработка ${v} видео` : 'Обработка и отчёт', 12000 + 6000 * (v - 1)]);
    return { rows, total: rows.reduce((a, r) => a + r[1], 0) };
  }
  let savedT;
  function save() {
    if (!S.videos.length && !S.name) return;
    SM.projects.save({ ...S, name: S.name || `Исследование видео, ${today}` });
    if (!id && !location.search) history.replaceState(null, '', `?id=${S.id}`);
    clearTimeout(savedT); savedT = setTimeout(() => { $('#saved').textContent = 'Черновик сохранён'; }, 200);
  }

  /* ---------- blocks ---------- */
  const vname = (i) => (S.videos.length > 1 ? `Версия ${LET[i]}` : 'Видео');
  const secs = (d) => `${Math.floor(d / 60)}:${String(Math.round(d % 60)).padStart(2, '0')}`;
  const pick = (type, name, val, label, on, attr = '') => `<label><input type="${type}" name="${name}" value="${val}" ${on ? 'checked' : ''} ${attr}>${label}</label>`;
  const HTML = {
    video: () => `<div class="fld"><label class="lab" for="nm">Название теста</label><input class="input" id="nm" maxlength="80" value="${esc(S.name)}" placeholder="Исследование видео, ${today}"></div>
      <span class="lab" id="tyL">Что проверяем</span><div class="seg" role="group" aria-labelledby="tyL">${['Рекламное видео', 'Аниматик', 'Другое'].map((t) => `<button type="button" data-type="${t}" aria-pressed="${S.type === t}">${t}</button>`).join('')}</div>
      ${S.videos.length ? `<ul class="vids">${S.videos.map((v, i) => `<li><img alt="" src="${SM.thumb(S, i)}"><span><b>${vname(i)}</b><small>${esc(v.name)} · ${secs(v.dur)}</small></span><button class="icon-btn" type="button" data-rm="${i}" aria-label="Убрать ${esc(v.name)}">${SM.icon('trash')}</button></li>`).join('')}</ul>
        ${S.videos.length < 5 ? `<button class="drop more" type="button" data-add>${SM.icon('plus')}Добавить видео для сравнения</button>` : ''}`
        : `<button class="drop" type="button" data-add>${SM.icon('plus')}<span>Перетащите видео или нажмите для загрузки</span><small>MP4 или MOV до 3 минут, до 5 видео</small></button><div class="sample"><button class="link" type="button" data-sample>Попробовать на примере</button></div>`}`,
    show: () => `<div class="opts">${[['all', 'Все видео каждому', 'Порядок случайный. Подходит, чтобы сравнить версии'], ['one', 'Одно видео на человека', `По ${S.n} человек на каждое видео, без влияния соседних`]].map(([k, t, d]) => `<label class="opt"><input type="radio" name="mode" value="${k}" ${S.mode === k ? 'checked' : ''}><b>${t}</b><small>${d}</small></label>`).join('')}</div>`,
    aud: () => `<div class="aud">
      <fieldset><legend>Пол</legend><div class="ch">${pick('checkbox', 'gender', 'm', 'Мужчины', S.gender.includes('m'))}${pick('checkbox', 'gender', 'f', 'Женщины', S.gender.includes('f'))}</div></fieldset>
      <fieldset><legend>Возраст</legend><div class="ch">${SM.AGES.map((a, i) => pick('checkbox', 'ages', i, a, S.ages.includes(i))).join('')}</div></fieldset>
      <fieldset><legend>География</legend><div class="ch">${[['ru', 'Вся Россия'], ['mln', 'Города от 1 млн'], ['reg', 'Выбрать регионы']].map(([k, t]) => pick('radio', 'geo', k, t, S.geo === k)).join('')}</div>
        ${S.geo === 'reg' ? `<div class="sub regs">${REG.map((r) => pick('checkbox', 'regions', r, r, S.regions.includes(r))).join('')}</div>` : ''}</fieldset>
      <fieldset><legend>Опыт</legend><div class="ch">${[['any', 'Не важно'], ['yes', 'Потребители'], ['no', 'Не потребители']].map(([k, t]) => pick('radio', 'use', k, t, S.use === k)).join('')}</div>
        ${S.use !== 'any' ? `<div class="sub"><input class="input" id="what" maxlength="60" aria-label="Чего именно" placeholder="Чего именно, например: кофе с доставкой" value="${esc(S.what)}"></div>` : ''}</fieldset>
    </div><p class="err" id="audErr" role="alert" hidden></p>`,
    num: () => `<div class="cnt" role="radiogroup" aria-label="Количество респондентов">${[[100, 'минимум'], [200, 'оптимально'], [300, 'точнее'], [500, 'для сегментов']].map(([n, t]) => `<label><input type="radio" name="n" value="${n}" ${S.n === n ? 'checked' : ''}><b>${n}</b><small>${t}</small></label>`).join('')}</div>
      <p class="note">${S.mode === 'one' && S.videos.length > 1 ? `Столько человек посмотрит каждое видео, всего ${SM.fmt(people())}` : 'Чем больше людей, тем надёжнее сравнение мужчин, женщин и возрастов'}</p>`,
  };
  function block(b, i, isLast) {
    return `<header><b>${i + 1}</b><h2 tabindex="-1">${b.t}</h2></header>${HTML[b.k]()}${isLast ? `<div class="next">${i + 1 < seen().length ? `<button class="btn btn-primary" type="button" data-next ${b.ok() || b.k === 'aud' ? '' : 'disabled'}>Дальше</button>` : `<button class="btn btn-primary" type="button" data-pay>Проверить и оплатить <span class="price" data-total></span></button>`}</div>` : ''}`;
  }
  let shown = new Set();
  function render(focusSel) {
    const op = opened(), cv = $('#canvas');
    cv.innerHTML = op.map((b, i) => `<section class="block ${shown.size && !shown.has(b.k) ? 'enter' : ''}" id="b-${b.k}">${block(b, i, i === op.length - 1)}</section>`).join('');
    shown = new Set(op.map((b) => b.k));
    side(); if (focusSel) $(focusSel)?.focus({ preventScroll: true });
  }
  function side() {
    const op = opened(), cur = op.at(-1);
    $('#steps').innerHTML = seen().map((b, i) => { const o = op.includes(b), ok = o && b.ok() && (b !== cur || ready()); return `<li class="${ok ? 'ok' : ''}">${o ? `<a href="#b-${b.k}" ${b === cur ? 'aria-current="step"' : ''}>` : '<span class="st">'}<b>${i + 1}</b>${b.t}${SM.icon('okc')}${o ? '</a>' : '</span>'}</li>`; }).join('');
    const p = price();
    $('#cost').innerHTML = p.rows.map(([l, x]) => `<div><dt>${l}</dt><dd>${SM.rub(x)}</dd></div>`).join('') + `<div class="sum"><dt>Итого</dt><dd>${SM.rub(p.total)}</dd></div>`;
    document.querySelectorAll('[data-total]').forEach((e) => { e.textContent = SM.rub(p.total); });
    document.querySelectorAll('.cost [data-pay], .paybar [data-pay]').forEach((b) => { b.disabled = !ready(); });
    const n = $('#canvas [data-next]'); if (n) n.disabled = !(cur.ok() || cur.k === 'aud');
    view();
  }

  /* ---------- preview: the path of the respondent ---------- */
  let vs = 1, raf, t0 = performance.now();
  function view() {
    const many = S.videos.length > 1 && S.mode === 'all';
    const st = ['Разрешает камеру', many ? `Смотрит ${S.videos.length} видео` : 'Смотрит видео', 'Завершает'];
    $('#view').innerHTML = `<div class="scr">${vs === 0 ? `<div class="cam">${SM.icon('camera')}<span>Разрешите доступ к камере, чтобы начать</span><em>Разрешить</em></div>` : vs === 2 ? `<div class="fin">${SM.icon('okc')}<span>Спасибо! Вы посмотрели всё</span></div>` : '<canvas width="640" height="400"></canvas>'}</div>
      <ol class="vw">${st.map((t, i) => `<li><button type="button" data-v="${i}" aria-pressed="${i === vs}"><b>${i + 1}</b>${t}</button></li>`).join('')}</ol>`;
    cancelAnimationFrame(raf); const c = $('#view canvas'); if (!c) return;
    const g = c.getContext('2d'), v = S.videos[0], im = v?.thumb && Object.assign(new Image(), { src: v.thumb });
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const draw = (now) => {
      g.fillStyle = '#1f1a33'; g.fillRect(0, 0, 640, 400);
      if (im) { if (im.complete && im.naturalWidth) { const k = Math.min(640 / im.naturalWidth, 400 / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; g.drawImage(im, (640 - w) / 2, (400 - h) / 2, w, h); return; } }
      else if (v) { g.save(); g.translate(0, 20); SM.drawFrame(g, 640, 360, still ? 14 : ((now - t0) / 1000) % v.dur, SM.lookOf(S, 0)); g.restore(); if (still) return; }
      else { g.fillStyle = '#fff'; g.globalAlpha = .9; g.beginPath(); g.arc(320, 200, 38, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = '#503894'; g.beginPath(); g.moveTo(309, 182); g.lineTo(309, 218); g.lineTo(338, 200); g.fill(); return; }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
  }
  $('#view').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { vs = +b.dataset.v; t0 = performance.now(); view(); $(`[data-v="${vs}"]`).focus(); } });

  /* ---------- files: length and first frame come from the real file ---------- */
  function readFile(f) {
    return new Promise((res) => {
      const v = document.createElement('video'), u = URL.createObjectURL(f); let done = false;
      const fin = (o) => { if (done) return; done = true; URL.revokeObjectURL(u); res(o && { name: f.name, ...o }); };
      v.muted = true; v.preload = 'auto'; v.playsInline = true;
      v.onloadeddata = () => { v.currentTime = Math.min(1, v.duration / 3 || 0); };
      v.onseeked = () => { const c = document.createElement('canvas'), k = 320 / (v.videoWidth || 320); c.width = 320; c.height = Math.round((v.videoHeight || 180) * k); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); fin({ dur: Math.max(1, Math.round(v.duration) || 30), thumb: c.toDataURL('image/jpeg', .7) }); };
      v.onerror = () => fin(null); setTimeout(() => fin(null), 8000); v.src = u;
    });
  }
  async function addFiles(list) {
    const files = [...list].slice(0, 5 - S.videos.length), out = await Promise.all(files.map(readFile));
    const good = out.filter((v) => v && v.dur <= 180);
    if (list.length > files.length) SM.toast('Можно добавить до 5 видео', { icon: 'alert', label: 'Понятно', run() {} });
    if (out.some((v) => !v)) SM.toast('Не получилось открыть файл. Попробуйте MP4', { icon: 'alert', label: 'Понятно', run() {} });
    if (out.some((v) => v && v.dur > 180)) SM.toast('Видео длиннее 3 минут не подойдёт', { icon: 'alert', label: 'Понятно', run() {} });
    if (good.length) { S.videos.push(...good); save(); render('#canvas [data-next]'); }
  }
  $('#file').addEventListener('change', (e) => { addFiles(e.target.files); e.target.value = ''; });
  const cvs = $('#canvas');
  ['dragover', 'dragleave', 'drop'].forEach((ev) => document.addEventListener(ev, (e) => { e.preventDefault(); $('.drop')?.classList.toggle('over', ev === 'dragover'); if (ev === 'drop' && e.dataTransfer.files.length) addFiles(e.dataTransfer.files); }));

  /* ---------- events ---------- */
  const smooth = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
  cvs.addEventListener('click', (e) => {
    const q = (s) => e.target.closest(s); let b;
    if (q('[data-add]')) { if (S.videos.some((v) => v.sample) && S.videos.length < 3) sample(); else $('#file').click(); }
    else if (q('[data-sample]')) sample();
    else if ((b = q('[data-rm]'))) { const was = [...S.videos], i = +b.dataset.rm, nm = S.videos[i].name; S.videos.splice(i, 1); save(); render('#canvas [data-add]'); SM.toast(`${esc(nm)}: видео убрано`, { label: 'Вернуть', run: () => { S.videos = was; save(); render(); } }); }
    else if ((b = q('[data-type]'))) { S.type = b.dataset.type; cvs.querySelectorAll('[data-type]').forEach((x) => x.setAttribute('aria-pressed', x === b)); save(); }
    else if (q('[data-next]')) {
      if (opened().at(-1).k === 'aud' && audErr()) return showErr();
      const k = seen()[opened().length]; S.open = BL.indexOf(k) + 1; save(); render();
      const el = $(`#b-${k.k}`); el.scrollIntoView({ behavior: smooth(), block: 'start' }); el.querySelector('h2').focus({ preventScroll: true });
    }
  });
  const SAMPLE = [['coffee_30s_A.mp4', 30], ['coffee_30s_B.mp4', 30], ['coffee_15s.mp4', 15]];
  function sample() { const [name, dur] = SAMPLE[S.videos.length]; S.videos.push({ name, dur, sample: 1 }); save(); render('#canvas [data-next]'); }
  const showErr = () => { const x = $('#audErr'), t = audErr(); if (x) { x.textContent = t; x.hidden = !t; } if (t && S.use !== 'any' && !S.what.trim()) $('#what')?.focus(); };
  cvs.addEventListener('change', (e) => {
    const i = e.target, k = i.name; if (!k) return;
    if (['gender', 'regions'].includes(k)) S[k] = i.checked ? [...S[k], i.value] : S[k].filter((x) => x !== i.value);
    else if (k === 'ages') S.ages = i.checked ? [...S.ages, +i.value].sort() : S.ages.filter((x) => x !== +i.value);
    else if (k === 'n') S.n = +i.value; else S[k] = i.value;
    if (k === 'gender' && S.gender.length === 2) S.gender = ['m', 'f'];
    save();
    if (['geo', 'use', 'mode', 'n'].includes(k)) { render(`#canvas [name="${k}"][value="${i.value}"]`); if (k === 'use' && S.use !== 'any') $('#what').focus({ preventScroll: true }); }
    else { side(); if (!$('#audErr')?.hidden || audErr() && ['gender', 'ages'].includes(k)) showErr(); }
  });
  cvs.addEventListener('input', (e) => { if (e.target.id === 'nm') { S.name = e.target.value; save(); } if (e.target.id === 'what') { S.what = e.target.value; save(); side(); if (!$('#audErr').hidden) { $('#audErr').hidden = !audErr(); } } });
  $('#steps').addEventListener('click', (e) => { const a = e.target.closest('a'); if (a) { e.preventDefault(); $(a.getAttribute('href')).scrollIntoView({ behavior: smooth(), block: 'start' }); } });

  /* ---------- check and pay ---------- */
  const dlg = $('#pay');
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-pay]')) {
      if (!ready()) { if (audErr()) { showErr(); $('#b-aud')?.scrollIntoView({ behavior: smooth() }); } else SM.toast('Добавьте видео', { icon: 'alert', label: 'Понятно', run() {} }); return; }
      const a = SM.audience(S), p = price();
      dlg.innerHTML = `<div class="pay-h"><h2 id="payT">Проверьте настройки теста</h2><button class="icon-btn" type="button" data-x aria-label="Закрыть">${SM.icon('x')}</button></div>
        <div class="pay-b"><dl>${[['Пол', a.gender], ['Возраст', a.ages], ['География', a.geo], ['Опыт', a.use], ['Респонденты', S.mode === 'one' && S.videos.length > 1 ? `${SM.fmt(people())}, по ${S.n} на видео` : `${S.n} человек`], ...(S.videos.length > 1 ? [['Показ', S.mode === 'all' ? 'Все видео каждому' : 'Одно видео на человека']] : [])].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
          <div class="pay-v">${S.videos.map((v, i) => `<figure><img alt="" src="${SM.thumb(S, i)}"><figcaption>${vname(i)} · ${esc(v.name)}</figcaption></figure>`).join('')}</div></div>
        <div class="pay-f"><p>После оплаты проверим видео и начнём сбор. Обычно отчёт готов за 2–3 рабочих дня.</p><button class="btn btn-primary" type="button" data-card>${SM.icon('card')}Оплатить картой <span class="price">${SM.rub(p.total)}</span></button></div>`;
      dlg.showModal(); return;
    }
    if (e.target === dlg || e.target.closest('[data-x]') && dlg.contains(e.target)) dlg.close();
    const c = e.target.closest('[data-card]');
    if (c && !c.classList.contains('busy')) {
      c.classList.add('busy'); c.setAttribute('aria-busy', 'true'); c.querySelector('svg').outerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" aria-hidden="true"><path d="M12 4a8 8 0 1 1-8 8"/></svg>';
      setTimeout(() => { SM.projects.save({ ...S, name: S.name || `Исследование видео, ${today}`, each: S.n, n: people(), total: price().total, no: String(Date.now()).slice(-7), paidAt: Date.now() }); location.href = `study.html?id=${S.id}`; }, 900);
    }
  });
  if (S.open > 1 || id) $('#saved').textContent = 'Черновик сохранён';
  render();
})();
