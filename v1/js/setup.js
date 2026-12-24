/* Study setup: one page of blocks (version 1), autosaved. The list on the left goes to a block. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const BALANCE = 250000; // ₽
  /* mock prices until the real calculation is agreed with Stepan */
  const PRICE = { view: 300 }; // one video watched by one person
  // questions after the video are not in the MVP: hidden, not removed. true brings the whole step back
  const SURVEY = false;
  const MIN_PER_VIDEO = 100;
  const rub = (n) => `${SM.fmt(Math.round(n))} ₽`;
  const VIDEO_TYPES = ['Рекламное видео', 'Аниматик', 'Другое'];
  const FILE_POOL = [
    { file: 'sber_ldsp_30s_A.mp4', name: 'Версия А', dur: 30, v: 'a' },
    { file: 'sber_ldsp_30s_B.mp4', name: 'Версия Б', dur: 30, v: 'b' },
    { file: 'sber_ldsp_15s_cutdown.mp4', name: 'Сокращённая 15 с', dur: 15, v: 'a' },
  ];
  const TYPED_NUMBER = false; // answer by typing a number: built, hidden for now
  const Q_TYPES = {
    single: { label: 'Один вариант', icon: 'radio', color: 'c-sky', hint: 'Выбор одного ответа' },
    multi: { label: 'Несколько вариантов', icon: 'checks', color: 'c-violet', hint: 'Можно отметить несколько' },
    images: { label: 'Выбор изображения', icon: 'images', color: 'c-rose', hint: 'Одно или несколько изображений' },
    scale: { label: 'Шкала', icon: 'scale', color: 'c-amber', hint: TYPED_NUMBER ? 'Оценка по шкале или числом' : 'Оценка по шкале' },
    open: { label: 'Открытый вопрос', icon: 'text', color: 'c-teal', hint: 'Ответ своими словами' },
    matrix: { label: 'Матрица', icon: 'grid', color: 'c-violet', hint: 'Вопросы с мультивыбором' },
  };
  const TEMPLATES = {
    gender: { label: 'Пол', type: 'single', text: 'Ваш пол', icon: 'user', options: ['Мужской', 'Женский'] },
    age: { label: 'Возраст', type: 'single', text: 'Сколько вам лет?', icon: 'cake', options: ['До 18', '18–24', '25–34', '35–44', '45–55', 'Старше 55'] },
    city: { label: 'Гео', type: 'single', text: 'Укажите, пожалуйста, где вы проживаете?', icon: 'pin', options: ['Москва', 'Санкт-Петербург', 'Город с населением более 1 млн человек', 'Город с населением от 500 тыс. до 1 млн человек', 'Город с населением от 100 до 500 тыс. человек', 'Город с населением до 100 тыс. человек', 'Сельский населённый пункт'] },
    device: { label: 'Устройство', type: 'single', text: 'Укажите, пожалуйста, с какого устройства вы открыли это задание?', icon: 'device', options: ['ПК / ноутбук', 'Смартфон', 'Планшет'] },
    income: { label: 'Доход', type: 'single', text: 'Как бы вы охарактеризовали уровень ваших доходов?', icon: 'coin', options: ['Не хватает денег даже на еду', 'Хватает на еду, но покупка одежды проблематична', 'Денег хватает на еду, одежду и мелкую бытовую технику, но покупка товаров длительного пользования затруднительна', 'Могу позволить себе товары длительного пользования, но покупка новой машины пока невозможна', 'Могу позволить себе практически всё, кроме покупки квартиры или дачи', 'Могу позволить себе всё, в том числе покупку квартиры или дачи'] },
  };
  /* where people come from: any number at once. Except for the own link, our team talks to the platforms.
     Later the client will be able to do it: docs/03, «Селф-сервис» */
  const SOURCES = [
    { id: 'own', name: 'Своя ссылка', tile: ['#dbeafe', '#2b7fff'], icon: 'link' },
    { id: 'sm', name: 'Собрать за меня', tile: ['#e0f5f4', '#00bba7'], icon: 'users' },
    { id: 'onin', name: 'OnIn', tile: ['#e4f1fd', '#00a6f4'], mark: 'On' },
    { id: 'omi', name: 'OMI', tile: ['#fce8f1', '#f6339a'], mark: 'O' },
    { id: 'anketolog', name: 'Анкетолог', tile: ['#f0eafd', '#ad46ff'], mark: 'А' },
    { id: 'tiburon', name: 'Tiburon', tile: ['#fff1cc', '#c78a00'], mark: 'T' },
  ];
  // made-up answers of the platforms: price of one person and how many they can bring
  const QUOTES = { onin: { price: 280, cap: 400 }, omi: { price: 340, cap: 150 }, anketolog: { price: 220, cap: 300 }, tiburon: { price: 310, cap: 250 } };

  let uid = 1;

  /* ---------- open answer: a minimum length keeps out "хз" and single letters ---------- */
  const LEN_STEPS = [0, 10, 20, 30, 50, 80, 100, 150, 200, 300, 500];
  // spaces and runs of one character ("ааааа") do not help to reach the minimum
  const answerLen = (t) => t.trim().replace(/\s+/g, ' ').replace(/(.)\1{2,}/gu, '$1').length;
  const lenHint = (min, text) => {
    const left = min - answerLen(text);
    if (left <= 0) return '';
    return text.trim() ? `Ещё ${left} ${SM.plural(left, 'символ', 'символа', 'символов')}` : `Не короче ${min} ${SM.plural(min, 'символа', 'символов', 'символов')}`;
  };
  const openAnswer = (min) => `<div class="pv-open"><textarea class="textarea" rows="3" data-min="${min}" placeholder="Ваш ответ" aria-label="Ваш ответ"></textarea>${min ? `<small aria-live="polite">${lenHint(min, '')}</small>` : ''}</div>`;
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
      ${TYPED_NUMBER ? `<div class="seg" role="group" aria-label="Как отвечать">
        <button type="button" data-smode="points" aria-pressed="${s.mode === 'points'}">Шкала</button>
        <button type="button" data-smode="number" aria-pressed="${s.mode === 'number'}">Ввод числа</button></div>` : ''}
      <div class="scale-fields">${s.mode === 'points'
        ? stepper(s, 'min', 'Начало') + stepper(s, 'count', 'Делений') + stepper(s, 'step', 'Шаг')
        : stepper(s, 'min', 'От') + stepper(s, 'max', 'До') + stepper(s, 'step', 'Шаг')}</div>
      ${s.mode === 'points' ? `<div class="scale-ends">
        <label class="field"><span class="hint">Подпись в начале</span><input class="input" data-end="from" maxlength="60" value="${esc(s.from)}" placeholder="Например, совсем нет"></label>
        <label class="field"><span class="hint">Подпись в конце</span><input class="input" data-end="to" maxlength="60" value="${esc(s.to)}" placeholder="Например, полностью да"></label></div>` : ''}
      <div class="scale-demo"><span class="hint">Так увидит респондент</span><div inert>${scaleAnswer(s, 'demo')}</div></div>
    </div>`;
  const newOpt = (t = '') => ({ id: uid++, t: typeof t === 'string' ? t : '', rule: 'pass' });
  const q = (tpl, key) => ({
    id: uid++, type: tpl.type, text: tpl.text, tpl: key,
    options: (tpl.options || []).map((t, i) => ({ id: uid++, t, rule: tpl.screen?.includes(i) ? 'screen' : 'pass' })),
  });

  const state = {
    name: '', videos: [], threshold: 25, shuffle: true,
    one: false, // several videos: false — everyone watches all of them, true — each person gets one
    screener: [],
    /* ordered, movable part of the path. video: { vid, qs } · survey: { name, qs } */
    steps: [], // the survey is optional: none until the person adds one on step 4
    n: 100, nTouched: false, sources: new Set(), openQ: null, wstep: 1,
  };

  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const videoOf = (st) => state.videos.find((v) => v.id === st.vid);
  const listOf = (g) => (g === 'screener' ? state.screener : state.steps.find((x) => x.id == g)?.qs);
  // one video per person: people go to the videos in turn. Order and conditions wait, untouched, for the other mode
  const isSplit = () => state.one && state.videos.length > 1;
  const isShuffled = () => state.shuffle && state.videos.length > 1 && !isSplit();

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

  /* ---------- 2. videos ---------- */
  const drop = $('#drop');
  const picker = $('#videoFile');
  const MAX_SEC = 120;
  let pickAt = null; // index in the path; null is after the last video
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
  async function addFiles(files, at = null) {
    for (const file of files) {
      try {
        const info = await probe(file);
        addVideo({ file: file.name, name: file.name.replace(/\.[^.]+$/, ''), ...info }, at);
        if (at !== null) at++;
      } catch (err) { SM.toast(`${esc(file.name)}: ${err.message}`, { label: 'Другой файл', icon: 'alert', run: () => pick(at) }); }
    }
  }
  const pick = (at = null) => { pickAt = at; picker.value = ''; picker.click(); };
  picker.addEventListener('change', () => addFiles([...picker.files], pickAt));

  const addVideo = (src, to = null) => {
    const v = { id: uid++, ...src, type: VIDEO_TYPES[0], progress: 0 };
    state.videos.push(v);
    const extra = false; // on one page a new video goes with the others
    // from the button under the path: to the end, where the button is.
    // from the upload area: after the last video, so the closing survey stays last
    const at = to ?? state.steps.findLastIndex((x) => x.kind === 'video') + 1;
    state.steps.splice(at, 0, { id: uid++, kind: 'video', vid: v.id, qs: [], extra });
    renderVideos(); renderPath(); touch();
    const tick = setInterval(() => {
      v.progress = Math.min(1, v.progress + 0.12 + Math.random() * 0.1);
      document.querySelectorAll(`[data-up="${v.id}"] span`).forEach((bar) => bar.style.setProperty('--p', v.progress));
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

  const uploadBar = (v) => `<div class="uploading" data-up="${v.id}" role="progressbar" aria-label="Загружаем ${esc(v.file)}"><span style="--p:${v.progress}"></span></div>`;
  function renderVideos() {
    const list = $('#videoList');
    list.innerHTML = state.videos.map((v) => {
      const ready = v.progress >= 1;
      return `<div class="vid on-tile" data-vid="${v.id}">
        <div class="thumb">${ready ? `<img alt="" src="${thumbOf(v)}"><span class="dur">${clock(v.dur)}</span>` : ''}</div>
        <div class="vid-main">
          <div class="vid-name"><input value="${esc(v.name)}" aria-label="Название видео" data-k="name"></div>
          ${ready ? `<small>${esc(v.file)}</small>` : uploadBar(v)}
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

  /* ---------- a picture on a question or on a whole survey: owner.pic = { src, w, h } ---------- */
  const picPicker = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif', hidden: true, id: 'picFile' });
  document.body.append(picPicker);
  let picDone = null;
  const pickPics = (many, done) => { picDone = done; picPicker.multiple = many; picPicker.value = ''; picPicker.click(); };
  const readPic = (file) => new Promise((resolve, reject) => {
    if (file.size > 10 * 1024 * 1024) { reject(new Error('больше 10 МБ')); return; }
    const src = URL.createObjectURL(file), img = new Image();
    img.onload = () => resolve({ src, w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => { URL.revokeObjectURL(src); reject(new Error('не открывается, попробуйте JPG или PNG')); };
    img.src = src;
  });
  picPicker.addEventListener('change', async () => {
    const done = picDone, many = picPicker.multiple, pics = [];
    for (const file of [...picPicker.files]) {
      try { pics.push(await readPic(file)); } catch (err) { SM.toast(`${esc(file.name)}: ${err.message}`, { label: 'Другой файл', icon: 'alert', run: () => pickPics(many, done) }); }
    }
    if (pics.length) done(pics);
  });
  const picSelector = (o) => (o.kind ? `[data-sid="${o.id}"] .sc-head` : `[data-q="${o.id}"]`);
  const picButton = (o) => { const t = o.pic ? 'Заменить изображение' : 'Добавить изображение'; return `<button class="btn btn-ghost btn-icon btn-sm pic-add" type="button" data-pic title="${t}" aria-label="${t}">${SM.icon('image')}</button>`; };
  const picHTML = (o) => (o.pic ? `<div class="pic"><span class="thumb"><button type="button" data-pic title="Заменить изображение" aria-label="Заменить изображение"><img alt="" src="${o.pic.src}"></button><button class="pic-x" type="button" data-delpic title="Убрать изображение" aria-label="Убрать изображение">${SM.icon('x')}</button></span>${o.kind ? `<span class="hint">${o.qs.some((x) => x.pic) ? 'Видно на вопросах без своего изображения' : 'Видно на всех вопросах опроса'}</span>` : ''}</div>` : '');
  function setPic(o, pic) {
    o.pic = pic; renderPath(); touch();
    $(`${picSelector(o)} .pic-add`)?.focus({ preventScroll: true });
  }
  const pickPic = (o) => pickPics(false, ([pic]) => setPic(o, pic));
  function picClick(t) {
    const del = t.closest('[data-delpic]'); if (!del && !t.closest('[data-pic]')) return false;
    const o = findQ(t).item || state.steps.find((x) => x.id == t.closest('[data-sid]').dataset.sid);
    if (!del) { pickPic(o); return true; }
    const was = o.pic; setPic(o, null);
    SM.toast('Изображение убрано', { label: 'Вернуть', run: () => setPic(o, was) });
    return true;
  }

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
    : x.type === 'open' && x.minLen ? `Открытый, от ${x.minLen} ${SM.plural(x.minLen, 'символа', 'символов', 'символов')}` : x.type === 'images' && x.many ? 'Выбор изображений' : Q_TYPES[x.type].label);
  function qHTML(item, group) {
    const T = Q_TYPES[item.type];
    const icon = item.tpl ? TEMPLATES[item.tpl].icon : T.icon;
    const screens = item.options.filter((o) => o.rule === 'screen').length;
    const tags = [
      `<span class="badge badge-muted" data-type-tag>${typeTag(item)}</span>`,
      item.pic ? `<span class="q-pic" role="img" aria-label="Есть изображение" title="Есть изображение">${SM.icon('image')}</span>` : '',
      screens ? `<span class="badge c-red">Отсев: ${screens}</span>` : '',
    ].join('');
    const hasOpts = isChoice(item), imgs = item.type === 'images';
    const fresh = !seenQ.has(item.id); seenQ.add(item.id);
    return `<li class="q ${fresh && pathReady ? 'enter' : ''} ${state.openQ === item.id ? 'open' : ''}" data-q="${item.id}" data-g="${group}">
      <div class="q-row" tabindex="0" role="button" aria-expanded="${state.openQ === item.id}">
        ${grip('Переместить вопрос')}
        <span class="ico ico-sm">${SM.icon(icon)}</span>
        <span class="q-main"><span class="q-title">${esc(item.text) || 'Новый вопрос'}</span>${condLine(item)}${quotaLine(item)}</span>
        <span class="q-tags">${tags}</span>
      </div>
      <div class="q-edit on-tile">
        <div class="q-text"><textarea class="input grow" rows="1" data-k="text" placeholder="Текст вопроса" aria-label="Текст вопроса">${esc(item.text)}</textarea>${imgs ? '' : picButton(item)}</div>
        ${picHTML(item)}
        ${hasOpts ? `<div class="opts ${item.quota ? (QUOTA_COLUMN ? 'with-quota' : 'in-slot') : ''}">${item.options.map((o, i) => `
          <div class="opt ${o.pic ? 'opt-img' : ''}">
            <span class="mark ${isMulti(item) ? 'sq' : ''}"></span>
            ${o.pic ? `<button class="opt-pic" type="button" data-optpic="${i}" title="Заменить изображение" aria-label="${esc(optName(item, o))}: заменить"><img alt="" src="${o.pic.src}"></button>` : ''}
            <textarea class="input grow" rows="1" data-opt="${i}" ${o.pic ? 'placeholder="Подпись"' : o.none ? 'placeholder="Например, ничего из перечисленного"' : ''} aria-label="${o.pic ? `Подпись к изображению ${i + 1}` : `Вариант ${i + 1}`}">${esc(o.t)}</textarea>
            ${group === 'screener' && !(item.quota && !QUOTA_COLUMN && o.rule !== 'screen') ? `<select class="select opt-rule ${o.rule === 'screen' ? 'screen' : ''}" data-rule="${i}" aria-label="Что делать при этом ответе">
              <option value="pass" ${o.rule === 'pass' ? 'selected' : ''}>Продолжить</option>
              <option value="screen" ${o.rule === 'screen' ? 'selected' : ''}>Отсеять</option></select>` : ''}
            ${item.quota && (QUOTA_COLUMN || o.rule !== 'screen') ? `<span class="opt-quota" data-cell="${o.id}">${quotaCell(item, o)}</span>` : ''}
            ${optMore(item, o, i)}<button class="btn btn-ghost btn-icon btn-sm" data-delopt="${i}" aria-label="Удалить вариант">${SM.icon('x')}</button>
          </div>`).join('')}
          <div class="opts-add">${imgs ? `<button class="chip-btn" type="button" data-addimg>${SM.icon('plus')}Изображения</button><button class="chip-btn" type="button" data-addtext>${SM.icon('plus')}Текстовый вариант</button>${shuffleBtn(item)}<label class="quota-switch many">Несколько ответов<span class="switch"><input type="checkbox" role="switch" data-many ${item.many ? 'checked' : ''}><span></span></span></label>` : `<button class="chip-btn" data-addopt>${SM.icon('plus')}Вариант</button>${shuffleBtn(item)}${quotaSwitch(item)}`}</div>
          ${item.quota ? `<p class="hint quota-note" data-quota-note ${quotaNote(item) ? '' : 'hidden'}>${quotaNote(item)}</p>` : ''}</div>` : item.type === 'matrix' ? matrixHTML(item) : item.type === 'scale' ? scaleHTML(item.scale) : item.type === 'open' ? openHTML(item) : ''}
        ${item.cond ? condHTML(item) : ''}
        <div class="q-foot">
          ${condButton(item)}
          <span class="spacer"></span>
          <button class="btn btn-ghost btn-sm" data-delq>${SM.icon('trash')}Удалить</button>
          <button class="btn btn-sm" data-doneq>Готово</button>
        </div>
      </div>
    </li>`;
  }

  /* matrix: rows are the options (they reuse add, delete, shuffle); columns are the same answers for every row */
  function matrixHTML(x) {
    const field = (o, i, k, what) => `<div class="mx-item"><textarea class="input grow" rows="1" data-${k}="${i}" placeholder="${what} ${i + 1}" aria-label="${what} ${i + 1}">${esc(o.t)}</textarea><button class="btn btn-ghost btn-icon btn-sm" data-del${k}="${i}" aria-label="Удалить: ${what.toLowerCase()} ${i + 1}">${SM.icon('x')}</button></div>`;
    return `<div class="mx">
      <div class="mx-col"><span class="mx-h">Строки</span>${x.options.map((o, i) => field(o, i, 'opt', 'Строка')).join('')}
        <div class="mx-add"><button class="chip-btn" data-addopt>${SM.icon('plus')}Строка</button>${shuffleBtn(x)}</div></div>
      <div class="mx-col"><span class="mx-h">Варианты ответа</span>${x.cols.map((o, i) => field(o, i, 'col', 'Вариант')).join('')}
        <div class="mx-add"><button class="chip-btn" data-addcol>${SM.icon('plus')}Вариант</button></div></div>
      <label class="quota-switch many mx-many">Несколько ответов в строке<span class="switch"><input type="checkbox" role="switch" data-many ${x.many ? 'checked' : ''}><span></span></span></label>
    </div>`;
  }

  /* step 4 shows only what was added there: a survey, a video with its questions.
     A video from step 1 shows up once it has questions */
  const extraSteps = () => state.steps.filter((st) => st.kind === 'survey' || st.extra || st.qs.length);
  /* step 2: who sees which video. The same condition the card had in the path, nothing new */
  function videoCondHTML(st) {
    const v = videoOf(st), ready = v.progress >= 1, split = isSplit(), cond = !split && st.cond;
    const who = split ? `Группа ${vidSteps().indexOf(st) + 1}` : cond ? 'Видят те, кто подходит под условие' : 'Видят все, кто прошёл скринер';
    return `<div class="vc step-card on-tile" data-sid="${st.id}">
      <div class="sc-head">${isShuffled() || split || viewsOf().max < 2 ? '' : `<button class="grip" type="button" aria-label="Переместить видео" title="Переместить">${SM.icon('grip')}</button>`}<span class="thumb">${ready ? `<img alt="" src="${thumbOf(v)}">` : ''}</span>
        <span class="sc-text"><b>${esc(v.name) || 'Без названия'}</b>${ready ? `<small>${who}</small>` : uploadBar(v)}</span>
        ${split ? shareCell(st) : cond || vidSteps().length < 2 ? '' : condButton(st)}
        <button class="btn btn-ghost btn-icon" type="button" data-delstep aria-label="Удалить видео" title="Удалить видео">${SM.icon('trash')}</button></div>
      ${cond ? `<div class="sc-body">${condTile(st)}</div>` : ''}
    </div>`;
  }

  /* one video per person: how many people each video gets. st.n is the number, st.w the proportion it came from,
     so dragging the total down and back does not wear the proportions away */
  const shareNote = (st) => `${state.n ? Math.round(st.n / state.n * 100) : 0}%`;
  const shareCell = (st) => `<span class="share"><span class="num-wrap"><input class="input num" data-share inputmode="numeric" maxlength="5" value="${st.n}" aria-label="${esc(videoOf(st).name)}: сколько человек посмотрит"><i>чел.</i></span><span class="quota-n" data-share-pct>${shareNote(st)}</span></span>`;
  function spread(total) {
    const vids = vidSteps(), w = vids.reduce((a, st) => a + st.w, 0) || 1;
    const g = vids.map((st) => ({ st, raw: total * st.w / w }));
    g.forEach((k) => { k.st.n = Math.floor(k.raw); });
    let left = total - g.reduce((a, k) => a + k.st.n, 0);
    [...g].sort((a, b) => (b.raw % 1) - (a.raw % 1)).forEach((k) => { if (left > 0) { k.st.n++; left--; } });
    // a video that is in the study is watched by somebody
    if (total >= vids.length) vids.filter((st) => !st.n).forEach((st) => { vids.reduce((a, b) => (b.n > a.n ? b : a)).n--; st.n = 1; });
  }
  function setShare(st, raw) {
    st.n = Math.max(0, Math.min(10000, parseInt(raw, 10) || 0));
    vidSteps().forEach((x) => { x.w = x.n; });
    touch();
  }
  // typing keeps focus: the other numbers change in place
  function refreshShares() {
    if (!isSplit()) return;
    vidSteps().forEach((st) => {
      const box = $(`.vc[data-sid="${st.id}"] .share`), i = box?.querySelector('input'); if (!i) return;
      if (document.activeElement !== i) i.value = st.n;
      i.classList.toggle('warn', st.n < MIN_PER_VIDEO);
      box.querySelector('[data-share-pct]').textContent = shareNote(st);
    });
  }
  // each mode keeps its own number of people; with one video per person the audience is the sum over the videos
  let wasSplit = false;
  function syncMode() {
    const on = isSplit();
    if (on !== wasSplit) {
      if (on) state.all = { n: state.n, nTouched: state.nTouched };
      else Object.assign(state, state.all);
      wasSplit = on;
    }
    if (on) {
      vidSteps().forEach((st) => { st.n ??= MIN_PER_VIDEO; st.w ??= st.n; });
      state.n = vidSteps().reduce((a, st) => a + st.n, 0);
    }
    if (document.activeElement !== nInput) nInput.value = state.n;
    if (document.activeElement !== nRange) nRange.value = Math.min(1000, state.n);
  }

  const qList = (items, g) => (items.length ? `<ol class="q-list">${items.map((x) => qHTML(x, g)).join('')}</ol>` : '');

  /* one page: the block is already called «Опрос», so the survey needs no card, name or branch of its own */
  function surveyHTML(st) {
    return `<li class="flat-survey" data-sid="${st.id}">
      ${picHTML(st)}${condTile(st)}${qList(st.qs, st.id)}
      <div class="sc-add"><button class="chip-btn" data-lib="${st.id}">${SM.icon('plus')}Вопрос</button>${condButton(st)}
        <span class="spacer"></span>${picButton(st)}<button class="btn btn-ghost btn-icon btn-sm" data-delstep aria-label="Удалить опрос" title="Удалить опрос">${SM.icon('trash')}</button></div>
    </li>`;
  }

  /* one movable step: its card holds everything that travels with it */
  function stepHTML(st) {
    const v = st.kind === 'video' && videoOf(st), ready = v && v.progress >= 1;
    const head = v
      ? `<span class="thumb">${ready ? `<img alt="" src="${thumbOf(v)}">` : ''}</span>
         <span class="sc-text"><b>${esc(v.name) || 'Без названия'}</b><small>${ready ? `Видео · ${clock(v.dur)}${st.cond ? ' · по условию' : ''}` : 'Загружается…'}</small></span>`
      : `<span class="sc-text vid-name"><input value="${esc(st.name)}" data-sname aria-label="Название опроса"></span>`;
    return `<li class="stage step-mv" data-sid="${st.id}">
      <span class="ico">${SM.icon(v ? 'film' : 'text')}</span>
      <div class="step-card on-tile">
        <div class="sc-head">${grip('Переместить шаг')}${head}${v ? '' : picButton(st)}
          <button class="btn btn-ghost btn-icon btn-sm" data-delstep aria-label="${v ? 'Удалить видео' : 'Удалить опрос'}">${SM.icon('trash')}</button></div>
        <div class="sc-body">${picHTML(st)}${v ? '' : condTile(st)}${qList(st.qs, st.id)}
          <div class="sc-add"><button class="chip-btn" data-lib="${st.id}">${SM.icon('plus')}${v ? 'Вопрос к видео' : 'Вопрос'}</button>${v ? '' : condButton(st)}</div></div>
      </div>
    </li>`;
  }

  /* ---------- conditions: "show this if…" on a question or on a whole step ----------
     owner.cond = { join: 'and' | 'or', rules: [{ ref: question id, op, val }] }
     val: option ids for a choice, a number for a scale, text for an open answer */
  const isChoice = (x) => ['single', 'multi', 'images'].includes(x.type);
  // a respondent sees the options in a new order; pinned ones keep their place
  const shuffleBtn = (x) => `<button class="btn btn-ghost btn-icon btn-sm opt-shuffle ${x.type === 'images' ? 'push' : ''}" type="button" data-shuffle aria-pressed="${!!x.shuffle}" title="${x.type === 'matrix' ? (x.shuffle ? 'Строки перемешиваются' : 'Перемешивать строки') : x.shuffle ? 'Варианты перемешиваются' : 'Перемешивать варианты'}" aria-label="${x.type === 'matrix' ? 'Перемешивать строки' : 'Перемешивать варианты'}">${SM.icon('shuffle')}</button>`;
  const isExcl = (o) => !!(o.none || o.excl);
  // one quiet button per option: pin it, or make it exclusive. Only where it means something
  const optMore = (x, o, i) => {
    if (!['single', 'multi'].includes(x.type) || (!x.shuffle && x.type !== 'multi')) return '';
    const on = (o.pin && x.shuffle) || (o.excl && x.type === 'multi');
    const t = [o.pin && x.shuffle && 'закреплён', o.excl && x.type === 'multi' && 'исключающий'].filter(Boolean).join(', ');
    return `<button class="btn btn-ghost btn-icon btn-sm opt-more" type="button" data-optmore="${i}" aria-pressed="${!!on}" title="${t ? `Вариант ${t}` : 'Настройки варианта'}" aria-label="Настройки варианта ${i + 1}${t ? `: ${t}` : ''}">${SM.icon(on ? (o.pin && x.shuffle ? 'pushpin' : 'ban') : 'dots')}</button>`;
  };
  const isMulti = (x) => x.type === 'multi' || (x.type === 'images' && !!x.many);
  // an image needs no caption: without one it is known by its number
  const optName = (x, o) => o.t.trim() || (o.pic ? `Изображение ${x.options.filter((k) => k.pic).indexOf(o) + 1}` : '');
  const OPS = {
    choice: { in: 'выбрано', out: 'не выбрано' },
    scale: { min: 'не меньше', max: 'не больше', eq: 'равно' },
    open: { has: 'содержит', no: 'не содержит' },
  };
  const opsOf = (x) => OPS[isChoice(x) ? 'choice' : x.type];
  const allQs = () => [...state.screener, ...state.steps.flatMap((st) => st.qs)];
  const openKey = (o) => (o.kind ? `c${o.id}` : o.id);
  const ownerByKey = (k) => allQs().find((x) => x.id === k) || state.steps.find((st) => `c${st.id}` === k);

  // only what the respondent has surely answered by then: with a random order of videos
  // questions of one video cannot be relied on in another
  function sourcesFor(owner) {
    const until = (list) => (list.includes(owner) ? list.slice(0, list.indexOf(owner)) : list);
    const groups = [{ label: 'Скринер', qs: until(state.screener) }];
    if (!state.screener.includes(owner)) {
      const at = state.steps.findIndex((st) => st === owner || st.qs.includes(owner)), me = state.steps[at];
      const vids = state.steps.map((st, i) => (st.kind === 'video' ? i : -1)).filter((i) => i >= 0);
      const mixed = isShuffled() || isSplit(), limit = mixed && me.kind === 'video' ? vids[0] : at;
      state.steps.slice(0, limit).forEach((st) => {
        if (st.kind === 'video' && (isSplit() || (mixed && vids.at(-1) > at))) return;
        groups.push({ label: st.kind === 'video' ? videoOf(st)?.name || 'Видео' : st.name || 'Опрос', qs: st.qs });
      });
      if (me !== owner) groups.push({ label: me.kind === 'video' ? videoOf(me)?.name || 'Видео' : me.name || 'Опрос', qs: until(me.qs) });
    }
    return groups.map((g) => ({ ...g, qs: g.qs.filter((x) => x.type !== 'matrix') })).filter((g) => g.qs.length);
  }
  const sourceOf = (owner, r) => sourcesFor(owner).flatMap((g) => g.qs).find((x) => x.id === r.ref);
  // a screened-out answer ends the study, so there is nothing to show after it
  const picksOf = (x) => x.options.filter((o) => o.rule !== 'screen' && optName(x, o));
  function ruleOk(x, r) {
    if (!x) return false;
    if (isChoice(x)) return picksOf(x).some((o) => r.val.includes(o.id));
    if (x.type === 'open') return !!r.val.trim();
    return r.val !== '' && (x.scale.mode === 'points' ? points(x.scale).includes(r.val) : r.val >= x.scale.min && r.val <= x.scale.max);
  }
  const condBad = (owner) => !!owner.cond && owner.cond.rules.some((r) => !ruleOk(sourceOf(owner, r), r));
  /* can anybody meet it? A condition is unfolded into alternative sets of facts about answers,
     including what it takes for the asked question itself to be shown; one non-contradictory set is enough */
  const NOT = { in: 'out', out: 'in', min: 'lt', max: 'gt', eq: 'ne', has: 'no', no: 'has' };
  const mul = (a, b) => (a.length * b.length > 4000 ? null : a.flatMap((x) => b.map((y) => [...x, ...y])));
  const all = (list) => list.reduce((a, b) => (a && b ? mul(a, b) : null), [[]]);
  const any = (list) => (list.includes(null) ? null : list.flat());
  const homes = (x) => [state.steps.find((st) => st.qs.includes(x)), x].filter((o) => o?.cond && !condBad(o));
  const meets = (o) => {
    const parts = o.cond.rules.map((r) => { const x = sourceOf(o, r); return all([[[{ x, op: r.op, val: r.val }]], ...homes(x).map(meets)]); });
    return o.cond.join === 'and' ? all(parts) : any(parts);
  };
  const misses = (o) => {
    const parts = o.cond.rules.map((r) => {
      const x = sourceOf(o, r), shown = homes(x);
      return any([all([[[{ x, op: NOT[r.op], val: r.val }]], ...shown.map(meets)]), ...shown.map(misses)]);
    });
    return o.cond.join === 'and' ? any(parts) : all(parts);
  };
  function agree(facts) {
    const by = Map.groupBy ? Map.groupBy(facts, (f) => f.x) : facts.reduce((m, f) => m.set(f.x, [...(m.get(f.x) || []), f]), new Map());
    return [...by].every(([x, fs]) => {
      if (isChoice(x)) {
        const banned = new Set(fs.filter((f) => f.op === 'out').flatMap((f) => f.val)), left = picksOf(x).map((o) => o.id).filter((id) => !banned.has(id)), need = fs.filter((f) => f.op === 'in');
        // a text answer stands instead of an image ("none of these") and cannot be combined
        if (isMulti(x)) {
          const none = x.options.filter(isExcl).map((o) => o.id), rest = left.filter((id) => !none.includes(id));
          return (rest.length > 0 && need.every((f) => f.val.some((id) => rest.includes(id)))) || left.some((id) => none.includes(id) && need.every((f) => f.val.includes(id)));
        }
        return left.some((id) => need.every((f) => f.val.includes(id)));
      }
      if (x.type === 'open') return !fs.some((a) => a.op === 'has' && fs.some((b) => b.op === 'no' && a.val.trim().toLowerCase().includes(b.val.trim().toLowerCase())));
      const s = x.scale, d = s.step, tries = s.mode === 'points' ? points(s) : [s.min, s.max, ...fs.flatMap((f) => [f.val, round(f.val - d), round(f.val + d)])].filter((v) => v >= s.min && v <= s.max);
      return tries.some((v) => fs.every((f) => ({ min: v >= f.val, max: v <= f.val, eq: v === f.val, lt: v < f.val, gt: v > f.val, ne: v !== f.val }[f.op])));
    });
  }
  const possible = (sets) => !sets || sets.some(agree);
  const condDead = (owner) => {
    if (!owner.cond || condBad(owner)) return false;
    const st = owner.kind ? null : state.steps.find((k) => k.qs.includes(owner));
    if (st?.cond && !condBad(st)) return possible(meets(st)) && !possible(all([meets(st), meets(owner)]));
    return !possible(meets(owner));
  };
  const condFail = (owner) => condBad(owner) || condDead(owner);
  const condChip = (owner) => (condBad(owner) ? 'Проверьте условие' : 'Условие невыполнимо');
  // every video is conditional and someone may slip past all of them
  const someSeeNothing = () => {
    const vids = state.steps.filter((st) => st.kind === 'video');
    if (!vids.length || vids.some((st) => !st.cond || condFail(st))) return false;
    const sets = all(vids.map(misses));
    return !!sets && sets.some(agree);
  };
  const newRule = (x) => ({ ref: x?.id ?? null, op: x ? Object.keys(opsOf(x))[0] : '', val: x && isChoice(x) ? [] : '' });
  const isBlank = (r) => !r.val.length && typeof r.val !== 'number';

  const ruleText = (owner, r) => {
    const x = sourceOf(owner, r), name = `«${x.text.trim() || 'Новый вопрос'}»`;
    if (isChoice(x)) return `${name}: ${r.op === 'out' ? 'не ' : ''}${picksOf(x).filter((o) => r.val.includes(o.id)).map((o) => optName(x, o)).join(r.op === 'out' ? ', не ' : ' или ')}`;
    return x.type === 'open' ? `${name} ${OPS.open[r.op]} «${r.val.trim()}»` : `${name}: ${r.op === 'eq' ? '' : `${OPS.scale[r.op]} `}${num(r.val)}`;
  };
  const condText = (owner) => (condBad(owner) ? '' : owner.cond.rules.map((r) => ruleText(owner, r)).join(owner.cond.join === 'and' ? ' и ' : ' или '));
  const condLine = (owner) => {
    const t = owner.cond && condText(owner);
    return `<small class="cond-line" title="${esc(t || '')}" ${t ? '' : 'hidden'}>${SM.icon('split')}<span>Если ${esc(t || '')}</span></small>`;
  };
  const condButton = (owner) => (owner.cond || !sourcesFor(owner).length ? '' : `<button class="chip-btn" type="button" data-addcond>${SM.icon('split')}Условие</button>`);

  function ruleHTML(owner, r, i) {
    const groups = sourcesFor(owner), x = sourceOf(owner, r), many = owner.cond.rules.length > 1;
    const gone = r.ref !== null && !x && allQs().find((k) => k.id === r.ref);
    const lead = x ? '' : `<option value="" selected disabled>${gone ? `Ещё не задан: «${esc(gone.text.trim() || 'Новый вопрос')}»` : r.ref !== null ? 'Вопрос удалён, выберите другой' : 'Выберите вопрос'}</option>`;
    let value = '';
    if (x && isChoice(x)) {
      const picks = picksOf(x);
      value = picks.length ? `<div class="picks" role="group" aria-label="Ответы">${picks.map((o) => `<button class="pick" type="button" data-pick="${o.id}" aria-pressed="${r.val.includes(o.id)}">${o.pic ? `<img alt="" src="${o.pic.src}">` : ''}${esc(optName(x, o))}</button>`).join('')}</div>` : '<span class="hint">У вопроса пока нет вариантов</span>';
    } else if (x?.type === 'open') value = `<input class="input" data-cval value="${esc(r.val)}" placeholder="Слово или фраза" aria-label="Слово или фраза">`;
    else if (x?.scale.mode === 'points') {
      const pts = points(x.scale);
      value = `<select class="select cval-n" data-cval aria-label="Значение">${pts.includes(r.val) ? '' : '<option value="" selected disabled>Оценка</option>'}${pts.map((p) => `<option value="${p}" ${p === r.val ? 'selected' : ''}>${num(p)}</option>`).join('')}</select>`;
    } else if (x) value = `<input class="input cval-n" data-cval type="number" inputmode="decimal" min="${x.scale.min}" max="${x.scale.max}" step="any" value="${r.val}" placeholder="${range(x.scale.min, x.scale.max)}" aria-label="Значение">`;
    return `${i ? `<select class="select cond-join" data-join="${i}" aria-label="Как связаны условия"><option value="and" ${owner.cond.join === 'and' ? 'selected' : ''}>и</option><option value="or" ${owner.cond.join === 'or' ? 'selected' : ''}>или</option></select>` : ''}
      <div class="rule" data-rule-i="${i}">
        <div class="rule-q"><select class="select" data-ref aria-label="Вопрос">${lead}${groups.map((g) => `<optgroup label="${esc(g.label)}">${g.qs.map((k) => `<option value="${k.id}" ${k.id === r.ref && x ? 'selected' : ''}>${esc(k.text.trim()) || 'Новый вопрос'}</option>`).join('')}</optgroup>`).join('')}</select>
          ${many ? `<button class="btn btn-ghost btn-icon btn-sm" type="button" data-delrule aria-label="Убрать эту часть">${SM.icon('x')}</button>` : ''}</div>
        ${x ? `<div class="rule-v"><select class="select" data-op aria-label="Сравнение">${Object.entries(opsOf(x)).map(([k, l]) => `<option value="${k}" ${k === r.op ? 'selected' : ''}>${l}</option>`).join('')}</select>${value}</div>` : ''}
      </div>`;
  }
  const condHTML = (owner) => `<div class="cond">
      <div class="cond-head">${SM.icon('split')}<b>Показать, если</b><button class="btn btn-ghost btn-sm" type="button" data-delcond>Убрать</button></div>
      ${owner.cond.rules.map((r, i) => ruleHTML(owner, r, i)).join('')}
      <p class="hint" data-dead ${condDead(owner) ? '' : 'hidden'}>Эти ответы не могут совпасть, поэтому никто это не увидит. Измените условие</p>
      <div class="cond-foot"><button class="chip-btn" type="button" data-addrule>${SM.icon('plus')}Ещё условие</button>${owner.kind ? '<button class="btn btn-sm" type="button" data-donecond>Готово</button>' : ''}</div>
    </div>`;
  // the condition of a whole step is its first row
  function condTile(st) {
    if (!st.cond) return '';
    if (state.openQ === openKey(st)) return `<div class="cond-tile open">${condHTML(st)}</div>`;
    return `<button class="cond-tile" type="button" data-opencond>${SM.icon('split')}<span>${condBad(st) ? 'Показать, если…' : `Если ${esc(condText(st))}`}</span>${condFail(st) ? chipHTML(condChip(st)) : ''}</button>`;
  }
  const condOwner = (el) => findQ(el).item || state.steps.find((x) => x.id == el.closest('[data-sid]')?.dataset.sid);
  // redraws only the builder and returns focus to the same control
  function refreshCond(owner, focus) {
    const box = $(owner.kind ? `[data-sid="${owner.id}"] .cond-tile .cond` : `[data-q="${owner.id}"] .cond`);
    box.outerHTML = condHTML(owner);
    if (focus) $(owner.kind ? `[data-sid="${owner.id}"] .cond-tile` : `[data-q="${owner.id}"] .cond`).querySelector(focus)?.focus({ preventScroll: true });
    touch();
  }
  const nearest = (owner) => sourcesFor(owner).at(-1)?.qs.at(-1);

  // handled before the rest of the path clicks
  function condClick(t) {
    const hit = (a) => t.closest(`[${a}]`);
    if (!t.closest('.cond, [data-addcond], [data-opencond]')) return false;
    const owner = condOwner(t); if (!owner) return false;
    const i = +(t.closest('[data-rule-i]')?.dataset.ruleI ?? -1), r = owner.cond?.rules[i];
    if (hit('data-addcond')) {
      owner.cond = { join: 'and', rules: [newRule(nearest(owner))], fresh: true };
      state.openQ = openKey(owner); renderPath(); touch();
      $(owner.kind ? `[data-sid="${owner.id}"] [data-ref]` : `[data-q="${owner.id}"] [data-ref]`).focus({ preventScroll: true });
    } else if (hit('data-opencond')) { state.openQ = openKey(owner); renderPath(); $(`[data-sid="${owner.id}"] [data-ref]`).focus({ preventScroll: true }); }
    else if (hit('data-donecond')) { state.openQ = null; renderPath(); touch(); }
    else if (hit('data-delcond')) {
      const was = owner.cond; owner.cond = null; if (owner.kind) state.openQ = null; renderPath(); touch();
      if (!was.rules.every(isBlank)) SM.toast('Условие убрано', { label: 'Вернуть', run: () => { owner.cond = was; renderPath(); touch(); } });
    } else if (hit('data-addrule')) { owner.cond.rules.push(newRule(nearest(owner))); refreshCond(owner, `[data-rule-i="${owner.cond.rules.length - 1}"] [data-ref]`); }
    else if (hit('data-delrule')) { owner.cond.rules.splice(i, 1); refreshCond(owner, '[data-addrule]'); }
    else if (hit('data-pick')) {
      const id = +hit('data-pick').dataset.pick, on = !r.val.includes(id);
      r.val = on ? [...r.val, id] : r.val.filter((x) => x !== id);
      hit('data-pick').setAttribute('aria-pressed', on); touch();
    }
    return true;
  }
  function condChange(el) {
    if (!el.closest('.cond')) return false;
    const owner = condOwner(el), i = +(el.closest('[data-rule-i]')?.dataset.ruleI ?? -1), r = owner.cond.rules[i], d = el.dataset;
    if (d.join) { owner.cond.join = el.value; refreshCond(owner, `[data-join="${d.join}"]`); }
    else if ('ref' in d) { owner.cond.rules[i] = newRule(allQs().find((x) => x.id === +el.value)); refreshCond(owner, `[data-rule-i="${i}"] [data-ref]`); }
    else if ('op' in d) { r.op = el.value; touch(); }
    else if ('cval' in d) { r.val = sourceOf(owner, r).type === 'open' ? el.value : el.value === '' ? '' : round(+el.value); touch(); }
    return true;
  }

  /* ---------- quotas: how many people of each group to collect ----------
     item.quota = { auto: true } splits evenly and follows the options;
     after the first manual edit it is { auto: false, pct: { option id: percent } } */
  // two layouts to compare: the share replaces "Продолжить" in its place (default),
  // or stands in a column of its own next to it: setup.html?quota=column
  const QUOTA_COLUMN = new URLSearchParams(location.search).get('quota') === 'column';
  const canQuota = (x) => x.type === 'single';
  // a new answer gets its share at once, before it is named
  const quotaPicks = (x) => x.options.filter((o) => o.rule !== 'screen');
  const groupName = (o) => o.t.trim() || 'Без названия';
  function quotaShares(x) {
    const picks = quotaPicks(x), n = picks.length;
    return picks.map((o, i) => ({ o, pct: x.quota.auto ? Math.floor(100 / n) + (i < 100 % n ? 1 : 0) : x.quota.pct[o.id] || 0 }));
  }
  const quotaSum = (x) => quotaShares(x).reduce((a, g) => a + g.pct, 0);
  // people per group; rounding never loses anyone
  function quotaPeople(x) {
    const g = quotaShares(x).map((k) => ({ ...k, raw: state.n * k.pct / 100 })).map((k) => ({ ...k, n: Math.floor(k.raw) }));
    if (quotaSum(x) === 100) {
      let left = state.n - g.reduce((a, k) => a + k.n, 0);
      [...g].sort((a, b) => (b.raw - b.n) - (a.raw - a.n)).forEach((k) => { if (left > 0) { k.n++; left--; } });
    }
    return g;
  }
  const stepOf = (x) => state.steps.find((st) => st.qs.includes(x));
  function quotaIssue(x) {
    if (!x.quota) return '';
    if (quotaPicks(x).length < 2) return 'Нужны хотя бы два варианта, которые проходят дальше';
    if (x.cond || stepOf(x)?.cond) return 'Из-за условия вопрос увидят не все, и квоты не наберутся. Уберите условие или квоты';
    if (quotaShares(x).some((g) => g.pct < 1)) return 'Задайте долю каждой группе. Лишнюю можно отсеять в скринере';
    const d = 100 - quotaSum(x);
    return d > 0 ? `Осталось распределить ${d}%` : d < 0 ? `Лишние ${-d}%` : '';
  }
  // the person has already been recorded by then, so the limit is better placed in the screener
  const quotaLate = (x) => { const st = stepOf(x); return !!st && state.steps.slice(0, state.steps.indexOf(st) + 1).some((k) => k.kind === 'video'); };
  const people = (n) => `${SM.fmt(n)} ${SM.plural(n, 'человек', 'человека', 'человек')}`;
  const quotaText = (x) => (x.quota.auto ? `поровну, ${quotaPicks(x).length} ${SM.plural(quotaPicks(x).length, 'группа', 'группы', 'групп')}` : quotaShares(x).map((g) => `${groupName(g.o)} — ${g.pct}%`).join(', '));
  const quotaLine = (x) => {
    const t = x.quota && !quotaIssue(x) ? `Квоты: ${quotaText(x)}` : '';
    return `<small class="cond-line quota-line" title="${esc(t)}" ${t ? '' : 'hidden'}>${SM.icon('users')}<span>${esc(t)}</span></small>`;
  };
  const quotaNote = (x) => quotaIssue(x) || (quotaLate(x) ? 'Лимит сработает уже после видео. Если можно, задайте этот вопрос в скринере' : '');
  // a quota sits in the row of its answer: "Продолжить" is followed by how many to take, "Отсеять" has nothing to count
  const quotaSwitch = (x) => (canQuota(x) ? `<span class="quota-set"><button class="btn btn-ghost btn-sm" type="button" data-even ${x.quota && !x.quota.auto ? '' : 'hidden'}>Поровну</button><label class="quota-switch">Квоты<span class="switch"><input type="checkbox" role="switch" data-quota ${x.quota ? 'checked' : ''}><span></span></span></label></span>` : '');
  function quotaCell(x, o) {
    const g = quotaPeople(x).find((k) => k.o === o); if (!g) return '';
    return `<span class="num-wrap"><input class="input num" data-pct="${o.id}" inputmode="numeric" maxlength="3" value="${g.pct}" aria-label="${esc(groupName(o))}: квота, процент"><i>%</i></span><span class="quota-n">${SM.fmt(g.n)} чел.</span>`;
  }
  // typing keeps focus: numbers around the field change in place
  function refreshQuota(x) {
    const li = $(`[data-q="${x.id}"]`), groups = quotaPeople(x);
    li.querySelectorAll('[data-cell]').forEach((cell) => {
      const g = groups.find((k) => k.o.id === +cell.dataset.cell), i = cell.querySelector('[data-pct]');
      if (!g || !i) { cell.innerHTML = g ? quotaCell(x, g.o) : ''; return; }
      if (document.activeElement !== i) i.value = g.pct;
      cell.querySelector('.quota-n').textContent = `${SM.fmt(g.n)} чел.`;
    });
    li.querySelector('[data-even]').hidden = !!x.quota.auto;
    const note = li.querySelector('[data-quota-note]'); note.textContent = quotaNote(x); note.hidden = !note.textContent;
  }
  function setPct(x, id, raw) {
    if (x.quota.auto) x.quota = { auto: false, pct: Object.fromEntries(quotaShares(x).map((g) => [g.o.id, g.pct])) };
    x.quota.pct[id] = Math.max(0, Math.min(100, parseInt(raw, 10) || 0));
    touch();
  }
  const scrollTo = (el) => el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  // shares typed by hand survive switching off and on again
  function setQuota(x, on) {
    if (on) x.quota ||= x.quotaKept || { auto: true };
    else { x.quotaKept = x.quota; x.quota = null; }
    renderPath(); touch();
  }
  function openQuota(x) {
    state.openQ = x.id; setQuota(x, true);
    const li = $(`[data-q="${x.id}"]`);
    scrollTo(li.querySelector('.opts')); (li.querySelector('[data-pct]') || li.querySelector('[data-quota]')).focus({ preventScroll: true });
  }
  /* ---------- what is still empty ---------- */
  function questionIssue(x) {
    const noText = !x.text.trim();
    const filled = x.options.filter((o) => optName(x, o)).length;
    const noPics = x.type === 'images' && !x.options.some((o) => o.pic);
    const colsBad = x.type === 'matrix' && (x.cols.length < 2 || x.cols.some((o) => !o.t.trim()));
    const badOpts = (isChoice(x) && (noPics || filled < 2 || filled < x.options.length)) || (x.type === 'matrix' && (!filled || filled < x.options.length || colsBad));
    const badCond = condFail(x);
    const allOut = !x.cond && x.options.length > 0 && x.options.every((o) => o.rule === 'screen');
    const badQuota = !!quotaIssue(x);
    if (!noText && !badOpts && !badCond && !badQuota && !allOut) return null;
    return {
      onlyCond: !noText && !badOpts && !allOut && badCond,
      onlyQuota: !noText && !badOpts && !allOut && !badCond,
      chip: !noText && !badOpts ? (allOut ? 'Отсеивает всех' : badCond ? condChip(x) : 'Проверьте квоты') : noText && badOpts ? 'Не заполнен' : noText ? 'Нужен текст' : noPics ? 'Нужны изображения' : x.type === 'matrix' ? (!x.options.length ? 'Нужны строки' : x.cols.length < 2 ? 'Нужны варианты' : 'Пустое поле') : filled < 2 && filled === x.options.length ? 'Нужны варианты' : filled < 2 && x.type !== 'images' ? 'Нужны варианты' : 'Пустой вариант',
    };
  }
  // in page order, so "go to the first one" goes from top to bottom
  const pathIssues = () => [
    ...(state.screener.length ? [] : [{ step: 'screener' }]),
    ...state.screener.filter(questionIssue).map((q) => ({ q })),
    ...state.steps.flatMap((st) => [
      ...(condFail(st) && !(isSplit() && st.kind === 'video') ? [{ cond: st }] : []),
      ...(st.kind === 'survey' && !st.qs.length ? [{ step: st.id }] : st.qs.filter(questionIssue).map((q) => ({ q }))),
    ]),
  ];
  const chipHTML = (text) => `<span class="badge badge-todo" data-todo><i></i>${text}</span>`;
  // a question being written for the first time is left in peace
  const shownIssue = (item) => {
    const now = questionIssue(item);
    return state.openQ === item.id && (!item.seen || now?.onlyQuota || (item.cond?.fresh && now?.onlyCond)) ? null : now;
  };
  // decorates the path in place: typing must not lose focus
  function markIssues() {
    document.querySelectorAll('.path .q').forEach((li) => {
      const item = listOf(li.dataset.g)?.find((x) => x.id == li.dataset.q); if (!item) return;
      const open = state.openQ === item.id, is = shownIssue(item);
      const tags = li.querySelector('.q-tags'), old = tags.querySelector('[data-todo]');
      if (!is) old?.remove();
      else if (old?.textContent !== is.chip) { old?.remove(); tags.insertAdjacentHTML('afterbegin', chipHTML(is.chip)); }
      [['.cond-line:not(.quota-line)', condLine], ['.quota-line', quotaLine]].forEach(([sel, make]) => {
        const line = li.querySelector(sel), html = make(item);
        if (line.outerHTML !== html) line.outerHTML = html;
      });
      if (open && item.quota) refreshQuota(item);
    });
    const emptyHead = (head, on) => {
      const old = head.querySelector(':scope > [data-todo]');
      if (!on) old?.remove();
      else if (!old) (head.querySelector('[data-pic], [data-delstep]') || head.lastElementChild).insertAdjacentHTML(head.matches('.sc-head') ? 'beforebegin' : 'afterend', chipHTML('Нет вопросов'));
    };
    // an empty screener is told once, by the badge in the step header
    state.steps.forEach((st) => { const h = $(`[data-sid="${st.id}"] .sc-head`); if (h) emptyHead(h, st.kind === 'survey' && !st.qs.length); });
    const opened = ownerByKey(state.openQ), dead = $('.q.open [data-dead], .cond-tile.open [data-dead]');
    if (dead && opened?.cond) dead.hidden = !condDead(opened);
    $('#pathNote').hidden = isSplit() || !someSeeNothing();
    const n = issuesOn(2), b = $('#pathTodo');
    b.hidden = !n; b.lastElementChild.textContent = state.screener.length ? `Осталось заполнить: ${n}` : 'Нужен хотя бы один вопрос';
    renderNav();
  }
  // which wizard step holds an issue
  const issueStep = (i) => (i.step === 'screener' || (i.q && state.screener.includes(i.q)) || (i.cond && i.cond.kind === 'video') ? 2 : 4);
  function goToIssue(only) {
    const first = pathIssues().find((i) => !only || issueStep(i) === only); if (!first) return false;
    if (state.wstep !== issueStep(first)) goStep(issueStep(first), true);
    if (first.cond) { state.openQ = openKey(first.cond); renderPath(); }
    if (first.q) { first.q.seen = true; state.openQ = first.q.id; renderPath(); }
    const box = first.cond ? $(`[data-sid="${first.cond.id}"] .cond-tile`) : first.q ? $(`[data-q="${first.q.id}"]`) : $(`[data-lib="${first.step}"]`);
    box.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const badRule = (o) => { const i = Math.max(0, o.cond.rules.findIndex((r) => !ruleOk(sourceOf(o, r), r))); return box.querySelector(`[data-rule-i="${i}"] [data-cval], [data-rule-i="${i}"] [data-pick]`) || box.querySelector(`[data-rule-i="${i}"] [data-ref]`); };
    (first.cond ? badRule(first.cond) : first.q && questionIssue(first.q).onlyCond ? badRule(first.q) : first.q && questionIssue(first.q).onlyQuota ? box.querySelector('[data-pct]') || box.querySelector('[data-quota]') : first.q ? [...box.querySelectorAll('[data-k="text"], .opt:not(.opt-img) [data-opt], .mx [data-opt], .mx [data-col]')].find((i) => !i.value.trim()) || box.querySelector('[data-addimg]') || box.querySelector('[data-rule]') || box.querySelector('[data-addopt]') || box.querySelector('[data-addcol]') : box)?.focus({ preventScroll: true });
    return true;
  }
  $('#pathTodo').addEventListener('click', () => goToIssue(2));

  let lastOpen = null;
  function renderPath() {
    syncMode();
    if (lastOpen && lastOpen !== state.openQ) {
      const left = ownerByKey(lastOpen);
      if (left && !left.kind) left.seen = true;
      if (left?.cond) { // a condition nobody started to fill in leaves no trace
        if (left.cond.fresh && left.cond.rules.every(isBlank)) { left.cond = null; setTimeout(renderSummary, 0); } else left.cond.fresh = false;
      }
    }
    lastOpen = state.openQ;
    const usedTpl = new Set(state.screener.map((x) => x.tpl).filter(Boolean));
    const vids = state.steps.filter((st) => st.kind === 'video');
    const nq = state.screener.length;
    // the same list is drawn by step: 2 is the screener and who sees what, 4 is everything after the camera
    $('#path').innerHTML = `
      <li class="stage flat">
        ${qList(state.screener, 'screener')}
        <div class="add-row">
          ${Object.entries(TEMPLATES).map(([k, t]) => `<button class="chip-btn tpl" data-tpl="${k}" aria-pressed="${usedTpl.has(k)}" title="${usedTpl.has(k) ? 'Убрать из скринера' : 'Добавить в скринер'}">${SM.icon(t.icon)}${t.label}</button>`).join('')}
          <button class="chip-btn" data-lib="screener">${SM.icon('plus')}Свой вопрос</button>
        </div>
      </li>
      ${vids.length ? `<li class="stage flat vc-stage">
        <div class="stage-head"><h3>Условия показа видео</h3>${viewsOf().max > 1 ? `<label class="shuffle">Случайный порядок<span class="switch"><input type="checkbox" role="switch" data-order ${state.shuffle ? 'checked' : ''}><span></span></span></label>` : ''}</div>
        ${vids.length > 1 ? `<div class="vc-mode"><div class="seg" role="group" aria-label="Сколько видео смотрит каждый">
          <button type="button" data-one="0" aria-pressed="${!state.one}">Все видео</button>
          <button type="button" data-one="1" aria-pressed="${state.one}">Одно видео на человека</button></div>
          ${state.one ? '<p class="hint">Кто прошёл скринер, попадает в группы по очереди</p>' : ''}</div>` : ''}
        <div class="vc-list">${vids.map(videoCondHTML).join('')}</div>
        <button class="chip-btn vc-add" type="button" data-addvideo>${SM.icon('plus')}Добавить видео</button>
      </li>` : ''}`;
    $('#path2').innerHTML = `
      ${extraSteps().map((st) => (st.kind === 'survey' ? surveyHTML(st) : stepHTML(st))).join('')}
      ${state.steps.some((st) => st.kind === 'survey') ? '' : `<li class="flat-survey"><div class="sc-add"><button class="chip-btn" data-lib="new">${SM.icon('plus')}Вопрос</button></div></li>`}`;
    markIssues();
  }

  const lib = $('#lib');
  function onPath(...a) { ['#path', '#path2'].forEach((k) => $(k).addEventListener(...a)); }
  let libTarget = 'screener';
  lib.innerHTML = `<h4>Тип вопроса</h4>` + Object.entries(Q_TYPES).map(([k, t]) =>
    `<button class="menu-item" role="menuitem" data-type="${k}"><span class="ico ico-sm">${SM.icon(t.icon)}</span><span>${t.label}<small>${t.hint}</small></span></button>`).join('');
  document.body.append(lib);
  lib.style.position = 'absolute';
  const optMenu = Object.assign(document.createElement('div'), { className: 'pop opt-menu', id: 'optMenu', role: 'menu' });
  document.body.append(optMenu);
  let optFor = null;
  optMenu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-flag]'); if (!b || !optFor) return;
    const { item, o } = optFor; o[b.dataset.flag] = !o[b.dataset.flag];
    optMenu.classList.remove('open'); renderPath(); touch();
    $(`[data-q="${item.id}"] [data-optmore="${item.options.indexOf(o)}"]`)?.focus({ preventScroll: true });
  });
  function popAt(menu, btn) {
    if (menu.classList.contains('open')) { menu.classList.remove('open'); return; }
    menu.classList.add('open'); // a closed menu has no size, so open first, then place
    const r = btn.getBoundingClientRect();
    menu.style.top = `${r.bottom + window.scrollY + 6}px`; menu.style.left = `${Math.max(8, Math.min(r.left, document.documentElement.clientWidth - menu.offsetWidth - 8))}px`;
    menu.style.setProperty('--origin', 'top left');
    menu.style.setProperty('--origin', btn.getBoundingClientRect().left > document.documentElement.clientWidth / 2 ? 'top right' : 'top left');
    if (menu === optMenu) menu.style.left = `${Math.max(8, btn.getBoundingClientRect().right - menu.offsetWidth)}px`;
    [lib, $('#addMenu'), optMenu].forEach((m) => { if (m !== menu) m.classList.remove('open'); });
  }

  window.addEventListener('resize', () => [lib, $('#addMenu'), $('#optMenu')].forEach((m) => m.classList.remove('open')));

  function addSurvey(at) {
    const st = { id: uid++, kind: 'survey', name: 'Опрос', qs: [] };
    state.steps.splice(at, 0, st); renderPath(); touch();
    const b = $(`[data-sid="${st.id}"] [data-lib]`); scrollTo(b); b.focus({ preventScroll: true });
  }

  const tplKept = {};
  const findQ = (el) => {
    const li = el.closest('[data-q]'); if (!li) return {};
    const arr = listOf(li.dataset.g);
    return { arr, item: arr.find((x) => x.id == li.dataset.q), li };
  };

  onPath('click', (e) => {
    const t = e.target;
    if (t.closest('[data-tpl]')) {
      const k = t.closest('[data-tpl]').dataset.tpl;
      // a toggle: off keeps the question as it was edited, on brings it back to its place
      const at = state.screener.findIndex((x) => x.tpl === k);
      if (at >= 0) { const [x] = state.screener.splice(at, 1); tplKept[k] = { x, at }; if (state.openQ === x.id) state.openQ = null; }
      else if (tplKept[k]) { state.screener.splice(Math.min(tplKept[k].at, state.screener.length), 0, tplKept[k].x); delete tplKept[k]; }
      else state.screener.push(q(TEMPLATES[k], k));
      renderPath(); touch(); $(`[data-tpl="${k}"]`).focus(); return;
    }
    if (t.closest('[data-lib]')) {
      const btn = t.closest('[data-lib]'); libTarget = btn.dataset.lib;
      lib.querySelector('[data-type=open]').hidden = libTarget === 'screener'; // the screener sorts people by exact answers
      e.stopPropagation(); popAt(lib, btn); return;
    }
    const md = t.closest('[data-one]');
    if (md) {
      const one = md.dataset.one === '1'; if (one === state.one) return;
      state.one = one; state.openQ = null; renderPath(); touch(); $(`[data-one="${+one}"]`).focus({ preventScroll: true }); return;
    }
    if (t.closest('[data-samplevideo]')) { addVideo(FILE_POOL[state.videos.length % FILE_POOL.length], state.steps.length); return; }
    const av = t.closest('[data-addvideo]'); if (av) { pick(av.dataset.addvideo === 'end' ? state.steps.length : null); return; }
    if (t.closest('[data-addsurvey]')) {
      addSurvey(state.steps.length); return;
    }
    if (t.closest('[data-delstep]')) { removeStep(state.steps.find((x) => x.id == t.closest('[data-sid]').dataset.sid)); return; }
    if (picClick(t) || condClick(t)) return;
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
    if (t.closest('[data-delq]')) {
      const at = arr.indexOf(item); arr.splice(at, 1);
      const st = state.steps.find((k) => k.qs === arr), si = st ? state.steps.indexOf(st) : -1;
      const drop = st?.kind === 'survey' && !arr.length && !st.cond && !st.pic; // a survey with nothing in it is no survey
      if (drop) state.steps.splice(si, 1);
      renderPath(); touch();
      if (item.text.trim() || drop) SM.toast('Вопрос удалён', { label: 'Вернуть', run: () => { if (drop) state.steps.splice(si, 0, st); arr.splice(at, 0, item); renderPath(); touch(); } });
      return;
    }
    if (t.closest('[data-even]')) { item.quota = { auto: true }; touch(); $(`[data-q="${item.id}"] [data-pct]`)?.focus({ preventScroll: true }); return; }
    if (t.closest('[data-addimg]')) {
      pickPics(true, (pics) => {
        const at = item.options.findIndex((o) => o.none); // text answers stay below the images
        item.options.splice(at < 0 ? item.options.length : at, 0, ...pics.map((pic) => ({ ...newOpt(), pic })));
        renderPath(); touch(); $(`[data-q="${item.id}"] [data-addimg]`)?.focus({ preventScroll: true });
      });
      return;
    }
    const op = t.closest('[data-optpic]');
    if (op) { const o = item.options[+op.dataset.optpic]; pickPics(false, ([pic]) => { o.pic = pic; renderPath(); touch(); }); return; }
    if (t.closest('[data-shuffle]')) { item.shuffle = !item.shuffle; renderPath(); touch(); $(`[data-q="${item.id}"] [data-shuffle]`).focus({ preventScroll: true }); return; }
    const om = t.closest('[data-optmore]');
    if (om) {
      const o = item.options[+om.dataset.optmore];
      optMenu.innerHTML = [item.shuffle && ['pin', 'pushpin', 'Закрепить на месте', 'Не перемешивается'], item.type === 'multi' && ['excl', 'ban', 'Исключающий', 'Снимает остальные ответы']].filter(Boolean)
        .map(([k, ic, l, h]) => `<button class="menu-item" role="menuitemcheckbox" aria-checked="${!!o[k]}" data-flag="${k}"><span class="ico ico-sm">${SM.icon(ic)}</span><span>${l}<small>${h}</small></span><span class="tick">${SM.icon('check')}</span></button>`).join('');
      optFor = { item, o }; e.stopPropagation(); popAt(optMenu, om); return;
    }
    if (t.closest('[data-addtext]')) { item.options.push({ ...newOpt(), none: true }); renderPath(); focusLastOpt(); touch(); return; }
    if (t.closest('[data-addcol]')) { item.cols.push(newOpt()); renderPath(); const a = document.querySelectorAll('.q.open [data-col]'); a[a.length - 1]?.focus(); touch(); return; }
    if (t.closest('[data-delcol]')) { item.cols.splice(+t.closest('[data-delcol]').dataset.delcol, 1); renderPath(); touch(); return; }
    if (t.closest('[data-addopt]')) { item.options.push(newOpt()); renderPath(); focusLastOpt(); touch(); return; }
    if (t.closest('[data-delopt]')) {
      const at = +t.closest('[data-delopt]').dataset.delopt, [o] = item.options.splice(at, 1); renderPath(); touch();
      if (o.pic) SM.toast('Изображение удалено', { label: 'Вернуть', run: () => { item.options.splice(at, 0, o); renderPath(); touch(); } });
      return;
    }
  });
  onPath('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('.grow')) { e.preventDefault(); return; } // wraps, but stays one line of text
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
  onPath('input', (e) => {
    if ('sname' in e.target.dataset) { state.steps.find((x) => x.id == e.target.closest('[data-sid]').dataset.sid).name = e.target.value; touch(); return; }
    if (e.target.closest('.cond')) { if (e.target.matches('input')) condChange(e.target); return; }
    if ('share' in e.target.dataset) { setShare(vidSteps().find((x) => x.id == e.target.closest('[data-sid]').dataset.sid), e.target.value); return; }
    const { item, li } = findQ(e.target); if (!item) return;
    if (e.target.matches('.grow') && e.target.value.includes('\n')) e.target.value = e.target.value.replace(/\s*\n\s*/g, ' ');
    if (e.target.dataset.pct) { setPct(item, e.target.dataset.pct, e.target.value); return; }
    if (e.target.dataset.k === 'text') { item.text = e.target.value; li.querySelector('.q-title').textContent = item.text || 'Новый вопрос'; }
    if (e.target.dataset.end) {
      item.scale[e.target.dataset.end] = e.target.value;
      li.querySelector('.scale-demo [inert]').innerHTML = scaleAnswer(item.scale, 'demo');
    }
    if (e.target.dataset.opt) item.options[+e.target.dataset.opt].t = e.target.value;
    if (e.target.dataset.col) item.cols[+e.target.dataset.col].t = e.target.value;
    touch();
  });
  onPath('change', (e) => {
    if ('order' in e.target.dataset) { state.shuffle = e.target.checked; renderPath(); touch(); $('[data-order]').focus({ preventScroll: true }); return; }
    if (e.target.closest('.cond')) { if (e.target.matches('select')) condChange(e.target); return; }
    if ('share' in e.target.dataset) {
      const st = vidSteps().find((x) => x.id == e.target.closest('[data-sid]').dataset.sid);
      if (st.n < 10) setShare(st, 10);
      e.target.value = st.n; return;
    }
    const { item } = findQ(e.target); if (!item) return;
    if (e.target.dataset.scale) {
      setField(item, e.target.dataset.scale, e.target.value);
      refreshScale(item);
      return;
    }
    if ('many' in e.target.dataset) { item.many = e.target.checked; renderPath(); touch(); $(`[data-q="${item.id}"] [data-many]`).focus({ preventScroll: true }); return; }
    if ('quota' in e.target.dataset) { setQuota(item, e.target.checked); $(`[data-q="${item.id}"] [data-quota]`).focus({ preventScroll: true }); return; }
    if (!e.target.dataset.rule) return;
    item.options[+e.target.dataset.rule].rule = e.target.value; renderPath(); touch();
  });
  lib.addEventListener('click', (e) => {
    const b = e.target.closest('[data-type]'); if (!b) return;
    const type = b.dataset.type;
    if (libTarget === 'new') { const st = { id: uid++, kind: 'survey', name: 'Опрос', qs: [] }; state.steps.push(st); libTarget = st.id; }
    const item = { id: uid++, type, text: '', options: type === 'matrix' ? [newOpt(), newOpt(), newOpt()] : ['single', 'multi'].includes(type) ? [newOpt(), newOpt()] : [], ...(type === 'matrix' && { cols: [newOpt(), newOpt(), newOpt()] }), ...(type === 'scale' && { scale: newScale() }), ...(type === 'open' && { minLen: 0 }) };
    listOf(libTarget).push(item); state.openQ = item.id;
    lib.classList.remove('open'); renderPath(); focusOpen(); touch();
  });
  document.addEventListener('click', (e) => { [lib, $('#addMenu'), $('#optMenu')].forEach((m) => { if (!m.contains(e.target)) m.classList.remove('open'); }); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') [lib, $('#addMenu'), $('#optMenu')].forEach((m) => m.classList.remove('open')); });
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

  /* ---------- 3. audience and cost ---------- */
  /* how many people: every video needs 100 viewers. Without conditions everyone sees every video
     in turn, so 100 is enough; when videos go to different groups, each group needs its own 100.
     A first rule until the real one is agreed with Stepan */
  const vidSteps = () => state.steps.filter((st) => st.kind === 'video');
  const groupsOf = () => vidSteps().filter((st) => st.cond).length;
  // a video without a condition is one more group: everyone, besides those picked by conditions
  const minN = () => { if (isSplit()) return MIN_PER_VIDEO * vidSteps().length; const g = groupsOf(), free = vidSteps().length - g; return MIN_PER_VIDEO * (g ? g + (free ? 1 : 0) : 1); };
  const isLow = () => (isSplit() ? vidSteps().some((st) => st.n < MIN_PER_VIDEO) : state.n < minN());
  const nRange = $('#nRange'), nInput = $('#n');
  const setN = (v, from) => {
    v = Math.max(0, Math.round(v));
    if (isSplit()) spread(v);
    else if (from) state.nTouched = true;
    state.n = v;
    if (from !== 'range') nRange.value = Math.min(1000, v);
    if (from !== 'input') nInput.value = v;
    renderTarget(); touch();
  };
  // until the person sets the number, it follows the recommendation
  const followMin = () => { syncMode(); if (!isSplit() && !state.nTouched && state.n !== minN()) { state.n = minN(); nRange.value = state.n; nInput.value = state.n; } };
  function renderTarget() {
    const g = groupsOf(), min = minN(), vids = vidSteps().length;
    const cut = (st) => { const t = videoOf(st).name.trim() || 'Без названия'; return `«${t.length > 24 ? `${t.slice(0, 23)}…` : t}»`; };
    refreshShares();
    $('#nHint').textContent = (isSplit() ? `Рекомендуем от ${SM.fmt(min)}, по ${MIN_PER_VIDEO} на видео. ${vids === 2 ? `Группа 1 смотрит ${cut(vidSteps()[0])}, группа 2 — ${cut(vidSteps()[1])}` : 'Каждая группа смотрит своё видео'}`
      : g ? `Рекомендуем от ${SM.fmt(min)}: видео смотрят разные группы, каждой нужно ${MIN_PER_VIDEO} человек`
      : vids > 1 ? `Рекомендуем от ${MIN_PER_VIDEO}: все смотрят все видео ${isShuffled() ? 'в случайном порядке' : 'по очереди, как вы их расположили'}` : `Рекомендуем от ${MIN_PER_VIDEO}: меньше — эмоции могут быть неустойчивыми`);
    const low = isLow(), few = isSplit() ? vidSteps().filter((st) => st.n < MIN_PER_VIDEO) : [], w = $('#nWarn');
    w.hidden = !low;
    if (low) w.innerHTML = `${SM.icon('alert')}<span>${few.length ? `Меньше ${MIN_PER_VIDEO} человек на ${few.length === 1 ? esc(cut(few[0])) : `${few.length} видео`}` : 'Меньше рекомендуемого'}. Результаты по эмоциям могут быть неустойчивыми</span><button class="link-btn" type="button" data-setmin>Поставить ${SM.fmt(few.length ? MIN_PER_VIDEO : min)}</button>`;
    nInput.classList.toggle('warn', low);
  }
  nRange.addEventListener('input', () => setN(+nRange.value, 'range'));
  nInput.addEventListener('input', () => setN(+nInput.value || 0, 'input'));
  nInput.addEventListener('change', () => { if (state.n < 50) setN(50, 'input'); nInput.value = state.n; });
  $('#nWarn').addEventListener('click', (e) => { if (e.target.closest('[data-setmin]')) {
    if (isSplit()) { vidSteps().forEach((st) => { st.n = Math.max(st.n, MIN_PER_VIDEO); st.w = st.n; }); touch(); } else setN(minN(), 'button');
    nInput.focus();
  } });

  /* how many videos one person watches. Without conditions everyone watches all of them, in order or shuffled.
     With conditions the screener splits people, so we look for the largest set of videos one person can get */
  function viewsOf() {
    if (isSplit()) return { max: 1, min: 1 };
    const vids = vidSteps(), cond = vids.filter((st) => st.cond), free = vids.length - cond.length;
    const good = cond.filter((st) => !condFail(st)); // an unfinished condition counts as a group of its own
    const seen = [];
    if (good.length <= 6) {
      for (let m = 0; m < 1 << good.length; m++) {
        const sets = all(good.map((st, i) => (m >> i & 1 ? meets(st) : misses(st))));
        if (!sets || sets.some(agree)) seen.push([...Array(good.length).keys()].filter((i) => m >> i & 1).length);
      }
    } else seen.push(0, good.length);
    const most = free + Math.max(cond.length ? 1 : 0, ...seen);
    // someone who gets no video at all is a mistake, the note above says so
    return { max: Math.max(1, most), min: Math.max(1, free + Math.min(...seen, most)) };
  }
  /* the price: people × videos each of them watches. What the platforms take for people is a separate sum */
  function costOf() {
    const { max, min } = viewsOf();
    return { perHead: max, upTo: min < max, total: state.n * max * PRICE.view };
  }

  const tile = (t, inner) => `<span class="logo-tile" style="background:${t[0]};color:${t[1]}">${inner}</span>`;
  const srcTile = (s) => tile(s.tile, s.mark || SM.icon(s.icon));
  const picked = () => SOURCES.filter((s) => state.sources.has(s.id));
  const pickedPanels = () => picked().filter((s) => QUOTES[s.id]);
  // anything but the own link: people cost money and the price is known only from the platforms
  const paidPeople = () => picked().some((s) => s.id !== 'own');
  const names = (list) => list.map((s) => s.name).join(', ').replace(/, ([^,]+)$/, ' и $1');
  function srcNote() {
    const own = state.sources.has('own'), sm = state.sources.has('sm'), panels = pickedPanels();
    if (!state.sources.size) return 'Можно выбрать несколько вариантов';
    const us = panels.length ? `Договоримся с ${panels.length > 1 ? 'площадками' : 'площадкой'} ${names(panels)}${sm ? ', при нехватке людей подключим другие' : ''}` : sm ? 'Сами подберём площадки под ваш скринер' : '';
    return [us && `${us}. Цену согласуем с вами до начала сбора`, own && 'Свою ссылку рассылаете сами, она появится после запуска'].filter(Boolean).join('. ');
  }
  function renderSources() {
    $('#sources').innerHTML = SOURCES.map((s) => `
      <button class="src" type="button" data-src="${s.id}" aria-pressed="${state.sources.has(s.id)}">
        ${srcTile(s)}<b>${s.name}</b><span class="tick">${SM.icon('check')}</span>
      </button>`).join('');
    $('#srcNote').textContent = srcNote();
  }
  $('#sources').addEventListener('click', (e) => {
    const b = e.target.closest('[data-src]'); if (!b) return;
    const id = b.dataset.src, on = !state.sources.has(id);
    state.sources[on ? 'add' : 'delete'](id);
    b.setAttribute('aria-pressed', on); $('#srcNote').textContent = srcNote(); touch();
  });

  /* ---------- what is left before launch: only what blocks it, never the step names again ---------- */
  const issuesOn = (n) => pathIssues().filter((i) => issueStep(i) === n).length;
  const checks = () => {
    const ready = state.videos.filter((v) => v.progress >= 1).length, total = state.videos.length;
    const c = costOf(), scr = issuesOn(2), srv = issuesOn(4);
    const items = [
      !state.name && { text: 'Назовите исследование', step: 1, focus: 'name' },
      !total ? { text: 'Загрузите видео', step: 1 } : ready < total && { text: total > 1 ? `Загружаем видео: ${ready} из ${total}` : 'Загружаем видео', step: 1 },
      !state.screener.length ? { text: 'Добавьте вопросы в скринер', step: 2 } : scr && { text: `Скринер: осталось заполнить ${scr}`, step: 2 },
      !state.sources.size && { text: 'Выберите, откуда респонденты', step: 3 },
      c.total > BALANCE && { text: `Не хватает ${rub(c.total - BALANCE)} на балансе`, step: 2 },
      srv && { text: `Опрос: осталось заполнить ${srv}`, step: 4 },
    ].filter(Boolean);
    const warns = isLow() ? [{ text: isSplit() ? `Меньше ${MIN_PER_VIDEO} человек на видео` : `Выборка меньше рекомендуемой (${SM.fmt(minN())})`, step: 2 }] : [];
    return { cost: c, ready, items, warns, ok: !items.length };
  };
  function renderSummary() {
    followMin();
    const { cost: c, items, warns, ok } = checks();
    markIssues(); renderTarget();
    const li = (i, cls) => `<li class="${cls}"><span class="c">${SM.icon(cls === 'warn' ? 'alert' : 'check')}</span><button class="link-btn" type="button" data-gostep="${i.step}" ${i.focus ? `data-focus="${i.focus}"` : ''}>${i.text}</button></li>`;
    $('#checklist').innerHTML = ok && !warns.length ? `<li class="ok"><span class="c">${SM.icon('check')}</span><span>Всё готово к запуску</span></li>`
      : items.map((i) => li(i, '')).join('') + warns.map((i) => li(i, 'warn')).join('');
    $('#launchBtn').setAttribute('aria-disabled', String(!ok));
    if ($('#mNext').innerHTML) syncBar();
    const none = !state.videos.length, dash = '<b class="dash">—</b>';
    $('#costBox').innerHTML = none ? `
      <div class="cost-row"><span>Респонденты</span>${dash}</div>
      <div class="cost-row"><span>Видео на человека</span>${dash}</div>
      <div class="cost-row"><span>Обработка видео</span>${dash}</div>
      <div class="cost-total"><span>Стоимость</span><b class="dash">—</b></div>
      <p class="hint">Посчитаем, когда загрузите видео</p>` : `
      <div class="cost-row"><span>Респонденты</span><b>${SM.fmt(state.n)}</b></div>
      <div class="cost-row"><span>Видео на человека</span><b>${c.upTo ? 'до ' : ''}${c.perHead}</b></div>
      <div class="cost-row"><span>Обработка видео</span><b>${c.upTo ? 'до ' : ''}${rub(c.total)}</b></div>
      <div class="cost-total"><span>Стоимость</span><b>${c.upTo ? 'до ' : ''}<span>${rub(c.total)}</span></b></div>
      <p class="hint">Зарезервируем при запуске, спишем только за тех, кто досмотрел до конца</p>`;
    $('#peopleCost').hidden = !paidPeople();
    renderNav();
  }
  $('#checklist').addEventListener('click', (e) => {
    const b = e.target.closest('[data-gostep]'); if (!b) return;
    const n = +b.dataset.gostep;
    if ((n === 2 || n === 4) && goToIssue(n)) return;
    goStep(n);
    if (b.dataset.focus) { $('#' + b.dataset.focus).classList.add('invalid'); $('#' + b.dataset.focus).focus(); }
  });

  /* ---------- one page: the list on the left goes to a block, nothing is locked ---------- */
  const STEPS = [
    { n: 1, title: 'Основное и видео', sec: 's-video', icon: 'film' },
    { n: 2, title: 'Скринер', sec: 's-screen', icon: 'filter' },
    { n: 4, title: 'Опрос', sec: 's-survey', icon: 'list' },
    { n: 3, title: 'Откуда респонденты', sec: 's-audience', icon: 'users' },
  ].filter((s) => SURVEY || s.n !== 4);
  $('#s-survey').hidden = !SURVEY;
  const seenSteps = new Set([1, 2, 3, 4]);
  function stepStatus(n) {
    if (n === 1) {
      const t = state.videos.length, ok = !!state.name && t > 0 && state.videos.every((v) => v.progress >= 1);
      return { ok, sub: t ? `${t} видео` : 'Видео не загружено' };
    }
    if (n === 2) { const k = issuesOn(2), q = state.screener.length; return { ok: q > 0 && !k, todo: k || isLow(), sub: k ? `Осталось: ${k}` : `${q} ${SM.plural(q, 'вопрос', 'вопроса', 'вопросов')}, ${SM.fmt(state.n)} чел.` }; }
    if (n === 3) { const p = picked(); return { ok: p.length > 0, sub: !p.length ? 'Не выбрано' : p.length > 1 ? `Выбрано: ${p.length}` : p[0].name }; }
    const k = issuesOn(4), q = state.steps.reduce((a, st) => a + st.qs.length, 0);
    return { ok: !k, todo: k, sub: k ? `Осталось: ${k}` : q ? `${q} ${SM.plural(q, 'вопрос', 'вопроса', 'вопросов')}` : 'Необязательно' };
  }
  const nav = $('#wizNav');
  const renderNext = () => syncBar();
  /* phone: one bar at the bottom with the cost and the launch; the sum opens the checks */
  function syncBar() {
    const mn = $('#mNext'), { items, warns, ok } = checks();
    mn.innerHTML = inPrep ? 'К подготовке' : `${SM.icon('rocket')}Запустить`; mn.setAttribute('aria-disabled', String(!ok));
    $('#mBack').hidden = true;
    $('#mCost').textContent = state.videos.length ? rub(costOf().total) : 'Стоимость —';
    const k = items.length + warns.length;
    $('#mState').textContent = k ? `${k} ${SM.plural(k, 'замечание', 'замечания', 'замечаний')} перед запуском` : 'Всё готово к запуску';
    $('#mState').classList.toggle('todo', !!k);
  }
  const sheet = $('#sumSheet'), scrim = $('#sheetScrim');
  const setSheet = (open) => {
    sheet.classList.toggle('open', open); scrim.hidden = !open; $('#mSum').setAttribute('aria-expanded', open);
    document.documentElement.classList.toggle('sheet-lock', open);
  };
  $('#mSum').addEventListener('click', () => setSheet(!sheet.classList.contains('open')));
  scrim.addEventListener('click', () => setSheet(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheet.classList.contains('open')) setSheet(false); });
  sheet.addEventListener('click', (e) => { if (e.target.closest('[data-gostep]')) setSheet(false); });
  $('#mNext').addEventListener('click', () => $('#launchBtn').click());
  // blocks and what is inside them: videos, questions. A dot marks what is left to fill
  const olText = (x) => esc(x.text.trim() || Q_TYPES[x.type].label);
  function renderNav() {
    renderNext();
    const survey = state.steps.find((st) => st.kind === 'survey');
    const qsOf = (list) => list.length ? `<ol class="ol-qs">${list.map((x) => `<li class="ol-q"><button class="ol-go" type="button" data-goq="${x.id}" ${state.openQ === x.id ? 'aria-current="true"' : ''}><span>${olText(x)}</span>${shownIssue(x) ? '<i class="ol-dot"></i>' : ''}</button></li>`).join('')}</ol>` : '';
    const sub = (n) => {
      if (n === 1) return state.videos.length ? `<ol class="ol-qs">${state.videos.map((v) => `<li class="ol-q"><button class="ol-go" type="button" data-gostep="1"><span>${esc(v.name)}</span></button></li>`).join('')}</ol>` : '';
      if (n === 2) return qsOf(state.screener);
      if (n === 4) return survey ? qsOf(survey.qs) : '';
      return '';
    };
    const html = `<ol class="ol">${STEPS.map(({ n, title, icon }) => {
      if (n === 4 && !survey) return `<li class="ol-step"><button class="ol-add" type="button" data-ol-survey>${SM.icon('plus')}Опрос</button></li>`;
      const st = stepStatus(n), dot = st.todo || ((n === 1 || n === 3) && !st.ok) || (n === 2 && !state.screener.length);
      return `<li class="ol-step"><button class="ol-go" type="button" data-gostep="${n}" ${n === state.wstep ? 'aria-current="true"' : ''}>${SM.icon(icon)}<span>${title}</span>${dot ? '<i class="ol-dot"></i>' : ''}</button>${sub(n)}</li>`;
    }).join('')}</ol>`;
    if (nav.dataset.html !== html) { nav.innerHTML = html; nav.dataset.html = html; }
  }
  nav.addEventListener('click', (e) => {
    const q = e.target.closest('[data-goq]');
    if (q) { state.openQ = +q.dataset.goq; renderPath(); renderNav(); const el = $(`[data-q="${q.dataset.goq}"]`); el && scrollTo(el); return; }
    if (e.target.closest('[data-ol-survey]')) { e.stopPropagation(); goStep(4); setTimeout(() => $('#path2 [data-lib]')?.click(), 350); }
  });
  const tryStep = (n) => goStep(n);
  function goStep(n, quiet) {
    state.wstep = n;
    renderPath(); renderSummary();
    if (!quiet) {
      const sec = $(`#${STEPS.find((x) => x.n === n).sec}`);
      sec.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    }
  }
  // the block on screen is the current one in the list
  const spy = new IntersectionObserver((es) => {
    const vis = es.filter((x) => x.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
    if (!vis) return;
    const n = +vis.target.dataset.step; if (n === state.wstep) return;
    state.wstep = n; renderNav();
  }, { rootMargin: '-90px 0px -60% 0px' });
  document.querySelectorAll('.wiz-sec').forEach((x) => spy.observe(x));
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-explain]'); if (!b) return;
    const box = b.closest('.wiz-sec').querySelector('.explain'), o = box.classList.toggle('open'); b.setAttribute('aria-expanded', o);
  });
  // the block list, links inside the path, the empty video slot
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-gostep]');
    if (!b || b.closest('#checklist')) return;
    goStep(+b.dataset.gostep);
  });

  /* ---------- launch ---------- */
  $('#launchBtn').addEventListener('click', () => {
    const { items } = checks();
    const miss = items[0];
    if (miss) {
      if ((miss.step === 2 || miss.step === 4) && goToIssue(miss.step)) return;
      goStep(miss.step);
      if (miss.focus) { nameEl.classList.add('invalid'); nameEl.focus({ preventScroll: true }); }
      SM.toast(`Осталось: ${miss.text.toLowerCase()}`);
      return;
    }
    startPrep();
  });

  /* ---------- preparation: between the launch and the collection ----------
     Platforms look at the screener and name a price for people; nothing starts until the client agrees.
     The price comes from our team through an admin page, here it simply arrives after a pause */
  const LINK = 'sm.pro/s/k7Qm2x';
  let quote = null, quoteTimer, inPrep = false;
  // what the price depends on: change any of it and platforms count again
  const scope = () => JSON.stringify([state.screener, isSplit() ? vidSteps().map((st) => [st.vid, st.n]) : state.steps.map(({ n, w, ...st }) => st), state.n, isSplit() || state.shuffle, isSplit(), [...state.sources].sort()], (k, v) => (k === 'seen' || k === 'fresh' ? undefined : v));
  function makeQuote() {
    let list = pickedPanels().map((s) => s.id);
    const order = ['onin', 'anketolog', 'tiburon', 'omi'], room = () => list.reduce((a, id) => a + QUOTES[id].cap, 0);
    if (state.sources.has('sm')) order.forEach((id) => { if ((!list.length || room() < state.n) && !list.includes(id)) list.push(id); });
    // the own link takes an equal share until we know how to split people between sources
    const want = state.n - (state.sources.has('own') ? Math.round(state.n / (list.length + 1)) : 0);
    return countQuote({ list, want, off: new Set(), scope: scope() });
  }
  // the client may start with some of the platforms: people of an unticked one move to the rest
  function countQuote(quo) {
    const list = quo.list.filter((id) => !quo.off.has(id)), got = Object.fromEntries(quo.list.map((id) => [id, 0]));
    // evenly, but nobody brings more than they have
    let left = Math.min(quo.want, list.reduce((a, id) => a + QUOTES[id].cap, 0));
    while (left > 0) {
      const open = list.filter((id) => got[id] < QUOTES[id].cap), part = Math.ceil(left / open.length);
      open.forEach((id) => { const k = Math.min(part, left, QUOTES[id].cap - got[id]); got[id] += k; left -= k; });
    }
    const hard = 1 + 0.08 * Math.max(0, state.screener.length - 2); // a longer screener makes people rarer
    const rows = quo.list.map((id) => ({ s: SOURCES.find((x) => x.id === id), n: got[id], on: !quo.off.has(id), price: Math.round(QUOTES[id].price * hard / 10) * 10 }));
    return Object.assign(quo, { rows, total: rows.reduce((a, r) => a + r.n * r.price, 0), short: state.n - rows.reduce((a, r) => a + r.n, 0) });
  }
  /* roughly how long: platforms work side by side, so the busiest one sets the pace. A made-up pace, always a range */
  function daysOf(part = 1) {
    const most = Math.max(0, ...(paidPeople() && quote ? quote.rows : []).map((r) => r.n)); if (!most) return '';
    const lo = 1 + Math.ceil(most / 50), a = Math.max(1, Math.ceil(lo * part)), b = Math.max(a + 1, Math.ceil(lo * 1.5 * part));
    return `${a}–${b} ${SM.plural(b, 'день', 'дня', 'дней')}`;
  }
  // the chat with the manager appears with the preparation and goes on into the report
  const chatId = new URLSearchParams(location.search).get('study') || `new-${Date.now()}`;
  function showStage(prep) {
    SM.chat.mount({ study: { id: chatId, name: state.name }, stage: prep ? 'prep' : 'collect' });
    $('#setupView').hidden = true; $('#collectView').hidden = false;
    $('#cTitle').textContent = state.name;
    $('#cBadge').className = `badge ${prep ? 'c-amber' : 'c-green'}`; $('#cBadge').lastChild.textContent = prep ? 'Подготовка' : 'Идёт сбор';
    $('#prepCard').hidden = !prep;
    ['#progressCard', '#pauseBtn', '#finishSim'].forEach((k) => { $(k).hidden = prep; });
    const ready = state.videos.filter((v) => v.progress >= 1).length;
    $('#cMeta').textContent = `${ready} видео · ${people(state.n)}`;
    window.scrollTo({ top: 0 });
  }
  function startPrep(instant) {
    inPrep = true;
    if (quote && quote.scope !== scope()) quote = null;
    showStage(true);
    $('#balance').textContent = SM.fmt(BALANCE - costOf().total);
    clearTimeout(quoteTimer);
    if (paidPeople() && !quote) {
      if (instant) quote = makeQuote();
      else quoteTimer = setTimeout(() => { quote = makeQuote(); renderPrep(); SM.toast('Цена респондентов готова'); SM.chat.notify('price'); }, 5000);
    }
    renderPrep();
  }
  function renderPrep() {
    const c = costOf(), paid = paidPeople(), own = state.sources.has('own'), q = paid ? quote : null, wait = paid && !q, many = q && q.rows.length > 1, none = many && q.rows.every((r) => !r.on);
    const need = q ? c.total + q.total - BALANCE : 0, short = q && !none && q.short > 0 && !own;
    const step = (cls, title, text) => `<li class="${cls}"><span class="c">${cls === 'done' ? SM.icon('check') : ''}</span><div><b>${title}</b>${text ? `<small>${text}</small>` : ''}</div></li>`;
    $('#prepSteps').innerHTML = [
      step('done', 'Исследование запущено', `В резерве ${c.upTo ? 'до ' : ''}${rub(c.total)} за обработку видео`),
      paid && step(wait ? 'now' : 'done', wait ? 'Узнаём цену респондентов' : 'Цена респондентов готова', wait ? 'Площадки оценивают скринер и число людей' : ''),
      paid && step(q ? 'now' : '', short ? 'Людей не хватает' : 'Согласуйте цену', ''),
      step(paid ? '' : 'now', 'Начало сбора', paid ? '' : 'Начните, когда будете готовы рассылать ссылку'),
    ].filter(Boolean).join('');
    $('#quoteBox').hidden = !q;
    if (q) {
      const row = (r) => `${srcTile(r.s)}<b>${r.s.name}</b><span>${r.on ? `${people(r.n)} × ${rub(r.price)}` : `${rub(r.price)} за человека`}</span><b class="sum">${r.on ? rub(r.n * r.price) : '—'}</b>`;
      $('#quoteBox').innerHTML = `<div><h3>Респонденты</h3>${many ? '<p class="hint">Отметьте площадки, с которых начнём</p>' : ''}</div>
        <div class="quote-rows">${q.rows.map((r) => (many ? `<label class="quote-row can-pick ${r.on ? '' : 'off'}"><input class="tickbox" type="checkbox" data-panel="${r.s.id}" ${r.on ? 'checked' : ''}>${row(r)}</label>` : `<div class="quote-row">${row(r)}</div>`)).join('')}</div>
        <div class="quote-total"><span>К оплате за респондентов</span><b>${rub(q.total)}</b></div>
        ${none || short ? '' : `<p class="hint">${own ? 'Площадки соберут свою часть' : 'Соберём'} примерно за ${daysOf()}</p>`}
        ${none ? `<p class="target-warn">${SM.icon('alert')}<span>Выберите хотя бы одну площадку</span></p>`
          : short ? `<p class="target-warn">${SM.icon('alert')}<span>${q.off.size ? 'Выбранные площадки' : 'Площадки'} соберут ${SM.fmt(state.n - q.short)} из ${SM.fmt(state.n)}. ${q.off.size ? 'Отметьте ещё одну, добавьте новую' : 'Добавьте площадку'} или уменьшите число респондентов</span></p>`
          : q.short > 0 ? `<p class="hint">Ещё ${people(q.short)} нужно собрать по своей ссылке</p>`
          : need > 0 ? `<p class="target-warn">${SM.icon('alert')}<span>Не хватает ${rub(need)} на балансе</span></p>` : '<p class="hint">Зарезервируем вместе с обработкой видео, спишем только за тех, кто досмотрел до конца</p>'}`;
    }
    const go = $('#startBtn');
    go.hidden = wait; go.disabled = none || (!short && need > 0);
    go.dataset.act = short ? 'add' : 'start';
    go.innerHTML = short ? `${SM.icon('plus')}Добавить площадку` : `${SM.icon('rocket')}${paid ? 'Согласиться и начать сбор' : 'Начать сбор'}`;
    renderLinks(true);
  }
  $('#startBtn').addEventListener('click', (e) => {
    if (e.currentTarget.dataset.act === 'add') { editStudy(3); return; }
    inPrep = false; startCollection(); SM.chat.notify('start');
  });
  $('#quoteBox').addEventListener('change', (e) => {
    const id = e.target.dataset.panel; if (!id) return;
    quote.off[e.target.checked ? 'delete' : 'add'](id); countQuote(quote); renderPrep();
    $(`[data-panel="${id}"]`).focus({ preventScroll: true });
  });
  $('#managerBtn').addEventListener('click', () => SM.chat.open());
  // back to the same setup; the launch button returns here
  function editStudy(n) {
    clearTimeout(quoteTimer); SM.chat.unmount();
    $('#collectView').hidden = true; $('#setupView').hidden = false;
    $('#balance').textContent = SM.fmt(BALANCE);
    $('#launchBtn').innerHTML = `${SM.icon('back')}Вернуться к подготовке`;
    $('#launchNote').textContent = 'Если изменить скринер, видео, число людей или площадки, цену респондентов посчитаем заново';
    STEPS.forEach((s) => seenSteps.add(s.n));
    renderSources(); goStep(n, true); window.scrollTo({ top: 0 });
    $(`.wiz-sec[data-step="${n}"]`).scrollIntoView({ block: 'start' });
  }
  $('#editBtn').addEventListener('click', () => editStudy(2));

  function renderLinks(prep) {
    const own = SOURCES[0], rows = (quote ? quote.rows : pickedPanels().map((s) => ({ s, n: 0, on: true }))).filter((r) => prep || r.on);
    const item = (s, n, body) => `<div class="link-item"><div class="top">${srcTile(s)}<b>${s.name}</b><span class="n">${n}</span></div>${body || ''}</div>`;
    const url = `https://${LINK}`;
    $('#linkList').innerHTML = [
      state.sources.has('own') && item(own, '<span data-got="own"></span>', `<div class="link-url"><code>${url}</code><button class="btn btn-sm btn-icon" data-copy="${url}" aria-label="Скопировать ссылку">${SM.icon('copy')}</button></div>${prep ? '<p class="hint">Заработает, когда начнёте сбор</p>' : ''}`),
      state.sources.has('sm') && !rows.length && item(SOURCES[1], prep ? 'Подбираем площадки' : ''),
      ...(paidPeople() ? rows.map((r) => item(r.s, prep ? (!quote ? 'Ждём цену' : r.on ? people(r.n) : 'Не выбрана') : `<span data-got="${r.s.id}" data-of="${r.n}"></span>`)) : []),
    ].filter(Boolean).join('');
  }

  let resumed = 0; // people collected before the page was opened from the list
  const reserveOf = () => costOf().total + (paidPeople() && quote ? quote.total : 0);
  function startCollection() {
    showStage(false);
    $('#pGoal').textContent = SM.fmt(state.n);
    renderLinks(false);
    SM.store.set('study', { name: state.name, n: state.n });
    collectQ = allQs().filter((x) => x.quota).map((x) => ({ text: `Квоты: ${x.text}`, g: quotaPeople(x) }));
    // people go to the videos in turn, so the groups fill at one pace
    if (isSplit()) collectQ.unshift({ text: 'Кто какое видео смотрит', even: true, g: vidSteps().map((st, i) => ({ o: { t: `Группа ${i + 1}: ${videoOf(st).name}` }, n: st.n })) });
    $('#cQuotas').hidden = !collectQ.length;
    simulate();
  }
  // groups fill at their own pace; a full one is closed and the rest catch up
  let collectQ = [];
  const PACE = [1, 1.6, 0.8, 1.3, 0.6];
  function renderCollectQuotas(done) {
    $('#cQuotas').innerHTML = collectQ.map((q) => {
      const got = q.g.map(() => 0), pace = (i) => (q.even ? 1 : PACE[i % 5]);
      for (let k = 0; k < done; k++) {
        let best = -1;
        q.g.forEach((g, i) => { if (got[i] < g.n && (best < 0 || (got[i] + 1) / (g.n * pace(i)) < (got[best] + 1) / (q.g[best].n * pace(best)))) best = i; });
        if (best >= 0) got[best]++;
      }
      return `<div class="cq"><span class="hint">${esc(q.text)}</span>${q.g.map((g, i) => `<div class="cq-row"><span class="quota-l" title="${esc(g.o.t)}">${esc(g.o.t)}</span><span class="bar"><span class="bar-done" style="transform:scaleX(${got[i] / g.n})"></span></span><span class="quota-n">${got[i] >= g.n ? 'Набрана' : `${got[i]} из ${g.n}`}</span></div>`).join('')}</div>`;
    }).join('');
  }
  $('#linkList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    navigator.clipboard?.writeText(b.dataset.copy).catch(() => {});
    SM.toast('Ссылка скопирована');
  });

  let sim, simStep;
  function simulate() {
    const goal = state.n, c = costOf(), reserve = reserveOf(), srcs = [...document.querySelectorAll('[data-got]')], bal = BALANCE + (resumed ? reserve : 0); // the list shows the balance without the reserve
    const perPerson = (c.upTo ? c.total * 0.85 : c.total) / goal + (reserve - c.total) / goal; // a conditional video does not reach everyone
    let done = resumed, proc = 0, rej = 0;
    simStep = () => {
      const add = Math.ceil(goal / 40);
      if (done < goal) {
        proc += Math.min(goal - done - proc, add); rej += Math.random() < 0.4 ? 1 : 0;
        const finished = Math.min(proc, Math.ceil(add * 0.9)); proc -= finished; done += finished;
      }
      $('#pDone').textContent = SM.fmt(done); renderCollectQuotas(done);
      $('#barDone').style.transform = `scaleX(${done / goal})`;
      $('#barProc').style.transform = `scaleX(${Math.min(1, (done + proc) / goal)})`;
      $('#lgDone').textContent = done; $('#lgProc').textContent = proc; $('#lgRej').textContent = rej;
      // link, camera, screener, video. The camera loses most: the benchmark is 1600 → 160 → 96 → 85
      const end = done + proc + rej;
      [['#fOpen', 1600], ['#fCam', 160], ['#fScr', 96], ['#fDone', 85]].forEach(([k, of]) => { $(k).textContent = SM.fmt(Math.round(end * of / 85)); });
      const days = done < goal && daysOf(1 - done / goal);
      $('#pLeft').textContent = days ? `${state.sources.has('own') ? 'Площадкам осталось' : 'Осталось'} примерно ${days}` : '';
      // each platform brings its share, the own link brings the rest
      let rest = done;
      srcs.filter((x) => x.dataset.of).forEach((x) => { const k = Math.min(rest, Math.round(done * x.dataset.of / goal)); rest -= k; x.textContent = `${SM.fmt(k)} из ${SM.fmt(+x.dataset.of)}`; });
      srcs.filter((x) => !x.dataset.of).forEach((x) => { x.textContent = people(rest); });
      const spent = Math.min(reserve, Math.round(done * perPerson / 10) * 10), over = done >= goal;
      $('#cSpent').textContent = rub(spent); $('#cReserve').textContent = rub(over ? 0 : reserve - spent);
      $('#balance').textContent = SM.fmt(bal - (over ? spent : reserve));
      if (over) {
        clearInterval(sim); sim = null; $('#finishSim').classList.add('pulse'); $('#pauseBtn').hidden = true; SM.chat.notify('report');
        SM.toast(spent < reserve ? `Сбор завершён, ${rub(reserve - spent)} вернулись на баланс` : 'Сбор завершён, отчёт готов');
      }
    };
    simStep(); sim = setInterval(simStep, 700);
  }
  $('#pauseBtn').addEventListener('click', (e) => {
    if (sim) { clearInterval(sim); sim = null; e.target.textContent = 'Продолжить'; SM.toast('Сбор приостановлен'); }
    else { e.target.textContent = 'Приостановить'; sim = setInterval(simStep, 700); }
  });
  $('#finishSim').addEventListener('click', () => { location.href = `report.html?${state.videos.filter((v) => v.progress >= 1).length > 1 ? '' : 'study=sber-vklad&'}from=${chatId}`; });

  /* ---------- respondent preview ---------- */
  const dlg = $('#preview');
  let pv = 0, pvTimer, pvRaf, pvTurn = -1; // the turn gives the next video each time, as it goes for real people
  // shuffled for each respondent: pinned options and the text ones under images stay where they are
  const order = (x) => {
    if (!x.shuffle) return x.options;
    const fixed = (o) => (x.type === 'images' ? !o.pic : o.pin), out = [...x.options];
    const free = out.map((o, i) => (fixed(o) ? -1 : i)).filter((i) => i >= 0), mixed = free.map((i) => out[i]).sort(() => Math.random() - 0.5);
    free.forEach((i, k) => { out[i] = mixed[k]; });
    return out;
  };
  const bye = () => (paidPeople() ? 'Сейчас вернём вас на площадку.' : 'Страницу можно закрыть.');
  const pvScreens = () => {
    const ready = state.videos.filter((v) => v.progress >= 1);
    const line = isSplit() ? vidSteps().filter((st) => videoOf(st).progress >= 1) : [], turn = line[pvTurn % line.length];
    const ask = (x, st) => {
      const opts = order(x).map((o) => `<label class="${o.pic ? 'pv-img' : ''}"><input type="${isMulti(x) ? 'checkbox' : 'radio'}" name="pvq" data-oid="${o.id}" ${isMulti(x) && isExcl(o) ? 'data-none' : ''} ${o.pic && !o.t.trim() ? `aria-label="${optName(x, o)}"` : ''}>${o.pic ? `<img alt="" src="${o.pic.src}">${o.t.trim() ? `<span>${esc(o.t)}</span>` : ''}` : esc(o.t) || '—'}</label>`).join('');
      const pics = x.options.filter((o) => o.pic).length;
      const body = x.type === 'matrix' ? matrixAnswer(x) : x.type === 'scale' ? scaleAnswer(x.scale, 'pvq')
        : x.type === 'open' ? openAnswer(x.minLen) : `${isMulti(x) ? '<p class="pv-many">Можно выбрать несколько</p>' : ''}<div class="pv-q ${pics ? 'pv-imgs' : ''}" ${pics ? `style="--cols:${pics === 4 ? 2 : Math.min(3, pics)}"` : ''}>${opts || '<p>Изображения ещё не добавлены</p>'}</div>`;
      const pic = x.pic || st?.pic; // a question's own picture replaces the survey's
      return { q: x, owners: [st, x].filter((o) => o?.cond), html: `<div class="pv-card ${pics || x.type === 'matrix' ? 'pv-wide' : ''}"><h2>${esc(x.text) || 'Вопрос без текста'}</h2>${pic ? `<img class="pv-pic" alt="" src="${pic.src}" width="${pic.w}" height="${pic.h}">` : ''}${body}</div>` };
    };
    const watch = (v) => ({ kind: 'video', v: v?.v || 'a', html: `<div class="pv-card" style="width:100%"><div class="pv-video">${v?.src ? `<video id="pvFile" src="${v.src}" playsinline></video>` : '<canvas id="pvCanvas" width="1120" height="630"></canvas>'}</div><p>${v ? esc(v.name) : 'Видео не загружено, показываем пример'}</p></div>` });
    return [
      { html: `<div class="pv-card"><span class="ico c-accent">${SM.icon('shield')}</span><h2>Здравствуйте! Спасибо, что участвуете</h2><p>Включите камеру, ответьте на пару вопросов и посмотрите короткое видео. Камера нужна, чтобы увидеть реакцию. Запись лица не хранится.</p><p>Продолжая, вы соглашаетесь на съёмку во время исследования.</p></div>`, next: 'Согласиться и продолжить' },
      { kind: 'cam', html: `<div class="pv-card"><div class="cam" id="cam"><span class="face"></span><span class="oval"></span></div><h2>Поместите лицо в овал</h2><p>Сядьте к свету и смотрите в экран.</p></div>` },
      ...state.screener.map((x) => ask(x)),
      { kind: 'calib', html: `<div class="pv-card" style="width:100%"><div class="calib"><i id="dot" style="left:10%;top:15%"></i></div><h2>Следите глазами за точкой</h2></div>` },
      ...(ready.length ? [] : [watch()]),
      ...state.steps.flatMap((st) => {
        const v = st.kind === 'video' && videoOf(st);
        if (v && turn && turn !== st) return [];
        const asks = st.qs.map((x) => ask(x, st));
        return v ? (v.progress >= 1 ? [{ ...watch(v), name: v.name, group: turn && vidSteps().indexOf(st) + 1, owners: st.cond && !turn ? [st] : [] }, ...asks] : []) : asks;
      }),
      { html: `<div class="pv-card"><span class="ico c-green">${SM.icon('check')}</span><h2>Готово, спасибо!</h2><p>${bye()}</p></div>` },
    ];
  };
  // a table on a wide screen; on a phone every row becomes a card with the answers under it
  function matrixAnswer(x) {
    const cols = x.cols.filter((c) => c.t.trim()), type = x.many ? 'checkbox' : 'radio';
    return `${x.many ? '<p class="pv-many">В каждой строке можно выбрать несколько</p>' : ''}<div class="pv-mx" role="table" style="--n:${cols.length}">
      <div class="pv-mx-head" role="row" aria-hidden="true"><span></span>${cols.map((c) => `<span>${esc(c.t)}</span>`).join('')}</div>
      ${order(x).filter((r) => r.t.trim()).map((r) => `<fieldset class="pv-mx-row" data-row><legend>${esc(r.t)}</legend>${cols.map((c) => `<label><input type="${type}" name="pvm${r.id}"><span>${esc(c.t)}</span></label>`).join('')}</fieldset>`).join('')}
    </div>`;
  }
  // answers given in the preview drive the conditions, as they will for a respondent
  let pvA = {}, pvOut = false;
  const pvSay = (text, warn) => { $('#pvNote').textContent = text; $('#pvNote').classList.toggle('warn', !!warn); };
  const passes = (owner) => {
    const ok = (r) => {
      const x = sourceOf(owner, r), a = x && pvA[x.id];
      if (!ruleOk(x, r) || a === undefined) return false; // a question that was not answered never matches
      if (isChoice(x)) return a.some((id) => r.val.includes(id)) === (r.op === 'in');
      if (x.type === 'open') return a.toLowerCase().includes(r.val.trim().toLowerCase()) === (r.op === 'has');
      return r.op === 'min' ? a >= r.val : r.op === 'max' ? a <= r.val : a === r.val;
    };
    return owner.cond.join === 'and' ? owner.cond.rules.every(ok) : owner.cond.rules.some(ok);
  };
  function keepAnswer(x) {
    const boxes = [...$('#pvStage').querySelectorAll('input[name=pvq]')], on = boxes.flatMap((el, i) => (el.checked ? [i] : []));
    const field = $('#pvStage').querySelector('.pv-number input, textarea');
    if (field ? !field.value.trim() : !on.length) { delete pvA[x.id]; return; }
    pvA[x.id] = isChoice(x) ? on.map((i) => +boxes[i].dataset.oid) : x.type === 'open' ? field.value : field ? round(+field.value) : points(x.scale)[on[0]];
  }
  function nextPv() {
    const screens = pvScreens(), skipped = [];
    const x = screens[pv].q;
    if (x) {
      keepAnswer(x);
      const out = state.screener.includes(x) && isChoice(x) && x.options.find((o) => o.rule === 'screen' && pvA[x.id]?.includes(o.id));
      if (out) { pvOut = true; showPv(); pvSay(`Отсев по ответу «${optName(x, out)}»`); return; }
    }
    do {
      pv++;
      const s = screens[pv]; if (!s.owners?.length || s.owners.every(passes)) break;
      if (s.q) delete pvA[s.q.id];
      skipped.push(s.q ? s.q.text.trim() || 'Новый вопрос' : s.name);
    } while (pv < screens.length - 1);
    showPv();
    pvSay(skipped.length ? `Пропущено по условию: ${skipped.length > 1 ? skipped.length : `«${skipped[0]}»`}` : screens[pv].group ? `Группа ${screens[pv].group}. Следующий увидит другое видео` : '');
  }
  function showPv() {
    const screens = pvScreens();
    clearInterval(pvTimer); cancelAnimationFrame(pvRaf); $('#pvFile')?.pause();
    $('#pvSteps').innerHTML = screens.map((_, i) => `<span class="${i <= pv ? 'on' : ''}"></span>`).join('');
    const cur = pvOut ? { html: `<div class="pv-card"><span class="ico">${SM.icon('door')}</span><h2>Спасибо, что уделили время</h2><p>Для этого исследования нужны другие участники. ${bye()}</p></div>` } : screens[pv];
    $('#pvStage').innerHTML = cur.html;
    $('#pvNext').textContent = pvOut || pv === screens.length - 1 ? 'Закрыть' : cur.next || 'Далее';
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
  $('#previewBtn').addEventListener('click', () => { pv = 0; pvTurn++; pvA = {}; pvOut = false; pvSay(''); dlg.showModal(); showPv(); });
  // every question needs an answer: screening, quotas and conditions all rely on it
  function pvAnswered() {
    const stage = $('#pvStage'), number = stage.querySelector('.pv-number input'), text = stage.querySelector('.pv-open textarea'), picks = [...stage.querySelectorAll('input[name=pvq]')];
    if (number?.value && !number.reportValidity()) return false;
    const rows = [...stage.querySelectorAll('[data-row]')], empty = rows.find((r) => !r.querySelector('input:checked'));
    if (rows.length) {
      rows.forEach((r) => r.classList.toggle('invalid', !r.querySelector('input:checked')));
      if (!empty) return true;
      pvSay('Ответьте в каждой строке', true); empty.querySelector('input').focus(); return false;
    }
    const ok = number ? !!number.value : text ? answerLen(text.value) >= Math.max(1, +text.dataset.min) : !picks.length || picks.some((i) => i.checked);
    if (ok) return true;
    if (text) text.classList.add('invalid');
    pvSay('Ответьте, чтобы продолжить', true);
    (number || text || picks[0]).focus();
    return false;
  }
  $('#pvNext').addEventListener('click', () => {
    if (pvOut || pv >= pvScreens().length - 1) return dlg.close();
    if (pvAnswered()) nextPv();
  });
  // a text answer among images excludes the rest
  $('#pvStage').addEventListener('change', (e) => {
    if (e.target.type !== 'checkbox' || !e.target.checked) return;
    const none = 'none' in e.target.dataset;
    $('#pvStage').querySelectorAll('input[name=pvq]').forEach((i) => { if (i !== e.target && (none || 'none' in i.dataset)) i.checked = false; });
  });
  $('#pvStage').addEventListener('input', (e) => {
    if ($('#pvNote').classList.contains('warn')) pvSay('');
    e.target.closest('[data-row]')?.classList.remove('invalid');
    const o = e.target.closest('.pv-open textarea'), small = o?.nextElementSibling; if (!small) { o?.classList.remove('invalid'); return; }
    small.textContent = lenHint(+o.dataset.min, o.value);
    if (!small.textContent) o.classList.remove('invalid');
  });
  $('#pvClose').addEventListener('click', () => { $('#pvFile')?.pause(); dlg.close(); });
  dlg.addEventListener('close', () => { clearInterval(pvTimer); cancelAnimationFrame(pvRaf); $('#pvFile')?.pause(); });

  /* ---------- reorder steps and questions: drag the grip, or arrow keys on it ---------- */
  const sortable = (el) => {
    const li = el.closest('.q') || el.closest('[data-sid]'), isQ = li.matches('.q');
    return { li, isQ, items: isQ ? [...li.parentElement.children] : [...li.parentElement.querySelectorAll(':scope > [data-sid]')], arr: isQ ? listOf(li.dataset.g) : state.steps };
  };
  function reorder(arr, from, to, items) {
    if (arr === state.steps && items) { const at = (i) => state.steps.findIndex((x) => x.id == items[i].dataset.sid); [from, to] = [at(from), at(to)]; }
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
  onPath('click', (e) => { if (e.target.closest('.grip')) e.stopImmediatePropagation(); }, true);
  onPath('keydown', (e) => {
    const g = e.target.closest('.grip'); if (!g || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const { li, isQ, items, arr } = sortable(g), from = items.indexOf(li), to = from + (e.key === 'ArrowUp' ? -1 : 1);
    if (to < 0 || to >= items.length) return;
    reorder(arr, from, to, isQ ? null : items); renderPath();
    $(isQ ? `[data-q="${li.dataset.q}"] .grip` : `[data-sid="${li.dataset.sid}"] .grip`).focus();
  });
  const pageScroll = { pos: () => window.scrollY, by: (d) => window.scrollBy(0, d), top: () => 120, bottom: () => window.innerHeight - 60 };
  onPath('pointerdown', (e) => { const g = e.target.closest('.grip'); if (g && e.button === 0) drag(e, g, sortable(g), pageScroll); });
  function drag(e, g, { li, items, arr }, sc) {
    const list = li.parentElement;
    if (items.length < 2) return;
    e.preventDefault(); g.focus({ preventScroll: true });
    const from = items.indexOf(li), rects = items.map((x) => x.getBoundingClientRect());
    const h = rects[from].height + rects[1].top - rects[0].bottom, y0 = e.clientY + sc.pos();
    let to = from, y = e.clientY, raf;
    g.setPointerCapture(e.pointerId);
    li.classList.add('dragging'); list.classList.add('sorting');
    const place = () => {
      const dy = Math.max(rects[0].top - rects[from].top, Math.min(rects.at(-1).bottom - rects[from].bottom, y + sc.pos() - y0));
      li.style.transform = `translateY(${dy}px)`;
      // swap once the leading edge passes the neighbour's middle: works for cards of any height
      const top = rects[from].top + dy, bottom = rects[from].bottom + dy;
      to = from;
      rects.forEach((r, i) => { const mid = r.top + r.height / 2; if (i < from && top < mid) to = Math.min(to, i); if (i > from && bottom > mid) to = i; });
      items.forEach((x, i) => { if (x === li) return; const shift = (from < to && i > from && i <= to) ? -h : (from > to && i < from && i >= to) ? h : 0; x.style.transform = shift ? `translateY(${shift}px)` : ''; });
    };
    const edge = () => { // long paths: scroll while the card is held near the screen edge
      const d = y < sc.top() ? -8 : y > sc.bottom() ? 8 : 0;
      if (d) { sc.by(d); place(); }
      raf = requestAnimationFrame(edge);
    };
    raf = requestAnimationFrame(edge);
    const move = (ev) => { y = ev.clientY; place(); };
    const up = (ev) => {
      cancelAnimationFrame(raf);
      g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up);
      if (ev.type === 'pointercancel') { to = from; items.forEach((x) => { x.style.transform = ''; }); }
      li.classList.remove('dragging'); li.style.transform = `translateY(${to > from ? rects[to].bottom - rects[from].bottom : rects[to].top - rects[from].top}px)`;
      reorder(arr, from, to, li.matches('.q') ? null : items);
      setTimeout(() => { list.classList.remove('sorting'); renderPath(); }, 200);
    };
    g.addEventListener('pointermove', move); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
  }

  // a study opened from the list: a draft goes on where it stopped, a running one shows its progress
  const from = new URLSearchParams(location.search).get('study');
  if (from) {
    const S = {
      draft: { name: 'Весенняя кампания, рекламное видео', vids: [['Весна, 30 с', 'spring_30s.mp4', 0]] },
      prep: { name: 'Летняя кампания, две версии', vids: [['Версия А', 'summer_30s_A.mp4', 0], ['Версия Б', 'summer_30s_B.mp4', 0]], n: 200, src: ['onin', 'omi'] },
      running: { name: 'Новогодняя кампания, аниматик', vids: [['Аниматик', 'ny_animatic_30s.mp4', 1]], n: 200, src: ['onin'], got: 134 },
    }[from] || {};
    nameEl.value = state.name = S.name || '';
    $('#crumbName').textContent = state.name || 'Новое исследование';
    (S.vids || []).forEach(([name, file, t], i) => {
      const v = { id: uid++, ...FILE_POOL[i], name, file, dur: 30, type: VIDEO_TYPES[t], progress: 1 };
      state.videos.push(v); state.steps.push({ id: uid++, kind: 'video', vid: v.id, qs: [] });
    });
    if (S.src) {
      S.src.forEach((x) => state.sources.add(x));
      state.screener.push(q(TEMPLATES.gender, 'gender'), q(TEMPLATES.age, 'age'));
      state.n = S.n; state.nTouched = true; $('#n').value = $('#nRange').value = S.n;
      $('#cWhen').textContent = 'вчера'; quote = makeQuote(); resumed = S.got || 0;
    }
  }
  renderVideos(); renderSources(); goStep(1, true);
  if (resumed) startCollection(); else if (from === 'prep') startPrep(true);
})();
