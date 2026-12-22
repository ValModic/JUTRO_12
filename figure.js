/* Risana figura: koti v stopinjah, 0 = dol, 90 = naprej (desno), 180 = gor.
   Ena točka (anchor) stoji na mestu, vse drugo se izračuna iz nje, zato stopala ne drsijo. */
(function () {
  const L = { torso: 58, thigh: 46, shin: 44, foot: 15, upper: 32, fore: 30, neck: 19 };
  const GROUND = 226;
  const add = (p, ang, len) => {
    const r = ang * Math.PI / 180;
    return [p[0] + Math.sin(r) * len, p[1] + Math.cos(r) * len];
  };

  function joints(pose, view, anchor) {
    const front = view === 'front' || view === 'top';
    const j = { hip: [0, 0] };
    j.sh = add(j.hip, pose.t, L.torso);
    j.head = add(j.sh, pose.h == null ? pose.t : pose.h, L.neck);
    for (const [s, sign] of [['N', 1], ['F', -1]]) {
      const leg = pose['l' + s], arm = pose['a' + s];
      const off = (p, w) => front ? add(p, pose.t - 90 * sign, w) : p;
      j['hip' + s] = off(j.hip, 9);
      j['sh' + s] = off(j.sh, 17);
      j['knee' + s] = add(j['hip' + s], leg[0], L.thigh);
      j['ank' + s] = add(j['knee' + s], leg[1], L.shin);
      j['toe' + s] = add(j['ank' + s], leg[2], front ? 9 : L.foot);
      j['elb' + s] = add(j['sh' + s], arm[0], L.upper);
      j['hand' + s] = add(j['elb' + s], arm[1], L.fore);
    }
    const [name, x, y] = anchor;
    const dx = x - j[name][0], dy = y - j[name][1];
    for (const k in j) j[k] = [j[k][0] + dx, j[k][1] + dy];
    return j;
  }

  const lerp = (a, b, u) => {
    if (a == null) return a;
    if (Array.isArray(a)) return a.map((v, i) => lerp(v, b[i], u));
    return a + (b - a) * u;
  };
  function mix(A, B, u) {
    const out = {};
    for (const k in A) out[k] = lerp(A[k], B[k] == null ? A[k] : B[k], u);
    return out;
  }

  const f = n => n.toFixed(1);
  const line = (pts, cls) => `<polyline class="${cls}" points="${pts.map(p => f(p[0]) + ',' + f(p[1])).join(' ')}"/>`;

  function props(list, j) {
    let out = '';
    for (const p of list || []) {
      const [type, a, b, c, d] = p;
      if (type === 'wall') out += `<path class="prop" d="M${a} 40V${GROUND}"/>`;
      if (type === 'step') out += `<rect class="box" x="${a}" y="${GROUND - c}" width="${b}" height="${c}" rx="3"/>`;
      if (type === 'bench') out += `<rect class="box" x="${a}" y="${b}" width="${c}" height="10" rx="3"/><path class="prop" d="M${a + 8} ${b + 10}V${GROUND}M${a + c - 8} ${b + 10}V${GROUND}"/>`;
      if (type === 'band') { // od sklepa do sklepa ali do točke
        const to = typeof b === 'string' ? j[b] : [b, c];
        out += line([j[a], to], 'band');
      }
      if (type === 'db') { const h = j[a]; out += `<path class="db" d="M${f(h[0] - 8)} ${f(h[1])}h16M${f(h[0] - 8)} ${f(h[1] - 6)}v12M${f(h[0] + 8)} ${f(h[1] - 6)}v12"/>`; }
      if (type === 'ball') { const h = typeof a === 'string' ? j[a] : [a, b]; out += `<circle class="ball" cx="${f(h[0])}" cy="${f(h[1])}" r="8"/>`; }
    }
    return out;
  }

  function draw(svg, ex, u) {
    const j = joints(mix(ex.A, ex.B, u), ex.view, ex.anchor);
    const hl = ex.hl || [], flat = ex.view === 'front' || ex.view === 'top';
    const c = (part, far) => (hl.includes(part) ? 'limb hot' : 'limb') + (far && !flat ? ' far' : '');
    const leg = s => line([j['hip' + s], j['knee' + s], j['ank' + s], j['toe' + s]], c('leg' + s, s === 'F'));
    const arm = s => line([j['sh' + s], j['elb' + s], j['hand' + s]], c('arm' + s, s === 'F'));
    let body = leg('F') + arm('F') + line([j.hip, j.sh], c('torso'));
    if (flat) body += line([j.shF, j.shN], 'limb') + line([j.hipF, j.hipN], 'limb');
    body += `<circle class="head" cx="${f(j.head[0])}" cy="${f(j.head[1])}" r="12"/>` + leg('N') + arm('N');
    const vb = frame(ex), [x, y, w, h] = vb.split(' ').map(Number);
    let back = '';
    if (ex.view === 'top') { // blazina pove, da gledamo ležečo figuro od zgoraj
      back = `<rect class="mat" x="${f(x + w * .22)}" y="${f(y + h * .03)}" width="${f(w * .56)}" height="${f(h * .94)}" rx="12"/>`;
    } else if (ex.mat) { // ležeče vaje: blazina namesto peska
      back = `<rect class="mat floor-mat" x="${f(x + w * .04)}" y="${GROUND - 3}" width="${f(w * .92)}" height="11" rx="5"/>`;
    } else {
      back = `<path class="floor" d="M16 ${GROUND + 5}H304"/>`;
      for (let i = 0; i < 26; i++) back += `<circle class="grain" cx="${20 + i * 11 + (i * 7) % 5}" cy="${GROUND + 11 + (i * 13) % 8}" r="1.2"/>`;
    }
    // smer gibanja: zapomni si zadnjo, da puščica med premorom ne skače
    if (svg._ex !== ex) { svg._ex = ex; svg._u = u; svg._dir = 1; }
    if (Math.abs(u - svg._u) > .001) svg._dir = u > svg._u ? 1 : -1;
    svg._u = u;
    svg.vb = vb;
    if (svg.setAttribute && svg.getAttribute('viewBox') !== vb) svg.setAttribute('viewBox', vb);
    svg.innerHTML = back + props(ex.props, j) + body + paths(ex).map(p => arrow(p, u, svg._dir)).join('');
  }

  // pot sklepa (ali dveh), ki se pri vaji najbolj premakne
  function paths(ex) {
    if (ex._paths) return ex._paths;
    if (ex.kind === 'hold' && !ex.beat || ex.arrow === false) return ex._paths = [];
    const at = u => joints(mix(ex.A, ex.B, u), ex.view, ex.anchor);
    const A = at(0), M = at(.5), B = at(1);
    const names = ex.arrow || ['handN', 'handF', 'ankN', 'ankF', 'kneeN', 'elbN', 'hip', 'sh', 'head', 'toeN'];
    const dist = n => Math.hypot(B[n][0] - A[n][0], B[n][1] - A[n][1]);
    const sorted = names.slice().sort((a, b) => dist(b) - dist(a));
    const picks = sorted.filter(n => dist(n) > (ex.arrow ? 6 : 20)).slice(0, 1);
    const pair = sorted.find(n => picks[0] && /^(hand|ank)/.test(n) && /^(hand|ank)/.test(picks[0]) && n.slice(-1) !== picks[0].slice(-1) && dist(n) > 30);
    if (pair) picks.push(pair);
    return ex._paths = picks.map(n => {
      const mid = [(A[n][0] + B[n][0]) / 2, (A[n][1] + B[n][1]) / 2];
      let bx = 2 * (M[n][0] - mid[0]), by = 2 * (M[n][1] - mid[1]);
      const most = .45 * dist(n), bl = Math.hypot(bx, by);
      if (bl > most) { bx *= most / bl; by *= most / bl; }
      // odmakni od telesa
      let ox = M[n][0] - M.hip[0], oy = M[n][1] - M.hip[1]; const len = Math.hypot(ox, oy) || 1;
      ox *= 18 / len; oy *= 18 / len;
      return [A[n], [mid[0] + bx, mid[1] + by], B[n]].map(q => [q[0] + ox, q[1] + oy]);
    });
  }

  // konica potuje po poti skupaj z gibom, za njo je kratka sled
  function arrow([p0, p1, p2], u, dir) {
    const t = Math.min(1, Math.max(0, u)), from = Math.min(1, Math.max(0, t - dir * .35));
    const mixP = (a, b) => [0, 1].map(i => (1 - a) * (1 - b) * p0[i] + ((1 - a) * b + a * (1 - b)) * p1[i] + a * b * p2[i]);
    const tip = mixP(t, t);
    const d = [0, 1].map(i => dir * ((1 - t) * (p1[i] - p0[i]) + t * (p2[i] - p1[i])));
    const ang = Math.atan2(d[1], d[0]);
    const wing = k => [tip[0] - 8 * Math.cos(ang + k), tip[1] - 8 * Math.sin(ang + k)];
    const xy = p => f(p[0]) + ' ' + f(p[1]);
    return `<path class="trail" d="M${xy(mixP(from, from))}Q${xy(mixP(from, t))} ${xy(tip)}"/><path class="arrow" d="M${xy(wing(.65))}L${xy(tip)}L${xy(wing(-.65))}"/>`;
  }

  // izrez po vaji (povečava največ 1,33-krat, da so črte povsod podobno debele)
  function frame(ex) {
    if (ex._vb) return ex._vb;
    const pts = [];
    for (const u of [0, .5, 1]) {
      const j = joints(mix(ex.A, ex.B, u), ex.view, ex.anchor);
      pts.push(...Object.values(j), [j.head[0] - 13, j.head[1] - 13], [j.head[0] + 13, j.head[1] + 13]);
    }
    paths(ex).forEach(p => pts.push(...p));
    for (const [type, a, b, c] of ex.props || []) {
      if (type === 'wall') pts.push([a, 110]);
      if (type === 'step') pts.push([a, GROUND - c], [a + b, GROUND]);
      if (type === 'bench') pts.push([a, b], [a + c, b]);
      if (type === 'band' && typeof b === 'number') pts.push([b, c]);
    }
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    if (ex.view !== 'top') ys.push(GROUND + 14);
    const x0 = Math.min(...xs) - 16, x1 = Math.max(...xs) + 16, y0 = Math.min(...ys) - 14, y1 = Math.max(...ys) + 8;
    const w = Math.max(x1 - x0, (y1 - y0) * 1.28, ex.mat ? 205 : 240), h = w / 1.28;
    const top = ex.view === 'top' ? (y0 + y1 - h) / 2 : y1 - h + Math.max(0, h - (y1 - y0)) * .25;
    return ex._vb = [(x0 + x1) / 2 - w / 2, top, w, h].map(f).join(' ');
  }

  window.Figure = { draw, joints, GROUND };
})();
