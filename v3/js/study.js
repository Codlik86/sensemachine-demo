/* Status of a paid test: moderation → collection → processing → report */
(() => {
  const $ = (s) => document.querySelector(s), id = new URLSearchParams(location.search).get('id');
  let p = SM.projects.get(id); if (!p) return location.replace('index.html');
  if (SM.projects.stage(p).i < 0 && !p.rejected) return location.replace(`setup.html?id=${id}`);
  const many = p.videos.length > 1, a = SM.audience(p), TXT = [
    ['Заявка принята', 'Проверяем видео и настройки. Когда начнём сбор, придёт письмо.'],
    ['Собираем ответы', 'Люди смотрят видео перед камерой. Страницу можно закрыть, статус виден в проектах.'],
    ['Обрабатываем данные', 'Сбор завершён. Считаем эмоции и внимание по секундам.'],
    ['Отчёт готов', 'Эмоции, внимание и сравнение с базой уже посчитаны.'],
  ];
  $('#info').innerHTML = `<h2>${SM.esc(p.name)}</h2><dl>${[['Аудитория', `${a.gender}, ${a.ages}`], ['География', a.geo], ['Опыт', a.use], ['Респонденты', `${SM.fmt(p.n)} человек`], ...(many ? [['Показ', p.mode === 'all' ? 'Все видео каждому' : 'Одно видео на человека']] : []), ...(p.total ? [['Оплачено', SM.rub(p.total)]] : [])].map(([k, v]) => `<div><dt>${k}</dt><dd>${SM.esc(v)}</dd></div>`).join('')}</dl>
    <div class="st-v">${p.videos.map((v, i) => `<figure><img alt="" src="${SM.thumb(p, i)}"><figcaption>${SM.esc(v.name)}</figcaption></figure>`).join('')}</div>`;
  let last = null;
  function draw() {
    const s = SM.projects.stage(p), key = `${s.i}${s.rejected ? 'r' : ''}`;
    if (key !== last) {
      last = key; const c = $('#card'); c.className = `st-card ${s.rejected ? 'bad' : s.i === 3 ? 'ok' : ''}`;
      const [h, t] = s.rejected ? ['Нужно заменить видео', p.rejected] : TXT[s.i];
      c.innerHTML = `<h1>${h}</h1><ol class="dots">${SM.STAGES.map((x, i) => `<li class="${s.rejected ? (i ? '' : 'fail') : i < s.i || s.i === 3 ? 'was' : i === s.i ? 'now' : ''}" ${i === s.i ? 'aria-current="step"' : ''}>${x}</li>`).join('')}</ol>
        ${s.i === 1 ? `<div class="st-got"><div><span>Посмотрели</span><b></b></div><div class="meter"><i></i></div></div>` : ''}<p>${SM.esc(t)}</p>
        <div class="st-act">${s.rejected ? `<button class="btn" type="button" data-write>Написать нам</button><button class="btn btn-primary" type="button" id="swap">Загрузить другое видео</button>` : s.i === 3 ? `<a class="btn" href="index.html#projects">Мои проекты</a><a class="btn btn-primary" href="report.html?id=${p.id}">Открыть отчёт</a>` : `<a class="btn btn-primary" href="index.html#projects">Мои проекты</a>`}</div>`;
    }
    if (s.i === 1) { $('.st-got b').textContent = `${SM.fmt(s.got)} из ${SM.fmt(p.n)}`; $('.st-got i').style.transform = `scaleX(${s.got / p.n})`; }
  }
  draw(); setInterval(draw, 1000);
  document.addEventListener('click', (e) => { if (e.target.closest('#swap')) $('#file').click(); });
  $('#file').addEventListener('change', (e) => {
    const f = e.target.files[0]; if (!f) return;
    p = { ...p, rejected: 0, paidAt: Date.now(), videos: [{ ...p.videos[0], name: f.name }] }; SM.projects.save(p); location.reload();
  });
})();
