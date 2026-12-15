/* Study setup: one linear page, autosaved. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const BALANCE = 1250;
  const VIDEO_TYPES = ['Рекламное видео', 'Аниматик', 'Видеобаннер (интернет)', 'Видеобаннер (наружная реклама)', 'Наружная реклама в динамике', 'Другое'];
  const FILE_POOL = [
    { file: 'sber_ldsp_30s_A.mp4', name: 'Версия А', dur: 30, v: 'a' },
    { file: 'sber_ldsp_30s_B.mp4', name: 'Версия Б', dur: 30, v: 'b' },
    { file: 'sber_ldsp_15s_cutdown.mp4', name: 'Сокращённая 15 с', dur: 15, v: 'a' },
  ];
  const Q_TYPES = {
    single: { label: 'Один вариант', icon: 'radio', color: 'c-sky', hint: 'Выбор одного ответа' },
    multi: { label: 'Несколько вариантов', icon: 'checks', color: 'c-violet', hint: 'Можно отметить несколько' },
    scale: { label: 'Шкала', icon: 'scale', color: 'c-amber', hint: 'Оценка по шкале или числом' },
    open: { label: 'Открытый вопрос', icon: 'text', color: 'c-teal', hint: 'Ответ своими словами' },
  };
  const TEMPLATES = {
    gender: { type: 'single', text: 'Ваш пол', icon: 'user', options: ['Мужской', 'Женский'] },
    age: { type: 'single', text: 'Сколько вам лет?', icon: 'cake', options: ['До 18', '18–24', '25–34', '35–44', '45–55', 'Старше 55'], screen: [0, 5] },
    city: { type: 'single', text: 'В каком городе вы живёте?', icon: 'pin', options: ['Москва', 'Санкт-Петербург', 'Город-миллионник', 'Другой город'] },
  };
  const SOURCES = [
    { id: 'own', name: 'Своя ссылка', sub: 'Ваша аудитория', tile: ['#dbeafe', '#2b7fff'], mark: 'link', panel: false },
    { id: 'yandex', name: 'Яндекс Задания', sub: 'Вся Россия', tile: ['#fff1cc', '#c78a00'], mark: 'Я', panel: true },
    { id: 'onin', name: 'OnIn', sub: 'Панель', tile: ['#e0f5f4', '#00bba7'], mark: 'On', panel: true },
    { id: 'tiburon', name: 'Tiburon', sub: 'Панель', tile: ['#e4f1fd', '#00a6f4'], mark: 'T', panel: true },
    { id: 'omi', name: 'OMI', sub: 'Панель', tile: ['#fce8f1', '#f6339a'], mark: 'O', panel: true },
    { id: 'ipsos', name: 'Ipsos', sub: 'Панель, мир', tile: ['#e5f6ee', '#7ccf00'], mark: 'Ip', panel: true },
    { id: 'cint', name: 'Cint', sub: 'Панель, мир', tile: ['#fdeee3', '#ff6900'], mark: 'C', panel: true },
    { id: 'anketolog', name: 'Анкетолог', sub: 'Панель', tile: ['#f0eafd', '#c27aff'], mark: 'А', panel: true },
  ];

  let uid = 1;

  /* ---------- open answer: a minimum length keeps out "хз" and single letters ---------- */
  const LEN_STEPS = [0, 10, 20, 30, 50, 80, 100, 150, 200, 300, 500];
  // spaces and runs of one character ("ааааа") do not help to reach the minimum
  const answerLen = (t) => t.trim().replace(/\s+/g, ' ').replace(/(.)\1{2,}/gu, '$1').length;
  const lenHint = (min, text, en) => {
    const left = min - answerLen(text);
    if (left <= 0) return '';
    if (en) return text.trim() ? `${left} more characters` : `At least ${min} characters`;
    return text.trim() ? `Ещё ${left} ${SM.plural(left, 'символ', 'символа', 'символов')}` : `Не короче ${min} ${SM.plural(min, 'символа', 'символов', 'символов')}`;
  };
  const openAnswer = (min, en) => `<div class="pv-open"><textarea class="textarea" rows="3" data-min="${min}" placeholder="${en ? 'Your answer' : 'Ваш ответ'}" aria-label="${en ? 'Your answer' : 'Ваш ответ'}"></textarea>${min ? `<small aria-live="polite">${lenHint(min, '', en)}</small>` : ''}</div>`;
  const openHTML = (x) => `<div class="scale-set">
      <div class="len-field">${stepper(x, 'minLen', 'Минимум символов')}<span class="hint" data-len-note>${lenNote(x)}</span></div>
      <div class="scale-demo"><span class="hint">Так увидит респондент</span><div inert>${openAnswer(x.minLen)}</div></div>
    </div>`;
  const lenNote = (x) => (x.minLen ? '' : 'Без ограничения');

  /* ---------- scale: points to pick from, or a typed number ---------- */
  const newScale = () => ({ mode: 'points', min: 1, count: 10, step: 1, max: 10, from: '', to: '' });
  const SCALE_STEPS = [0.1, 0.5, 1, 2, 5, 10, 20, 25, 50, 100];
  const round = (n) => Math.round(n * 100) / 100;
  const num = (n) => String(round(n)).replace('-', '−').replace('.', ',');
  const points = (s) => Array.from({ length: s.count }, (_, i) => round(s.min + i * s.step));
  const range = (a, b) => (a < 0 || b < 0 ? `от ${num(a)} до ${num(b)}` : `${num(a)}–${num(b)}`);
  const scaleRange = (s) => range(s.min, s.mode === 'points' ? points(s).at(-1) : s.max);
  // returns the corrected value, or the old one when the text is not a number
  function setScale(s, k, raw) {
    const v = round(parseFloat(String(raw).replace('−', '-').replace(',', '.')));
    if (Number.isFinite(v)) {
      const x = Math.max(-1000, Math.min(1000, v));
      if (k === 'count') s.count = Math.max(2, Math.min(11, Math.round(x)));
      else if (k === 'step') { if (x > 0) s.step = x; }
      else s[k] = x;
    }
    if (s.mode === 'number') {
      if (s.max <= s.min) { if (k === 'max') s.min = round(s.max - s.step); else s.max = round(s.min + s.step); }
      if (s.step > s.max - s.min) s.step = round(s.max - s.min);
    }
  }
  function setScaleMode(s, mode) {
    if (mode === s.mode) return;
    if (mode === 'number') s.max = points(s).at(-1);
    else s.count = Math.max(2, Math.min(11, Math.floor(round((s.max - s.min) / s.step)) + 1));
    s.mode = mode;
  }
  // one entry point for both kinds of settings
  const setField = (x, k, raw) => {
    if (k !== 'minLen') return setScale(x.scale, k, raw);
    const v = Math.round(parseFloat(raw));
    if (Number.isFinite(v)) x.minLen = Math.max(0, Math.min(500, v));
  };
  const scaleAnswer = (s, name) => (s.mode === 'points'
    ? `<div class="pv-ends ${s.count > 5 ? 'two-rows' : ''}">${s.from || s.to ? `<small class="from">${esc(s.from)}</small><small class="to">${esc(s.to)}</small>` : ''}<div class="pv-scale" style="--n:${s.count};--half:${s.count > 5 ? Math.ceil(s.count / 2) : s.count}">${points(s).map((p) => `<label><input type="radio" name="${name}">${num(p)}</label>`).join('')}</div></div>`
    : `<div class="pv-number"><input class="input" type="number" inputmode="decimal" min="${s.min}" max="${s.max}" step="${s.step}" placeholder="${range(s.min, s.max)}" aria-label="Число от ${num(s.min)} до ${num(s.max)}">${name === 'pvq' && s.step !== 1 ? `<small>Шаг ${num(s.step)}</small>` : ''}</div>`);
  const stepper = (s, k, label) => `<div class="field"><span class="hint">${label}</span>
    <div class="stepper"><button type="button" data-nudge="${k}" data-d="-1" aria-label="${label}: меньше">${SM.icon('minus')}</button>
    <input data-scale="${k}" value="${num(s[k])}" inputmode="decimal" aria-label="${label}">
    <button type="button" data-nudge="${k}" data-d="1" aria-label="${label}: больше">${SM.icon('plus')}</button></div></div>`;
  const scaleHTML = (s) => `<div class="scale-set">
      <div class="seg" role="group" aria-label="Как отвечать">
        <button type="button" data-smode="points" aria-pressed="${s.mode === 'points'}">Шкала</button>
        <button type="button" data-smode="number" aria-pressed="${s.mode === 'number'}">Ввод числа</button></div>
      <div class="scale-fields">${s.mode === 'points'
        ? stepper(s, 'min', 'Начало') + stepper(s, 'count', 'Делений') + stepper(s, 'step', 'Шаг')
        : stepper(s, 'min', 'От') + stepper(s, 'max', 'До') + stepper(s, 'step', 'Шаг')}</div>
      ${s.mode === 'points' ? `<div class="scale-ends">
        <label class="field"><span class="hint">Подпись в начале</span><input class="input" data-end="from" maxlength="60" value="${esc(s.from)}" placeholder="Например, совсем нет"></label>
        <label class="field"><span class="hint">Подпись в конце</span><input class="input" data-end="to" maxlength="60" value="${esc(s.to)}" placeholder="Например, полностью да"></label></div>` : ''}
      <div class="scale-demo"><span class="hint">Так увидит респондент</span><div inert>${scaleAnswer(s, 'demo')}</div></div>
    </div>`;
  const q = (tpl, key) => ({
    id: uid++, type: tpl.type, text: tpl.text, tpl: key,
    options: (tpl.options || []).map((t, i) => ({ t, rule: tpl.screen?.includes(i) ? 'screen' : 'pass' })),
  });

  const state = {
    name: '', lang: 'RU', videos: [], threshold: 25, shuffle: true,
    screener: [q(TEMPLATES.gender, 'gender'), q(TEMPLATES.age, 'age')],
    /* ordered, movable part of the path. video: { vid, qs } · survey: { name, qs } */
    steps: [{ id: uid++, kind: 'survey', name: 'Опрос', qs: [{ id: uid++, type: 'scale', text: 'Насколько вам понравилось видео?', options: [], scale: { ...newScale(), from: 'Совсем не понравилось', to: 'Очень понравилось' } }] }],
    n: 200, sources: new Set(['own']), redirects: {}, openQ: null,
  };

  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const videoOf = (st) => state.videos.find((v) => v.id === st.vid);
  const listOf = (g) => (g === 'screener' ? state.screener : state.steps.find((x) => x.id == g)?.qs);
  const isShuffled = () => state.shuffle && state.videos.length > 1;

  /* ---------- autosave indicator ---------- */
  let saveTimer;
  const saved = $('#saved');
  const touch = () => {
    saved.textContent = 'Сохраняем…'; saved.classList.add('show');
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saved.textContent = 'Сохранено';
      saveTimer = setTimeout(() => saved.classList.remove('show'), 2000);
    }, 600);
    renderSummary();
  };

  /* ---------- 1. basics ---------- */
  const nameEl = $('#name');
  nameEl.addEventListener('input', () => {
    state.name = nameEl.value.trim();
    nameEl.classList.remove('invalid');
    $('#crumbName').textContent = state.name || 'Новое исследование';
    touch();
  });
  $('#lang').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    state.lang = b.dataset.v;
    $('#lang').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    touch();
  });

  /* ---------- 2. videos ---------- */
  const drop = $('#drop');
  const picker = $('#videoFile');
  const MAX_SEC = 120;
  let pickAtEnd = false;
  const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.round(sec) % 60).padStart(2, '0')}`;
  const thumbOf = (v) => (v.src ? v.poster : SM.frameURL(5, 128, 72, v.v));

  // reads a local file in the browser: length and one frame for the card. Nothing is sent anywhere
  const probe = (file) => new Promise((resolve, reject) => {
    const el = document.createElement('video'), src = URL.createObjectURL(file);
    const fail = (why) => { clearTimeout(timer); URL.revokeObjectURL(src); reject(new Error(why)); };
    const timer = setTimeout(() => fail('Не получилось прочитать видео'), 15000);
    el.muted = true; el.playsInline = true; el.preload = 'auto';
    el.onerror = () => fail('Браузер не открывает этот формат, попробуйте MP4');
    el.onloadeddata = () => {
      if (!el.videoWidth) return fail('В файле нет видео');
      if (el.duration > MAX_SEC + 0.5) return fail('Видео длиннее 2 минут');
      el.onseeked = () => {
        clearTimeout(timer);
        const c = document.createElement('canvas'), k = Math.min(1, 320 / el.videoWidth);
        c.width = Math.round(el.videoWidth * k); c.height = Math.round(el.videoHeight * k);
        c.getContext('2d').drawImage(el, 0, 0, c.width, c.height);
        resolve({ src, poster: c.toDataURL('image/jpeg', 0.85), dur: Math.max(1, Math.round(el.duration)) });
      };
      el.currentTime = Math.min(1, el.duration / 3);
    };
    el.src = src;
  });
  async function addFiles(files, atEnd) {
    for (const file of files) {
      try {
        const info = await probe(file);
        addVideo({ file: file.name, name: file.name.replace(/\.[^.]+$/, ''), ...info }, atEnd);
      } catch (err) { SM.toast(`${esc(file.name)}: ${err.message}`, { label: 'Другой файл', icon: 'alert', run: () => pick(atEnd) }); }
    }
  }
  const pick = (atEnd = false) => { pickAtEnd = atEnd; picker.value = ''; picker.click(); };
  picker.addEventListener('change', () => addFiles([...picker.files], pickAtEnd));

  const addVideo = (src, atEnd = false) => {
    const v = { id: uid++, ...src, type: VIDEO_TYPES[0], progress: 0 };
    state.videos.push(v);
    // from the button under the path: to the end, where the button is.
    // from the upload area: after the last video, so the closing survey stays last
    const at = atEnd ? state.steps.length : state.steps.findLastIndex((x) => x.kind === 'video') + 1;
    state.steps.splice(at, 0, { id: uid++, kind: 'video', vid: v.id, qs: [] });
    renderVideos(); renderPath(); touch();
    const tick = setInterval(() => {
      v.progress = Math.min(1, v.progress + 0.12 + Math.random() * 0.1);
      const bar = document.querySelector(`[data-vid="${v.id}"] .uploading span`);
      if (bar) bar.style.setProperty('--p', v.progress);
      if (v.progress >= 1) { clearInterval(tick); setTimeout(() => { renderVideos(); renderPath(); touch(); }, 220); }
    }, 160);
  };
  drop.addEventListener('click', () => pick());
  $('#sampleVideo').addEventListener('click', () => addVideo(FILE_POOL[state.videos.length % FILE_POOL.length]));
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', (e) => addFiles([...e.dataTransfer.files]));
  // a file dropped past the area must not replace the page
  ['dragover', 'drop'].forEach((ev) => window.addEventListener(ev, (e) => e.preventDefault()));

  function renderVideos() {
    const list = $('#videoList');
    list.innerHTML = state.videos.map((v) => {
      const ready = v.progress >= 1;
      return `<div class="vid on-tile" data-vid="${v.id}">
        <div class="thumb">${ready ? `<img alt="" src="${thumbOf(v)}"><span class="dur">${clock(v.dur)}</span>` : ''}</div>
        <div class="vid-main">
          <div class="vid-name"><input value="${esc(v.name)}" aria-label="Название видео" data-k="name"></div>
          ${ready ? `<small>${esc(v.file)}</small>` : `<div class="uploading" role="progressbar" aria-label="Загружаем ${esc(v.file)}"><span style="--p:${v.progress}"></span></div>`}
        </div>
        ${ready ? `<select class="select" data-k="type" aria-label="Тип видео" title="С нормами этого типа сравним результат">${VIDEO_TYPES.map((t) => `<option ${t === v.type ? 'selected' : ''}>${t}</option>`).join('')}</select>` : ''}
        <button class="btn btn-ghost btn-icon" data-del aria-label="Удалить видео">${SM.icon('trash')}</button>
      </div>`;
    }).join('');
    drop.querySelector('b').textContent = state.videos.length ? 'Добавить ещё видео' : 'Загрузить видео';
  }
  $('#videoList').addEventListener('input', (e) => {
    const row = e.target.closest('[data-vid]'); if (!row) return;
    const v = state.videos.find((x) => x.id == row.dataset.vid);
    v[e.target.dataset.k] = e.target.value;
    renderPath(); touch();
  });
  $('#videoList').addEventListener('click', (e) => {
    if (!e.target.closest('[data-del]')) return;
    const id = +e.target.closest('[data-vid]').dataset.vid;
    removeStep(state.steps.find((x) => x.vid === id));
  });
  $('#threshold').addEventListener('input', (e) => { state.threshold = +e.target.value; touch(); });
  $('#shuffle').addEventListener('change', (e) => { state.shuffle = e.target.checked; renderPath(); touch(); });

  function removeStep(st) {
    const before = { steps: [...state.steps], videos: [...state.videos] };
    state.steps = state.steps.filter((x) => x !== st);
    if (st.kind === 'video') state.videos = state.videos.filter((v) => v.id !== st.vid);
    renderVideos(); renderPath(); touch();
    SM.toast(st.kind === 'video' ? 'Видео удалено' : 'Опрос удалён', { label: 'Вернуть', run: () => { Object.assign(state, before); renderVideos(); renderPath(); touch(); } });
  }

  /* ---------- 3. respondent path ---------- */
  const seenQ = new Set(); let pathReady = false; setTimeout(() => { pathReady = true; }, 0);
  const grip = (label) => `<button class="grip" type="button" aria-label="${label}: стрелки вверх и вниз">${SM.icon('grip')}</button>`;
  const typeTag = (x) => (x.type === 'scale' ? `${x.scale.mode === 'points' ? 'Шкала' : 'Число'} ${scaleRange(x.scale)}` 
    : x.type === 'open' && x.minLen ? `Открытый, от ${x.minLen} ${SM.plural(x.minLen, 'символа', 'символов', 'символов')}` : Q_TYPES[x.type].label);
  function qHTML(item, group) {
    const T = Q_TYPES[item.type];
    const icon = item.tpl ? TEMPLATES[item.tpl].icon : T.icon;
    const screens = item.options.filter((o) => o.rule === 'screen').length;
    const tags = [
      `<span class="badge badge-muted" data-type-tag>${typeTag(item)}</span>`,
      screens ? `<span class="badge c-red">Отсев: ${screens}</span>` : '',
    ].join('');
    const hasOpts = item.type === 'single' || item.type === 'multi';
    const fresh = !seenQ.has(item.id); seenQ.add(item.id);
    return `<li class="q ${fresh && pathReady ? 'enter' : ''} ${state.openQ === item.id ? 'open' : ''}" data-q="${item.id}" data-g="${group}">
      <div class="q-row" tabindex="0" role="button" aria-expanded="${state.openQ === item.id}">
        ${grip('Переместить вопрос')}
        <span class="ico ico-sm">${SM.icon(icon)}</span>
        <span class="q-title">${esc(item.text) || 'Новый вопрос'}</span>
        <span class="q-tags">${tags}</span>
      </div>
      <div class="q-edit on-tile">
        <input class="input" data-k="text" value="${esc(item.text)}" placeholder="Текст вопроса" aria-label="Текст вопроса">
        ${hasOpts ? `<div class="opts">${item.options.map((o, i) => `
          <div class="opt">
            <span class="mark ${item.type === 'multi' ? 'sq' : ''}"></span>
            <input class="input" data-opt="${i}" value="${esc(o.t)}" aria-label="Вариант ${i + 1}">
            ${group === 'screener' ? `<select class="select opt-rule ${o.rule === 'screen' ? 'screen' : ''}" data-rule="${i}" aria-label="Что делать при этом ответе">
              <option value="pass" ${o.rule === 'pass' ? 'selected' : ''}>Продолжить</option>
              <option value="screen" ${o.rule === 'screen' ? 'selected' : ''}>Отсеять</option></select>` : ''}
            <button class="btn btn-ghost btn-icon btn-sm" data-delopt="${i}" aria-label="Удалить вариант">${SM.icon('x')}</button>
          </div>`).join('')}</div>` : item.type === 'scale' ? scaleHTML(item.scale) : item.type === 'open' ? openHTML(item) : ''}
        <div class="q-foot">
          ${hasOpts ? `<button class="chip-btn" data-addopt>${SM.icon('plus')}Вариант</button>
          <button class="chip-btn" data-paste>${SM.icon('list')}Вставить списком</button>` : ''}
          <span class="spacer"></span>
          <button class="btn btn-ghost btn-sm" data-delq>${SM.icon('trash')}Удалить</button>
          <button class="btn btn-sm" data-doneq>Готово</button>
        </div>
      </div>
    </li>`;
  }

  const qList = (items, g) => (items.length ? `<ol class="q-list">${items.map((x) => qHTML(x, g)).join('')}</ol>` : '');

  /* one movable step: its card holds everything that travels with it */
  function stepHTML(st) {
    const v = st.kind === 'video' && videoOf(st), ready = v && v.progress >= 1;
    const head = v
      ? `<span class="thumb">${ready ? `<img alt="" src="${thumbOf(v)}">` : ''}</span>
         <span class="sc-text"><b>${esc(v.name) || 'Без названия'}</b><small>${ready ? `Видео · ${clock(v.dur)}` : 'Загружается…'}</small></span>`
      : `<span class="sc-text vid-name"><input value="${esc(st.name)}" data-sname aria-label="Название опроса"></span>`;
    return `<li class="stage step-mv" data-sid="${st.id}">
      <span class="ico">${SM.icon(v ? 'film' : 'text')}</span>
      <div class="step-card on-tile">
        <div class="sc-head">${grip('Переместить шаг')}${head}
          <button class="btn btn-ghost btn-icon btn-sm" data-delstep aria-label="${v ? 'Удалить видео' : 'Удалить опрос'}">${SM.icon('trash')}</button></div>
        <div class="sc-body">${qList(st.qs, st.id)}
          <button class="chip-btn" data-lib="${st.id}">${SM.icon('plus')}${v ? 'Вопрос к видео' : 'Вопрос'}</button></div>
      </div>
    </li>`;
  }

  /* ---------- what is still empty ---------- */
  const isChoice = (x) => x.type === 'single' || x.type === 'multi';
  function questionIssue(x) {
    const noText = !x.text.trim();
    const filled = x.options.filter((o) => o.t.trim()).length;
    const badOpts = isChoice(x) && (filled < 2 || filled < x.options.length);
    if (!noText && !badOpts) return null;
    return {
      chip: noText && badOpts ? 'Не заполнен' : noText ? 'Нужен текст' : filled < 2 ? 'Нужны варианты' : 'Пустой вариант',
    };
  }
  // in page order, so "go to the first one" goes from top to bottom
  const pathIssues = () => [
    ...(state.screener.length ? [] : [{ step: 'screener' }]),
    ...state.screener.filter(questionIssue).map((q) => ({ q })),
    ...state.steps.flatMap((st) => (st.kind === 'survey' && !st.qs.length ? [{ step: st.id }] : st.qs.filter(questionIssue).map((q) => ({ q })))),
  ];
  const chipHTML = (text) => `<span class="badge badge-todo" data-todo><i></i>${text}</span>`;
  // decorates the path in place: typing must not lose focus
  function markIssues() {
    document.querySelectorAll('#path .q').forEach((li) => {
      const item = listOf(li.dataset.g)?.find((x) => x.id == li.dataset.q); if (!item) return;
      // a question being written for the first time is left in peace
      const open = state.openQ === item.id, is = open && !item.seen ? null : questionIssue(item);
      const tags = li.querySelector('.q-tags'), old = tags.querySelector('[data-todo]');
      if (!is) old?.remove();
      else if (old?.textContent !== is.chip) { old?.remove(); tags.insertAdjacentHTML('afterbegin', chipHTML(is.chip)); }
    });
    const emptyHead = (head, on) => {
      const old = head.querySelector(':scope > [data-todo]');
      if (!on) old?.remove();
      else if (!old) (head.querySelector('[data-delstep]') || head.lastElementChild).insertAdjacentHTML(head.matches('.sc-head') ? 'beforebegin' : 'afterend', chipHTML('Нет вопросов'));
    };
    emptyHead($('#path .stage-head'), !state.screener.length);
    state.steps.forEach((st) => { const h = $(`[data-sid="${st.id}"] .sc-head`); if (h) emptyHead(h, st.kind === 'survey' && !st.qs.length); });
    const n = pathIssues().length, b = $('#pathTodo');
    b.hidden = !n; b.lastElementChild.textContent = `Осталось заполнить: ${n}`;
  }
  function goToIssue() {
    const first = pathIssues()[0]; if (!first) return false;
    if (first.q) { first.q.seen = true; state.openQ = first.q.id; renderPath(); }
    const box = first.q ? $(`[data-q="${first.q.id}"]`) : $(`[data-lib="${first.step}"]`);
    box.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    (first.q ? [...box.querySelectorAll('[data-k="text"], [data-opt]')].find((i) => !i.value.trim()) || box.querySelector('[data-addopt]') : box)?.focus({ preventScroll: true });
    return true;
  }
  $('#pathTodo').addEventListener('click', goToIssue);

  let lastOpen = null;
  function renderPath() {
    if (lastOpen && lastOpen !== state.openQ) {
      const left = [...state.screener, ...state.steps.flatMap((x) => x.qs)].find((x) => x.id === lastOpen);
      if (left) left.seen = true;
    }
    lastOpen = state.openQ;
    const usedTpl = new Set(state.screener.map((x) => x.tpl).filter(Boolean));
    $('#path').innerHTML = `
      <li class="stage">
        <span class="ico">${SM.icon('filter')}</span>
        <div class="stage-head"><h3>Скринер</h3></div>
        ${qList(state.screener, 'screener')}
        <div class="add-row">
          ${Object.entries(TEMPLATES).map(([k, t]) => `<button class="chip-btn ${usedTpl.has(k) ? 'dim' : ''}" data-tpl="${k}">${SM.icon(t.icon)}${t.text.replace('Ваш ', '').replace('Сколько вам лет?', 'Возраст').replace('В каком городе вы живёте?', 'Город').replace(/^./, (c) => c.toUpperCase())}</button>`).join('')}
          <button class="chip-btn" data-lib="screener">${SM.icon('plus')}Свой вопрос</button>
        </div>
      </li>
      <li class="stage">
        <span class="ico">${SM.icon('camera')}</span>
        <div class="stage-head"><h3>Камера и калибровка</h3><span class="hint">около 40 с</span></div>
        <div class="system-steps"><span class="badge badge-muted">Согласие на запись</span><span class="badge badge-muted">Проверка лица в кадре</span><span class="badge badge-muted">Калибровка взгляда</span></div>
      </li>
      ${state.videos.length ? '' : `<li class="stage step-mv">
        <span class="ico">${SM.icon('film')}</span>
        <button class="step-empty" type="button" data-addvideo><b>Загрузите видео</b><small>Оно станет отдельным шагом, к нему можно добавить вопросы</small></button>
      </li>`}
      ${state.steps.map(stepHTML).join('')}
      <li class="stage">
        <span class="ico">${SM.icon('plus')}</span>
        <div class="add-step"><button class="chip-btn" data-addvideo="end">${SM.icon('film')}Видео</button><button class="chip-btn" data-addsurvey>${SM.icon('text')}Опрос</button></div>
      </li>`;
    $('#shuffleRow').hidden = state.videos.length < 2;
    $('#shuffle').checked = state.shuffle;
    markIssues();
  }

  const lib = $('#lib');
  let libTarget = 'screener';
  lib.innerHTML = `<h4>Тип вопроса</h4>` + Object.entries(Q_TYPES).map(([k, t]) =>
    `<button class="menu-item" role="menuitem" data-type="${k}"><span class="ico ico-sm">${SM.icon(t.icon)}</span><span>${t.label}<small>${t.hint}</small></span></button>`).join('');
  document.body.append(lib);
  lib.style.position = 'absolute';

  // a closed menu keeps its place: after a resize it would widen the page
  window.addEventListener('resize', () => { lib.classList.remove('open'); lib.style.left = '0px'; });

  const findQ = (el) => {
    const li = el.closest('[data-q]'); if (!li) return {};
    const arr = listOf(li.dataset.g);
    return { arr, item: arr.find((x) => x.id == li.dataset.q), li };
  };

  $('#path').addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('[data-tpl]')) {
      const k = t.closest('[data-tpl]').dataset.tpl;
      state.screener.push(q(TEMPLATES[k], k)); renderPath(); touch(); return;
    }
    if (t.closest('[data-lib]')) {
      const btn = t.closest('[data-lib]'); libTarget = btn.dataset.lib;
      const r = btn.getBoundingClientRect();
      lib.style.top = `${r.bottom + window.scrollY + 6}px`; lib.style.left = `${Math.max(8, Math.min(r.left, document.documentElement.clientWidth - lib.offsetWidth - 8))}px`;
      lib.style.setProperty('--origin', 'top left');
      e.stopPropagation(); lib.classList.toggle('open'); return;
    }
    const av = t.closest('[data-addvideo]'); if (av) { pick(av.dataset.addvideo === 'end'); return; }
    if (t.closest('[data-addsurvey]')) {
      const st = { id: uid++, kind: 'survey', name: 'Опрос', qs: [] };
      state.steps.push(st); renderPath(); touch();
      $(`[data-sid="${st.id}"] [data-lib]`).focus(); return;
    }
    if (t.closest('[data-delstep]')) { removeStep(state.steps.find((x) => x.id == t.closest('[data-sid]').dataset.sid)); return; }
    const { arr, item } = findQ(t);
    if (!item) return;
    if (t.closest('.q-row')) { state.openQ = state.openQ === item.id ? null : item.id; renderPath(); focusOpen(); return; }
    const sm = t.closest('[data-smode]'), nd = t.closest('[data-nudge]');
    if (sm) { setScaleMode(item.scale, sm.dataset.smode); refreshScale(item, true); return; }
    if (nd) {
      const s = item.scale || item, k = nd.dataset.nudge, d = +nd.dataset.d;
      // the step walks over handy values; the bounds move by one step
      const list = k === 'step' ? SCALE_STEPS : k === 'minLen' ? LEN_STEPS : null;
      const next = list ? (d > 0 ? list.find((x) => x > s[k]) : list.findLast((x) => x < s[k])) ?? s[k]
        : s[k] + d * (k === 'max' ? s.step : 1);
      setField(item, k, next); refreshScale(item); return;
    }
    if (t.closest('[data-doneq]')) { state.openQ = null; renderPath(); return; }
    if (t.closest('[data-delq]')) { arr.splice(arr.indexOf(item), 1); renderPath(); touch(); return; }
    if (t.closest('[data-addopt]')) { item.options.push({ t: '', rule: 'pass' }); renderPath(); focusLastOpt(); touch(); return; }
    if (t.closest('[data-delopt]')) { item.options.splice(+t.closest('[data-delopt]').dataset.delopt, 1); renderPath(); touch(); return; }
    if (t.closest('[data-paste]')) {
      const txt = prompt('Вставьте варианты, каждый с новой строки:', 'Ежедневно\nНесколько раз в неделю\nРеже\nНе пользуюсь');
      if (txt) { item.options.push(...txt.split('\n').map((s) => s.trim()).filter(Boolean).map((s) => ({ t: s, rule: 'pass' }))); renderPath(); touch(); }
    }
  });
  $('#path').addEventListener('keydown', (e) => {
    const k = e.target.dataset.scale;
    if (k && ['Enter', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      const { item, li } = findQ(e.target);
      setField(item, k, e.target.value);
      refreshScale(item);
      if (e.key === 'Enter') e.target.select();
      else { li.querySelector(`[data-nudge="${k}"][data-d="${e.key === 'ArrowUp' ? 1 : -1}"]`).click(); li.querySelector(`[data-scale="${k}"]`).select(); }
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('q-row')) { e.preventDefault(); e.target.click(); }
  });
  $('#path').addEventListener('input', (e) => {
    if ('sname' in e.target.dataset) { state.steps.find((x) => x.id == e.target.closest('[data-sid]').dataset.sid).name = e.target.value; touch(); return; }
    const { item, li } = findQ(e.target); if (!item) return;
    if (e.target.dataset.k === 'text') { item.text = e.target.value; li.querySelector('.q-title').textContent = item.text || 'Новый вопрос'; }
    if (e.target.dataset.end) {
      item.scale[e.target.dataset.end] = e.target.value;
      li.querySelector('.scale-demo [inert]').innerHTML = scaleAnswer(item.scale, 'demo');
    }
    if (e.target.dataset.opt) item.options[+e.target.dataset.opt].t = e.target.value;
    touch();
  });
  $('#path').addEventListener('change', (e) => {
    const { item } = findQ(e.target); if (!item) return;
    if (e.target.dataset.scale) {
      setField(item, e.target.dataset.scale, e.target.value);
      refreshScale(item);
      return;
    }
    if (!e.target.dataset.rule) return;
    item.options[+e.target.dataset.rule].rule = e.target.value; renderPath(); touch();
  });
  lib.addEventListener('click', (e) => {
    const b = e.target.closest('[data-type]'); if (!b) return;
    const type = b.dataset.type;
    const item = { id: uid++, type, text: '', options: type === 'single' || type === 'multi' ? [{ t: '', rule: 'pass' }, { t: '', rule: 'pass' }] : [], ...(type === 'scale' && { scale: newScale() }), ...(type === 'open' && { minLen: 0 }) };
    listOf(libTarget).push(item); state.openQ = item.id;
    lib.classList.remove('open'); renderPath(); focusOpen(); touch();
  });
  document.addEventListener('click', (e) => { if (!lib.contains(e.target)) lib.classList.remove('open'); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') lib.classList.remove('open'); });
  // values change in place: replacing the buttons would swallow a click that follows typing
  function refreshScale(item, modeChanged) {
    const li = $(`[data-q="${item.id}"]`); if (!li) return;
    if (modeChanged) {
      li.querySelector('.scale-set').outerHTML = scaleHTML(item.scale);
      li.querySelector(`[data-smode="${item.scale.mode}"]`).focus({ preventScroll: true });
    } else {
      li.querySelectorAll('[data-scale]').forEach((i) => { i.value = num((item.scale || item)[i.dataset.scale]); });
      li.querySelector('.scale-demo [inert]').innerHTML = item.scale ? scaleAnswer(item.scale, 'demo') : openAnswer(item.minLen);
      const note = li.querySelector('[data-len-note]'); if (note) note.textContent = lenNote(item);
    }
    li.querySelector('[data-type-tag]').textContent = typeTag(item);
    touch();
  }
  const focusOpen = () => $('.q.open [data-k="text"]')?.focus();
  const focusLastOpt = () => { const a = document.querySelectorAll('.q.open [data-opt]'); a[a.length - 1]?.focus(); };

  /* ---------- 4. audience ---------- */
  const nRange = $('#nRange'), nInput = $('#n');
  const setN = (v, from) => {
    state.n = v;
    if (from !== 'range') nRange.value = Math.min(1000, v);
    if (from !== 'input') nInput.value = v;
    nInput.classList.toggle('invalid', v < 100);
    touch();
  };
  nRange.addEventListener('input', () => setN(+nRange.value, 'range'));
  nInput.addEventListener('input', () => setN(+nInput.value || 0, 'input'));

  function renderSources() {
    $('#sources').innerHTML = SOURCES.map((s) => `
      <button class="src" type="button" data-src="${s.id}" aria-pressed="${state.sources.has(s.id)}">
        <span class="logo-tile" style="background:${s.tile[0]};color:${s.tile[1]}">${s.mark === 'link' ? SM.icon('link') : s.mark}</span>
        <b>${s.name}</b>
        <span class="tick">${SM.icon('check')}</span>
      </button>`).join('');
    const panels = SOURCES.filter((s) => s.panel && state.sources.has(s.id));
    $('#redirects').innerHTML = panels.map((s) => {
      const r = state.redirects[s.id] || {};
      const filled = ['complete', 'quota', 'screen'].filter((k) => r[k]).length;
      return `<div class="redir on-tile" data-redir="${s.id}">
        <div class="redir-head"><span class="logo-tile" style="background:${s.tile[0]};color:${s.tile[1]}">${s.mark}</span><b>Ссылки возврата для ${s.name}</b>
          <span class="badge ${filled === 3 ? 'c-green' : 'badge-muted'}">${filled === 3 ? 'Заполнено' : 'Можно заполнить позже'}</span></div>
        <div class="redir-grid">
          <label class="field"><span class="hint">Досмотрел до конца</span><input class="input" data-r="complete" value="${r.complete || ''}" placeholder="https://…/complete"></label>
          <label class="field"><span class="hint">Квота заполнена</span><input class="input" data-r="quota" value="${r.quota || ''}" placeholder="https://…/quotafull"></label>
          <label class="field"><span class="hint">Не прошёл скринер</span><input class="input" data-r="screen" value="${r.screen || ''}" placeholder="https://…/screenout"></label>
        </div></div>`;
    }).join('');
  }
  $('#sources').addEventListener('click', (e) => {
    const b = e.target.closest('[data-src]'); if (!b) return;
    const id = b.dataset.src;
    state.sources.has(id) ? state.sources.delete(id) : state.sources.add(id);
    renderSources(); touch();
  });
  $('#redirects').addEventListener('input', (e) => {
    const box = e.target.closest('[data-redir]'); if (!box) return;
    (state.redirects[box.dataset.redir] ||= {})[e.target.dataset.r] = e.target.value;
    touch();
  });
  $('#redirects').addEventListener('focusout', () => setTimeout(() => { if (!$('#redirects').contains(document.activeElement)) renderSources(); }, 0));

  /* ---------- summary / checklist ---------- */
  const checks = () => {
    const ready = state.videos.filter((v) => v.progress >= 1).length;
    const cost = state.n * Math.max(1, ready), todo = pathIssues().length;
    return {
      cost, ready,
      items: [
        { ok: !!state.name, text: 'Название', href: '#s-basics', step: 'basics' },
        { ok: ready > 0, text: ready > 1 ? `${ready} видео загружено` : ready ? 'Видео загружено' : 'Загрузите видео', href: '#s-videos', step: 'videos' },
        { ok: !todo, text: todo ? `Путь респондента: осталось ${todo}` : 'Путь респондента', href: '#s-path', step: 'path' },
        { ok: state.sources.size > 0 && state.n >= 100, text: state.n < 100 ? 'Минимум 100 респондентов' : 'Аудитория и источники', href: '#s-audience', step: 'audience' },
        { ok: cost <= BALANCE, text: cost <= BALANCE ? 'Хватает сессий' : 'Не хватает сессий', href: '#s-audience' },
      ],
    };
  };
  function renderSummary() {
    const { cost, ready, items } = checks();
    markIssues();
    $('#checklist').innerHTML = items.map((i) => `<li class="${i.ok ? 'ok' : ''}"><span class="c">${SM.icon('check')}</span><a href="${i.href}">${i.text}</a></li>`).join('');
    $('#launchBtn').setAttribute('aria-disabled', String(!items.every((i) => i.ok)));
    $('#cN').textContent = SM.fmt(state.n);
    $('#cV').textContent = `×${Math.max(1, ready)}`;
    $('#cost').textContent = SM.fmt(cost);
    const left = BALANCE - cost;
    const hint = $('#costHint');
    hint.hidden = left >= 0;
    hint.textContent = left >= 0 ? '' : `Не хватает ${SM.fmt(-left)} ${SM.plural(-left, 'сессии', 'сессий', 'сессий')}.`;
    hint.classList.toggle('warn', left < 0);
    document.querySelectorAll('.step').forEach((s) => {
      const it = items.find((i) => i.step === s.dataset.step);
      s.classList.toggle('done', !!it?.ok);
      s.querySelector('.step-n').innerHTML = it?.ok ? SM.icon('check') : [...s.parentNode.children].indexOf(s) + 1;
    });
  }

  $('#checklist').addEventListener('click', (e) => {
    if (e.target.closest('a[href="#s-path"]') && goToIssue()) e.preventDefault();
  });

  // active step on scroll
  const io = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (en.isIntersecting) document.querySelectorAll('.step').forEach((s) => s.classList.toggle('active', `s-${s.dataset.step}` === en.target.id));
  }), { rootMargin: '-40% 0px -55% 0px' });
  document.querySelectorAll('.sec').forEach((s) => io.observe(s));

  /* ---------- launch ---------- */
  $('#launchBtn').addEventListener('click', () => {
    const { items } = checks();
    const miss = items.find((i) => !i.ok);
    if (miss) {
      if (miss.step === 'path') { goToIssue(); return; }
      document.querySelector(miss.href).scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (miss.step === 'basics') { nameEl.classList.add('invalid'); setTimeout(() => nameEl.focus({ preventScroll: true }), 400); }
      SM.toast(`Осталось: ${miss.text.toLowerCase()}`);
      return;
    }
    startCollection();
  });

  function startCollection() {
    const { cost } = checks();
    $('#balance').textContent = SM.fmt(BALANCE - cost);
    $('#setupView').hidden = true; $('#collectView').hidden = false;
    $('#cTitle').textContent = state.name;
    const ready = state.videos.filter((v) => v.progress >= 1).length;
    $('#cMeta').textContent = `${ready} видео · ${state.lang === 'RU' ? 'русский' : 'английский'} · списано ${SM.fmt(cost)} сессий${state.videos.some((v) => v.src) ? ' · отчёт в демо будет на примере Сбера' : ''}`;
    $('#pGoal').textContent = SM.fmt(state.n);
    window.scrollTo({ top: 0 });
    const slug = 'sm.pro/s/k7Qm2x';
    $('#linkList').innerHTML = [...state.sources].map((id) => {
      const s = SOURCES.find((x) => x.id === id);
      const url = s.panel ? `https://${slug}?src=${id}&rid={RESPONDENT_ID}` : `https://${slug}`;
      return `<div class="link-item"><div class="top"><span class="logo-tile" style="background:${s.tile[0]};color:${s.tile[1]}">${s.mark === 'link' ? SM.icon('link') : s.mark}</span><b>${s.name}</b><span class="n" data-srcn="${id}">0 человек</span></div>
        <div class="link-url"><code>${url}</code><button class="btn btn-sm btn-icon" data-copy="${url}" aria-label="Скопировать ссылку">${SM.icon('copy')}</button></div></div>`;
    }).join('');
    SM.store.set('study', { name: state.name, n: state.n });
    simulate();
  }
  $('#linkList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    navigator.clipboard?.writeText(b.dataset.copy).catch(() => {});
    SM.toast('Ссылка скопирована');
  });

  let sim;
  function simulate() {
    const goal = state.n;
    let open = 0, cam = 0, scr = 0, done = 0, proc = 0, rej = 0;
    const srcIds = [...state.sources]; const perSrc = Object.fromEntries(srcIds.map((i) => [i, 0]));
    const step = () => {
      if (done >= goal) { clearInterval(sim); $('#finishSim').classList.add('pulse'); SM.toast('Сбор завершён, отчёт готов'); return; }
      const add = Math.ceil(goal / 40);
      open += add * 4; cam += Math.round(add * 1.6); scr += Math.round(add * 1.25);
      const newDone = Math.min(goal - done, add);
      proc += newDone; rej += Math.random() < 0.4 ? 1 : 0;
      const finished = Math.min(proc, Math.ceil(add * 0.9)); proc -= finished; done = Math.min(goal, done + finished);
      srcIds.forEach((id, i) => { perSrc[id] = Math.round(done * (i === 0 ? 0.6 : 0.4 / Math.max(1, srcIds.length - 1)) * (srcIds.length === 1 ? 1 / 0.6 : 1)); });
      $('#pDone').textContent = SM.fmt(done);
      $('#barDone').style.transform = `scaleX(${done / goal})`;
      $('#barProc').style.transform = `scaleX(${Math.min(1, (done + proc) / goal)})`;
      $('#lgDone').textContent = done; $('#lgProc').textContent = proc; $('#lgRej').textContent = rej;
      $('#fOpen').textContent = SM.fmt(open); $('#fCam').textContent = SM.fmt(cam); $('#fScr').textContent = SM.fmt(scr); $('#fDone').textContent = SM.fmt(done + proc);
      srcIds.forEach((id) => { const el = document.querySelector(`[data-srcn="${id}"]`); if (el) el.textContent = `${perSrc[id]} ${SM.plural(perSrc[id], 'человек', 'человека', 'человек')}`; });
    };
    step(); sim = setInterval(step, 700);
  }
  $('#pauseBtn').addEventListener('click', (e) => {
    if (sim) { clearInterval(sim); sim = null; e.target.textContent = 'Продолжить'; SM.toast('Сбор приостановлен'); }
    else { e.target.textContent = 'Приостановить'; simulate(); }
  });
  $('#finishSim').addEventListener('click', () => { location.href = state.videos.filter((v) => v.progress >= 1).length > 1 ? 'report.html' : 'report.html?study=sber-vklad'; });

  /* ---------- respondent preview ---------- */
  const dlg = $('#preview');
  let pv = 0, pvTimer, pvRaf;
  const pvScreens = () => {
    const ready = state.videos.filter((v) => v.progress >= 1);
    const en = state.lang === 'EN';
    const ask = (x) => {
      const opts = x.options.map((o) => `<label><input type="${x.type === 'multi' ? 'checkbox' : 'radio'}" name="pvq">${esc(o.t) || '—'}</label>`).join('');
      const body = x.type === 'scale' ? scaleAnswer(x.scale, 'pvq')
        : x.type === 'open' ? openAnswer(x.minLen, en) : `<div class="pv-q">${opts}</div>`;
      return { html: `<div class="pv-card"><h2>${esc(x.text) || 'Вопрос без текста'}</h2>${body}</div>` };
    };
    const watch = (v) => ({ kind: 'video', v: v?.v || 'a', html: `<div class="pv-card" style="width:100%"><div class="pv-video">${v?.src ? `<video id="pvFile" src="${v.src}" playsinline></video>` : '<canvas id="pvCanvas" width="1120" height="630"></canvas>'}</div><p>${v ? esc(v.name) : 'Видео не загружено, показываем пример'}</p></div>` });
    return [
      { html: `<div class="pv-card"><span class="ico c-accent">${SM.icon('shield')}</span><h2>${en ? 'Hi! Thanks for joining' : 'Здравствуйте! Спасибо, что участвуете'}</h2><p>${en ? 'You will answer a couple of questions and watch a short video. We will use your camera to see reactions. The video is not stored.' : 'Ответьте на пару вопросов и посмотрите короткое видео. Камера нужна, чтобы увидеть реакцию. Запись лица не хранится.'}</p></div>` },
      ...state.screener.map(ask),
      { kind: 'cam', html: `<div class="pv-card"><div class="cam" id="cam"><span class="face"></span><span class="oval"></span></div><h2>${en ? 'Fit your face in the oval' : 'Поместите лицо в овал'}</h2><p>${en ? 'Sit in good light, look at the screen.' : 'Сядьте к свету и смотрите в экран.'}</p></div>` },
      { kind: 'calib', html: `<div class="pv-card" style="width:100%"><div class="calib"><i id="dot" style="left:10%;top:15%"></i></div><h2>${en ? 'Follow the dot' : 'Следите глазами за точкой'}</h2></div>` },
      ...(ready.length ? [] : [watch()]),
      ...state.steps.flatMap((st) => {
        const v = st.kind === 'video' && videoOf(st);
        return v ? (v.progress >= 1 ? [watch(v), ...st.qs.map(ask)] : []) : st.qs.map(ask);
      }),
      { html: `<div class="pv-card"><span class="ico c-green">${SM.icon('check')}</span><h2>${en ? 'Done, thank you!' : 'Готово, спасибо!'}</h2><p>${en ? 'You will be returned to the panel.' : 'Сейчас вернём вас на площадку.'}</p></div>` },
    ];
  };
  function showPv() {
    const screens = pvScreens();
    clearInterval(pvTimer); cancelAnimationFrame(pvRaf); $('#pvFile')?.pause();
    $('#pvSteps').innerHTML = screens.map((_, i) => `<span class="${i <= pv ? 'on' : ''}"></span>`).join('');
    const cur = screens[pv]; $('#pvStage').innerHTML = cur.html;
    $('#pvNext').textContent = pv === screens.length - 1 ? 'Закрыть' : 'Далее';
    if (cur.kind === 'cam') setTimeout(() => $('#cam')?.classList.add('ok'), 900);
    if (cur.kind === 'calib') {
      const pts = [[10, 15], [90, 15], [50, 50], [10, 85], [90, 85]]; let k = 0;
      pvTimer = setInterval(() => { const d = $('#dot'); if (!d) return; k = (k + 1) % pts.length; d.style.left = pts[k][0] + '%'; d.style.top = pts[k][1] + '%'; }, 700);
    }
    const own = $('#pvFile');
    if (own) own.play().catch((err) => { // sound may be blocked; a pause on the way out must not restart it
      if (err.name !== 'NotAllowedError') return;
      own.muted = true; own.play().catch(() => { own.controls = true; });
    });
    if (cur.kind === 'video' && !own) {
      const c = $('#pvCanvas'), ctx = c.getContext('2d'); const v = cur.v;
      const t0 = performance.now();
      const draw = (now) => { const t = ((now - t0) / 1000 * 3) % 30; SM.drawFrame(ctx, c.width, c.height, t, v); pvRaf = requestAnimationFrame(draw); };
      pvRaf = requestAnimationFrame(draw);
    }
  }
  $('#previewBtn').addEventListener('click', () => { pv = 0; dlg.showModal(); showPv(); });
  $('#pvNext').addEventListener('click', () => { const n = $('#pvStage .pv-number input'); if (n && !n.reportValidity()) return;
    const o = $('#pvStage .pv-open textarea');
    if (o && answerLen(o.value) < +o.dataset.min) { o.classList.add('invalid'); o.focus(); return; }
     if (pv >= pvScreens().length - 1) return dlg.close(); pv++; showPv(); });
  $('#pvStage').addEventListener('input', (e) => {
    const o = e.target.closest('.pv-open textarea'), small = o?.nextElementSibling; if (!small) return;
    small.textContent = lenHint(+o.dataset.min, o.value, state.lang === 'EN');
    if (!small.textContent) o.classList.remove('invalid');
  });
  $('#pvClose').addEventListener('click', () => { $('#pvFile')?.pause(); dlg.close(); });
  dlg.addEventListener('close', () => { clearInterval(pvTimer); cancelAnimationFrame(pvRaf); $('#pvFile')?.pause(); });

  /* ---------- reorder steps and questions: drag the grip, or arrow keys on it ---------- */
  const sortable = (el) => {
    const li = el.closest('.q') || el.closest('[data-sid]'), isQ = li.matches('.q');
    return { li, isQ, items: isQ ? [...li.parentElement.children] : [...document.querySelectorAll('#path > [data-sid]')], arr: isQ ? listOf(li.dataset.g) : state.steps };
  };
  function reorder(arr, from, to) {
    if (from === to) return;
    const order = () => state.steps.filter((x) => x.kind === 'video').map((x) => x.id).join();
    const was = order();
    const [it] = arr.splice(from, 1); arr.splice(to, 0, it);
    // the order was set by hand: random order would silently ignore it
    if (isShuffled() && order() !== was) {
      state.shuffle = false;
      SM.toast('Случайный порядок выключен', { label: 'Вернуть', run: () => { state.shuffle = true; renderPath(); touch(); } });
    }
    touch();
  }
  $('#path').addEventListener('click', (e) => { if (e.target.closest('.grip')) e.stopImmediatePropagation(); }, true);
  $('#path').addEventListener('keydown', (e) => {
    const g = e.target.closest('.grip'); if (!g || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const { li, isQ, items, arr } = sortable(g), from = items.indexOf(li), to = from + (e.key === 'ArrowUp' ? -1 : 1);
    if (to < 0 || to >= items.length) return;
    reorder(arr, from, to); renderPath();
    $(isQ ? `[data-q="${li.dataset.q}"] .grip` : `[data-sid="${li.dataset.sid}"] .grip`).focus();
  });
  $('#path').addEventListener('pointerdown', (e) => {
    const g = e.target.closest('.grip'); if (!g || e.button !== 0) return;
    const { li, items, arr } = sortable(g), list = li.parentElement;
    if (items.length < 2) return;
    e.preventDefault(); g.focus({ preventScroll: true });
    const from = items.indexOf(li), rects = items.map((x) => x.getBoundingClientRect());
    const h = rects[from].height + rects[1].top - rects[0].bottom, y0 = e.clientY + window.scrollY;
    let to = from, y = e.clientY, raf;
    g.setPointerCapture(e.pointerId);
    li.classList.add('dragging'); list.classList.add('sorting');
    const place = () => {
      const dy = Math.max(rects[0].top - rects[from].top, Math.min(rects.at(-1).bottom - rects[from].bottom, y + window.scrollY - y0));
      li.style.transform = `translateY(${dy}px)`;
      // swap once the leading edge passes the neighbour's middle: works for cards of any height
      const top = rects[from].top + dy, bottom = rects[from].bottom + dy;
      to = from;
      rects.forEach((r, i) => { const mid = r.top + r.height / 2; if (i < from && top < mid) to = Math.min(to, i); if (i > from && bottom > mid) to = i; });
      items.forEach((x, i) => { if (x === li) return; const shift = (from < to && i > from && i <= to) ? -h : (from > to && i < from && i >= to) ? h : 0; x.style.transform = shift ? `translateY(${shift}px)` : ''; });
    };
    const edge = () => { // long paths: scroll while the card is held near the screen edge
      const d = y < 120 ? -8 : y > window.innerHeight - 60 ? 8 : 0;
      if (d) { window.scrollBy(0, d); place(); }
      raf = requestAnimationFrame(edge);
    };
    raf = requestAnimationFrame(edge);
    const move = (ev) => { y = ev.clientY; place(); };
    const up = (ev) => {
      cancelAnimationFrame(raf);
      g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up);
      if (ev.type === 'pointercancel') { to = from; items.forEach((x) => { x.style.transform = ''; }); }
      li.classList.remove('dragging'); li.style.transform = `translateY(${to > from ? rects[to].bottom - rects[from].bottom : rects[to].top - rects[from].top}px)`;
      reorder(arr, from, to);
      setTimeout(() => { list.classList.remove('sorting'); renderPath(); }, 200);
    };
    g.addEventListener('pointermove', move); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
  });

  renderVideos(); renderPath(); renderSources(); renderSummary();
})();
