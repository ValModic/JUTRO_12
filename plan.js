/* Program in izračun časa. Isti seznam korakov se uporabi za oceno in za izvajanje,
   zato prikazani čas drži, če ne pritisneš premora. */
(function () {
  const EX = window.EX;
  const MIN = 10 * 60 + 20, MAX = 14 * 60 + 40;
  const INTRO = 10, SWITCH = 6, REST = 15;
  // napornejše vaje in skoki dobijo daljšo pavzo, da zadnje ponovitve ostanejo čiste
  const LONG_REST = { nordijski: 30, bolgarski: 30, kopenhagen: 30, pristanek: 30, poskoki: 30 };

  // Mesto v vadbi: seznam po sklopih (3 sklopi po 4 tedne). Mesto z več vajami se menja iz tedna v teden.
  // Vrstni red: ogrevanje, skoki (dokler si svež), glavne vaje za moč, pomožne, trup, razteg.
  const DAYS = {
    1: { title: 'Moč nog', sub: 'koleno, kolk, gleženj', blocks: [
      ['korakanje', 'gleznji', 'pristanek', 'nordijski', ['pocep_stol', 'stena'], ['izpad_nazaj', 'stopnica_gor', 'izpad_vstran'], ['prsti', 'soleus_sede'], ['skoljka', 'odmik_leze'], 'kopenhagen', ['deska', 'curl_up', 'hollow'], ['zadnja_raz', 'kvadriceps_raz']],
      ['korakanje', 'kroz_boki', ['pristanek', 'poskoki'], ['most_ena', 'zadnja_peta'], ['pocep_tempo', 'spanski'], ['stopnica_dol', 'izpad_vstran'], ['prsti_ena', 'soleus_sede'], 'nordijski', 'kopenhagen', ['upogibalke', 'kvadriceps_raz']],
      ['korakanje', 'svetovni', ['pristanek', 'poskoki', 'poskoki_ena'], ['bolgarski', 'pocep_utez', 'pocep_ena'], ['mrtvi', 'most_ena'], 'nordijski', 'prsti_ena', 'kopenhagen', 'zadnja_raz']] },
    2: { title: 'Rama in trup', sub: 'lopatica in trup, lahko', blocks: [
      ['krozenje', 'angeli', 'zunanja', ['yt', 'w_leze'], ['skleca_plus', 'skleca_stena'], ['stranska', 'deska', 'stranska_kolena'], ['dead_bug', 'curl_up'], 'dihanje'],
      ['krozenje', 'prsni', 'zunanja', ['obraz', 'poteg_dol'], ['veslanje', 'veslanje_elastika', 'razteg_elastike'], ['stranska', 'hollow'], ['pallof', 'dotik_ramen'], 'dihanje'],
      ['krozenje', 'angeli', 'rot_90', ['dvig_scap', 'potisk_nad'], 'obraz', ['skleca_kolena', 'skleca'], ['stranska_noga', 'superman'], ['medved', 'nosenje'], 'dihanje']] },
    3: { title: 'Gleženj in ravnotežje', sub: 'stopalo, stabilnost', blocks: [
      ['korakanje', 'gleznji', 'pristanek', 'kratko_stopalo', 'ravnotezje', 'everzija', ['pete', 'soleus', 'soleus_sede'], 'skoljka', 'meca'],
      ['korakanje', 'gleznji', ['pristanek', 'poskoki'], 'soleus', 'zvezda', ['ravnotezje_oci', 'everzija'], 'pete', ['odmik_leze', 'bocni_hoja'], 'meca'],
      ['korakanje', 'kroz_boki', ['pristanek', 'poskoki', 'poskoki_ena'], 'prsti_ena', 'zoga_stena', 'zvezda', 'ravnotezje_oci', 'meca']] },
    4: { title: 'Koleno in kolk', sub: 'zadržki, brez utrujanja', blocks: [
      ['macka', 'gleznji', 'stena', 'most', 'skoljka', ['ravnotezje', 'primikalke'], ['ptica', 'superman'], ['upogibalke', 'kvadriceps_raz']],
      ['macka', 'kroz_boki', 'spanski', ['most_ena', 'primikalke'], 'bocni_hoja', 'lastovka', ['ptica', 'stranska_kolena'], 'upogibalke'],
      ['korakanje', 'svetovni', 'spanski', 'lastovka_utez', 'bocni_hoja', ['zvezda', 'primikalke', 'izpad_vstran'], ['medved', 'nosenje'], 'zadnja_raz']] },
    5: { title: 'Mehka rama', sub: 'zelo lahka vadba', blocks: [
      ['krozenje', 'macka', 'angeli', ['zunanja', 'notranja'], ['razteg_elastike', 'veslanje_elastika'], 'ptica', 'prsni', 'spalec', 'dihanje'],
      ['krozenje', 'macka', 'prsni', ['notranja', 'zunanja'], ['obraz', 'poteg_dol'], 'dead_bug', ['yt', 'w_leze'], 'spalec', 'dihanje'],
      ['krozenje', 'svetovni', 'angeli', ['rot_90', 'notranja'], ['dvig_scap', 'skleca_stena'], 'pallof', 'prsni', 'spalec', 'dihanje']] },
    6: { title: 'Regeneracija', sub: 'po želji', blocks: [
      ['macka', 'prsni', 'upogibalke', 'zadnja_raz', 'meca', 'most', 'angeli', 'otrok', 'dihanje'],
      ['macka', 'svetovni', 'upogibalke', ['zadnja_raz', 'kvadriceps_raz'], 'spalec', 'ptica', 'meca', 'otrok', 'dihanje'],
      ['macka', 'svetovni', 'kroz_boki', ['upogibalke', 'kvadriceps_raz'], 'prsni', 'dead_bug', 'meca', 'otrok', 'dihanje']] },
  };
  // glavne vaje: ko je vadbe preveč, se najprej skrajša vse drugo, te obdržijo serije
  const KEY = new Set(['zadnja_peta', 'prsti', 'soleus_sede', 'primikalke', 'pocep_stol', 'pocep_tempo', 'pocep_utez', 'pocep_ena', 'bolgarski', 'izpad_nazaj', 'izpad_vstran', 'stopnica_gor', 'stopnica_dol', 'stena', 'spanski', 'mrtvi', 'most_ena', 'lastovka', 'lastovka_utez', 'nordijski', 'kopenhagen', 'prsti_ena', 'zunanja', 'rot_90', 'obraz', 'veslanje', 'veslanje_elastika', 'yt', 'w_leze', 'ravnotezje', 'ravnotezje_oci', 'zvezda']);

  // stalno jedro: pri krajšanju teh vaj ne izločim
  ['pristanek', 'poskoki', 'poskoki_ena', 'nordijski', 'kopenhagen', 'zunanja', 'rot_90'].forEach(id => KEY.add(id));
  // prve štiri tedne nove obremenitve le v eni seriji
  const EASY_START = ['pristanek', 'nordijski', 'kopenhagen'];

  // Zamenjave, ko nekaj boli.
  const SAFE = {
    koleno: ['primikalke', 'skoljka', 'odmik_leze', 'dead_bug', 'kratko_stopalo', 'everzija'],
    rama: ['dead_bug', 'ptica', 'most', 'ravnotezje', 'skoljka', 'upogibalke'],
    gleženj: ['most', 'dead_bug', 'skoljka', 'odmik_leze', 'primikalke', 'prsni'],
    križ: ['skoljka', 'odmik_leze', 'macka', 'angeli', 'kratko_stopalo', 'dihanje'],
  };
  // ko isti del boli več dni zapored: te vaje odpadejo, ostale za ta del dobijo eno serijo in manj ponovitev
  const HARD = { koleno: ['nordijski', 'pristanek', 'poskoki', 'poskoki_ena', 'bolgarski', 'pocep_ena'], rama: ['skleca', 'skleca_kolena', 'potisk_nad', 'rot_90'],
    gleženj: ['pristanek', 'poskoki', 'poskoki_ena'], križ: ['mrtvi', 'hollow', 'superman', 'lastovka_utez'] };
  const FILL = ['dihanje', 'otrok', 'upogibalke', 'prsni', 'meca', 'zadnja_raz'];

  // Oprema: katere vaje jo potrebujejo in s čim jih nadomestim, če je nimaš.
  const GEAR = {
    elastika: ['veslanje_elastika', 'poteg_dol', 'spanski', 'bocni_hoja', 'everzija', 'zunanja', 'notranja', 'rot_90', 'razteg_elastike', 'obraz', 'pallof', 'skoljka'],
    uteži: ['soleus_sede', 'nosenje', 'pocep_utez', 'lastovka_utez', 'mrtvi', 'veslanje', 'potisk_nad', 'dvig_scap'],
    stopnica: ['stopnica_gor', 'stopnica_dol'],
    'stol ali klop': ['soleus_sede', 'pocep_ena', 'pocep_stol', 'bolgarski', 'nordijski', 'kopenhagen', 'everzija'],
    žoga: ['zoga_stena'],
  };
  const INSTEAD = {
    soleus_sede: ['soleus', 'prsti'], nosenje: ['medved', 'deska'], veslanje_elastika: ['w_leze', 'yt'], poteg_dol: ['w_leze', 'yt'], pocep_ena: ['pocep_tempo', 'izpad_nazaj'],
    spanski: ['stena', 'pocep_tempo'], bocni_hoja: ['odmik_leze', 'primikalke'], everzija: ['kratko_stopalo', 'ravnotezje'],
    zunanja: ['yt', 'skleca_plus', 'angeli'], notranja: ['skleca_plus', 'angeli', 'yt'], rot_90: ['angeli', 'yt', 'skleca_plus'],
    razteg_elastike: ['yt', 'angeli', 'skleca_plus'], obraz: ['yt', 'angeli', 'skleca_plus'], pallof: ['deska', 'ptica', 'stranska'],
    skoljka: ['odmik_leze', 'primikalke'], pocep_utez: ['pocep_tempo', 'stena'], lastovka_utez: ['lastovka', 'most'],
    mrtvi: ['lastovka', 'most'], veslanje: ['yt', 'skleca_plus'], potisk_nad: ['skleca_kolena', 'skleca_plus'], dvig_scap: ['angeli', 'yt'],
    stopnica_gor: ['izpad_nazaj', 'pocep_tempo'], stopnica_dol: ['izpad_nazaj', 'pocep_tempo'], pocep_stol: ['pocep_tempo', 'stena'],
    bolgarski: ['izpad_nazaj', 'pocep_tempo'], nordijski: ['zadnja_peta', 'most_ena'], kopenhagen: ['primikalke', 'stranska'],
    zoga_stena: ['ravnotezje_oci', 'zvezda'],
  };

  /* Kateri program pride na kateri dan (indeks kot Date.getDay(), 0 = nedelja).
     Težka vadba za noge gre na dan brez treninga, najraje med tednom in čim dlje pred naslednjim treningom.
     Ostali delovni dnevi in dnevi treninga dobijo lahke vadbe 2 do 5. */
  function week(training) {
    const order = [1, 2, 3, 4, 5, 6, 0], train = d => training.includes(d), work = d => d >= 1 && d <= 5;
    const gap = d => { let n = 1; while (n < 7 && !train((d + n) % 7)) n++; return n; };
    const free = order.filter(d => !train(d)), mid = free.filter(work), pool = mid.length ? mid : free;
    const heavy = pool.length ? pool.reduce((a, b) => gap(b) > gap(a) ? b : a) : 1;
    const out = [0, 0, 0, 0, 0, 0, 0];
    let n = 0;
    order.forEach(d => { out[d] = d === heavy ? 1 : work(d) || train(d) ? 2 + n++ % 4 : d === 6 ? 6 : 0; });
    return out;
  }

  /* Kaj je na vrsti: tisto, česar najdlje nisi delal. Zamujeno se ne kopiči, le prej pride na vrsto.
     Težke noge (1) ne pridejo na dan treninga, razen po 10 dneh, takrat v lažji obliki.
     log: { 'llll-mm-dd': { day: naslov } }. Vrne { type, light, back, days }, type 0 = prosto. */
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const between = (a, b) => Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
  const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const typeOf = title => +Object.keys(DAYS).find(t => title && title.startsWith(DAYS[t].title)) || 0;

  function next(date, log, training, start, skip = []) {
    if (skip.includes(iso(date))) return { type: 0, skipped: true };
    const base = week(training)[date.getDay()], keys = Object.keys(log).filter(k => k < iso(date)).sort(), last = {};
    keys.forEach(k => { const t = typeOf(log[k].day); if (t) last[t] = parse(k); });
    const since = t => last[t] ? between(last[t], date) : null;
    const back = keys.length > 0 && between(parse(keys[keys.length - 1]), date) >= 7; // po tednu premora začneš z manj serijami
    const waited = since(1) ?? between(start, date), train = training.includes(date.getDay()), free = training.length < 7;
    const give = (type, light) => ({ type, light: !!light, back, days: since(type) });
    if (!(base >= 1 && base <= 5)) return give(!train && keys.length && waited >= 7 ? 1 : base); // prost vikend
    if (!train && waited >= 4) return give(1); // prost dan je priložnost za noge
    // če ta teden kakšen dan odpade, najprej izpade najlažja vadba (mehka rama), razen če je ni bilo 10 dni
    const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - (date.getDay() + 6) % 7);
    const tight = skip.some(k => { const d = parse(k); return between(monday, d) >= 0 && between(monday, d) < 7 && week(training)[d.getDay()] >= 1 && week(training)[d.getDay()] <= 5; });
    const rank = t => tight && t === 5 && (since(5) ?? between(start, date)) < 10 ? -1 : since(t) ?? 999, turn = t => keys.length ? t : (t - base + 5) % 5; // ob prvi uporabi po dnevu v tednu, sicer zamujeno prej
    const order = [1, 2, 3, 4, 5].sort((a, b) => rank(b) - rank(a) || turn(a) - turn(b));
    if (train && free) {
      // če je čez dan ali dva prost dan, noge raje počakajo nanj v polni obliki
      const soon = [1, 2].some(n => { const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() + n); return !training.includes(d.getDay()) && !skip.includes(iso(d)); });
      if (keys.length && waited >= 10 && !soon) return give(1, true);
      const pick = order.find(t => t !== 1);
      // ponedeljkove noge so izpadle: dobiš jih namesto ene od dveh vadb za rame
      if (keys.length && waited >= 8 && !soon && (pick === 2 || pick === 5)) return give(1, true);
      return give(pick);
    }
    return give(order[0]);
  }

  function position(start, date) {
    const monday = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
    const week = Math.max(0, Math.round((monday(date) - monday(start)) / 6048e5));
    return { week, block: Math.floor(week / 4) % 3, inBlock: week % 4 };
  }

  // Količina raste po tednih sklopa (+8 % na teden) in glede na oceno težavnosti (±10 % na stopnjo).
  function dose(ex, inBlock, level) {
    const k = (1 + .08 * inBlock) * (1 + .1 * level);
    return ex.kind === 'reps' ? Math.max(3, Math.round(ex.reps * k)) : Math.max(10, Math.round(ex.sec * k / 5) * 5);
  }
  const repSec = ex => ex.tempo.reduce((a, b) => a + b, 0);

  function stepsFor(item) {
    const ex = EX[item.id], out = [{ type: 'intro', sec: INTRO }];
    const work = ex.kind === 'reps' ? item.n * repSec(ex) : item.n;
    for (let s = 0; s < item.sets; s++) {
      if (s) out.push({ type: 'rest', sec: Math.round((LONG_REST[item.id] || REST) * window.Plan.rest / 5) * 5 });
      for (let side = 0; side < ex.sides; side++) {
        if (side) out.push({ type: 'switch', sec: SWITCH });
        out.push({ type: 'work', sec: work, set: s, side });
      }
    }
    return out.map(x => Object.assign(x, { item }));
  }
  const itemSec = item => stepsFor(item).reduce((a, s) => a + s.sec, 0);
  const total = items => items.reduce((a, i) => a + itemSec(i), 0);

  // zamenjava za vajo, ki je ne maraš: najprej sorodna, potem isto mesto v drugih sklopih, nato podobne iz istega dne
  function similar(day, id) {
    const slots = DAYS[day].blocks, at = slots.map(b => b.findIndex(s => [].concat(s).includes(id))).find(n => n >= 0);
    const same = slots.flatMap(b => [].concat(b[at] || []));
    const near = slots.flat(2).filter(o => EX[o].hl.some(h => EX[id].hl.includes(h)) && EX[o].areas.some(a => EX[id].areas.includes(a)));
    return [...(INSTEAD[id] || []), ...same, ...near, ...slots.flat(2)];
  }

  function build(day, pos, level, check) {
    const plan = DAYS[day];
    let ids = plan.blocks[pos.block].map(slot => Array.isArray(slot) ? slot[pos.week % slot.length] : slot);
    const pains = check.pain || [];
    const hurts = id => EX[id].areas.some(a => pains.includes(a));
    const missing = check.missing || [];
    const disliked = check.disliked || [];
    const without = id => missing.some(g => GEAR[g] && GEAR[g].includes(id));
    const ease = (check.ease || []).concat(check.light ? ['koleno'] : []); // lažje noge: brez nordijskega in skokov
    const tired = check.tired || check.back;
    const hard = id => ease.some(a => HARD[a].includes(id));
    const soft = id => EX[id].areas.some(a => ease.includes(a));
    const lacks = id => without(id) || disliked.includes(id) || hard(id); // te vaje ne pridejo v plan
    ids = ids.map(id => lacks(id) ? (disliked.includes(id) || hard(id) ? similar(day, id) : INSTEAD[id] || []).find(s => !lacks(s) && !hurts(s) && !ids.includes(s)) || (hurts(id) ? id : null) : id);
    ids = [...new Set(ids.filter(Boolean))];
    const spare = [...new Set(pains.flatMap(p => SAFE[p] || []))].filter(id => !hurts(id) && !lacks(id));
    ids = ids.map(id => {
      if (!hurts(id)) return id;
      const sub = spare.find(s => !ids.includes(s));
      if (sub) spare.splice(spare.indexOf(sub), 1);
      return sub || null;
    }).filter(Boolean);

    // če jih je po izločanju premalo, dopolni z drugimi vajami istega dne
    if (disliked.length || ease.length) for (const o of plan.blocks.flat(2)) if (ids.length < 6 && !lacks(o) && !hurts(o) && !ids.includes(o)) ids.push(o);
    const items = [...new Set(ids)].map(id => ({ id, sets: EX[id].sets, n: dose(EX[id], pos.inBlock, level) }));
    const fresh = id => pos.week < 4 && EASY_START.includes(id);
    items.forEach(i => { if (fresh(i.id)) i.sets = 1; });
    items.forEach(i => { if (soft(i.id)) { i.sets = 1; i.n = Math.max(EX[i.id].kind === 'reps' ? 3 : 10, Math.round(i.n * .7)); } });
    if (check.light) items.forEach(i => { i.sets = 1; });
    if (tired) items.forEach(i => { if (i.sets > 2) i.sets = 2; else if (i.sets === 2 && EX[i.id].sides === 2) i.sets = 1; });

    // Predolgo: najprej serije pomožnih vaj, nato kakšna pomožna vaja v celoti, šele potem serije glavnih.
    const longest = list => list.sort((a, b) => itemSec(b) - itemSec(a))[0];
    while (total(items) > MAX) {
      const extra = longest(items.filter(i => i.sets > 1 && !KEY.has(i.id)));
      if (extra) { extra.sets--; continue; }
      // ogrevanje (prvi dve) in zaključni razteg ostaneta
      const spare = items.filter((i, n) => n > 1 && n < items.length - 1 && !KEY.has(i.id)).pop();
      if (spare && items.length > 7) { items.splice(items.indexOf(spare), 1); continue; }
      const main = longest(items.filter(i => i.sets > 1));
      if (main) { main.sets--; continue; }
      const long = longest(items.slice());
      if (long.n <= 3) break;
      long.n = Math.floor(long.n * .85);
    }
    // Prekratko: dodaj serijo, če ni utrujenosti, sicer dodaj umirjanje.
    let guard = 0;
    while (total(items) < MIN && guard++ < 40) {
      const one = !tired && !check.light && items.find(i => !soft(i.id) && !fresh(i.id) && i.sets === 1 && EX[i.id].sets > 1 && total(items) + itemSec(i) < MAX);
      if (one) { one.sets = 2; continue; }
      const id = FILL.find(f => !items.some(i => i.id === f) && !hurts(f) && !lacks(f));
      if (id) { items.push({ id, sets: 1, n: dose(EX[id], 0, 0) }); continue; }
      const grow = items.filter(i => !soft(i.id) && !fresh(i.id)).sort((a, b) => itemSec(a) - itemSec(b))[0];
      if (!grow) break;
      grow.n += EX[grow.id].kind === 'reps' ? 2 : 10;
    }
    return { title: plan.title + (check.light ? ', lažja' : ''), sub: plan.sub, items, seconds: total(items) };
  }

  window.Plan = { rest: 1, DAYS, GEAR, build, week, next, typeOf, position, stepsFor, itemSec, repSec };
})();
