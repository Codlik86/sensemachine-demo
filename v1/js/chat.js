/* Chat with the manager, one per study, and the bell with news from all studies.
   No backend: messages live in localStorage, an answer arrives after a pause, on any page.
   SM.chat.mount({ study: { id, name }, stage: 'prep' | 'collect' | 'report' }) · open() · close() · unmount()
   SM.chat.notify('price' | 'start' | 'report') adds news about the study on screen, until the page is left */
(() => {
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const html = (s) => Object.assign(document.createElement('template'), { innerHTML: s.trim() }).content.firstElementChild;
  const ago = (days, h, m) => { const d = new Date(); d.setDate(d.getDate() - days); d.setHours(h, m, 0, 0); return +d; };
  const at = (day, h, m) => +new Date(2026, 11, day, h, m);

  /* the same studies as the cards on the home page */
  const STUDIES = {
    prep: { name: 'Летняя кампания, две версии', href: 'setup.html?study=prep' },
    running: { name: 'Новогодняя кампания, аниматик', href: 'setup.html?study=running' },
    'sber-vklad': { name: 'Сбер — Вклад «Забота о будущем»', href: 'report.html?study=sber-vklad' },
    'sber-ldsp': { name: 'Сбер — Программа долгосрочных сбережений', href: 'report.html' },
  };
  const KIND = {
    price: { icon: 'coin', text: 'Цена респондентов готова' },
    start: { icon: 'users', text: 'Начался сбор' },
    report: { icon: 'doc', text: 'Отчёт готов' },
    msg: { icon: 'chat', text: 'Ответ менеджера' },
  };
  const HELLO = 'Здравствуйте! Здесь можно спросить про площадки, цену и само исследование.';
  const HELLO_REPORT = 'Здравствуйте! Отчёт готов. Здесь можно спросить про эмоции, тепловую карту и выводы.';
  const SEED = {
    prep: [[0, HELLO, ago(1, 17, 5)]],
    running: [[0, HELLO, ago(2, 11, 40)], [1, 'Хватит ли у OnIn людей на 200 респондентов?', ago(1, 16, 12)], [0, 'Да, площадка подтвердила 200. Если набор замедлится, предложим вторую площадку.', ago(1, 16, 48)]],
    'sber-vklad': [[0, HELLO_REPORT, at(14, 15, 12)]],
    'sber-ldsp': [[0, HELLO_REPORT, at(12, 12, 42)]],
  };
  const EVENTS = [
    { id: 'e1', study: 'prep', kind: 'price', ts: ago(1, 18, 30) },
    { id: 'e2', study: 'running', kind: 'start', ts: ago(1, 14, 32), read: true },
    { id: 'e3', study: 'sber-vklad', kind: 'report', ts: at(14, 15, 10), read: true },
    { id: 'e4', study: 'sber-ldsp', kind: 'report', ts: at(12, 12, 40), read: true },
  ];

  /* ---------- threads ---------- */
  const all = () => SM.store.get('threads', {});
  function thread(id) {
    const own = all()[id]; if (own) return own;
    const seed = SEED[id] || [[0, cur?.id === id && cur.stage === 'report' ? HELLO_REPORT : HELLO, Date.now()]];
    // the answer in «running» is the one not read yet
    return { msgs: seed.map(([me, text, ts], i) => ({ me: !!me, text, ts, hello: !i })), seen: id === 'running' ? seed[1][2] : Date.now(), pend: [] };
  }
  const save = (id, t) => SM.store.set('threads', { ...all(), [id]: t });
  const unread = (id) => thread(id).msgs.filter((m) => !m.me && m.ts > thread(id).seen).length;
  /* what the manager says depends on the stage: before the start things can change, during collection
     the price is agreed, and in the report there are no platforms or terms left to talk about */
  const PRICE = /(?<![а-яё])цен[аыуео]|стои|дорог|дешев|скидк|оплат|₽|рубл/i, TERM = /срок|когда|долго|быстр|скольк.*(дн|врем)/i;
  const PANEL = /площадк|onin|omi|анкетолог|tiburon|респондент|людей/i, SCREENER = /скринер|вопрос|квот|отсев/i, REPORT = /отч[её]т|эмоци|график|пэкшот|перцентил|сцен|внимани|зрител|вывод|(?<![а-яё])карт/i;
  const ANALYST = 'Передадим вопрос аналитику и напишем ответ здесь.';
  const ANSWERS = {
    prep: [
      [PRICE, 'Цена зависит от скринера и числа людей. Уточним у площадок, можно ли дешевле, и напишем здесь.'],
      [TERM, 'Срок зависит от площадки и скринера. Уточним у площадок и напишем здесь.'],
      [PANEL, 'Проверим, сколько людей есть у площадок под ваш скринер, и вернёмся с вариантами.'],
      [SCREENER, 'Посмотрим скринер и подскажем, что поменять, чтобы набрать людей было проще.'],
      [REPORT, ANALYST],
    ],
    collect: [
      [PRICE, 'Проверим расчёт по этому исследованию и напишем здесь.'],
      [TERM, 'Уточним у площадок, как идёт набор, и напишем здесь.'],
      [PANEL, 'Узнаем у площадок, сколько людей ещё готовы пройти, и напишем здесь.'],
      [SCREENER, 'Посмотрим, как люди проходят скринер, и напишем здесь.'],
      [REPORT, ANALYST],
    ],
    report: [
      [/обсуд|созвон|встре[чт]|позвон|разобрать|разбер/i, 'Да, можем разобрать отчёт вместе. Напишите, когда вам удобно.'],
      [PRICE, 'Проверим расчёт по этому исследованию и напишем здесь.'],
      [REPORT, ANALYST],
    ],
  };
  const answerTo = (text, asked) => {
    const a = ANSWERS[cur.stage].find(([re]) => re.test(text))?.[1];
    return a && !asked.has(a) ? a : 'Спасибо, вопрос приняли. Уточним детали и напишем здесь.';
  };

  /* ---------- news ---------- */
  const live = []; // happened on this page, gone with it
  let cur = null; // the study on screen
  function news() {
    const read = SM.store.get('read', []);
    const ids = [...new Set([...Object.keys(STUDIES), ...(cur ? [cur.id] : [])])];
    const msgs = ids.flatMap((id) => thread(id).msgs.filter((m) => !m.me && !m.hello).slice(-1).map((m) => ({ id: `m-${id}`, study: id, kind: 'msg', ts: m.ts, sub: m.text, read: m.ts <= thread(id).seen })));
    return [...live, ...EVENTS.map((e) => ({ ...e, read: e.read || read.includes(e.id) })), ...msgs].sort((a, b) => b.ts - a.ts);
  }
  function markRead(list) {
    const ids = list.filter((n) => !n.read).map((n) => { if (n.live) n.read = true; else if (n.kind === 'msg') save(n.study, { ...thread(n.study), seen: Date.now() }); return n.id; });
    if (ids.length) SM.store.set('read', [...new Set([...SM.store.get('read', []), ...ids.filter((x) => x.startsWith('e'))])]);
  }
  const dayStart = (ts) => new Date(ts).setHours(0, 0, 0, 0);
  const day = (ts) => {
    const d = Math.round((dayStart(Date.now()) - dayStart(ts)) / 864e5);
    return d === 0 ? 'Сегодня' : d === 1 ? 'Вчера' : new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  };
  const time = (ts) => new Date(ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const nameOf = (id) => (cur?.id === id ? cur.name : STUDIES[id]?.name) || 'Исследование без названия';

  const bellBox = html(`<div class="bell"><button class="bell-btn" type="button">${SM.icon('bell')}<i hidden></i></button>
    <div class="pop bell-pop" role="dialog" aria-label="Уведомления"><div class="bell-head"><b>Уведомления</b><button type="button" data-readall>Прочитать все</button></div><div class="bell-list"></div></div></div>`);
  document.querySelector('.topbar .avatar')?.before(bellBox);
  const bellBtn = bellBox.querySelector('.bell-btn'), bellPop = bellBox.querySelector('.bell-pop'), bell = SM.popover(bellBtn, bellPop, { align: 'right' });
  function drawBell() {
    const list = news(), n = list.filter((x) => !x.read).length;
    bellBtn.querySelector('i').hidden = !n;
    bellBtn.setAttribute('aria-label', n ? `Уведомления, непрочитанных: ${n}` : 'Уведомления');
    bellPop.querySelector('[data-readall]').hidden = !n;
    bellPop.querySelector('.bell-list').innerHTML = list.map((x) => `<a class="note ${x.read ? '' : 'new'}" href="${x.kind === 'msg' && STUDIES[x.study] ? link(x.study, 'chat=open') : STUDIES[x.study]?.href || '#'}" data-note="${x.id}">
      <span class="ico">${SM.icon(KIND[x.kind].icon)}</span><span class="note-t"><b>${KIND[x.kind].text}</b><small>${esc(nameOf(x.study))}</small>${x.sub ? `<small class="note-q">${esc(x.sub)}</small>` : ''}</span>
      <time>${day(x.ts) === 'Сегодня' ? time(x.ts) : day(x.ts)}</time>${x.read ? '' : '<span class="sr-only">Не прочитано</span>'}</a>`).join('');
  }
  const link = (id, q) => STUDIES[id].href + (STUDIES[id].href.includes('?') ? '&' : '?') + q;
  bellPop.addEventListener('click', (e) => {
    if (e.target.closest('[data-readall]')) { markRead(news()); refresh(); bellBtn.focus(); return; }
    const a = e.target.closest('[data-note]'); if (!a) return;
    const x = news().find((k) => k.id === a.dataset.note); if (!x) return;
    markRead([x]);
    if (cur?.id === x.study) { e.preventDefault(); bell.close(); refresh(); if (x.kind === 'msg') open(); } // already here
  });

  /* ---------- the chat itself ---------- */
  const pill = html(`<button class="chat-pill" type="button" aria-haspopup="dialog" aria-expanded="false" hidden>${SM.icon('chat')}<span>Чат с менеджером</span><b hidden></b></button>`);
  const scrim = html('<div class="chat-scrim"></div>');
  const panel = html(`<section class="chat" role="dialog" aria-modal="true" aria-labelledby="chatT" inert>
    <header><div><h2 id="chatT">Чат с менеджером</h2><p></p></div><button class="chat-x" type="button" data-close aria-label="Закрыть чат">${SM.icon('x')}</button></header>
    <div class="chat-log" role="log" aria-live="polite" tabindex="0" aria-label="Сообщения"></div>
    <form><textarea rows="3" placeholder="Напишите сообщение" aria-label="Сообщение менеджеру" maxlength="2000"></textarea><button class="btn btn-primary" type="submit" disabled>Отправить</button></form>
  </section>`);
  const log = panel.querySelector('.chat-log'), field = panel.querySelector('textarea'), sendBtn = panel.querySelector('[type=submit]');
  const initials = document.querySelector('.topbar .avatar')?.textContent.trim() || 'Вы';
  let isOpen = false, drawn = '';
  function drawChat() {
    if (!cur) return;
    if (isOpen && unread(cur.id)) save(cur.id, { ...thread(cur.id), seen: Date.now() });
    const t = thread(cur.id), n = unread(cur.id), mark = pill.querySelector('b');
    mark.hidden = !n; mark.textContent = n;
    pill.setAttribute('aria-label', n ? `Чат с менеджером, новых сообщений: ${n}` : 'Чат с менеджером');
    panel.querySelector('header p').textContent = cur.name || 'Исследование без названия';
    const key = JSON.stringify([cur.id, t.msgs.length, t.pend.length]);
    if (key === drawn) return;
    drawn = key;
    const row = (me, when, body) => `<div class="msg"><span class="msg-a ${me ? '' : 'staff'}" aria-hidden="true">${me ? esc(initials) : 'М'}</span><div><div class="msg-h"><b>${me ? 'Вы' : 'Менеджер'}</b>${when}</div>${body}</div></div>`;
    log.innerHTML = t.msgs.map((m) => row(m.me, `<time>${day(m.ts) === 'Сегодня' ? '' : `${day(m.ts)}, `}${time(m.ts)}</time>`, `<p>${esc(m.text)}</p>`)).join('')
      + (t.pend.length ? row(false, '', '<div class="typing" role="img" aria-label="Менеджер печатает"><i></i><i></i><i></i></div>') : '');
    log.scrollTop = log.scrollHeight;
  }
  function refresh() { drawChat(); drawBell(); }
  const phone = matchMedia('(max-width: 760px)');
  function open() {
    if (!cur || isOpen) { if (isOpen) field.focus(); return; }
    isOpen = true; bell.close();
    panel.inert = false; panel.classList.add('open'); scrim.classList.add('open'); pill.classList.add('off'); pill.setAttribute('aria-expanded', 'true');
    document.documentElement.style.setProperty('--sbw', `${innerWidth - document.documentElement.clientWidth}px`); // no jump when the scrollbar goes
    document.documentElement.classList.add('chat-on');
    refresh(); log.scrollTop = log.scrollHeight;
    (phone.matches ? panel.querySelector('[data-close]') : field).focus({ preventScroll: true }); // on a phone the keyboard waits for a tap
  }
  function close(back = true) {
    if (!isOpen) return;
    isOpen = false; panel.inert = true; panel.classList.remove('open'); scrim.classList.remove('open'); pill.classList.remove('off'); pill.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('chat-on');
    if (back) pill.focus({ preventScroll: true });
  }
  const grow = () => { field.style.height = 'auto'; field.style.height = `${Math.min(160, Math.max(76, field.scrollHeight))}px`; sendBtn.disabled = !field.value.trim(); };
  function send() {
    const text = field.value.trim(); if (!text || !cur) return;
    const t = thread(cur.id), said = new Set([...t.msgs, ...t.pend].map((m) => m.text));
    t.msgs.push({ me: true, text, ts: Date.now() });
    t.pend.push({ text: answerTo(text, said), due: Date.now() + 2600 });
    t.seen = Date.now(); save(cur.id, t);
    field.value = ''; grow(); field.focus(); refresh(); wait();
  }
  /* answers come even if the person has gone to another page */
  let timer;
  function wait() {
    clearTimeout(timer);
    const now = Date.now(), chats = all(); let next = Infinity, came = false;
    Object.values(chats).forEach((t) => {
      t.pend.filter((p) => p.due <= now).forEach((p) => { t.msgs.push({ me: false, text: p.text, ts: Math.max(now, t.seen + 1) }); came = true; });
      t.pend = t.pend.filter((p) => p.due > now);
      t.pend.forEach((p) => { next = Math.min(next, p.due); });
    });
    if (came) { SM.store.set('threads', chats); refresh(); }
    if (next < Infinity) timer = setTimeout(wait, next - now + 20);
  }
  pill.addEventListener('click', open);
  scrim.addEventListener('click', () => close());
  panel.querySelector('[data-close]').addEventListener('click', () => close());
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
    if (e.key !== 'Tab') return; // the page behind is dimmed, focus stays in the panel
    const stops = [...panel.querySelectorAll('button:not([disabled]), textarea, .chat-log')], edge = e.shiftKey ? stops[0] : stops.at(-1);
    if (document.activeElement === edge) { e.preventDefault(); (e.shiftKey ? stops.at(-1) : stops[0]).focus(); }
  });
  field.addEventListener('input', grow);
  field.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
  panel.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); send(); });
  window.addEventListener('storage', (e) => { if (e.key?.startsWith('sm:')) refresh(); });

  SM.chat = {
    open, close,
    mount({ study, stage }) {
      const s = typeof study === 'string' ? { id: study, name: STUDIES[study]?.name } : study;
      if (stage === 'draft') return SM.chat.unmount();
      if (cur && cur.id !== s.id) close(false);
      cur = { ...s, stage };
      if (!pill.isConnected) document.body.append(scrim, panel, pill);
      pill.hidden = false; document.documentElement.classList.add('has-chat');
      if (!all()[s.id]) save(s.id, thread(s.id));
      markRead(news().filter((n) => n.study === s.id && n.kind !== 'msg')); // the study itself shows this
      refresh(); wait();
      const url = new URL(location.href);
      if (url.searchParams.get('chat') === 'open') { url.searchParams.delete('chat'); history.replaceState(null, '', url); open(); }
    },
    unmount() { close(false); cur = null; drawn = ''; pill.hidden = true; document.documentElement.classList.remove('has-chat'); drawBell(); },
    notify(kind) { if (!cur) return; live.unshift({ id: `l${live.length}`, live: true, study: cur.id, kind, ts: Date.now(), read: false }); drawBell(); },
  };
  drawBell(); wait();
})();
