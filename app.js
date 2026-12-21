(function () {
  const app = document.getElementById('app');
  const EX = window.EX, Plan = window.Plan, Figure = window.Figure;
  const KEY = 'jutro12';
  const DAY = ['ned', 'pon', 'tor', 'sre', 'čet', 'pet', 'sob'];
  const PAINS = ['koleno', 'rama', 'gleženj', 'križ'];
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const fromIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

  /* shranjevanje: telefon takoj, račun (če je na voljo) kot varnostna kopija */
  let state = { start: iso(new Date()), level: 0, log: {}, tests: [] };
  try { Object.assign(state, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  let remote = null;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    if (remote) remote.set(state).catch(() => {});
  }
  async function connect() {
    if (!window.claude?.use) return;
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      if (!db || !user) return;
      const ref = db.collection('data/users/' + await user.id()).doc('state');
      const snap = await ref.get();
      if (snap.exists) {
        const r = snap.data();
        state.log = Object.assign({}, r.log, state.log);
        if (r.start < state.start) state.start = r.start;
        if (!Object.keys(state.log).some(k => k === iso(new Date()))) state.level = r.level || 0;
        if ((r.tests || []).length > state.tests.length) state.tests = r.tests.slice();
      }
      remote = ref;
      save();
      if (screen === 'home') home();
    } catch (e) {}
  }

  let screen = 'home', check = { tired: false, pain: [] }, chosenDay = null;
  const today = () => new Date();
  const dayNo = () => chosenDay ?? today().getDay();
  const current = () => Plan.build(dayNo(), Plan.position(fromIso(state.start), today()), state.level, check);

  function render(name, html) {
    screen = name;
    app.innerHTML = html;
    window.scrollTo(0, 0);
  }
  const on = (sel, fn) => app.querySelectorAll(sel).forEach(el => el.addEventListener('click', () => fn(el)));

  /* animacija */
  let raf = 0;
  function progress(ex, t) { // 0..1 med A in B
    const ease = u => .5 - .5 * Math.cos(Math.PI * u);
    if (ex.beat) { const u = (t / ex.beat) % 2; return ease(u < 1 ? u : 2 - u); }
    if (ex.kind === 'hold') return ease(Math.min(1, t / 2));
    const [down, h1, up, h0] = ex.tempo;
    let x = t % Plan.repSec(ex);
    if (x < down) return ease(x / down);
    x -= down; if (x < h1) return 1;
    x -= h1; if (x < up) return 1 - ease(x / up);
    return 0;
  }

  function week() {
    const now = today(), mon = new Date(now);
    mon.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    return '<div class="week">' + [...Array(7)].map((_, i) => {
      const d = new Date(mon); d.setDate(mon.getDate() + i);
      const cls = (state.log[iso(d)] ? 'done ' : '') + (iso(d) === iso(now) ? 'today' : '');
      return `<span class="${cls}">${DAY[d.getDay()]}<br><span class="num" style="all:unset">${d.getDate()}</span></span>`;
    }).join('') + '</div>';
  }

  function demo(ex) { // mirna predogledna animacija
    cancelAnimationFrame(raf);
    const svg = app.querySelector('.stage svg'), t0 = performance.now();
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) return Figure.draw(svg, ex, 1);
    (function loop(now) {
      if (!svg.isConnected) return;
      const t = (now - t0) / 1000;
      Figure.draw(svg, ex, ex.kind === 'hold' && !ex.beat ? .5 - .5 * Math.cos(t * 1.4) : progress(ex, t));
      raf = requestAnimationFrame(loop);
    })(t0);
  }
  const stage = label => `<div class="stage"><svg viewBox="0 0 320 250" role="img" aria-label="${label}"></svg></div>`;

  function doseText(item) {
    const ex = EX[item.id];
    const amount = ex.kind === 'reps' ? `${item.n} ponovitev` : `${item.n} s`;
    return `${item.sets} × ${amount}${ex.sides === 2 ? ', vsaka stran' : ''}`;
  }

  function home() {
    cancelAnimationFrame(raf);
    const d = dayNo();
    if (d === 0) {
      render('home', `<div class="top"><span class="muted">Jutro 12</span><button class="quiet" data-go="log">Napredek</button></div>${week()}
        <h1>Danes je prosto</h1><p class="muted">Telo napreduje tudi med počitkom. Če želiš, naredi lahko regeneracijo.</p>
        <div class="bottom"><button id="opt">Vseeno naredi regeneracijo</button></div>`);
      on('#opt', () => { chosenDay = 6; home(); });
    } else {
      const s = current(), pos = Plan.position(fromIso(state.start), today());
      const done = state.log[iso(today())];
      render('home', `<div class="top"><span class="muted">Jutro 12</span><button class="quiet" data-go="log">Napredek</button></div>${week()}
        <div><h1>${s.title}</h1><p class="muted">${s.sub}. Sklop ${pos.block + 1}, teden ${pos.inBlock + 1} od 4</p></div>
        ${done ? '<p class="note">Današnja vadba je že opravljena.</p>' : ''}
        <div><h2>Kako si danes?</h2><div class="chips">
          <button data-tired="0" aria-pressed="${!check.tired}">Dobro</button><button data-tired="1" aria-pressed="${check.tired}">Utrujen</button></div></div>
        <div><h2>Te kaj boli?</h2><div class="chips">
          <button data-pain="" aria-pressed="${!check.pain.length}">Nič</button>${PAINS.map(p => `<button data-pain="${p}" aria-pressed="${check.pain.includes(p)}">${p[0].toUpperCase() + p.slice(1)}</button>`).join('')}</div></div>
        ${check.pain.length ? '<p class="note">Vaje za boleči del sem zamenjal z lažjimi. Ob hudi bolečini, oteklini ali če ne moreš stopiti na nogo ne vadi in pojdi k zdravniku.</p>' : ''}
        <button class="primary" id="start">Začni, <span class="num">${clock(s.seconds)}</span> min</button>
        <ol class="list">${s.items.map((i, n) => `<li data-n="${n}"><div>${EX[i.id].name}<small>${doseText(i)}</small></div><span class="muted num">${clock(Plan.itemSec(i))}</span></li>`).join('')}</ol>`);
      on('[data-tired]', b => { check.tired = b.dataset.tired === '1'; home(); });
      on('[data-pain]', b => {
        const p = b.dataset.pain;
        check.pain = !p ? [] : check.pain.includes(p) ? check.pain.filter(x => x !== p) : check.pain.concat(p);
        home();
      });
      on('#start', () => play(current()));
      on('li[data-n]', li => preview(s.items[+li.dataset.n]));
    }
    on('[data-go="log"]', log);
  }

  function preview(item) {
    const ex = EX[item.id];
    render('preview', `<div class="top"><button class="quiet" id="back">Nazaj</button><span class="muted">${doseText(item)}</span></div>
      ${stage(ex.name)}<div><h1>${ex.name}</h1><p>${ex.cue}</p></div>`);
    on('#back', home);
    demo(ex);
  }

  /* zvok in zaslon */
  let audio = null, sound = true, lock = null;
  function beep(freq, ms) {
    if (!sound || !audio) return;
    try {
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = freq; g.gain.value = .12; o.connect(g); g.connect(audio.destination);
      o.start(); o.stop(audio.currentTime + ms / 1000);
    } catch (e) {}
  }
  async function keepAwake() { try { lock = await navigator.wakeLock.request('screen'); } catch (e) {} }

  function play(session) {
    try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (e) {}
    keepAwake();
    const steps = session.items.flatMap(Plan.stepsFor);
    let k = 0, t = 0, last = performance.now(), paused = false, shown = -1, mark = '', active = 0;
    render('play', `<div class="top"><button class="quiet" id="quit">Končaj</button><span class="muted num" id="left"></span><button class="quiet" id="snd">Zvok ${sound ? 'vklopljen' : 'izklopljen'}</button></div>
      <div class="bar"><i id="bar"></i></div>${stage('Prikaz vaje')}
      <div><h2 id="name"></h2><p class="muted" id="cue"></p></div>
      <div><p class="phase" id="phase"></p><p class="count num"><b id="big"></b><span class="muted" id="unit"></span></p></div>
      <div class="bottom"><div class="row"><button id="prev">Prejšnja vaja</button><button class="primary" id="pause">Premor</button><button id="next">Naprej</button></div></div>`);
    const $ = id => app.querySelector('#' + id), svg = app.querySelector('.stage svg');
    const total = session.seconds;
    const before = i => steps.slice(0, i).reduce((a, s) => a + s.sec, 0);
    const jump = i => { k = i; t = 0; shown = -1; };

    on('#quit', () => { cancelAnimationFrame(raf); lock?.release?.(); home(); });
    on('#snd', b => { sound = !sound; b.textContent = 'Zvok ' + (sound ? 'vklopljen' : 'izklopljen'); });
    on('#pause', b => { paused = !paused; b.textContent = paused ? 'Nadaljuj' : 'Premor'; last = performance.now(); if (!paused) keepAwake(); });
    on('#next', () => { if (k + 1 >= steps.length) return finish(); jump(k + 1); });
    on('#prev', () => {
      const first = steps.findIndex(s => s.item === steps[k].item);
      jump(t < 3 && k === first && first > 0 ? steps.findIndex(s => s.item === steps[first - 1].item) : first);
    });

    function finish() {
      cancelAnimationFrame(raf); lock?.release?.(); beep(880, 400);
      done(session, Math.max(1, Math.round(active / 60)));
    }

    (function loop(now) {
      if (screen !== 'play' || !svg.isConnected) return;
      const dt = Math.max(0, (now - last) / 1000); last = now;
      if (!paused) {
        t += dt; active += dt;
        while (t >= steps[k].sec) {
          if (k + 1 >= steps.length) return finish();
          t -= steps[k].sec; k++;
        }
      }
      const s = steps[k], ex = EX[s.item.id];
      if (shown !== k) {
        shown = k;
        $('name').textContent = ex.name;
        $('cue').textContent = ex.cue;
        beep(s.type === 'work' ? 880 : 520, 180);
      }
      const left = s.sec - t;
      let phase, big, unit;
      const side = ex.sides === 2 ? (s.side ? 'druga stran' : 'prva stran') : '';
      if (s.type === 'work') {
        const set = s.item.sets > 1 ? `Serija ${s.set + 1} od ${s.item.sets}` : 'Delaj';
        phase = side ? `${set}, ${side}` : set;
        if (ex.kind === 'reps') {
          const rep = Math.min(s.item.n, Math.floor(t / Plan.repSec(ex)) + 1);
          big = rep; unit = 'od ' + s.item.n;
          if (mark !== k + ':' + rep) { if (rep > 1) beep(660, 60); mark = k + ':' + rep; }
        } else { big = Math.ceil(left); unit = 's'; }
        Figure.draw(svg, ex, progress(ex, t));
      } else {
        phase = s.type === 'intro' ? 'Pripravi se: ' + doseText(s.item) : s.type === 'switch' ? 'Zamenjaj stran' : 'Počitek';
        big = Math.ceil(left); unit = 's';
        Figure.draw(svg, ex, ex.beat ? progress(ex, t) : .5 - .5 * Math.cos(t * 1.6));
      }
      $('phase').textContent = phase;
      $('big').textContent = big;
      $('unit').textContent = unit;
      const gone = before(k) + Math.min(t, s.sec);
      $('left').textContent = 'še ' + clock(Math.max(0, total - gone));
      $('bar').style.transform = `scaleX(${gone / total})`;
      raf = requestAnimationFrame(loop);
    })(last);
  }

  function done(session, minutes) {
    const key = iso(today());
    state.log[key] = { min: minutes, day: session.title, tired: check.tired, pain: check.pain.slice() };
    save();
    render('done', `<h1>Opravljeno</h1><p class="muted">${session.title}, <span class="num">${minutes}</span> min</p>${week()}
      <div><h2>Kako težko je bilo?</h2><p class="muted">Glede na odgovor prilagodim naslednje vadbe.</p></div>
      <div class="bottom"><button data-r="1">Prelahko</button><button class="primary" data-r="0">Ravno prav</button><button data-r="-1">Pretežko</button></div>`);
    on('[data-r]', b => {
      state.level = Math.max(-2, Math.min(3, state.level + Number(b.dataset.r)));
      state.log[key].feel = Number(b.dataset.r);
      save(); home();
    });
  }

  function log() {
    cancelAnimationFrame(raf);
    const now = today(), mon = new Date(now);
    mon.setDate(now.getDate() - ((now.getDay() + 6) % 7) - 21);
    const cells = [...Array(28)].map((_, i) => {
      const d = new Date(mon); d.setDate(mon.getDate() + i);
      return `<i class="${state.log[iso(d)] ? 'done' : d > now ? 'future' : ''}" title="${iso(d)}"></i>`;
    }).join('');
    const count = Object.keys(state.log).length;
    let streak = 0; const d = new Date(now);
    if (!state.log[iso(d)]) d.setDate(d.getDate() - 1);
    for (let i = 0; i < 400; i++, d.setDate(d.getDate() - 1)) {
      if (state.log[iso(d)]) streak++;
      else if (d.getDay() !== 0 && d.getDay() !== 6) break; // vikend ne prekine niza
    }
    const tests = state.tests.slice(-6).reverse();
    render('log', `<div class="top"><button class="quiet" id="back">Nazaj</button></div>
      <div><h1>Napredek</h1><p class="muted">Zapored: <span class="num">${streak}</span>. Vseh vadb: <span class="num">${count}</span></p></div>
      <div><h2>Zadnji 4 tedni</h2><div class="cal" style="margin-top:8px">${cells}</div></div>
      <div><h2>Test vsake 4 tedne</h2><p class="muted">Stoj na eni nogi z zaprtimi očmi (največ 60 s) in preštej dvige na prste na eni nogi do utrujenosti.</p></div>
      <form id="test">
        <div class="row"><label>Ravnotežje leva, s<input name="bl" type="number" min="0" inputmode="numeric" required></label><label>Ravnotežje desna, s<input name="br" type="number" min="0" inputmode="numeric" required></label></div>
        <div class="row" style="margin-top:8px"><label>Dvigi leva<input name="cl" type="number" min="0" inputmode="numeric" required></label><label>Dvigi desna<input name="cr" type="number" min="0" inputmode="numeric" required></label></div>
        <button class="primary" style="width:100%;margin-top:12px">Shrani test</button>
      </form>
      ${tests.length ? `<ol class="list">${tests.map(x => `<li><div>${fromIso(x.date).toLocaleDateString('sl-SI')}<small>ravnotežje ${Number(x.bl)} / ${Number(x.br)} s, dvigi ${Number(x.cl)} / ${Number(x.cr)}</small></div></li>`).join('')}</ol>` : '<p class="muted">Testa še ni. Naredi prvega ta teden, da boš imel s čim primerjati.</p>'}
      <details><summary>Kako deluje program</summary><p>Vsak dan ima svoj poudarek. Vaje se zamenjajo na 4 tedne, količina pa znotraj sklopa raste. Med vadbo bolečina ne sme preseči 5 od 10 in se mora do jutra umiriti. Aplikacija ne nadomešča pregleda pri fizioterapevtu.</p></details>`);
    on('#back', home);
    app.querySelector('#test').addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(e.target), row = { date: iso(today()) };
      for (const [k, v] of f) row[k] = Number(v);
      state.tests = state.tests.concat(row); save(); log();
    });
  }

  home();
  connect();
})();
