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
    const front = view === 'front';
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
    const hl = ex.hl || [];
    const c = (part, far) => (hl.includes(part) ? 'limb hot' : 'limb') + (far && ex.view !== 'front' ? ' far' : '');
    const leg = s => line([j['hip' + s], j['knee' + s], j['ank' + s], j['toe' + s]], c('leg' + s, s === 'F'));
    const arm = s => line([j['sh' + s], j['elb' + s], j['hand' + s]], c('arm' + s, s === 'F'));
    let body = leg('F') + arm('F') + line([j.hip, j.sh], c('torso'));
    if (ex.view === 'front') body += line([j.shF, j.shN], 'limb') + line([j.hipF, j.hipN], 'limb');
    body += `<circle class="head" cx="${f(j.head[0])}" cy="${f(j.head[1])}" r="12"/>` + leg('N') + arm('N');
    let sand = `<path class="floor" d="M16 ${GROUND + 5}H304"/>`;
    for (let i = 0; i < 26; i++) sand += `<circle class="grain" cx="${20 + i * 11 + (i * 7) % 5}" cy="${GROUND + 11 + (i * 13) % 8}" r="1.2"/>`;
    svg.innerHTML = sand + props(ex.props, j) + body;
  }

  window.Figure = { draw, joints, GROUND };
})();
