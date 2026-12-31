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
        state.diary = Object.assign({}, r.diary, state.diary);
        for (const k of ['theme', 'sound', 'vibe', 'rest', 'diff', 'disliked', 'missing', 'training', 'skip']) if (state[k] === undefined && r[k] !== undefined) state[k] = r[k];
        if (r.start < state.start) state.start = r.start;
        if (!Object.keys(state.log).some(k => k === iso(new Date()))) state.level = r.level || 0;
        if ((r.tests || []).length > state.tests.length) state.tests = r.tests.slice();
      }
      remote = ref;
      applyPrefs();
      save();
      if (screen === 'home') home(); else if (screen === 'calendar') calendar(); else if (screen === 'progress') progressView();
    } catch (e) {}
  }

  let screen = 'home', check = { tired: false, pain: [] }, chosenDay = null;
  let month = null, picked = null;
  let layers = []; // odprte plošče, zadnja je na vrhu
  if (history.state) history.replaceState(null, ''); // po ponovnem nalaganju začnemo čisto
  const today = () => new Date();
  const training = () => state.training || [2, 3, 4, 5]; // dnevi treninga, 0 = nedelja
  /* kaj je na vrsti na izbrani dan: za naprej predpostavim, da vmes nič ne izpustiš */
  function planFor(date) {
    const start = fromIso(state.start), skip = state.skip || [];
    if (iso(date) <= iso(today())) return Plan.next(date, state.log, training(), start, skip);
    const log = { ...state.log };
    for (let d = addDays(today(), 0); iso(d) < iso(date); d = addDays(d, 1)) if (!log[iso(d)]) {
      const p = Plan.next(d, log, training(), start, skip);
      if (p.type >= 1 && p.type <= 5) log[iso(d)] = { day: Plan.DAYS[p.type].title };
    }
    return Plan.next(date, log, training(), start, skip);
  }
  // današnji program; ko je vadba opravljena, ostane tista, ki si jo naredil
  function todayPlan() {
    const done = state.log[iso(today())], type = done && Plan.typeOf(done.day);
    return type ? { type, light: done.day.endsWith('lažja'), back: false, days: 0 } : planFor(today());
  }
  const dayNo = () => chosenDay ?? todayPlan().type;
  const skipped = d => !!state.skip?.includes(iso(d));
  // koliko vadb je v tem tednu sploh mogočih
  const weekGoal = from => [...Array(7)].filter((_, i) => { const d = addDays(from, i), t = Plan.week(training())[d.getDay()]; return t > 0 && t < 6 && !skipped(d); }).length;
  /* dnevi, ko ne boš mogel: izbor za ta ali naslednji teden, pod njim takoj preračunan teden */
  function skipSheet() {
    let shift = 0;
    const sheet = openSheet(`<header><h1>Kdaj ne moreš?</h1><p class="muted">Tapni dan, ko vadbe ne boš naredil. Teden se preračuna.</p></header>
      <div class="seg" data-on="0"><i></i><button data-shift="0" aria-pressed="true">Ta teden</button><button data-shift="1" aria-pressed="false">Naslednji</button></div>
      <div class="traindays skipdays"></div><ul class="plan"></ul>`);
    sheet.querySelector('.close').textContent = 'Končano';
    const days = sheet.querySelector('.skipdays'), list = sheet.querySelector('.plan');
    const show = changed => {
      const from = addDays(monday(today()), shift * 7), week = [...Array(7)].map((_, i) => addDays(from, i));
      days.innerHTML = week.map(d => { const past = iso(d) < iso(today()) || (iso(d) === iso(today()) && !!done_(d));
        return `<button data-skip="${iso(d)}" aria-pressed="${skipped(d)}" aria-label="${longDate(d)}${skipped(d) ? ', ne morem' : ''}" ${past ? 'disabled' : ''}><span>${DAY[d.getDay()]}</span><b>${icon('close')}</b></button>`; }).join('');
      list.innerHTML = week.map(d => {
        const done = done_(d), past = iso(d) < iso(today());
        const p = done || past ? null : planFor(d), type = done ? Plan.typeOf(done.day) : p?.type;
        const title = done ? done.day : skipped(d) ? 'Ne moreš' : type ? Plan.DAYS[type].title + (p.light ? ', lažja' : '') : past ? 'Mimo' : 'Prosto';
        return `<li class="${type ? 'c' + catOf(title) : 'off'}"><span>${DAY[d.getDay()]}</span><i></i><b>${title}${type === 6 && !done ? ', po želji' : ''}</b>${done ? '<em>narejeno</em>' : training().includes(d.getDay()) ? '<em>trening</em>' : ''}</li>`;
      }).join('');
      days.querySelectorAll('[data-skip]').forEach(b => b.addEventListener('click', () => {
        const k = b.dataset.skip, now = state.skip || [], old = iso(addDays(today(), -60));
        state.skip = (now.includes(k) ? now.filter(x => x !== k) : now.concat(k)).filter(x => x > old);
        chosenDay = null; save(); buzz(8); show(true);
      }));
      if (changed && !still()) list.animate([{ opacity: .3 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
    };
    sheet.querySelectorAll('[data-shift]').forEach(b => b.addEventListener('click', () => {
      shift = +b.dataset.shift; buzz(8);
      sheet.querySelector('.seg').dataset.on = shift;
      sheet.querySelectorAll('[data-shift]').forEach(x => x.setAttribute('aria-pressed', x === b));
      show(true);
    }));
    sheet.addEventListener('close', () => { if (screen === 'home') home(); });
    show();
  }
  const sessionFor = (date, day, chk) => Plan.build(day, Plan.position(fromIso(state.start), date), state.level + 2 * (state.diff || 0), { ...chk, missing: state.missing || [], disliked: state.disliked || [], ease: Object.keys(eased(date)) });
  /* dnevnik bolečine: ocena 0 do 10 po delih telesa; tri zapisi zapored s 4 ali več olajšajo ta del za en teden */
  const HURT = 4;
  function eased(date) {
    const out = {}, days = Object.keys(state.diary || {}).sort().filter(k => k <= iso(date));
    for (const part of PAINS) for (let i = 2; i < days.length; i++) {
      const three = days.slice(i - 2, i + 1), last = fromIso(three[2]);
      if (three.every(k => state.diary[k][part] >= HURT) && Math.round((last - fromIso(three[0])) / 864e5) <= 4 && date < addDays(last, 7)) out[part] = addDays(last, 6);
    }
    return out;
  }
  const painForm = () => { const now = state.diary?.[iso(today())] || {}; return `<div class="pains">${PAINS.map(p => `<label><span>${cap(p)}</span><output class="num"></output><input type="range" min="0" max="10" value="${now[p] || 0}" data-part="${p}" aria-label="${cap(p)}, bolečina od 0 do 10"><small class="num" aria-hidden="true"><i>0</i><i>5</i><i>10</i></small></label>`).join('')}</div><p class="muted hint" data-advice></p>`; };
  // zapiše trenutne vrednosti drsnikov za danes
  function writePain(root) {
    const row = {};
    root.querySelectorAll('[data-part]').forEach(i => { row[i.dataset.part] = Number(i.value); });
    state.diary = { ...state.diary, [iso(today())]: row };
    save();
  }
  // barva in beseda povesta stopnjo
  function grade(input) {
    const v = Number(input.value), level = !v ? 0 : v < 4 ? 1 : v < 7 ? 2 : 3;
    input.parentElement.dataset.level = level;
    input.style.setProperty('--p', v * 10 + '%');
    input.style.setProperty('--f', v / 10);
    input.previousElementSibling.innerHTML = `${['Ne boli', 'Blaga', 'Zmerna', 'Močna'][level]}<b>${v}</b>`;
  }
  function bindPain(root) {
    const advise = () => { root.querySelector('[data-advice]').textContent = [...root.querySelectorAll('[data-part]')].some(i => i.value >= 7) ? 'Pri tako močni bolečini ne vadi tega dela in pojdi k zdravniku ali fizioterapevtu.' : '0 pomeni nič, 10 najhujše.'; };
    root.querySelectorAll('[data-part]').forEach(i => {
      grade(i);
      i.addEventListener('input', () => { const was = i.parentElement.dataset.level; grade(i); if (i.parentElement.dataset.level !== was) buzz(8); advise(); });
      i.addEventListener('change', () => writePain(root));
    });
    advise();
  }
  // zadnjih 28 dni, vsak del v svoji vrstici
  function painRows() {
    const days = [...Array(28)].map((_, i) => state.diary?.[iso(addDays(today(), i - 27))]);
    if (!Object.keys(state.diary || {}).length) return '<p class="muted">Po vadbi oceni, koliko boli, in tu boš videl, ali se stanje izboljšuje.</p>';
    return PAINS.map(p => {
      const last = [...days].reverse().find(d => d);
      return `<div class="painrow"><span>${cap(p)}</span><svg viewBox="0 0 168 32" preserveAspectRatio="none" aria-hidden="true">${days.map((d, i) => d ? `<rect class="${d[p] >= HURT ? 'high' : ''}" x="${i * 6}" y="${30 - d[p] * 3}" width="4" height="${d[p] * 3 + 2}" rx="1"/>` : '').join('')}</svg><b class="num">${last ? last[p] + '/10' : '–'}</b></div>`;
    }).join('') + '<p class="muted hint">Zadnjih 28 dni. Oranžno je 4 ali več.</p>';
  }
  const current = () => { const p = todayPlan(); return sessionFor(today(), dayNo(), { ...check, light: chosenDay == null && p.light, back: p.back }); };
  const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
  const monday = d => addDays(d, -((d.getDay() + 6) % 7));
  const longDate = d => d.toLocaleDateString('sl-SI', { weekday: 'long', day: 'numeric', month: 'long' });
  const cap = t => t[0].toUpperCase() + t.slice(1);
  const workday = d => d.getDay() >= 1 && d.getDay() <= 5;

  const ICON = {
    home: '<path d="M3 11 12 3l9 8"/><path d="M5 10v10h14V10"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    left: '<path d="m15 5-7 7 7 7"/>', right: '<path d="m9 5 7 7-7 7"/>', check: '<path d="m5 13 4 4L19 7"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    sound: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.5zM15.5 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
    mute: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.5zM16 9.500l5 5M21 9.500l-5 5"/>',
    pause: '<path class="solid" d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"/>',
    play: '<path class="solid" d="M8 5.500v13L19 12z"/>',
    prev: '<path class="solid" d="M18 6v12l-9-6z"/><path d="M6.500 6v12"/>',
    prefs: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
    next: '<path class="solid" d="M6 6v12l9-6z"/><path d="M17.500 6v12"/>'
  };
  const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

  const TABS = [['home', 'home', 'Danes'], ['calendar', 'calendar', 'Koledar'], ['progress', 'chart', 'Napredek']];
  let lastTab = 0;
  const scrolls = {}; // kje na posameznem zavihku si nazadnje bil
  // stara stran odrsne ven, nova hkrati noter (brskalniki brez tega dobijo kratek zdrs)
  let turn = 0;
  function goTab(id) {
    buzz(8);
    const show = () => ({ home, calendar, progress: progressView })[id]();
    const at = name => TABS.findIndex(t => t[0] === name), root = document.documentElement;
    if (id === screen || still() || !document.startViewTransition) return show();
    const mine = ++turn;
    root.dataset.dir = at(id) > at(screen) ? 'next' : 'prev';
    document.startViewTransition(show).finished.finally(() => { if (mine === turn) delete root.dataset.dir; });
  }
  const buzz = p => { if (state.vibe === false) return; try { navigator.vibrate?.(p); } catch (e) {} };
  function tap(button, dx = 0) {
    if (still()) return;
    const opt = { duration: 200, easing: 'cubic-bezier(.2,.8,.2,1)' };
    button.firstElementChild.animate(dx ? [{ transform: 'none' }, { transform: `translateX(${dx}px)` }, { transform: 'none' }] : [{ transform: 'scale(.5)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: .7 }, { transform: 'none' }], opt);
    button.animate([{ boxShadow: '0 0 0 0 rgb(150 150 160 / .5)' }, { boxShadow: '0 0 0 12px rgb(150 150 160 / 0)' }], opt);
  }
  const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function render(name, html, tabs) {
    const changed = name !== screen || !app.firstChild;
    if (app.querySelector('.tabs')) scrolls[screen] = window.scrollY;
    // vsak izris, ki ni del potega, pospravi njegove ostanke
    if (document.documentElement.dataset.dir !== 'drag') { settling = null; document.querySelectorAll('.ghost').forEach(g => g.remove()); }
    const idx = TABS.findIndex(t => t[0] === name), from = lastTab;
    screen = name;
    const bar = tabs ? `<nav class="tabs" style="--i:${from}"><b class="pill"></b>${TABS.map(([id, ic, t]) => `<button data-tab="${id}" ${id === name ? 'aria-current="page"' : ''}>${icon(ic)}<span>${t}</span></button>`).join('')}</nav>` : '';
    app.innerHTML = html + bar;
    layers = [];
    app.classList.toggle('has-tabs', !!tabs);
    app.classList.toggle('playing', name === 'play');
    app.classList.remove('resting');
    app.classList.remove('enter');
    if (changed && !document.documentElement.dataset.dir) {
      const side = tabs && idx !== from;
      app.classList.toggle('side', !!side);
      app.style.setProperty('--dx', side ? (idx > from ? '20px' : '-20px') : '0px');
      [...app.children].forEach((el, i) => el.style.setProperty('--n', Math.min(i, 5)));
      void app.offsetWidth;
      app.classList.add('enter');
    }
    if (tabs) {
      const nav = app.querySelector('.tabs');
      void nav.offsetWidth;
      nav.style.setProperty('--i', idx);
      lastTab = idx;
    }
    app.querySelectorAll('[data-roll]').forEach(el => roll(el, el.dataset.roll, changed && document.documentElement.dataset.dir !== 'drag'));
    const head = tabs && app.querySelector('header');
    if (head) {
      head.insertAdjacentHTML('beforeend', `<button class="ib prefs" aria-label="Nastavitve">${icon('prefs')}</button>`);
      on('.prefs', () => { buzz(8); settings(); });
    }
    on('[data-day]', b => daySheet(b.dataset.day));
    on('[data-tab]', b => goTab(b.dataset.tab));
    // zavihki se vrnejo na isto višino, drugi zasloni začnejo na vrhu; po tem, ko je vsebina narisana
    if (changed) { const y = tabs ? scrolls[name] || 0 : 0; window.scrollTo(0, y); queueMicrotask(() => window.scrollTo(0, y)); }
  }
  const on = (sel, fn) => app.querySelectorAll(sel).forEach(el => el.addEventListener('click', () => fn(el)));
  /* poteg levo ali desno: stran sledi prstu, sosednji zavihek je viden že med vlečenjem */
  let swipe = null, settling = null;
  const parts = () => [...app.children].filter(el => !el.matches('.tabs, dialog'));
  const show = id => { document.documentElement.dataset.dir = 'drag'; ({ home, calendar, progress: progressView })[id](); delete document.documentElement.dataset.dir; };
  // posnetek trenutne strani ostane pod prstom, v pravi #app pa se nariše sosednja
  function open(side) {
    const next = TABS[TABS.findIndex(x => x[0] === screen) + side];
    const drag = { side, from: screen, ghost: null };
    if (!next) return drag;
    const box = app.getBoundingClientRect(), ghost = document.createElement('main');
    ghost.className = 'has-tabs ghost';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.dataset.cat = app.dataset.cat || 0;
    ghost.append(...parts().map(el => el.cloneNode(true)));
    Object.assign(ghost.style, { top: box.top + 'px', left: box.left + 'px', width: box.width + 'px' });
    show(next[0]);
    document.body.appendChild(ghost);
    drag.ghost = ghost;
    return drag;
  }
  function place(drag, x) {
    const W = window.innerWidth;
    drag.x = x;
    if (!drag.ghost) return parts().forEach(el => { el.style.translate = `${x}px 0`; });
    drag.ghost.style.translate = `${x}px 0`;
    parts().forEach(el => { el.style.translate = `${x + drag.side * W}px 0`; });
  }
  function settle(drag, commit) {
    const W = window.innerWidth, to = commit ? -drag.side * W : 0;
    const time = still() ? 0 : Math.round(Math.min(260, Math.max(140, Math.abs(to - drag.x) * .7)));
    const opt = { duration: time, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' };
    const move = (el, a, b) => el.animate([{ translate: `${a}px 0` }, { translate: `${b}px 0` }], opt);
    const moving = drag.ghost ? [move(drag.ghost, drag.x, to), ...parts().map(el => move(el, drag.x + drag.side * W, to + drag.side * W))] : parts().map(el => move(el, drag.x, 0));
    const finish = () => {
      if (settling !== finish) return;
      settling = null;
      if (drag.ghost && !commit) show(drag.from); // premalo potegnjeno: nazaj na prejšnjo stran
      drag.ghost?.remove();
      moving.forEach(m => m.cancel());
      parts().forEach(el => { el.style.translate = ''; });
    };
    settling = finish;
    setTimeout(finish, time);
    if (commit) buzz(8);
  }
  app.addEventListener('touchstart', e => {
    release(); // drug prst ali izgubljen konec dotika ne sme pustiti strani na pol poti
    settling?.(); // nov poteg ne čaka, da se prejšnji konča
    const t = e.touches[0];
    // ob robu zaslona je sistemska kretnja Nazaj; plošče in vnosna polja imajo svoje
    swipe = e.touches.length === 1 && app.querySelector('.tabs') && !e.target.closest('dialog, input, textarea') && t.clientX > 24 && t.clientX < window.innerWidth - 24 ? { x: t.clientX, y: t.clientY, trail: [], drag: null } : null;
    if (!swipe) return;
    /* Poslušam na elementu pod prstom: ko se nariše sosednja stran, ta izgine iz dokumenta
       in njegovi dogodki do #app ne pridejo več. */
    const el = e.target;
    el.addEventListener('touchmove', drag, { passive: false });
    el.addEventListener('touchend', release, { passive: true });
    el.addEventListener('touchcancel', release, { passive: true });
    swipe.off = () => { el.removeEventListener('touchmove', drag); el.removeEventListener('touchend', release); el.removeEventListener('touchcancel', release); };
  }, { passive: true });
  function drag(e) {
    if (!swipe) return;
    const t = e.touches[0], dx = t.clientX - swipe.x, dy = t.clientY - swipe.y;
    if (!swipe.drag) {
      if (Math.hypot(dx, dy) < 8) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.2) { swipe.off(); swipe = null; return; } // pomikanje gor in dol
      swipe.drag = open(dx < 0 ? 1 : -1);
    }
    if (e.cancelable) e.preventDefault();
    const d = swipe.drag, along = d.side > 0 ? Math.min(0, dx) : Math.max(0, dx);
    swipe.trail = swipe.trail.filter(p => e.timeStamp - p.at < 100).concat({ x: t.clientX, at: e.timeStamp });
    place(d, d.ghost ? along : along * .25); // na koncu se upira
  }
  function release(e) {
    const s = swipe;
    swipe = null;
    s?.off?.();
    if (!s?.drag) return;
    const first = s.trail[0], last = s.trail.at(-1), moved = e && first && e.timeStamp - last.at < 100 ? (last.x - first.x) / Math.max(1, last.at - first.at) : 0;
    const speed = -s.drag.side * moved; // pozitivno: proti naslednji strani
    const far = Math.abs(s.drag.x || 0) > window.innerWidth * .3;
    settle(s.drag, e?.type === 'touchend' && !!s.drag.ghost && (speed > .35 || (far && speed > -.2)));
  }

  /* animacija */
  let raf = 0;
  function progress(ex, t) { // 0..1 med A in B
    const ease = u => .5 - .5 * Math.cos(Math.PI * u);
    if (ex.loop) return (t / Plan.repSec(ex)) % 1; // krog: vedno v isto smer
    if (ex.beat) { const u = (t / ex.beat) % 2; return ease(u < 1 ? u : 2 - u); }
    if (ex.kind === 'hold') return ease(Math.min(1, t / 2));
    const [down, h1, up, h0] = ex.tempo;
    let x = t % Plan.repSec(ex);
    if (x < down) return ease(x / down);
    x -= down; if (x < h1) return 1;
    x -= h1; if (x < up) return 1 - ease(x / up);
    return 0;
  }

  function demo(ex, svg) {
    if (still()) return Figure.draw(svg, ex, 1);
    const t0 = performance.now(), token = svg.dataset.token = String(Math.random());
    let drawn = 0;
    (function loop(now) {
      if (!svg.isConnected || svg.dataset.token !== token) return;
      const t = (now - t0) / 1000, over = [...document.querySelectorAll('dialog[open]')].at(-1); // šteje vrhnja plošča
      if (now - drawn > 30 && (!over || over.contains(svg))) { drawn = now; Figure.draw(svg, ex, ex.kind === 'hold' && !ex.beat ? .5 - .5 * Math.cos(t * 1.4) : progress(ex, t)); }
      requestAnimationFrame(loop);
    })(t0);
  }
  const stage = label => `<div class="stage"><svg viewBox="0 0 320 250" role="img" aria-label="${label}"></svg></div>`;

  function doseText(item) {
    const ex = EX[item.id];
    const amount = ex.kind === 'reps' ? `${item.n} ponovitev` : `${item.n} s`;
    return `${item.sets} × ${amount}${ex.sides === 2 ? ', vsaka stran' : ''}`;
  }

  /* barva pove fokus vadbe */
  const CATS = ['Noge', 'Rama in trup', 'Gleženj', 'Regeneracija'];
  const catOf = title => /rama/i.test(title) ? 1 : /Gleženj/.test(title) ? 2 : /Regener/.test(title) ? 3 : 0;
  let span = 8;

  /* statistika */
  const done_ = d => state.log[iso(d)];
  function weekStrip() {
    const mon = monday(today());
    return '<div class="week">' + [...Array(7)].map((_, i) => {
      const d = addDays(mon, i), is = done_(d);
      return `<button data-day="${iso(d)}" aria-label="${longDate(d)}${is ? ', opravljeno' : skipped(d) ? ', ne moreš' : ''}" class="${is ? 'done c' + catOf(is.day) : skipped(d) ? 'skip' : ''} ${iso(d) === iso(today()) ? 'today' : ''}"><span>${DAY[d.getDay()]}</span><b class="num">${is ? icon('check') : d.getDate()}</b></button>`;
    }).join('') + '</div>';
  }

  /* danes */
  const thumb = id => { const svg = {}; Figure.draw(svg, EX[id], 1); return `<svg class="thumb" viewBox="${svg.vb}" aria-hidden="true">${svg.innerHTML}</svg>`; };
  const exerciseList = items => `<ol class="list">${items.map((i, n) => `<li><button data-n="${n}">${thumb(i.id)}<span>${EX[i.id].name}<small>${doseText(i)}</small></span><em class="num">${clock(Plan.itemSec(i))}</em></button></li>`).join('')}</ol>`;

  // trije obroči: koliko vadb posameznega fokusa je ta teden opravljenih
  const planned = () => Plan.week(training()).filter(t => t > 0 && t < 6);
  function rings() {
    const GOALS = [0, 1, 2].map(c => planned().filter(t => catOf(Plan.DAYS[t].title) === c).length);
    const have = [0, 0, 0];
    for (let i = 0; i < 7; i++) { const e = done_(addDays(monday(today()), i)); if (e && catOf(e.day) < 3) have[catOf(e.day)]++; }
    const R = [52, 39, 26];
    return `<div class="rings"><svg viewBox="0 0 120 120" role="img" aria-label="${GOALS.map((g, c) => `${CATS[c]} ${have[c]} od ${g}`).join(', ')}">${GOALS.map((g, c) => `<g class="c${c}"><circle class="track" cx="60" cy="60" r="${R[c]}"/>${have[c] ? `<circle class="val" cx="60" cy="60" r="${R[c]}" pathLength="1" style="stroke-dashoffset:${1 - Math.min(1, have[c] / g)}"/>` : ''}</g>`).join('')}</svg>
      <dl>${GOALS.map((g, c) => `<div class="c${c}"><dt>${CATS[c]}</dt><dd class="num"><span data-roll="${have[c]}"></span><small>/${g}</small></dd></div>`).join('')}</dl></div>`;
  }
  // številka se zavrti: spremenjena števka odide, nova pride (navzgor, če raste)
  function roll(el, value, animate = true) {
    const text = String(value), old = el.dataset.v ?? text.replace(/\d/g, '0');
    if (el.dataset.v === text) return;
    el.dataset.v = text;
    el.setAttribute('aria-label', text);
    if (!animate || still()) { el.textContent = text; return; }
    const up = Number(text.replace(/\D/g, '')) >= Number(old.replace(/\D/g, '')) ? 1 : -1;
    const opt = { duration: 200, easing: 'cubic-bezier(.2,.8,.2,1)' };
    el.textContent = '';
    [...text].forEach((ch, i) => {
      const was = old[old.length - text.length + i] || '';
      const box = document.createElement('span'), now = document.createElement('span');
      box.className = 'digit'; box.setAttribute('aria-hidden', 'true'); now.textContent = ch; box.appendChild(now); el.appendChild(box);
      if (was === ch) return;
      const gone = document.createElement('i'); gone.textContent = was; box.appendChild(gone);
      now.animate([{ transform: `translateY(${up * 100}%)` }, { transform: 'none' }], opt);
      gone.animate([{ transform: 'none' }, { transform: `translateY(${-up * 100}%)` }], { ...opt, fill: 'forwards' }).onfinish = () => gone.remove();
    });
  }

  // edino veliko praznovanje: ko je zaključen cel teden
  const countWeek = from => [...Array(7)].filter((_, i) => { const e = done_(addDays(from, i)); return e && Plan.typeOf(e.day) < 6; }).length;
  const weekCount = () => countWeek(monday(today()));
  const bestWeek = () => Math.max(0, ...Object.keys(state.log).map(k => countWeek(monday(fromIso(k)))));
  function celebrate() {
    buzz([60, 50, 60, 50, 200]);
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, i === 3 ? 450 : 140), i * 130));
    if (still()) return;
    const layer = document.createElement('div');
    layer.className = 'confetti'; layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
    const W = window.innerWidth, H = window.innerHeight;
    for (let i = 0; i < 110; i++) {
      const bit = document.createElement('i'), side = i % 2, x0 = side ? W : 0;
      const x = x0 + (side ? -1 : 1) * (W * (.1 + Math.random() * .8)), peak = H * (.08 + Math.random() * .45);
      bit.style.background = `var(--c${i % 4})`;
      layer.appendChild(bit);
      bit.animate([
        { transform: `translate(${x0}px,${H * .8}px) rotate(0deg)`, opacity: 1, easing: 'cubic-bezier(.1,.7,.3,1)' },
        { transform: `translate(${x}px,${peak}px) rotate(${360 + Math.random() * 360}deg)`, opacity: 1, offset: .4, easing: 'cubic-bezier(.5,0,.9,.6)' },
        { transform: `translate(${x + (Math.random() - .5) * 80}px,${H + 30}px) rotate(${900 + Math.random() * 500}deg)`, opacity: .8 }
      ], { duration: 2000 + Math.random() * 900, delay: Math.random() * 200, fill: 'both' });
    }
    setTimeout(() => layer.remove(), 3200);
  }

  // zemljevid telesa: katere dele si ta teden treniral (raztegi in dihanje ne štejejo)
  const MUSCLES = { rame: 1, hrbet: 1, trup: 1, križ: 1, zadnjica: 0, spredaj: 0, zadaj: 0, notranja: 0, meča: 2, gleženj: 2 };
  const TRAINS = {
    izpad_vstran: 'notranja zadnjica spredaj', pocep_ena: 'spredaj zadnjica', soleus_sede: 'meča', poskoki_ena: 'meča gleženj',
    skleca_stena: 'rame trup', skleca: 'rame trup', dotik_ramen: 'rame trup', superman: 'križ zadnjica hrbet', w_leze: 'hrbet rame',
    veslanje_elastika: 'hrbet rame', poteg_dol: 'hrbet rame', hollow: 'trup', curl_up: 'trup', stranska_kolena: 'trup', nosenje: 'trup hrbet',
    most: 'zadnjica zadaj', most_ena: 'zadnjica zadaj križ', pocep_stol: 'spredaj zadnjica', pocep_tempo: 'spredaj zadnjica', pocep_utez: 'spredaj zadnjica',
    stena: 'spredaj', spanski: 'spredaj', stopnica_gor: 'spredaj zadnjica', stopnica_dol: 'spredaj', izpad_nazaj: 'spredaj zadnjica', bolgarski: 'spredaj zadnjica',
    lastovka: 'zadaj zadnjica križ gleženj', lastovka_utez: 'zadaj zadnjica križ', mrtvi: 'zadaj zadnjica križ', nordijski: 'zadaj', zadnja_peta: 'zadaj zadnjica',
    skoljka: 'zadnjica', odmik_leze: 'zadnjica', bocni_hoja: 'zadnjica', primikalke: 'notranja', kopenhagen: 'notranja trup',
    prsti: 'meča gleženj', prsti_ena: 'meča gleženj', soleus: 'meča', pete: 'gleženj', kratko_stopalo: 'gleženj', everzija: 'gleženj',
    ravnotezje: 'gleženj', ravnotezje_oci: 'gleženj', zvezda: 'gleženj spredaj zadnjica', zoga_stena: 'gleženj', pristanek: 'spredaj zadnjica gleženj', poskoki: 'meča gleženj',
    zunanja: 'rame', notranja: 'rame', rot_90: 'rame', razteg_elastike: 'rame hrbet', obraz: 'rame hrbet', veslanje: 'hrbet', yt: 'hrbet rame',
    skleca_plus: 'rame trup', skleca_kolena: 'rame trup', potisk_nad: 'rame', dvig_scap: 'rame',
    dead_bug: 'trup', ptica: 'križ trup zadnjica', deska: 'trup', stranska: 'trup', stranska_noga: 'trup zadnjica', medved: 'trup rame', pallof: 'trup'
  };
  function bodyMap() {
    const sets = {};
    for (let i = 0; i < 7; i++) for (const item of done_(addDays(monday(today()), i))?.items || []) for (const m of (TRAINS[item.id] || '').split(' ').filter(Boolean)) sets[m] = (sets[m] || 0) + item.sets;
    const m = (name, shape) => `<g class="muscle c${MUSCLES[name]} l${!sets[name] ? 0 : sets[name] < 4 ? 1 : 2}">${shape}</g>`;
    const oval = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;
    const pair = (x, y, rx, ry) => oval(60 - x, y, rx, ry) + oval(60 + x, y, rx, ry);
    const base = `<g class="skin"><circle cx="60" cy="20" r="13"/><path d="M42 40h36l5 12-8 50 3 20H42l3-20-8-50z"/><path class="limbs" d="M42 49 31 88l-5 38M78 49l11 39 5 38M49 122l-2 52 1 50M71 122l2 52-1 50"/></g>`;
    const front = base + m('rame', pair(19, 50, 8, 8)) + m('trup', '<rect x="49" y="64" width="22" height="46" rx="10"/>') + m('spredaj', pair(13, 146, 7, 23)) + m('notranja', pair(4, 138, 3.5, 15)) + m('gleženj', pair(12, 219, 6, 6));
    const back = base + m('rame', pair(19, 50, 8, 8)) + m('hrbet', '<path d="M46 46h28l-5 34H51z"/>') + m('križ', '<rect x="49" y="84" width="22" height="20" rx="8"/>') + m('zadnjica', pair(8, 116, 8.5, 10)) + m('zadaj', pair(12, 148, 7, 21)) + m('meča', pair(12.5, 193, 6.5, 17)) + m('gleženj', pair(12, 219, 6, 6));
    const names = Object.keys(MUSCLES), rest = names.filter(n => !sets[n]);
    const label = { spredaj: 'stegno spredaj', zadaj: 'stegno zadaj', notranja: 'notranja stran stegna' };
    return `<div class="body"><figure><svg viewBox="14 0 92 232" role="img" aria-label="Telo od spredaj">${front}</svg><figcaption>Spredaj</figcaption></figure><figure><svg viewBox="14 0 92 232" role="img" aria-label="Telo od zadaj">${back}</svg><figcaption>Zadaj</figcaption></figure></div>
      <p class="muted hint">${!Object.keys(sets).length ? 'Po prvi vadbi se pobarvajo deli, ki si jih treniral.' : rest.length ? 'Ta teden še ne: ' + rest.map(n => label[n] || n).join(', ') + '.' : 'Ta teden si treniral vse.'}</p>`;
  }

  // zakaj danes ta vadba, kadar ni po običajnem tednu
  function why() {
    const p = todayPlan(), usual = Plan.week(training())[today().getDay()];
    let text = '';
    if (chosenDay != null) text = '';
    else if (p.light) text = 'Noge so izpadle, zato jih danes dobiš v lažji obliki, ker treniraš.';
    else if (p.type !== usual) text = p.days == null ? `Na vrsti je ${Plan.DAYS[p.type].title.toLowerCase()}, tega še nisi delal.` : `Na vrsti je ${Plan.DAYS[p.type].title.toLowerCase()}, tega nisi delal ${p.days} dni.`;
    if (p.back && chosenDay == null) text += `${text ? ' ' : ''}Po premoru začneš z manj serijami.`;
    return text ? `<p class="note">${text}</p>` : '';
  }
  function home() {
    cancelAnimationFrame(raf);
    const d = dayNo(), head = `<header><p class="muted">${cap(longDate(today()))}</p>`;
    if (d === 0) {
      const off = skipped(today());
      render('home', `${head}<h1>${off ? 'Danes ne moreš' : 'Danes je prosto'}</h1></header>${weekStrip()}
        <p class="muted">${off ? 'Vadba se prestavi na naslednje dni, nič se ne kopiči.' : 'Telo napreduje tudi med počitkom. Če želiš, naredi lahko regeneracijo.'}</p>
        <button id="opt">${off ? 'Vseeno imam čas' : 'Vseeno naredi regeneracijo'}</button><button class="cant">Kdaj ne moreš?</button>`, true);
      on('.cant', skipSheet);
      return on('#opt', () => {
        if (off) { state.skip = state.skip.filter(x => x !== iso(today())); save(); } else chosenDay = 6;
        screen = ''; home();
      });
    }
    const pos = Plan.position(fromIso(state.start), today()), isDone = done_(today());
    let s = current(), shown = Math.min(3, s.items.length - 1);
    const run = savedRun();
    app.dataset.cat = catOf(s.title);
    render('home', `${head}<h1>Danes</h1></header>
      <section class="hero"><div class="title"><h2>${s.title}</h2><p><i class="dot"></i>${cap(s.sub)}${training().includes(today().getDay()) ? '. Danes treniraš' : ''}</p></div>
        <button class="peek" aria-label="Pokaži naslednjo vajo">${stage('Vaja iz današnje vadbe')}<span id="caption"></span></button>
        <dl><div><dt>Trajanje</dt><dd class="num" id="dur"></dd></div><div><dt>Vaj</dt><dd class="num" id="cnt"></dd></div><div><dt>Sklop ${pos.block + 1}</dt><dd>teden ${pos.inBlock + 1}/4</dd></div></dl>
        <button class="primary" id="start">${run ? `Nadaljuj vadbo, ${run.pct} %` : isDone ? 'Ponovi vadbo' : 'Začni vadbo'}</button>${run ? '<button class="again" id="again">Začni znova</button>' : ''}</section>
      <section class="card"><h2>Ta teden</h2>${rings()}${weekStrip()}<button class="cant">Kdaj ne moreš?</button></section>
      ${isDone ? '<p class="note">Današnja vadba je opravljena.</p>' : why()}
      ${Object.entries(eased(today())).map(([part, until]) => `<p class="note">${cap(part)}: bolečina tri dni zapored, zato ta del do ${dm(until)} obremenim manj. Če ne popusti, pojdi k fizioterapevtu.</p>`).join('')}
      <button class="tune card" id="tune"><span>Prilagodi<small id="tunesum"></small></span>${icon('right')}</button>
      <div class="fold" id="warn"><p class="note">Vaje za boleči del sem zamenjal z lažjimi. Ob hudi bolečini, oteklini ali če ne moreš stopiti na nogo ne vadi in pojdi k zdravniku.</p></div>
      <section><h2>Vaje</h2><div id="list" class="card group"></div></section>
      <section class="card"><h2>Telo ta teden</h2>${bodyMap()}</section>`, true);

    const svg = app.querySelector('.hero svg');
    const feature = () => {
      const ex = EX[s.items[shown].id];
      app.querySelector('#caption').textContent = ex.name;
      demo(ex, svg);
    };
    function update(animate) {
      s = current();
      shown = Math.min(shown, s.items.length - 1);
      sync();
      roll(app.querySelector('#dur'), clock(s.seconds));
      roll(app.querySelector('#cnt'), s.items.length);
      const list = app.querySelector('#list');
      list.innerHTML = exerciseList(s.items);
      if (animate) { list.classList.remove('swap'); void list.offsetWidth; list.classList.add('swap'); }
      on('[data-n]', b => preview(s.items[+b.dataset.n], () => update(true)));
      feature();
    }
    // označi izbrano (v plošči, če je odprta) in povzetek na gumbu
    function sync() {
      app.querySelectorAll('[data-tired]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.tired === '1') === check.tired));
      const seg = app.querySelector('.seg'); if (seg) seg.dataset.on = +check.tired;
      app.querySelectorAll('[data-pain]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pain ? check.pain.includes(b.dataset.pain) : !check.pain.length));
      app.querySelector('#warn').classList.toggle('open', !!check.pain.length);
      app.querySelector('#tunesum').textContent = [check.tired ? 'Utrujen' : 'Počutje dobro', check.pain.length ? 'boli: ' + check.pain.join(', ') : 'nič ne boli'].map(cap).join('. ');
    }
    on('#tune', () => {
      const sheet = openSheet(`<header><h1>Prilagodi</h1></header>
        <h2>Kako si danes?</h2><div class="seg" data-on="${+check.tired}"><i></i><button data-tired="0">Dobro</button><button data-tired="1">Utrujen</button></div>
        <h2>Te kaj boli?</h2><div class="chips"><button data-pain="">Nič</button>${PAINS.map(p => `<button data-pain="${p}">${cap(p)}</button>`).join('')}</div>
        <h2>Kaj bi delal danes?</h2><button class="auto" data-type="0" aria-pressed="${chosenDay == null}"><span>Po programu<small>${todayPlan().type ? Plan.DAYS[todayPlan().type].title + (todayPlan().light ? ', lažja' : '') : 'Prosto'}</small></span>${icon('check')}</button>
        <div class="chips">${[1, 2, 3, 4, 5].map(t => `<button data-type="${t}" aria-pressed="${chosenDay === t}">${Plan.DAYS[t].title}</button>`).join('')}</div>`);
      sheet.querySelector('.close').textContent = 'Končano';
      const bind = (sel, fn) => sheet.querySelectorAll(sel).forEach(el => el.addEventListener('click', () => { buzz(8); fn(el); }));
      bind('[data-tired]', b => { check.tired = b.dataset.tired === '1'; update(true); });
      bind('[data-pain]', b => {
        const p = b.dataset.pain;
        check.pain = !p ? [] : check.pain.includes(p) ? check.pain.filter(x => x !== p) : check.pain.concat(p);
        update(true);
      });
      // druga vadba zamenja ves zaslon, zato se ta nariše na novo, ko se plošča zapre
      bind('[data-type]', b => {
        chosenDay = +b.dataset.type || null; // 0: po programu
        sheet.querySelectorAll('[data-type]').forEach(x => x.setAttribute('aria-pressed', x === b));
        sheet.addEventListener('close', () => { if (screen === 'home') home(); }, { once: true });
      });
      sync();
    });
    on('.cant', skipSheet);
    on('.peek', () => { buzz(8); shown = (shown + 1) % s.items.length; svg.classList.remove('swap'); void svg.getBoundingClientRect(); svg.classList.add('swap'); feature(); });
    on('#start', () => { buzz(20); run ? play(run.session, run) : play(current()); });
    on('#again', () => { buzz(8); dropRun(); screen = ''; home(); });
    update(false);
  }

  /* plošča od spodaj: zapre se z gumbom, potegom navzdol, dotikom ob strani ali gumbom Nazaj na telefonu */
  function openSheet(content, cat = app.dataset.cat) {
    const sheet = document.createElement('dialog');
    sheet.className = 'sheet';
    sheet.dataset.cat = cat || 0;
    sheet.tabIndex = -1;
    sheet.innerHTML = `<b class="grip"></b>${content}<button class="primary close">Zapri</button>`;
    app.appendChild(sheet);
    let gone = false, asked = false;
    const remove = () => { gone = true; sheet.classList.add('out'); setTimeout(() => { if (sheet.open) sheet.close(); sheet.remove(); }, still() ? 0 : 170 /* zapiranje je krajše od odpiranja */); };
    const close = () => { if (!gone && !asked) { asked = true; history.back(); } };
    layers.push(remove);
    history.pushState({ layer: layers.length }, '');
    sheet.querySelector('.close').addEventListener('click', close);
    sheet.addEventListener('click', e => { if (e.target === sheet && e.clientY < sheet.getBoundingClientRect().top) close(); });
    sheet.addEventListener('cancel', e => { e.preventDefault(); close(); });
    sheet.addEventListener('close', close);
    // poteg navzdol: plošča sledi prstu brez zamika, navzgor pa se normalno pomika
    let y0 = null, dy = 0, drag = false;
    sheet.addEventListener('touchstart', e => { y0 = sheet.scrollTop <= 0 && e.touches.length === 1 && !e.target.closest('input[type=range]') ? e.touches[0].clientY : null; dy = 0; drag = false; }, { passive: true });
    sheet.addEventListener('touchmove', e => {
      if (y0 == null) return;
      dy = e.touches[0].clientY - y0;
      if (!drag && dy < -4) { y0 = null; return; }
      if (dy > 0 && e.cancelable) e.preventDefault();
      if (!drag && dy < 8) return;
      drag = true;
      sheet.style.transition = 'none';
      sheet.style.translate = `0 ${Math.max(0, dy)}px`;
    }, { passive: false });
    const release = e => {
      if (!drag) return;
      drag = false; sheet.style.transition = '';
      if (e.type === 'touchend' && dy > 90) close(); else sheet.style.translate = '';
    };
    sheet.addEventListener('touchend', release);
    sheet.addEventListener('touchcancel', release);
    sheet.showModal();
    sheet.focus({ preventScroll: true }); // brez tega telefon skoči na gumb na dnu
    sheet.scrollTop = 0;
    buzz(8);
    return sheet;
  }
  const dislike = (id, on) => { state.disliked = (state.disliked || []).filter(x => x !== id).concat(on ? id : []); save(); };
  // changed: osveži plan pod ploščo, ko jo zapreš
  function preview(item, changed, cat) {
    const ex = EX[item.id], was = !!state.disliked?.includes(item.id);
    const sheet = openSheet(`${stage(ex.name)}<header><h1>${ex.name}</h1><p class="muted">${doseText(item)}</p></header><p>${ex.cue}</p>${changed ? '<button id="dislike"></button><p class="muted hint" id="dnote" role="status"></p>' : ''}`, cat);
    demo(ex, sheet.querySelector('svg'));
    if (!changed) return;
    const button = sheet.querySelector('#dislike');
    const label = () => {
      const off = !!state.disliked?.includes(item.id);
      button.textContent = off ? 'Vrni v program' : 'Ni mi všeč, zamenjaj';
      sheet.querySelector('#dnote').textContent = off ? 'Ko zapreš, jo zamenjam s podobno vajo. Najdeš jo v nastavitvah.' : '';
    };
    button.addEventListener('click', () => { buzz(8); dislike(item.id, !state.disliked?.includes(item.id)); label(); });
    sheet.addEventListener('close', () => { if (!!state.disliked?.includes(item.id) !== was) changed(); });
    label();
  }
  // kaj je bilo ali bo na izbrani dan v tednu
  function daySheet(key) {
    let day = dayData(key);
    const show = day.items[Math.min(3, day.items.length - 1)];
    const sheet = openSheet(`<header><p class="muted">${cap(longDate(fromIso(key)))}</p><h1>${day.title}</h1></header>${day.info}${show ? stage(EX[show.id].name) + exerciseList(day.items) : ''}`, catOf(day.title));
    if (show) demo(EX[show.id], sheet.querySelector('.stage svg'));
    const bind = () => sheet.querySelectorAll('[data-n]').forEach(b => b.addEventListener('click', () => preview(day.items[+b.dataset.n], () => {
      day = dayData(key);
      const list = sheet.querySelector('.list');
      list.outerHTML = exerciseList(day.items);
      bind();
    }, sheet.dataset.cat)));
    bind();
  }

  /* koledar */
  const FEEL = { '1': 'prelahko', '0': 'ravno prav', '-1': 'pretežko' };
  function calendar() {
    cancelAnimationFrame(raf);
    const now = today();
    month = month || new Date(now.getFullYear(), now.getMonth(), 1);
    picked = picked || iso(now);
    const y = month.getFullYear(), m = month.getMonth(), len = new Date(y, m + 1, 0).getDate();
    const blank = (month.getDay() + 6) % 7, start = fromIso(state.start);
    let count = 0, mins = 0, due = 0;
    const cells = [...Array(len)].map((_, i) => {
      const d = new Date(y, m, i + 1), k = iso(d), e = state.log[k];
      if (e) { count++; mins += e.min || 0; }
      const passed = d >= start && d <= now;
      if (workday(d) && passed && !skipped(d) && (k !== iso(now) || e)) due++;
      const cls = [e ? 'done c' + catOf(e.day) : passed && workday(d) && !skipped(d) && k !== iso(now) ? 'missed' : '', k === iso(now) ? 'today' : ''].join(' ');
      return `<button class="${cls}" data-date="${k}" aria-pressed="${k === picked}" aria-label="${longDate(d)}${e ? ', opravljeno' : ''}">${i + 1}</button>`;
    }).join('');
    const workDone = [...Array(len)].filter((_, i) => { const d = new Date(y, m, i + 1); return workday(d) && done_(d); }).length;
    render('calendar', `<header><h1>Koledar</h1></header>
      <section class="card"><div class="head"><button class="quiet" data-move="-1" aria-label="Prejšnji mesec">${icon('left')}</button><h2>${cap(month.toLocaleDateString('sl-SI', { month: 'long', year: 'numeric' }))}</h2><button class="quiet" data-move="1" aria-label="Naslednji mesec">${icon('right')}</button></div>
        <div class="cal">${['po', 'to', 'sr', 'če', 'pe', 'so', 'ne'].map(x => `<span>${x}</span>`).join('')}${'<span></span>'.repeat(blank)}${cells}</div>
        <p class="legend">${CATS.map((n, i) => `<span><i class="c${i}"></i>${n}</span>`).join('')}<span><i class="missed"></i>Izpuščeno</span></p></section>
      <dl class="strip card"><div><dt>Vadb</dt><dd class="num" data-roll="${count}"></dd></div><div><dt>Minut</dt><dd class="num" data-roll="${mins}"></dd></div><div><dt>Delovnih dni</dt><dd class="num">${due ? Math.min(100, Math.round(workDone / due * 100)) + ' %' : '–'}</dd></div></dl>
      <section id="day" class="card"></section>`, true);
    on('[data-move]', b => { buzz(8); month = new Date(y, m + Number(b.dataset.move), 1); calendar(); app.querySelector('.cal').classList.add(b.dataset.move === '1' ? 'from-right' : 'from-left'); });
    on('[data-date]', b => {
      buzz(8); picked = b.dataset.date;
      app.querySelectorAll('[data-date]').forEach(x => x.setAttribute('aria-pressed', x === b));
      const box = app.querySelector('#day'); box.classList.remove('swap'); void box.offsetWidth; dayDetail(); box.classList.add('swap');
    });
    dayDetail();
  }

  function dayData(key) {
    const d = fromIso(key), e = state.log[key];
    if (e) return { title: e.day, items: (e.items || []).filter(i => EX[i.id]),
      info: `<p>Opravljeno, <span class="num">${e.min}</span> min</p><p class="muted">Počutje: ${e.tired ? 'utrujen' : 'dobro'}. Bolečine: ${e.pain?.length ? e.pain.filter(p => PAINS.includes(p)).join(', ') : 'brez'}.${FEEL[e.feel] ? ' Težavnost: ' + FEEL[e.feel] + '.' : ''}</p>` };
    // za nazaj pokažem običajni teden; prilagajanje velja od danes naprej
    const p = key < iso(today()) ? { type: skipped(d) ? 0 : Plan.week(training())[d.getDay()], skipped: skipped(d) } : planFor(d), planDay = p.type;
    if (planDay === 0) return { title: p.skipped ? 'Ne moreš' : 'Prost dan', items: [], info: '<p class="muted">Ta dan ni vadbe.</p>' };
    const s = sessionFor(d, planDay, { pain: [], tired: false, light: p.light, back: p.back });
    return { title: s.title, items: s.items, info: `<p>${key >= iso(today()) ? 'Načrtovano' : key < state.start ? 'Pred začetkom' : 'Ni opravljeno'}, <span class="num">${clock(s.seconds)}</span> min</p>` };
  }
  function dayDetail() {
    const day = dayData(picked), box = app.querySelector('#day');
    box.dataset.cat = catOf(day.title);
    box.innerHTML = `<h2>${cap(longDate(fromIso(picked)))}</h2><p>${day.title}</p>${day.info}${day.items.length ? exerciseList(day.items) : ''}`;
    box.querySelectorAll('[data-n]').forEach(b => b.addEventListener('click', () => preview(day.items[+b.dataset.n], dayDetail, box.dataset.cat)));
  }

  /* napredek */
  const weekData = count => [...Array(count)].map((_, i) => {
    const from = addDays(monday(today()), -7 * (count - 1 - i)), by = [0, 0, 0, 0];
    let n = 0;
    for (let k = 0; k < 7; k++) { const e = done_(addDays(from, k)); if (e) { by[catOf(e.day)] += e.min || 0; n++; } }
    return { from, by, n, min: by.reduce((a, b) => a + b, 0) };
  });
  const dm = d => `${d.getDate()}.${d.getMonth() + 1}.`;
  function weekChart(weeks, sel) {
    const W = 340, base = 196, H = 172, left = 28;
    const max = Math.ceil(Math.max(20, ...weeks.map(w => w.min)) * 1.1 / 20) * 20;
    const y = v => base - v / max * H, slot = (W - left) / weeks.length, bw = Math.min(26, slot - 6);
    let out = '';
    for (let v = 0; v <= max; v += 20) out += `<path class="gridline" d="M${left} ${y(v)}H${W}"/><text class="axis" x="${left - 8}" y="${y(v) + 4}">${v}</text>`;
    weeks.forEach((w, i) => {
      const x = left + i * slot + (slot - bw) / 2;
      let at = 0, bars = '';
      const top = w.by.map((v, c) => v ? c : -1).reduce((a, b) => Math.max(a, b), -1);
      w.by.forEach((v, c) => {
        if (!v) return;
        const y0 = y(at), y1 = y(at + v), r = c === top ? 4 : 0, h = Math.max(y0 - y1 - (at ? 2 : 0), 1);
        bars += `<path class="f${c}" d="M${x} ${y1 + h}V${y1 + r}q0 -${r} ${r} -${r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${y1 + h}z"/>`;
        at += v;
      });
      out += `<g class="col ${i === sel ? 'on' : ''}" data-week="${i}" style="--n:${i}" role="button" tabindex="0" aria-label="Teden od ${dm(w.from)}: ${w.min} minut"><rect x="${left + i * slot}" y="16" width="${slot}" height="${base - 16}" rx="6"/><g class="stack">${bars}</g></g>`;
      if (weeks.length < 9 || (weeks.length - 1 - i) % 2 === 0) out += `<text class="day" x="${x + bw / 2}" y="${base + 18}">${dm(w.from)}</text>`;
    });
    return `<svg class="chart big" viewBox="0 0 ${W} 220">${out}</svg>`;
  }
  function trend(title, values, unit) {
    if (!values.length) return '';
    const max = Math.max(...values), min = Math.min(...values), span = max - min || 1;
    const pts = values.map((v, i) => [values.length === 1 ? 160 : 12 + i * 296 / (values.length - 1), 58 - (v - min) / span * 44]);
    const diff = Math.round((values.at(-1) - values[0]) * 10) / 10;
    return `<div class="trend"><div class="head"><h3>${title}</h3><span class="num">${values.at(-1).toLocaleString('sl-SI')} ${unit}</span></div>
      <svg class="chart" viewBox="0 0 320 70"><polyline pathLength="1" points="${pts.map(p => p.join(',')).join(' ')}"/>${pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4"/>`).join('')}</svg>
      <p class="muted">${values.length > 1 ? (diff >= 0 ? '+' : '') + diff.toLocaleString('sl-SI') + ' ' + unit + ' od prvega testa' : 'Po drugem testu boš videl spremembo'}</p></div>`;
  }

  function progressView() {
    cancelAnimationFrame(raf);
    const all = Object.values(state.log);
    const weeks = weekData(span), [prev, now] = weekData(2);
    const tests = state.tests.map(x => ({ date: x.date, bal: (Number(x.bl) + Number(x.br)) / 2, calf: (Number(x.cl) + Number(x.cr)) / 2, x }));
    const last = tests.at(-1), wait = last ? 28 - Math.round((today() - fromIso(last.date)) / 864e5) : 0;
    const totals = CATS.map((_, c) => ({ min: all.filter(e => catOf(e.day) === c).reduce((a, e) => a + (e.min || 0), 0), n: all.filter(e => catOf(e.day) === c).length }));
    const most = Math.max(1, ...totals.map(t => t.min));
    render('progress', `<header><h1>Napredek</h1></header>
      <section class="lead card"><p class="muted">Ta teden</p><p class="figure num"><span data-roll="${now.min}"></span><small>min</small></p><p class="muted num">Prejšnji teden: ${prev.min} min</p></section>
      <section class="card"><div class="head"><h2>Minute po tednih</h2></div>
        <div class="range">${[4, 8, 12].map(n => `<button data-span="${n}" aria-pressed="${n === span}">${n === 4 ? '4 tedni' : n + ' tednov'}</button>`).join('')}</div>
        <div id="readout" class="readout num"></div>${weekChart(weeks, -1)}</section>
      <dl class="strip card"><div><dt>Ta teden</dt><dd class="num"><span data-roll="${weekCount()}"></span><small>/${weekGoal(monday(today()))}</small></dd></div><div><dt>Najboljši teden</dt><dd class="num" data-roll="${bestWeek()}"></dd></div><div><dt>Vseh vadb</dt><dd class="num" data-roll="${all.length}"></dd></div></dl>
      <section class="card"><h2>Kaj si treniral</h2>${totals.map((t, c) => `<div class="focus"><span><i class="c${c}"></i>${CATS[c]}</span><span class="muted num">vadb: ${t.n}, ${t.min} min</span><b><em class="c${c}" style="transform:scaleX(${t.min / most})"></em></b></div>`).join('')}</section>
      <section class="card"><h2>Dnevnik bolečine</h2>${painRows()}<button id="pain">Vpiši za danes</button></section>
      <section class="card"><h2>Test ravnotežja in moči</h2>
        <p class="muted">${!last ? 'Testa še ni. Naredi prvega ta teden.' : wait > 0 ? `Naslednji test čez ${wait} dni.` : 'Čas je za nov test.'}</p>
        ${trend('Ravnotežje, zaprte oči', tests.map(t => t.bal), 's')}${trend('Dvigi na prste na eni nogi', tests.map(t => t.calf), 'ponovitev')}
        <details><summary>Vnesi test</summary><p class="muted">Stoj na eni nogi z zaprtimi očmi (največ 60 s), nato štej dvige na prste na eni nogi do utrujenosti.</p>
          <form id="test"><div class="row"><label>Ravnotežje leva, s<input name="bl" type="number" min="0" inputmode="numeric" required></label><label>Ravnotežje desna, s<input name="br" type="number" min="0" inputmode="numeric" required></label></div>
          <div class="row"><label>Dvigi leva<input name="cl" type="number" min="0" inputmode="numeric" required></label><label>Dvigi desna<input name="cr" type="number" min="0" inputmode="numeric" required></label></div>
          <button class="primary">Shrani test</button></form></details></section>
      <details class="card"><summary>Kako deluje program</summary><p>Na vrsto pride tisto, česar najdlje nisi delal. Zamujene vadbe se ne kopičijo. Težke noge so na dnevu brez treninga; če izpadejo, jih v lažji obliki dobiš namesto ene od vadb za rame. Vaje se zamenjajo na 4 tedne, količina pa znotraj sklopa raste. Med vadbo bolečina ne sme preseči 5 od 10 in se mora do jutra umiriti. Aplikacija ne nadomešča pregleda pri fizioterapevtu.</p></details>`, true);
    const read = i => {
      const w = weeks[i];
      app.querySelector('#readout').innerHTML = `<strong>${dm(w.from)} do ${dm(addDays(w.from, 6))}: ${w.min} min, vadb: ${w.n}</strong><span>${w.by.map((v, c) => v ? `<em><i class="c${c}"></i>${CATS[c]} ${v}</em>` : '').join('') || 'Ta teden ni vadb'}</span>`;
      app.querySelectorAll('.col').forEach(g => g.classList.toggle('on', Number(g.dataset.week) === i));
    };
    read(Math.max(0, weeks.map(w => w.min > 0).lastIndexOf(true)));
    app.querySelectorAll('.col').forEach(g => ['click', 'focus'].forEach(ev => g.addEventListener(ev, () => { buzz(8); read(Number(g.dataset.week)); })));
    on('[data-span]', b => { buzz(8); const y = window.scrollY; span = Number(b.dataset.span); progressView(); window.scrollTo(0, y); app.querySelector('.chart.big').classList.add('regrow'); });
    on('#pain', () => {
      const sheet = openSheet(`<header><h1>Kako boli danes?</h1></header>${painForm()}`);
      sheet.querySelector('.close').textContent = 'Shrani';
      bindPain(sheet);
      sheet.querySelector('.close').addEventListener('click', () => writePain(sheet));
      sheet.addEventListener('close', () => { if (screen === 'progress') progressView(); });
    });
    app.querySelector('#test').addEventListener('submit', e => {
      e.preventDefault();
      const row = { date: iso(today()) };
      for (const [k, v] of new FormData(e.target)) row[k] = Number(v);
      state.tests = state.tests.concat(row); save(); progressView();
    });
  }

  /* nastavitve */
  function applyPrefs() {
    const root = document.documentElement, theme = state.theme === 'light' || state.theme === 'dark' ? state.theme : null;
    theme ? root.dataset.theme = theme : delete root.dataset.theme;
    const dark = theme ? theme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.querySelectorAll('meta[name="theme-color"]').forEach(m => { m.content = dark ? '#141519' : '#ECEEF2'; });
    sound = state.sound !== false;
    Plan.rest = { short: .7, long: 1.5 }[state.rest] || 1;
  }
  function settings() {
    const pick = (name, list, now) => `<div class="range">${list.map(([v, t]) => `<button data-${name}="${v}" aria-pressed="${v === now}">${t}</button>`).join('')}</div>`;
    const sheet = openSheet(`<header><h1>Nastavitve</h1></header>
      <h2>Dnevi treninga</h2><div id="train"></div>
      <h2>Tema</h2>${pick('theme', [['auto', 'Kot telefon'], ['light', 'Svetla'], ['dark', 'Temna']], state.theme || 'auto')}
      <h2>Med vadbo</h2><div class="chips"><button data-toggle="sound" aria-pressed="${state.sound !== false}">Zvok</button><button data-toggle="vibe" aria-pressed="${state.vibe !== false}">Vibracije</button></div>
      <h2>Počitek med serijami</h2>${pick('rest', [['short', 'Krajši'], ['normal', 'Običajni'], ['long', 'Daljši']], state.rest || 'normal')}
      <h2>Zahtevnost</h2>${pick('diff', [[-1, 'Lažja'], [0, 'Običajna'], [1, 'Težja']], state.diff || 0)}
      <p class="muted hint">Spremeni število ponovitev in sekund.</p>
      <h2>Ti kaj manjka?</h2><div class="chips">${Object.keys(Plan.GEAR).map(g => `<button data-gear="${g}" aria-pressed="${!!state.missing?.includes(g)}">${cap(g)}</button>`).join('')}</div>
      <p class="muted hint">Vaje, ki to potrebujejo, zamenjam.</p>
      <h2>Vaje, ki ti niso všeč</h2><div id="disliked"></div>
      <h2>Varnostna kopija</h2><p class="muted">Kopija se shrani kot datoteka med prenose. Z njo obnoviš napredek na tem ali drugem telefonu.</p>
      <div class="row"><button id="save">Shrani datoteko</button><button id="load">Naloži datoteko</button></div><input id="file" type="file" accept=".json,application/json,text/plain" hidden>
      <p id="msg" role="status" class="muted"></p>`);
    sheet.querySelector('.close').textContent = 'Končano';
    sheet.addEventListener('close', () => { if (screen !== 'play') ({ home, calendar, progress: progressView })[screen]?.(); });
    const all = sel => sheet.querySelectorAll(sel);
    const bind = (sel, fn) => all(sel).forEach(el => el.addEventListener('click', () => { fn(el); buzz(8); }));
    const choose = (name, value) => all(`[data-${name}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[name] === String(value)));
    bind('[data-theme]', b => { state.theme = b.dataset.theme; choose('theme', state.theme); applyPrefs(); save(); });
    bind('[data-rest]', b => { state.rest = b.dataset.rest; choose('rest', state.rest); applyPrefs(); save(); });
    bind('[data-diff]', b => { state.diff = Number(b.dataset.diff); choose('diff', state.diff); save(); });
    const listDisliked = () => {
      const box = sheet.querySelector('#disliked'), ids = (state.disliked || []).filter(id => EX[id]);
      box.innerHTML = ids.length ? `<ul class="list">${ids.map(id => `<li class="back">${thumb(id)}<span>${EX[id].name}</span><button data-back="${id}">Vrni</button></li>`).join('')}</ul>`
        : '<p class="muted hint">Odpri vajo v planu in pritisni "Ni mi všeč".</p>';
      box.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => { dislike(b.dataset.back, false); buzz(8); listDisliked(); }));
    };
    listDisliked();
    // izbor dni treninga in takoj pod njim teden, ki iz tega nastane
    const box = sheet.querySelector('#train'), order = [1, 2, 3, 4, 5, 6, 0];
    box.innerHTML = `<div class="traindays">${order.map(d => `<button data-train="${d}"><span>${DAY[d]}</span><b>${icon('check')}</b></button>`).join('')}</div><ul class="plan"></ul><p class="muted hint">To je okvirni teden, če nič ne izpustiš. Če kaj izpustiš, se vrstni red prilagodi.</p>`;
    const showWeek = changed => {
      const map = Plan.week(training());
      box.querySelectorAll('[data-train]').forEach(b => {
        const on = training().includes(+b.dataset.train);
        b.setAttribute('aria-pressed', on);
        b.setAttribute('aria-label', `${DAY[+b.dataset.train]}, ${on ? 'trening' : 'brez treninga'}`);
      });
      box.querySelector('.plan').innerHTML = order.map(d => {
        const type = map[d], title = type ? Plan.DAYS[type].title : 'Prosto';
        return `<li class="${type ? 'c' + catOf(title) : 'off'}"><span>${DAY[d]}</span><i></i><b>${title}${type === 6 ? ', po želji' : ''}</b>${training().includes(d) ? '<em>trening</em>' : ''}</li>`;
      }).join('');
      if (changed && !still()) box.querySelector('.plan').animate([{ opacity: .3 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
    };
    box.querySelectorAll('[data-train]').forEach(b => b.addEventListener('click', () => {
      const d = +b.dataset.train, now = training();
      state.training = now.includes(d) ? now.filter(x => x !== d) : now.concat(d);
      chosenDay = null; save(); buzz(8); showWeek(true);
    }));
    showWeek();
    bind('[data-toggle]', b => { const k = b.dataset.toggle; state[k] = state[k] === false; b.setAttribute('aria-pressed', state[k]); applyPrefs(); save(); });
    bind('[data-gear]', b => {
      const g = b.dataset.gear, have = state.missing || [];
      state.missing = have.includes(g) ? have.filter(x => x !== g) : have.concat(g);
      b.setAttribute('aria-pressed', state.missing.includes(g)); save();
    });
    backup(sheet);
  }
  function backup(root) {
    const msg = t => { root.querySelector('#msg').textContent = t; };
    const file = root.querySelector('#file');
    root.querySelector('#save').addEventListener('click', () => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }));
      link.download = `jutro12-kopija-${iso(today())}.json`;
      root.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      msg('Shranjeno: ' + link.download);
    });
    root.querySelector('#load').addEventListener('click', () => file.click());
    file.addEventListener('change', async () => {
      try {
        const r = JSON.parse(await file.files[0].text());
        if (!r || typeof r.log !== 'object' || !/^\d{4}-\d\d-\d\d$/.test(r.start)) throw 0;
        const log = {}, diary = {};
        for (const [k, v] of Object.entries(r.diary || {})) if (/^\d{4}-\d\d-\d\d$/.test(k)) diary[k] = Object.fromEntries(PAINS.map(p => [p, Math.min(10, Math.max(0, Number(v[p]) || 0))]));
        for (const [k, v] of Object.entries(r.log)) if (/^\d{4}-\d\d-\d\d$/.test(k)) log[k] = { min: Number(v.min) || 0, day: String(v.day || '').replace(/[<>&"]/g, ''), tired: !!v.tired, pain: PAINS.filter(p => v.pain?.includes(p)), feel: Number(v.feel), items: (v.items || []).filter(i => EX[i.id]).map(i => ({ id: i.id, sets: Number(i.sets), n: Number(i.n) })) };
        state = { theme: state.theme || r.theme, sound: state.sound ?? r.sound, vibe: state.vibe ?? r.vibe, rest: state.rest || r.rest, diff: Number(state.diff ?? r.diff) || 0, disliked: (state.disliked || r.disliked || []).filter(id => EX[id]), skip: [...new Set([].concat(state.skip || [], r.skip || []))].filter(k => /^\d{4}-\d\d-\d\d$/.test(k)), training: [0, 1, 2, 3, 4, 5, 6].filter(d => [].concat(state.training || r.training || [2, 3, 4, 5]).includes(d)), missing: Object.keys(Plan.GEAR).filter(g => (state.missing || r.missing || []).includes(g)), start: r.start < state.start ? r.start : state.start, level: Number(r.level) || 0, log: Object.assign(log, state.log), diary: Object.assign(diary, state.diary), tests: state.tests.length >= (r.tests || []).length ? state.tests : r.tests.map(t => ({ date: /^\d{4}-\d\d-\d\d$/.test(t.date) ? t.date : iso(today()), bl: Number(t.bl), br: Number(t.br), cl: Number(t.cl), cr: Number(t.cr) })) };
        applyPrefs(); save(); msg('Obnovljeno. Pritisni Končano.');
      } catch (e) { msg('To ni kopija te aplikacije. Izberi datoteko jutro12-kopija.'); }
      file.value = '';
    });
  }

  /* zvok in zaslon */
  let audio = null, sound = state.sound !== false, lock = null;
  function beep(freq, ms) {
    if (!sound || !audio) return;
    try {
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = freq; g.gain.value = .12; o.connect(g); g.connect(audio.destination);
      o.start(); o.stop(audio.currentTime + ms / 1000);
    } catch (e) {}
  }
  async function keepAwake() { try { lock = await navigator.wakeLock.request('screen'); } catch (e) {} }

  /* prekinjena vadba: shrani se, da jo lahko nadaljuješ isti dan */
  const RUN = KEY + '-run';
  const savedRun = () => {
    try {
      const r = JSON.parse(localStorage.getItem(RUN));
      return r && r.date === iso(today()) && r.session.items.every(i => EX[i.id]) ? r : null;
    } catch (e) { return null; }
  };
  const dropRun = () => { try { localStorage.removeItem(RUN); } catch (e) {} };
  let leave = null, stop = null; // zapusti / ustavi trenutno vadbo
  window.addEventListener('popstate', () => { // gumb Nazaj na telefonu
    if (layers.length) return layers.pop()();
    if (screen === 'play') leave?.();
  });
  let openDay = iso(today());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (screen === 'play') stop?.(); return; }
    // aplikacija je ostala odprta čez noč: pokaži nov dan
    if (screen !== 'play' && iso(today()) !== openDay) { openDay = iso(today()); check = { tired: false, pain: [] }; chosenDay = null; month = picked = null; screen = ''; home(); }
  });
  window.addEventListener('pagehide', () => { if (screen === 'play') stop?.(); });

  function play(session, resume) {
    try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (e) {}
    keepAwake();
    const steps = session.items.flatMap(Plan.stepsFor);
    let k = 0, t = 0, last = performance.now(), paused = false, shown = -1, mark = '', active = 0, kept = -1;
    if (resume) { k = Math.min(resume.k, steps.length - 1); t = resume.t; active = resume.active; Object.assign(check, resume.check); }
    else dropRun();
    if (!history.state?.play) history.pushState({ play: true }, '');
    const spans = session.items.map(item => Plan.stepsFor(item).reduce((a, s) => a + s.sec, 0));
    render('play', `<div class="top"><button class="ib" id="quit" aria-label="Pavza in nazaj">${icon('close')}</button><div class="total"><b class="num" id="pct"></b><span class="muted num" id="left"></span></div><button class="ib" id="snd" aria-label="Zvok" aria-pressed="${sound}">${icon(sound ? 'sound' : 'mute')}</button></div>
      <div class="segments" role="progressbar" aria-label="Napredek vadbe" aria-valuemin="0" aria-valuemax="100">${spans.map(sec => `<span style="flex-grow:${sec}"><i></i></span>`).join('')}</div>
      ${stage('Prikaz vaje')}
      <div class="what"><p class="muted num" id="nr"></p><h2 id="name"></h2><p class="muted" id="cue"></p></div>
      <div class="timer"><div class="dial"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54"/><circle class="val" id="arc" cx="60" cy="60" r="54" pathLength="1"/></svg><p class="num"><b id="big"></b><span class="muted" id="unit"></span></p></div><p class="phase" id="phase"></p><div class="sets" id="sets" aria-hidden="true"></div></div>
      <p class="muted next-up" id="upnext"></p>
      <div class="bottom"><div class="controls"><button class="ib mid" id="prev" aria-label="Nazaj">${icon('prev')}</button><button class="ib big primary" id="pause" aria-label="Premor">${icon('pause')}</button><button class="ib mid" id="next" aria-label="Naprej">${icon('next')}</button></div></div>`);
    const $ = id => app.querySelector('#' + id), svg = app.querySelector('.stage svg');
    const total = spans.reduce((a, b) => a + b, 0);
    const before = i => steps.slice(0, i).reduce((a, s) => a + s.sec, 0);
    const jump = i => { k = i; t = 0; shown = -1; };

    const bars = [...app.querySelectorAll('.segments i')];
    const keep = () => { try { localStorage.setItem(RUN, JSON.stringify({ date: iso(today()), session, k, t, active, check, pct: Math.floor((before(k) + t) / total * 100) })); } catch (e) {} };
    leave = () => { cancelCount(); keep(); cancelAnimationFrame(raf); lock?.release?.(); leave = stop = null; home(); };
    on('#quit', b => { if (b.disabled) return; b.disabled = true; history.state?.play ? history.back() : leave(); }); // dvojni dotik ne zapre aplikacije
    // nova ikona priskoči na mesto, okrog gumba se razširi obroč
    const swapIcon = (b, name) => { b.innerHTML = icon(name); tap(b); };
    on('#snd', b => { sound = !sound; state.sound = sound; save(); b.setAttribute('aria-pressed', sound); swapIcon(b, sound ? 'sound' : 'mute'); buzz(8); });
    const setPaused = value => { paused = value; const b = $('pause'); swapIcon(b, paused ? 'play' : 'pause'); b.setAttribute('aria-label', paused ? 'Nadaljuj' : 'Premor'); last = performance.now(); if (!paused) { keepAwake(); audio?.resume?.(); } else keep(); };
    let counting = null;
    const cancelCount = () => { if (!counting) return false; clearTimeout(counting.timer); counting.box.remove(); counting = null; return true; };
    function countIn() {
      cancelCount();
      const box = document.createElement('button');
      box.className = 'count'; box.setAttribute('aria-label', 'Prekliči in ostani na pavzi');
      box.innerHTML = `<span class="card"><span>Pripravi se</span><b class="num" aria-live="assertive"></b><span>${EX[steps[k].item.id].name}</span></span>`;
      box.addEventListener('click', cancelCount);
      app.appendChild(box);
      counting = { box, timer: 0 };
      (function tick(n) {
        if (!counting || !box.isConnected) return;
        if (!n) { cancelCount(); beep(880, 250); buzz(60); setPaused(false); return; }
        const num = box.querySelector('b');
        num.textContent = n; beep(520, 120); buzz(25);
        if (!still()) num.animate([{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 200, easing: 'cubic-bezier(.2,.8,.2,1)' });
        counting.timer = setTimeout(tick, 1000, n - 1);
      })(3);
    }
    on('#pause', () => { buzz(12); if (cancelCount()) return; paused ? countIn() : setPaused(true); });
    stop = () => { cancelCount(); if (!paused) setPaused(true); else keep(); }; // zapreš telefon ali greš v drugo aplikacijo
    on('#next', b => { tap(b, 4); buzz(8); if (k + 1 >= steps.length) return finish(); jump(k + 1); });
    on('#prev', b => { tap(b, -4); buzz(8);
      const first = steps.findIndex(s => s.item === steps[k].item);
      jump(t < 3 && k === first && first > 0 ? steps.findIndex(s => s.item === steps[first - 1].item) : first);
    });

    function finish() {
      cancelAnimationFrame(raf); lock?.release?.(); beep(880, 400);
      dropRun(); leave = stop = null;
      done(session, Math.max(1, Math.round(active / 60)));
      if (history.state?.play) history.back();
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
        const nx = session.items[session.items.indexOf(s.item) + 1];
        $('upnext').textContent = nx ? 'Naslednja: ' + EX[nx.id].name : 'Zadnja vaja';
        $('nr').textContent = `Vaja ${session.items.indexOf(s.item) + 1} od ${session.items.length}`;
        if (s.type === 'intro') for (const el of [svg, $('name'), $('cue')]) { el.classList.remove('swap'); void el.getBoundingClientRect(); el.classList.add('swap'); }
        app.classList.toggle('resting', s.type !== 'work');
        buzz(s.type === 'work' ? 40 : 15);
        beep(s.type === 'work' ? 880 : 520, 180);
      }
      const left = s.sec - t;
      let phase, big, unit;
      const side = ex.sides === 2 ? (s.side ? 'druga stran' : 'prva stran') : '';
      const sets = $('sets');
      if (sets.childElementCount !== s.item.sets) sets.innerHTML = '<i></i>'.repeat(s.item.sets);
      [...sets.children].forEach((dot, i) => { dot.className = i < s.set || (i === s.set && s.type === 'rest') ? 'full' : i === s.set ? 'on' : ''; });
      sets.hidden = s.item.sets < 2;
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
      // zadnje tri sekunde: krog utripne ob vsaki
      if (unit === 's' && big >= 1 && big <= 3 && !paused && $('big').dataset.v !== String(big) && !still()) app.querySelector('.dial').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.09)', offset: .4 }, { transform: 'scale(1)' }], { duration: 200, easing: 'cubic-bezier(.2,.8,.2,1)' });
      roll($('big'), big);
      $('arc').style.strokeDashoffset = 1 - Math.min(1, t / s.sec);
      $('unit').textContent = unit;
      const gone = before(k) + Math.min(t, s.sec);
      $('left').textContent = 'še ' + clock(Math.max(0, total - gone));
      const pct = Math.min(100, Math.floor(gone / total * 100));
      roll($('pct'), pct + ' %');
      app.querySelector('.segments').setAttribute('aria-valuenow', pct);
      spans.reduce((from, sec, i) => { bars[i].style.transform = `scaleX(${Math.min(1, Math.max(0, (gone - from) / sec))})`; return from + sec; }, 0);
      if (Math.floor(active) !== kept) { kept = Math.floor(active); keep(); }
      raf = requestAnimationFrame(loop);
    })(last);
    if (resume) { setPaused(true); countIn(); } // nadaljevanje: najprej 3, 2, 1
  }

  function done(session, minutes) {
    const key = iso(today()), before = weekCount();
    state.log[key] = { min: minutes, day: session.title, tired: check.tired, pain: check.pain.slice(), items: session.items.map(i => ({ id: i.id, sets: i.sets, n: i.n })) };
    save();
    const all = weekGoal(monday(today())), week = all > 0 && before < all && weekCount() >= all;
    if (!week) buzz([40, 60, 40]);
    render('done', `<svg class="tick" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="36" pathLength="1"/><path d="m25 41 10 10 21-22" pathLength="1"/></svg><header><h1>${week ? 'Teden zaključen' : 'Opravljeno'}</h1><p class="muted">${session.title}, <span class="num" data-roll="${minutes}"></span> min. Ta teden: <span class="num" data-roll="${weekCount()}"></span> od <span class="num">${weekGoal(monday(today()))}</span></p></header>${weekStrip()}
      <section class="card"><h2>Te kaj boli?</h2>${painForm()}</section>
      <section><h2>Kako težko je bilo?</h2><p class="muted">Glede na odgovor prilagodim naslednje vadbe.</p></section>
      <div class="bottom"><button data-r="1">Prelahko</button><button class="primary" data-r="0">Ravno prav</button><button data-r="-1">Pretežko</button></div>`);
    app.querySelector('.week .today')?.classList.add('fresh');
    if (week) { app.querySelectorAll('.week .done').forEach((d, i) => d.style.setProperty('--n', i)); app.querySelector('.week').classList.add('full'); celebrate(); }
    bindPain(app);
    on('[data-r]', b => {
      writePain(app);
      state.level = Math.max(-2, Math.min(3, state.level + Number(b.dataset.r)));
      state.log[key].feel = Number(b.dataset.r);
      save(); buzz(12); home();
    });
  }

  applyPrefs();
  home();
  connect();
})();
