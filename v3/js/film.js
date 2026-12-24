/* Demo footage: an animatic drawn in code. The brand «Утро» and the story are made up.
   0 город · 4 будильник · 7,5 пустая банка · 11 разговор · 20 заказ · 23 курьер · 25 пэкшот · 28 чашка */
(() => {
  /* version «c» is a 15-second cut: [from, to, second of the full film it starts at] */
  const CUTS = { c: [[0, 3, 4], [3, 8, 11], [8, 11, 20], [11, 15, 25]] };
  SM.srcTime = (video, t) => { const k = CUTS[video]?.find(([, to], i, all) => t < to || i === all.length - 1); return k ? k[2] + t - k[0] : t; };
  const GRADE = { b: ['#ffb46b', 0.16], c: ['#5b7cff', 0.1], d: ['#7fd6b0', 0.2], e: ['#c78bff', 0.16] };

  let c;
  const F = (f) => { c.fillStyle = f; };
  const box = (x, y, w, h, f, r = 0) => { F(f); c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const oval = (x, y, rx, ry, f, rot = 0) => { F(f); c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fill(); };
  const path = (d, f) => { F(f); c.fill(new Path2D(d)); };
  const line = (d, s, w) => { c.strokeStyle = s; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(new Path2D(d)); };
  const lin = (y0, y1, ...st) => { const g = c.createLinearGradient(0, y0, 0, y1); st.forEach((s, i) => g.addColorStop(i / (st.length - 1), s)); return g; };
  const glow = (x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,240,210,0)'); F(g); c.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const at = (x, y, s, fn) => { c.save(); c.translate(x, y); c.scale(s, s); fn(); c.restore(); };
  const text = (s, x, y, size, f, w = 600) => { F(f); c.font = `${w} ${size}px Inter, Arial, sans-serif`; c.fillText(s, x, y); };

  /* people: head centre at 0,0, head about 200 high */
  function anna(mood, talk, look = 0) {
    path('M-210 420C-205 235-120 165 0 165S205 235 210 420z', '#e9a13b');
    path('M-62 168C-40 205 40 205 62 168L50 120H-50z', '#f0b999');
    oval(0, -118, 58, 52, '#a4502b'); oval(0, -14, 116, 122, '#a4502b');
    oval(-94, 18, 17, 24, '#f3c1a3'); oval(94, 18, 17, 24, '#f3c1a3');
    path('M-92-10C-92-80-50-100 0-100S92-80 92-10V20C92 88 46 128 0 128S-92 88-92 20z', '#f7cbb0');
    path('M-98 6C-96-92-30-112 14-108C78-104 100-60 98 6C84-40 50-62 22-66C-14-40-70-34-98 6z', '#b85c32');
    face(mood, talk, look, '#6b341c');
  }
  function max(mood, talk, look = 0) {
    path('M-235 430C-230 240-130 172 0 172S230 240 235 430z', '#2f7d7a');
    path('M-66 176C-40 214 40 214 66 176L54 120H-54z', '#c98f6d');
    oval(-96, 18, 18, 25, '#cf9674'); oval(96, 18, 18, 25, '#cf9674');
    path('M-94-20C-94-84-50-104 0-104S94-84 94-20V26C94 92 50 134 0 134S-94 92-94 26z', '#d9a382');
    path('M-92 34C-84 58-60 66-34 60C-14 54 14 54 34 60C60 66 84 58 92 34C92 98 48 138 0 138S-92 98-92 34z', '#5a3a2c');
    path('M-100 2C-112-104-54-138 8-134C82-132 112-86 100 2C92-28 84-48 70-60C30-52-34-54-66-66C-82-48-92-28-100 2z', '#3a2720');
    face(mood, talk, look, '#2c1c16', 1);
  }
  function face(mood, talk, look, brow, beard) {
    const e = mood === 'sleep';
    [-38, 38].forEach((x) => {
      if (e) line(`M${x - 15} 8Q${x} 18 ${x + 15} 8`, '#3a2720', 6);
      else { oval(x, 6, 15, 17, '#fff'); oval(x + look * 6, 8, 8.5, 10, '#33211b'); oval(x + look * 6 + 3, 4, 2.6, 2.6, '#fff'); }
      const up = mood === 'wow' ? -10 : mood === 'sad' ? 4 : 0, tilt = mood === 'sad' ? (x < 0 ? -7 : 7) : 0;
      line(`M${x - 18} ${-24 + up - tilt}Q${x} ${-34 + up} ${x + 18} ${-24 + up + tilt}`, brow, 7);
    });
    line(`M${look * 5} 18Q${look * 5 + 9} 42 ${look * 5 - 4} 46`, 'rgba(120,60,35,.45)', 5);
    const open = talk ? 5 + 11 * Math.abs(Math.sin(talk * 7)) : 0;
    if (open) { oval(0, 82, 25, open, '#7a2b2b'); if (open > 9) oval(0, 82 + open * .5, 14, open * .4, '#e07b78'); }
    else line(mood === 'happy' || mood === 'wow' ? 'M-30 74Q0 104 30 74' : mood === 'sad' ? 'M-24 90Q0 74 24 90' : 'M-22 82Q0 86 22 82', beard ? '#2c1512' : '#a34a41', 7);
    if (!beard) { oval(-62, 52, 17, 11, 'rgba(236,120,100,.28)'); oval(62, 52, 17, 11, 'rgba(236,120,100,.28)'); }
  }
  const steam = (x, y, t, col = 'rgba(255,255,255,.55)') => [-26, 4, 34].forEach((dx, i) => { const s = Math.sin(t * 1.6 + i) * 12; line(`M${x + dx} ${y}C${x + dx - 20 + s} ${y - 34} ${x + dx + 20 - s} ${y - 62} ${x + dx + s} ${y - 100}`, col, 9); });
  function cup(x, y, s) { at(x, y, s, () => { path('M-70-80H70L56 80Q54 92 42 92H-42Q-54 92-56 80z', '#fff'); path('M-65-24H65L58 48H-58z', '#503894'); box(-78, -100, 156, 26, '#33245f', 10); sun(0, 12, .34, '#ffbb1d'); }); }
  function sun(x, y, s, col) { at(x, y, s, () => { path('M-50 14A50 50 0 0 1 50 14z', col); line('M-74 32H74', col, 13); [-90, -45, 0, 45, 90].forEach((a) => { const r = (a - 90) * Math.PI / 180; line(`M${Math.cos(r) * 68} ${14 + Math.sin(r) * 68}L${Math.cos(r) * 90} ${14 + Math.sin(r) * 90}`, col, 12); }); }); }
  function kitchen(shift = 0) {
    F(lin(0, 720, '#f6e4cf', '#f0d3b4')); c.fillRect(0, 0, 1280, 720);
    c.save(); c.translate(shift, 0);
    box(760, 70, 330, 330, '#fff8ec', 10); F(lin(80, 390, '#a9d7f2', '#ffe9c0')); c.fillRect(776, 86, 298, 298); box(918, 86, 14, 298, '#fff8ec'); box(776, 226, 298, 12, '#fff8ec');
    glow(1010, 150, 280, 'rgba(255,232,170,.75)');
    box(-80, 120, 480, 18, '#b9814f', 4); [[-20, '#d9674b'], [60, '#6aa38c'], [140, '#f3c14f'], [250, '#fff']].forEach(([x, f]) => box(x, 56, 58, 66, f, 8));
    c.restore();
  }
  function hall() {
    F(lin(0, 720, '#d8e2ee', '#c3cfe0')); c.fillRect(0, 0, 1280, 720); box(0, 620, 1280, 100, '#a9b6cb');
    box(330, 40, 620, 600, '#7d5a47', 6); F(lin(60, 620, '#ffe2b0', '#ffd08a')); c.fillRect(356, 64, 568, 560); glow(640, 260, 420, 'rgba(255,250,225,.9)');
  }
  const PHONE = (x, y, w, h, t) => {
    box(x, y, w, h, '#1f1a33', w * .13); box(x + w * .045, y + w * .045, w * .91, h - w * .09, '#fffaf2', w * .1);
    const s = w / 320; at(x, y, s, () => {
      box(120, 26, 80, 16, '#1f1a33', 8); sun(66, 92, .34, '#ffbb1d'); text('Утро', 102, 104, 32, '#33245f', 700);
      box(30, 134, 260, 176, '#efe7ff', 18); cup(160, 226, .72);
      text('Капучино', 34, 350, 25, '#262626'); text('15 минут', 34, 380, 20, '#7a7f86', 500);
      box(30, 404, 260, 54, t ? '#59bd57' : '#503894', 14); text(t ? 'Заказ принят' : 'Заказать', t ? 82 : 104, 439, 23, '#fff');
    });
  };

  function scene(t) {
    if (t < 4) {
      F(lin(0, 720, '#4c5fa3', '#f2a07b', '#ffd89a')); c.fillRect(0, 0, 1280, 720);
      const y = 500 - t * 42; glow(820, y, 420, 'rgba(255,226,150,.8)'); oval(820, y, 74, 74, '#fff0c4');
      [[-40, 330, 220], [160, 400, 170], [310, 280, 190], [520, 430, 210], [930, 380, 180], [1090, 300, 230]].forEach(([x, h, w], i) => {
        const px = x - t * 9; box(px, h, w, 460, '#6e5a86'); for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) box(px + 26 + b * (w - 40) / 3, h + 34 + a * 62, 26, 34, (a * 3 + b + i * 2 + Math.floor(t / 1.4)) % 5 ? '#58466f' : '#ffdc8f', 3);
      });
      [[0, 540, 260], [250, 590, 240], [470, 520, 290], [740, 570, 270], [1000, 530, 330]].forEach(([x, h, w]) => box(x - t * 20, h, w, 300, '#3b2f55'));
    } else if (t < 7.5) {
      const k = t - 4, awake = k > 1.7;
      F(lin(0, 720, '#6f7bb0', '#b6a6c9')); c.fillRect(0, 0, 1280, 720); glow(1180, 60, 620, 'rgba(255,214,150,.65)');
      box(120, 250, 960, 420, '#f7f1fa', 90); box(0, 560, 1280, 200, '#d9cbe8', 60);
      at(600, 380 - k * 6, 1.5, () => { c.rotate(-.16); anna(awake ? 'sad' : 'sleep', 0, .6); }); box(-20, 610, 1320, 200, '#c9b7de', 70);
      const sh = awake ? 0 : Math.sin(t * 60) * 5; at(1080 + sh, 480, 1, () => { oval(-46, -84, 28, 22, '#d9674b', -.5); oval(46, -84, 28, 22, '#d9674b', .5); oval(0, 0, 92, 92, '#e57a5c'); oval(0, 0, 70, 70, '#fff'); line('M0 0V-44M0 0L30 14', '#3b2f55', 9); });
    } else if (t < 11) {
      kitchen(-(t - 7.5) * 8); box(0, 520, 1280, 220, '#c98d58'); box(0, 520, 1280, 18, '#e0a870');
      at(470, 372, 1.35, () => { box(-86, -118, 172, 34, '#8b5a36', 10); box(-98, -86, 196, 196, 'rgba(255,255,255,.72)', 26); box(-84, -30, 168, 74, '#f3e2cd', 6); text('кофе', -44, 18, 34, '#7a4b2b', 700); [[-50, 96], [10, 100], [48, 94]].forEach(([x, y]) => oval(x, y, 11, 7, '#5a351d', .4)); });
      at(930, 330 + Math.sin(t) * 5, 1.12, () => anna('sad', 0, -1));
    } else if (t < 20) {
      const k = t - 11, close = k < 3 ? 0 : k < 5 ? 1 : k < 7 ? 2 : 0; kitchen(close ? (close === 1 ? -120 : 90) : 0);
      if (close === 1) at(600, 340, 1.75, () => anna('sad', t, .7));
      else if (close === 2) at(690, 330, 1.7, () => max('happy', t, -.7));
      else {
        at(380, 330, 1.02, () => anna(k > 7 ? 'wow' : 'sad', k > 7 ? 0 : t, .9)); at(890, 310, 1.05, () => max('happy', k > 7 ? t : 0, -.9));
        box(-20, 600, 1320, 160, '#c98d58'); box(-20, 600, 1320, 16, '#e0a870'); at(640, 560, .62, () => { path('M-70-40H70L58 80H-58z', '#fff'); oval(0, -40, 70, 14, '#e6ded6'); });
      }
    } else if (t < 23) {
      F(lin(0, 720, '#f3d9bd', '#d99f72')); c.fillRect(0, 0, 1280, 720); glow(240, 120, 520, 'rgba(255,245,215,.8)');
      path('M430 760C420 600 440 520 500 470L560 380L870 420C900 520 900 640 880 760z', '#f0b999'); PHONE(500, 70, 320, 610, t > 21.6);
      path('M470 520C450 470 480 430 520 440L560 470C570 500 560 530 530 540z', '#f7cbb0'); const p = t > 21.2 && t < 21.7 ? 14 : 0; path(`M930 760C920 640 860 ${560 - p} 740 ${520 - p}C700 ${506 - p} 690 ${540 - p} 720 ${556 - p}C790 600 800 680 800 760z`, '#f7cbb0');
    } else if (t < 25) {
      hall(); at(640 + Math.sin(t * 3) * 3, 300, 1.05, () => { max('happy', 0, 0); path('M-104-30C-110-120-50-142 0-142S110-120 104-30L150-22Q152-8 140-8H-104z', '#503894'); });
      at(640, 560, 1.15, () => { box(-104, -80, 208, 190, '#ffbb1d', 14); line('M-40-80C-40-130 40-130 40-80', '#d38f00', 10); sun(0, 8, .7, '#503894'); });
    } else if (t < 28) {
      F(lin(0, 720, '#ffe9c4', '#ffd59a')); c.fillRect(0, 0, 1280, 720); glow(960, 380, 520, 'rgba(255,255,240,.95)');
      sun(160, 104, .62, '#503894'); text('Утро', 226, 132, 64, '#33245f', 700);
      text('Кофе у двери', 115, 286, 78, '#262626', 700); text('за 15 минут', 115, 376, 78, '#262626', 700);
      box(115, 468, 440, 86, '#503894', 22); text('Первая чашка в подарок', 148, 521, 31, '#fff');
      PHONE(806, 94, 320, 612, false); at(720, 610, 1, () => cup(0, 0, .8));
    } else {
      F(lin(0, 720, '#6a4fb3', '#3b2872')); c.fillRect(0, 0, 1280, 720); glow(640, 380, 560, 'rgba(255,205,130,.5)'); box(0, 600, 1280, 140, '#2c1d58');
      cup(640, 450, 1.7); steam(640, 262, t); text('Утро', 566, 150, 64, '#fff', 700);
    }
  }
  SM.drawFrame = (ctx, w, h, t, video = 'a') => {
    c = ctx; c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.scale(w / 1280, h / 720);
    scene(Math.max(0, Math.min(29.9, SM.srcTime(video, t))));
    const g = GRADE[video]; if (g) { c.globalCompositeOperation = 'multiply'; c.globalAlpha = g[1] * 2; F(g[0]); c.fillRect(0, 0, 1280, 720); }
    c.restore();
  };
  const cache = {};
  SM.frameURL = (t, w = 160, h = 90, video = 'a') => {
    const k = [t.toFixed(2), w, video].join(); if (cache[k]) return cache[k];
    const cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2;
    SM.drawFrame(cv.getContext('2d'), w * 2, h * 2, t, video);
    return (cache[k] = cv.toDataURL('image/jpeg', 0.86));
  };
})();
