/* Dashboard */
(() => {
  const $ = (s) => document.querySelector(s);
  const card = (x, y, s, on) => `<g transform="translate(${x} ${y}) scale(${s})"><rect width="92" height="132" rx="12" fill="#fff"/><rect x="8" y="8" width="76" height="72" rx="8" fill="${on ? '#e9e1ff' : '#eceef2'}"/><path d="M30 66V38q0-8 8-8v-8h16v8q8 0 8 8v28q0 6-6 6H36q-6 0-6-6z" fill="${on ? '#503894' : '#c3c9d2'}"/><rect x="8" y="90" width="40" height="8" rx="4" fill="${on ? '#db338c' : '#c3c9d2'}"/><rect x="8" y="106" width="68" height="6" rx="3" fill="#dfe3e9"/><rect x="8" y="117" width="48" height="6" rx="3" fill="#dfe3e9"/></g>`;
  const wrap = (bg, body) => `<svg viewBox="0 0 360 176" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="360" height="176" fill="${bg}"/>${body}</svg>`;
  const ART = {
    out: wrap('#dfe8fb', `<path d="M0 176V96h44V62h40v44h36V80h30v96zM230 176v-70h38V70h34v50h30V92h28v84z" fill="#c2d0ee"/><path d="M0 150h360v26H0z" fill="#9fb0d6"/><path d="M174 112h12v48h-12z" fill="#454a63"/><rect x="82" y="24" width="196" height="96" rx="8" fill="#454a63"/><rect x="88" y="30" width="184" height="84" rx="4" fill="#ffbb1d"/><circle cx="236" cy="72" r="27" fill="#ff6c2d"/><path d="M223 62h26l-3 30h-20z" fill="#fff"/><rect x="102" y="46" width="82" height="12" rx="6" fill="#262626"/><rect x="102" y="66" width="60" height="12" rx="6" fill="#262626"/><rect x="102" y="92" width="44" height="10" rx="5" fill="#fff"/>`),
    web: wrap('#ffe9dd', `<rect x="52" y="26" width="256" height="170" rx="12" fill="#fff"/><circle cx="68" cy="40" r="4" fill="#ff6c2d"/><circle cx="81" cy="40" r="4" fill="#ffbb1d"/><circle cx="94" cy="40" r="4" fill="#58c35d"/><rect x="66" y="56" width="228" height="58" rx="8" fill="#503894"/><circle cx="262" cy="85" r="20" fill="#f395be"/><path d="M252 78h20l-3 20h-14z" fill="#fff"/><rect x="80" y="70" width="86" height="10" rx="5" fill="#fff"/><rect x="80" y="88" width="50" height="12" rx="6" fill="#ffbb1d"/><rect x="66" y="126" width="136" height="8" rx="4" fill="#e6ebf1"/><rect x="66" y="142" width="110" height="8" rx="4" fill="#e6ebf1"/><rect x="66" y="158" width="126" height="8" rx="4" fill="#e6ebf1"/><rect x="216" y="126" width="78" height="60" rx="8" fill="#eceef2"/>`),
    card: wrap('#e3f7dc', `<g transform="rotate(-7 130 90)">${card(76, 26, 1)}</g><g transform="rotate(6 236 90)">${card(188, 22, 1.02, 1)}</g>`),
    shelf: wrap('#f3f2ff', `${card(28, 16, .62)}${card(100, 16, .62)}${card(244, 16, .62)}${card(28, 104, .62)}${card(100, 104, .62)}${card(172, 104, .62)}${card(244, 104, .62)}<rect x="161" y="7" width="70" height="96" rx="14" fill="none" stroke="#503894" stroke-width="3"/>${card(166, 12, .65, 1)}${card(316, 16, .62)}${card(316, 104, .62)}`),
  };
  const TESTS = [
    ['out', 'Наружная реклама', 'Заметят ли щит на улице и успеют ли прочитать'],
    ['web', 'Баннер в интернете', 'Куда смотрят на странице и видят ли кнопку'],
    ['card', 'Карточки для маркетплейсов', 'Какая карточка лучше доносит товар'],
    ['shelf', 'Выбор карточки среди конкурентов', 'Выберут ли ваш товар в поисковой выдаче'],
  ];
  $('#tests').innerHTML = `<article class="test wide"><div class="art"><canvas width="1280" height="720" aria-hidden="true"></canvas></div>
      <div class="tx"><h3>Исследование видео</h3><p>Какие эмоции вызывает видео на каждой секунде и куда смотрят зрители</p></div>
      <div class="go"><small>от 24 000 ₽</small><a class="btn btn-primary" href="setup.html">Запустить тест</a></div></article>`
    + TESTS.map(([k, t, d]) => `<article class="test"><div class="art">${ART[k]}</div><div class="tx"><h3>${t}</h3><p>${d}</p></div>
      <div class="go"><span></span><button class="btn btn-soft" type="button" data-old aria-label="Запустить тест: ${t}">Запустить тест</button></div></article>`).join('');
  $('#tests').addEventListener('click', (e) => { if (e.target.closest('[data-old]')) SM.toast('Этот тест работает как сейчас в Upster'); });

  /* tile art: the film with attention spots */
  const cv = $('.test.wide canvas'), g = cv.getContext('2d');
  SM.drawFrame(g, 1280, 720, 18.6, 'a');
  [[380, 330, 170], [890, 320, 190]].forEach(([x, y, r]) => { const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, 'rgba(239,75,60,.72)'); k.addColorStop(.45, 'rgba(255,187,29,.5)'); k.addColorStop(.8, 'rgba(88,195,93,.28)'); k.addColorStop(1, 'rgba(88,195,93,0)'); g.fillStyle = k; g.fillRect(x - r, y - r, 2 * r, 2 * r); });

  const menu = Object.assign(document.createElement('div'), { className: 'pop', role: 'menu' }); document.body.append(menu);
  let sig = '';
  function draw() {
    const all = SM.projects.all(), live = all.map((p) => { const s = SM.projects.stage(p); return `${p.id}${s.i}${s.rejected || ''}`; }).join();
    if (live !== sig) {
      sig = live;
      $('#list').innerHTML = all.map((p) => {
        const s = SM.projects.stage(p), [t, c] = SM.projects.status(p), n = Math.min(4, p.videos.length);
        return `<article class="proj" data-id="${p.id}"><div class="shots n${n || 1}">${p.videos.slice(0, 4).map((_, i) => `<img alt="" src="${SM.thumb(p, i, 14 + i * 5)}">`).join('') || '<i></i>'}</div>
          <div class="nm"><h3><a href="${SM.projects.link(p)}">${SM.esc(p.name) || 'Без названия'}</a></h3><button class="icon-btn" type="button" data-more aria-label="Действия">${SM.icon('dots')}</button></div>
          <div class="bt"><span class="badge b-${c}">${t}</span>${s.i > 0 && s.i < 3 ? `<span data-got></span>` : ''}<span>${p.date}</span></div>
          ${s.i > 0 && s.i < 3 ? '<div class="bar"><i></i></div>' : ''}</article>`;
      }).join('') + `<a class="new" href="setup.html">${SM.icon('plus')}Новое исследование видео</a>`;
    }
    all.forEach((p) => {
      const s = SM.projects.stage(p), el = $(`[data-id="${p.id}"] .bar i`); if (!el) return;
      el.style.transform = `scaleX(${s.got / p.n})`; $(`[data-id="${p.id}"] [data-got]`).textContent = `${s.got} из ${p.n}`;
    });
  }
  draw(); setInterval(draw, 1000);
  let cur;
  $('#list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-more]'); if (!b) return; e.stopPropagation();
    const p = SM.projects.get(b.closest('.proj').dataset.id); if (cur === b && menu.classList.contains('open')) return menu.classList.remove('open');
    cur = b;
    menu.innerHTML = `<a class="menu-item" role="menuitem" href="${SM.projects.link(p)}">Открыть</a><button class="menu-item" role="menuitem" type="button" data-copy="${p.id}">Повторить с этими настройками</button><button class="menu-item" role="menuitem" type="button" data-del="${p.id}">Удалить</button>`;
    menu.classList.add('open'); const r = b.getBoundingClientRect();
    menu.style.setProperty('--origin', 'top right');
    menu.style.left = `${Math.max(8, r.right + scrollX - menu.offsetWidth)}px`; menu.style.top = `${r.bottom + scrollY + 4}px`;
  });
  document.addEventListener('click', (e) => {
    const d = e.target.closest('[data-del]'), c = e.target.closest('[data-copy]');
    if (d) { const was = SM.projects.all(); SM.projects.remove(d.dataset.del); draw(); SM.toast('Проект удалён', { label: 'Вернуть', run: () => { SM.store.set('projects3', was); draw(); } }); }
    if (c) { const p = SM.projects.get(c.dataset.copy), id = 'p' + Date.now().toString(36); SM.projects.save({ ...p, id, name: `${p.name} (копия)`, done: 0, rejected: 0, paidAt: 0, open: 9, date: 'Сегодня' }); location.href = `setup.html?id=${id}`; }
    menu.classList.remove('open');
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { menu.classList.remove('open'); } });
  if (location.hash === '#projects') $('#projects').scrollIntoView();
})();
