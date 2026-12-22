/* Vaje. A = začetni položaj, B = končni. tempo = [sekunde do B, zadrži v B, nazaj v A, zadrži v A]. */
(function () {
  const P = (t, lN, aN, lF, aF, h) => ({ t, lN, aN, lF: lF || lN, aF: aF || aN, h: h == null ? null : h });
  const S = [0, 0, 90];            // noga stoji
  const ARM = [4, 10];             // roka ob telesu
  const HIPS = [95, 70];           // roke predse
  const STAND = P(180, S, ARM);
  const FRONT = P(180, [6, 4, 70], [14, 8], [-6, -4, -70], [-14, -8]);
  const FEET = ['ankN', 150, 221];
  const FFEET = ['ankN', 176, 219];

  const E = {};
  const ex = (id, name, cue, o) => { E[id] = Object.assign({ id, name, cue, sets: 2, sides: 1, areas: [], hl: ['legN'], anchor: FEET, tempo: [2, 0, 2, 0] }, o); };
  const like = (id, base, name, cue, o) => { E[id] = Object.assign({}, E[base], { id, name, cue }, o); };
  const reps = (n, sets, tempo, o) => Object.assign({ kind: 'reps', reps: n, sets, tempo }, o);
  const hold = (sec, sets, o) => Object.assign({ kind: 'hold', sec, sets }, o);

  /* ogrevanje */
  ex('krozenje', 'Kroženje z rokami', 'Veliki, počasni krogi. Ramena stran od ušes.', reps(10, 1, [1.5, 0, 1.5, 0], {
    A: STAND, B: P(180, S, [175, 180]), hl: ['armN', 'armF'] }));
  ex('macka', 'Mačka in krava', 'Na vseh štirih počasi zaokroži in usloči hrbet. Dihaj z gibom.', reps(8, 1, [2.5, .5, 2.5, .5], {
    A: P(106, [0, -90, -90], [0, 0], null, null, 130), B: P(100, [0, -90, -90], [0, 0], null, null, 55), anchor: ['kneeN', 130, 223], hl: ['torso'] }));
  ex('korakanje', 'Korakanje na mestu', 'Visoka kolena, mehak pristanek na prednji del stopala.', hold(40, 1, {
    A: P(180, [70, 0, 90], [-30, 40], S, [40, 100]), B: P(180, S, [40, 100], [70, 0, 90], [-30, 40]), anchor: ['hip', 160, 131], beat: .7, hl: ['legN', 'legF'] }));
  ex('svetovni', 'Izpadni korak z zasukom', 'Stopi v dolg izpad, roko na isti strani odpri proti stropu.', reps(4, 1, [2, 1, 2, 0], {
    sides: 2, A: P(115, [75, -5, 90], [0, 0], [-50, -75, -20], [0, 0]), B: P(115, [75, -5, 90], [175, 180], [-50, -75, -20], [0, 0]), hl: ['armN', 'torso'] }));
  ex('gleznji', 'Koleno k steni', 'Peta ostane na tleh. Koleno potisni čez prste proti steni.', reps(10, 1, [1.5, 1, 1.5, 0], {
    sides: 2, A: P(175, [20, -5, 90], [70, 110], [-15, -40, 60]), B: P(172, [48, -36, 90], [75, 120], [-20, -55, 45]), props: [['wall', 196]] }));
  ex('kroz_boki', 'Nihanje noge', 'Drži se stene, sprosti nogo in jo zanihaj naprej in nazaj.', reps(10, 1, [1, 0, 1, 0], {
    sides: 2, A: P(180, [50, 30, 110], [90, 80], S, [90, 80]), B: P(180, [-35, -55, 40], [90, 80], S, [90, 80]), anchor: ['ankF', 150, 221], props: [['wall', 214]] }));
  ex('angeli', 'Angeli ob steni', 'S hrbtom ob steni drsi z rokami gor in dol. Ledveni del ne odstopi.', reps(8, 1, [2.5, .5, 2.5, 0], {
    view: 'front', anchor: FFEET, A: P(180, [6, 4, 70], [90, 180], [-6, -4, -70], [-90, -180]), B: P(180, [6, 4, 70], [155, 180], [-6, -4, -70], [-155, -180]), hl: ['armN', 'armF'] }));

  /* koleno in kolk */
  ex('most', 'Most za zadnjico', 'Potisni skozi pete in dvigni boke. Zgoraj stisni zadnjico.', reps(12, 2, [1.5, 1.5, 1.5, 0], {
    A: P(270, [130, 20, 90], [88, 88], null, null, 270), B: P(292, [106, -5, 90], [75, 80], null, null, 270), anchor: ['ankN', 204, 221], hl: ['legN', 'torso'], areas: ['križ'] }));
  like('most_ena', 'most', 'Most na eni nogi', 'Ena noga v zraku, boki ostanejo ravni.', { reps: 7, sides: 2, sets: 2,
    A: P(270, [130, 20, 90], [88, 88], [135, 135, 135], null, 270), B: P(292, [106, -5, 90], [75, 80], [112, 112, 112], null, 270) });
  ex('pocep_stol', 'Počep na stol', 'Sedi nazaj do rahlega dotika in vstani. Kolena v smeri prstov.', reps(10, 2, [2.5, .5, 1.5, 0], {
    A: STAND, B: P(148, [80, -22, 90], HIPS), props: [['bench', 90, 180, 40]], areas: ['koleno'], hl: ['legN', 'legF'] }));
  like('pocep_tempo', 'pocep_stol', 'Počasen globok počep', 'Tri sekunde dol, zadrži spodaj, mirno gor.', { tempo: [3, 2, 2, 0], reps: 8, props: [], B: P(145, [95, -35, 90], HIPS) });
  like('pocep_utez', 'pocep_stol', 'Počep z utežjo', 'Utež drži ob prsih, trup pokonci.', { tempo: [3, 1, 1.5, 0], reps: 8, props: [['db', 'handN']], A: P(180, S, [30, 150]), B: P(155, [88, -30, 90], [45, 160]) });
  ex('stena', 'Sedenje ob steni', 'Hrbet ob steni, kolena pokrčena kolikor gre brez bolečine.', hold(30, 2, {
    A: P(180, [30, -15, 90], [10, 40]), B: P(180, [85, 0, 90], [30, 80]), anchor: ['ankN', 170, 221], props: [['wall', 112]], areas: ['koleno'], hl: ['legN', 'legF'] }));
  ex('spanski', 'Španski počep z elastiko', 'Elastika za koleni, golenici navpično, trup pokonci. Zadrži.', hold(35, 3, {
    A: P(180, [25, -5, 90], HIPS), B: P(178, [78, 0, 90], HIPS), anchor: ['ankN', 165, 221], props: [['band', 'kneeN', 250, 180]], areas: ['koleno'], hl: ['legN', 'legF'] }));
  ex('stopnica_gor', 'Stopanje na stopnico', 'Vso težo prenesi na nogo na stopnici. Koleno ne uhaja navznoter.', reps(8, 2, [1.5, .5, 2, 0], {
    sides: 2, A: P(165, [65, -10, 90], ARM, [0, 0, 90]), B: P(180, S, ARM, [35, -35, 60]), anchor: ['ankN', 185, 195], props: [['step', 165, 70, 26]], areas: ['koleno'] }));
  ex('stopnica_dol', 'Spust s stopnice', 'Stoj na stopnici, s peto druge noge se počasi dotakni tal.', reps(7, 2, [3, .3, 1.5, 0], {
    sides: 2, A: P(178, S, HIPS, [15, 5, 90]), B: P(155, [62, -28, 90], HIPS, [22, 5, 130]), anchor: ['ankN', 150, 195], props: [['step', 110, 52, 26]], areas: ['koleno'] }));
  ex('izpad_nazaj', 'Izpadni korak nazaj', 'Dolg korak nazaj, zadnje koleno proti tlom, mirno nazaj.', reps(8, 2, [2, .3, 1.5, 0], {
    sides: 2, A: STAND, B: P(172, [75, -8, 90], ARM, [-12, -85, -20]), areas: ['koleno'], hl: ['legN', 'legF'] }));
  ex('bolgarski', 'Bolgarski počep', 'Zadnje stopalo na klopi. Spusti se naravnost dol.', reps(7, 2, [2.5, .5, 1.5, 0], {
    sides: 2, A: P(175, [25, -8, 90], ARM, [-30, -70, -90]), B: P(165, [80, -22, 90], ARM, [-15, -95, -110]), anchor: ['ankN', 180, 221], props: [['bench', 80, 190, 44]], areas: ['koleno'] }));
  ex('lastovka', 'Lastovka (mrtvi dvig na eni nogi)', 'Nagni se iz bokov, hrbet raven, zadnja noga v podaljšku trupa.', reps(7, 2, [2.5, .5, 1.5, 0], {
    sides: 2, A: STAND, B: P(105, [12, -6, 90], [0, 0], [-75, -75, 0]), areas: ['križ'], hl: ['legN', 'torso'] }));
  like('lastovka_utez', 'lastovka', 'Mrtvi dvig na eni nogi z utežjo', 'Utež ob nogi, boki ostanejo vzporedni s tlemi.', { props: [['db', 'handN']] });
  ex('mrtvi', 'Romunski mrtvi dvig', 'Boke potisni nazaj, uteži drsijo ob nogah, hrbet raven.', reps(10, 2, [2.5, .5, 1.5, 0], {
    A: P(180, S, [0, 0]), B: P(112, [16, -10, 90], [0, 0]), props: [['db', 'handN']], areas: ['križ'], hl: ['legN', 'torso'] }));
  ex('nordijski', 'Nordijski upogib', 'Stopala zagozdi pod kavč. Spuščaj se čim počasneje, ujemi se z rokami.', reps(4, 2, [4, 0, 2, 2], {
    A: P(180, [0, -90, -90], [20, 110]), B: P(130, [-50, -90, -90], [40, 100]), anchor: ['kneeN', 150, 223], props: [['bench', 78, 205, 30]], areas: ['koleno'], hl: ['legN', 'legF'] }));
  ex('zadnja_peta', 'Drsenje s petami', 'V mostu počasi iztegni noge in jih povleci nazaj. Boki ostanejo gor.', reps(8, 2, [3, 0, 2, 0], {
    A: P(292, [106, -5, 90], [80, 85], null, null, 270), B: P(282, [95, 70, 150], [80, 85], null, null, 270), anchor: ['sh', 106, 218], areas: ['koleno'], hl: ['legN', 'torso'] }));
  ex('skoljka', 'Školjka z elastiko', 'Leže na boku, pete skupaj, odpri zgornje koleno. Medenica miruje.', reps(14, 2, [1.5, 1, 1.5, 0], {
    sides: 2, A: P(268, [82, -82, -82], [95, 95], null, null, 262), B: P(268, [120, -75, -75], [95, 95], [82, -82, -82], null, 262), anchor: ['hip', 150, 214], props: [['band', 'kneeN', 'kneeF']] }));
  ex('odmik_leze', 'Dvig noge leže na boku', 'Zgornja noga raven, rahlo za trupom. Dvigni in počasi spusti.', reps(12, 2, [1.5, .5, 2, 0], {
    sides: 2, A: P(268, [92, 92, 92], [95, 95], null, null, 262), B: P(268, [130, 130, 130], [95, 95], [92, 92, 92], null, 262), anchor: ['hip', 140, 216] }));
  ex('bocni_hoja', 'Stranska hoja z elastiko', 'Rahel počep, elastika nad koleni. Majhni koraki, napetost ostane.', hold(35, 2, {
    view: 'front', A: P(180, [22, 0, 70], [30, -60], [-22, 0, -70], [-30, 60]), B: P(180, [38, 8, 70], [30, -60], [-22, 0, -70], [-30, 60]), anchor: ['ankF', 128, 216], beat: 1, props: [['band', 'kneeN', 'kneeF']], hl: ['legN', 'legF'] }));

  /* Kopenhagenska in trup */
  ex('primikalke', 'Stisk žoge med koleni', 'Leže na hrbtu stisni žogo ali blazino med koleni.', hold(20, 3, {
    A: P(270, [140, 15, 90], [88, 88], null, null, 270), B: P(270, [138, 12, 90], [88, 88], null, null, 270), anchor: ['ankN', 204, 221], props: [['ball', 'kneeN']] }));
  ex('kopenhagen', 'Kopenhagenska deska s kolenom', 'Zgornje koleno na klopi, dvigni boke v ravno črto.', hold(15, 2, {
    sides: 2, A: P(100, [-70, -90, -90], [0, 90], [-55, -75, -75], [0, 0]), B: P(105, [-85, -90, -90], [0, 90], [-65, -80, -80], [180, 180]), anchor: ['elbN', 220, 222], props: [['bench', 80, 196, 40]], hl: ['legN', 'torso'] }));

  /* gleženj in stopalo */
  ex('prsti', 'Dvigi na prste', 'Visoko na prste, zadrži sekundo, tri sekunde dol.', reps(12, 2, [1.5, 1, 2.5, 0], {
    A: P(180, S, [90, 90]), B: P(180, [0, 0, 40], [90, 90]), anchor: ['toeN', 170, 221], props: [['wall', 222]], areas: ['gleženj'], hl: ['legN', 'legF'] }));
  like('prsti_ena', 'prsti', 'Dvigi na prste na eni nogi', 'Cel obseg giba. Teža na palcu, gleženj se ne zvrne.', { reps: 9, sides: 2,
    A: P(180, S, [90, 90], [10, -80, 0]), B: P(180, [0, 0, 40], [90, 90], [10, -80, 0]) });
  ex('soleus', 'Dvigi na prste s pokrčenimi koleni', 'Rahlo počepni in ostani nizko, dvigaj samo pete.', reps(12, 2, [1.5, 1, 2, 0], {
    A: P(170, [42, -30, 90], HIPS), B: P(170, [42, -30, 40], HIPS), anchor: ['toeN', 170, 221], areas: ['gleženj'], hl: ['legN', 'legF'] }));
  ex('pete', 'Dvigi prstov stopal', 'Z zadnjico ob steni dvigni prste in sprednji del stopal.', reps(15, 2, [1, .5, 1.5, 0], {
    A: P(178, [8, 8, 90], ARM), B: P(178, [8, 8, 130], ARM), anchor: ['ankN', 140, 221], props: [['wall', 112]], areas: ['gleženj'], hl: ['legN', 'legF'] }));
  ex('kratko_stopalo', 'Kratko stopalo', 'Dvigni stopalni lok, ne da bi skrčil prste.', hold(20, 2, {
    sides: 2, A: P(180, S, ARM, [15, -40, 50]), B: P(180, S, ARM, [20, -60, 40]) }));
  ex('everzija', 'Gleženj navzven z elastiko', 'Sede potiskaj stopalo navzven. Koleno miruje.', reps(15, 2, [1.5, .5, 2, 0], {
    sides: 2, A: P(176, [88, 40, 90], [20, 60]), B: P(176, [88, 40, 135], [20, 60]), anchor: ['hip', 120, 170], props: [['bench', 90, 176, 60], ['band', 'toeN', 250, 224]], areas: ['gleženj'] }));
  ex('ravnotezje', 'Stoja na eni nogi', 'Mehko koleno, pogled v eno točko, stopalo aktivno.', hold(30, 2, {
    sides: 2, A: STAND, B: P(178, [10, -6, 90], [50, 70], [45, -45, 20]), areas: ['gleženj'] }));
  like('ravnotezje_oci', 'ravnotezje', 'Stoja na eni nogi z zaprtimi očmi', 'Zapri oči. Stoj blizu stene, da se lahko ujameš.', { sec: 25 });
  ex('zvezda', 'Seganje v zvezdo', 'Na eni nogi z drugo sezi naprej, vstran in nazaj, komaj se dotakni tal.', reps(6, 2, [2, .5, 2, 0], {
    sides: 2, A: P(178, [12, -8, 90], [60, 80], [45, 10, 80]), B: P(158, [48, -28, 90], [70, 90], [-40, -48, 20]), areas: ['gleženj', 'koleno'] }));
  ex('zoga_stena', 'Ravnotežje z metom žoge', 'Na eni nogi meči žogo v steno in jo lovi.', hold(30, 2, {
    sides: 2, A: P(175, [12, -8, 90], [45, 120], [40, -40, 30]), B: P(175, [12, -8, 90], [110, 120], [40, -40, 30]), beat: .8, props: [['wall', 262], ['ball', 'handN']], areas: ['gleženj'], hl: ['legN', 'armN'] }));
  ex('pristanek', 'Doskok na eno nogo', 'Majhen skok naprej, tih pristanek, obstani dve sekunde.', reps(5, 2, [.6, 2, 1.4, .5], {
    sides: 2, A: P(175, [30, -20, 90], [-30, 20], [30, -30, 60]), B: P(155, [55, -30, 90], [60, 90], [15, -75, 10]), areas: ['koleno', 'gleženj'] }));
  ex('poskoki', 'Poskoki iz gležnjev', 'Drobni, hitri odrivi, kolena skoraj iztegnjena, tiho.', hold(20, 2, {
    A: P(178, [10, -8, 90], [20, 80]), B: P(180, [0, 0, 45], [30, 90]), anchor: ['toeN', 170, 221], beat: .25, areas: ['koleno', 'gleženj'], hl: ['legN', 'legF'] }));

  /* rama in lopatica */
  const EL = P(180, S, [0, 90]);
  ex('zunanja', 'Zunanja rotacija z elastiko', 'Komolec ob boku, podlaket obrni navzven. Počasi nazaj.', reps(12, 2, [1.5, 1, 2, 0], {
    view: 'front', sides: 2, anchor: FFEET, A: P(180, [6, 4, 70], [8, -80], [-6, -4, -70], [-8, -4]), B: P(180, [6, 4, 70], [8, 95], [-6, -4, -70], [-8, -4]), props: [['band', 'handN', 60, 100]], areas: ['rama'], hl: ['armN'] }));
  ex('notranja', 'Notranja rotacija z elastiko', 'Komolec ob boku, podlaket povleci proti trebuhu.', reps(12, 2, [1.5, 1, 2, 0], {
    view: 'front', sides: 2, anchor: FFEET, A: P(180, [6, 4, 70], [8, 95], [-6, -4, -70], [-8, -4]), B: P(180, [6, 4, 70], [8, -80], [-6, -4, -70], [-8, -4]), props: [['band', 'handN', 292, 100]], areas: ['rama'], hl: ['armN'] }));
  ex('rot_90', 'Rotacija v položaju napada', 'Nadlaket v višini rame, podlaket obrni gor. Hitro gor, počasi dol.', reps(10, 2, [1, .5, 3, 0], {
    sides: 2, A: P(180, S, [90, 90]), B: P(180, S, [90, 180]), props: [['band', 'handN', 262, 118]], areas: ['rama'], hl: ['armN'] }));
  ex('razteg_elastike', 'Razteg elastike pred prsmi', 'Iztegnjene roke, razpri elastiko in stisni lopatici.', reps(12, 2, [1.5, 1, 2, 0], {
    view: 'front', anchor: FFEET, A: P(180, [6, 4, 70], [50, -60], [-6, -4, -70], [-50, 60]), B: P(180, [6, 4, 70], [90, 90], [-6, -4, -70], [-90, -90]), props: [['band', 'handF', 'handN']], areas: ['rama'], hl: ['armN', 'armF'] }));
  ex('obraz', 'Poteg k obrazu', 'Potegni elastiko proti čelu, komolci visoko, palci nazaj.', reps(12, 2, [1.5, 1, 2, 0], {
    A: P(180, S, [95, 95]), B: P(180, S, [-80, 130]), props: [['band', 'handN', 290, 80]], areas: ['rama'], hl: ['armN', 'armF'] }));
  ex('veslanje', 'Veslanje z utežjo', 'Trup nagnjen, hrbet raven, komolec ob telesu nazaj.', reps(10, 2, [1.5, 1, 2, 0], {
    sides: 2, A: P(115, [25, -15, 90], [0, 0], null, [60, 20]), B: P(115, [25, -15, 90], [-70, 10], null, [60, 20]), props: [['db', 'handN']], areas: ['križ'], hl: ['armN'] }));
  ex('yt', 'Y in T leže na trebuhu', 'Čelo nizko. Roke dvigni v črko Y s palci gor.', reps(8, 2, [1.5, 1.5, 1.5, .5], {
    A: P(92, [-90, -90, -90], [92, 92]), B: P(97, [-90, -90, -90], [115, 115]), anchor: ['hip', 140, 217], areas: ['rama'], hl: ['armN', 'armF'] }));
  ex('skleca_plus', 'Potisk lopatic v opori', 'Roke iztegnjene. Lopatici spusti skupaj, nato ju razmakni.', reps(10, 2, [1.5, .5, 1.5, .5], {
    A: P(101, [-68, -68, 0], [0, 0]), B: P(109, [-68, -68, 0], [0, 0]), anchor: ['handN', 226, 222], areas: ['rama'], hl: ['torso', 'armN'] }));
  ex('skleca_kolena', 'Skleca s kolen', 'Telo v ravni črti, komolci rahlo ob telesu.', reps(8, 2, [2, .5, 1.5, 0], {
    A: P(120, [-45, -90, -90], [0, 0]), B: P(100, [-72, -110, -110], [-70, 30]), anchor: ['handN', 220, 222], areas: ['rama'], hl: ['armN', 'torso'] }));
  ex('potisk_nad', 'Potisk nad glavo', 'Lahki uteži, rebra dol, potisni naravnost gor.', reps(10, 2, [1.5, .5, 2.5, 0], {
    A: P(180, S, [20, 170]), B: P(180, S, [172, 180]), props: [['db', 'handN']], areas: ['rama'], hl: ['armN', 'armF'] }));
  ex('dvig_scap', 'Dvig rok v ravnini lopatice', 'Palci gor, do višine ramen. Ramena ne gredo k ušesom.', reps(10, 2, [2, .5, 2.5, 0], {
    view: 'front', anchor: FFEET, A: FRONT, B: P(180, [6, 4, 70], [95, 95], [-6, -4, -70], [-95, -95]), props: [['db', 'handN'], ['db', 'handF']], areas: ['rama'], hl: ['armN', 'armF'] }));
  ex('spalec', 'Razteg zadnje rame leže', 'Leže na boku nežno potisni podlaket proti tlom. Brez bolečine.', hold(25, 1, {
    sides: 2, A: P(268, [80, -80, -80], [90, 180], null, [260, 260], 262), B: P(268, [80, -80, -80], [90, 110], null, [260, 260], 262), anchor: ['hip', 170, 214], areas: ['rama'], hl: ['armN'] }));

  /* trup */
  ex('dead_bug', 'Dead bug', 'Ledveni del pritisnjen ob tla. Izmenično iztegni nasprotno roko in nogo.', reps(10, 2, [2, .5, 1.5, 0], {
    A: P(270, [180, 90, 90], [180, 180], null, null, 270), B: P(270, [110, 100, 100], [180, 180], [180, 90, 90], [260, 260], 270), anchor: ['hip', 170, 216], areas: ['križ'], hl: ['torso', 'legN', 'armF'] }));
  ex('ptica', 'Bird dog', 'Iztegni nasprotno roko in nogo. Boki se ne zasukajo.', reps(10, 2, [1.5, 2, 1.5, 0], {
    A: P(105, [0, -90, -90], [0, 0]), B: P(105, [-95, -95, -95], [0, 0], [0, -90, -90], [105, 105]), anchor: ['kneeF', 130, 223], areas: ['križ'], hl: ['legN', 'armF', 'torso'] }));
  ex('deska', 'Deska', 'Komolci pod rameni, trebuh in zadnjica napeta.', hold(30, 2, {
    A: P(97, [-74, -74, -10], [0, 90]), B: P(99, [-72, -72, -10], [0, 90]), anchor: ['elbN', 215, 213], areas: ['križ', 'rama'], hl: ['torso'] }));
  ex('stranska', 'Stranska deska', 'Komolec pod ramo, boke dvigni v ravno črto.', hold(20, 2, {
    sides: 2, A: P(92, [-86, -86, -86], [0, 90], null, [-90, -90]), B: P(105, [-75, -75, -75], [0, 90], null, [180, 180]), anchor: ['elbN', 215, 213], areas: ['rama', 'križ'], hl: ['torso'] }));
  like('stranska_noga', 'stranska', 'Stranska deska z dvigom noge', 'V deski dvigni zgornjo nogo in jo zadrži.', { sec: 15, B: P(105, [-108, -108, -108], [0, 90], [-75, -75, -75], [180, 180]), hl: ['torso', 'legN'] });
  ex('medved', 'Medvedja opora', 'Kolena tik nad tlemi, hrbet raven. Dihaj.', hold(20, 2, {
    A: P(105, [0, -90, -30], [0, 0]), B: P(100, [25, -78, -10], [0, 0]), anchor: ['handN', 205, 222], areas: ['rama'], hl: ['torso', 'legN', 'armN'] }));
  ex('pallof', 'Potisk proti zasuku', 'Elastika od strani. Roke potisni naprej in ne dovoli, da te zasuče.', reps(10, 2, [1.5, 2, 1.5, 0], {
    sides: 2, A: P(180, [12, -6, 90], [20, 125]), B: P(180, [12, -6, 90], [90, 90]), props: [['band', 'handN', 60, 118]], hl: ['armN', 'torso'] }));

  /* umirjanje in gibljivost */
  ex('dihanje', 'Umirjeno dihanje', 'Leže. Štiri sekunde vdih v trebuh, šest sekund izdih.', hold(60, 1, {
    A: P(270, [140, 15, 90], [88, 88], null, null, 270), B: P(270, [140, 15, 90], [60, 140], null, null, 270), anchor: ['ankN', 204, 221], hl: ['torso'] }));
  ex('upogibalke', 'Razteg upogibalk kolka', 'Na enem kolenu, medenico podvihaj in se rahlo pomakni naprej.', hold(30, 1, {
    sides: 2, A: P(180, [90, 0, 90], [20, 40], [0, -90, -90]), B: P(183, [102, -18, 90], [20, 40], [-22, -90, -90]), anchor: ['ankN', 195, 221], hl: ['legF'] }));
  ex('zadnja_raz', 'Razteg zadnje lože', 'Peta na tleh, noga iztegnjena, nagni se iz bokov.', hold(30, 1, {
    sides: 2, A: P(170, [35, 35, 130], [20, 60], [10, -15, 90]), B: P(125, [45, 45, 140], [30, 50], [30, -35, 90]), anchor: ['ankF', 140, 221] }));
  ex('otrok', 'Položaj otroka', 'Zadnjica proti petam, roke daleč naprej, dihaj.', hold(40, 1, {
    A: P(105, [0, -90, -90], [0, 0]), B: P(93, [68, -90, -90], [85, 90]), anchor: ['kneeN', 170, 223], hl: ['torso', 'armN'] }));
  ex('prsni', 'Odpiranje prsnega koša', 'Leže na boku, zgornjo roko odpri v loku na drugo stran. Glej za njo.', reps(6, 1, [3, 1, 2.5, 0], {
    sides: 2, A: P(268, [80, -80, -80], [95, 95], null, null, 262), B: P(268, [80, -80, -80], [255, 255], null, [95, 95], 262), anchor: ['hip', 185, 214], hl: ['armN', 'torso'] }));
  ex('meca', 'Razteg meč ob steni', 'Zadnja noga iztegnjena, peta na tleh.', hold(30, 1, {
    sides: 2, A: P(165, [35, -10, 90], [80, 100], [-20, -20, 90]), B: P(158, [50, -22, 90], [85, 105], [-32, -32, 90]), anchor: ['ankF', 125, 221], props: [['wall', 232]], hl: ['legF'] }));

  /* pogledi: kjer stranski pogled ne pokaže giba dovolj jasno */
  const set = (id, o) => Object.assign(E[id], o);
  const top = (t, legs, armN, armF) => ({ t, h: null, lN: legs, lF: [-legs[0], -legs[1], -legs[2]], aN: armN, aF: armF });
  // Y in T ter stisk žoge sta najbolj jasna od zgoraj
  set('yt', { view: 'top', anchor: ['hip', 160, 150], A: top(180, [8, 4, 20], [20, 10], [-20, -10]), B: top(180, [8, 4, 20], [145, 148], [-145, -148]), hl: ['armN', 'armF'], arrow: ['handN', 'handF'] });
  set('primikalke', { view: 'top', anchor: ['hip', 160, 130], A: top(180, [24, -12, 30], [25, 15], [-25, -15]), B: top(180, [11, -10, 30], [25, 15], [-25, -15]), props: [['ball', 160, 172]], arrow: false });
  // školjka: stopali ostaneta skupaj, odpre se samo zgornje koleno
  set('skoljka', { B: { t: 268, h: 262, lN: [122, -47, -47], aN: [95, 95], lF: [82, -82, -82], aF: [95, 95] }, arrow: ['kneeN'], props: [] });
  // drobni gibi stopala: brez puščice
  for (const id of ['everzija', 'pete']) set(id, { arrow: false });
  // rotacije: puščica ob dlani
  for (const id of ['zunanja', 'notranja', 'rot_90']) set(id, { arrow: ['handN'] });
  set('pristanek', { arrow: ['hip'] });

  /* leže: roke odmaknjene od trupa, spodnja noga ločena od zgornje, pod figuro blazina */
  const pose = (id, k, o) => Object.assign({}, E[id][k], o);
  const both = (id, o) => set(id, { A: pose(id, 'A', o), B: pose(id, 'B', o) });
  for (const id of ['most', 'most_ena', 'zadnja_peta']) both(id, { aN: [68, 90], aF: [68, 90] });
  set('dihanje', { A: pose('dihanje', 'A', { aN: [68, 90], aF: [68, 90] }), B: pose('dihanje', 'B', { aF: [68, 90] }) });
  // na boku: glava počiva na spodnji roki, zgornja roka na boku
  const rest = { h: 255, aF: [265, 268], aN: [125, 55] };
  set('skoljka', { A: P(268, [112, 68, 68], rest.aN, [96, 84, 84], rest.aF, rest.h), B: P(268, [138, 46, 46], rest.aN, [96, 84, 84], rest.aF, rest.h), arrow: ['kneeN'], props: [['band', 'kneeN', 'kneeF']] });
  set('odmik_leze', { A: P(268, [92, 92, 92], rest.aN, [72, 108, 108], rest.aF, rest.h), B: P(268, [130, 130, 130], rest.aN, [72, 108, 108], rest.aF, rest.h), arrow: ['ankN'] });
  // ti dve se najbolje vidita od zgoraj: obe roki pred telesom, kolena pokrčena v isto smer
  const above = { view: 'top', mat: false, anchor: ['hip', 150, 150], props: [] };
  const side = (aN, aF) => ({ t: 180, h: null, lN: [62, -28, 40], lF: [50, -40, 40], aN, aF });
  set('prsni', Object.assign({ A: side([90, 90], [102, 102]), B: side([268, 268], [102, 102]), arrow: ['handN'] }, above));
  set('spalec', Object.assign({ A: side([90, 176], [60, 112]), B: side([90, 20], [60, 70]), arrow: ['handN'] }, above));
  for (const id of ['most', 'most_ena', 'zadnja_peta', 'skoljka', 'odmik_leze', 'dead_bug', 'dihanje', 'otrok', 'deska', 'stranska', 'stranska_noga', 'kopenhagen', 'skleca_kolena', 'skleca_plus', 'macka', 'ptica', 'medved']) set(id, { mat: true });

  /* vmesne poze: najprej gredo boki nazaj, stopalo se pri koraku dvigne od tal */
  const via = (id, M) => set(id, { M });
  via('pocep_stol', P(159, [36, -17, 90], [62, 52]));
  via('pocep_tempo', P(155, [45, -24, 90], [62, 52]));
  via('pocep_utez', P(163, [41, -23, 90], [40, 156]));
  via('mrtvi', P(140, [12, -12, 90], [0, 0]));
  via('lastovka', P(141, [15, -10, 90], [1, 3], [-34, -52, 25]));
  via('lastovka_utez', P(141, [15, -10, 90], [1, 3], [-34, -52, 25]));
  via('izpad_nazaj', P(173, [30, -14, 90], [4, 10], [-28, -62, 35]));
  via('stopnica_gor', P(163, [44, -13, 90], [4, 10], [14, -10, 55]));
  via('pristanek', P(170, [14, -6, 60], [55, 85], [20, -30, 50]));

  via('zvezda', P(168, [30, -18, 90], [65, 80], [4, -34, 45]));
  // druga roka gre v deski gor, ne skozi tla
  for (const id of ['stranska', 'stranska_noga']) set(id, { B: pose(id, 'B', { aF: [-180, -180] }) });

  /* razširjen nabor */
  // roka, ki seže do točke (stena ali tla): kota nadlakti in podlakti iz razdalje ramena do točke
  const reach = (p, anchor, tx, ty, bend) => {
    const at = (q, a, l) => [q[0] + Math.sin(a * Math.PI / 180) * l, q[1] + Math.cos(a * Math.PI / 180) * l];
    const ankle = at(at([0, 0], p.lN[0], 46), p.lN[1], 44), end = anchor[0] === 'toeN' ? at(ankle, p.lN[2], 15) : ankle;
    const sh = at([anchor[1] - end[0], anchor[2] - end[1]], p.t, 58);
    const dx = tx - sh[0], dy = ty - sh[1], d = Math.min(61.9, Math.hypot(dx, dy)), dir = Math.atan2(dx, dy) * 180 / Math.PI;
    const a = Math.acos((32 * 32 + d * d - 30 * 30) / (64 * d)) * 180 / Math.PI, up = dir + bend * a;
    const elbow = at(sh, up, 32);
    p.aN = p.aF = [up, Math.atan2(tx - elbow[0], ty - elbow[1]) * 180 / Math.PI];
    return p;
  };

  ex('izpad_vstran', 'Izpadni korak vstran', 'Dolg korak vstran, boke potisni nazaj, druga noga ostane iztegnjena.', reps(8, 2, [2, .5, 1.5, 0], {
    view: 'front', sides: 2, anchor: ['ankF', 122, 218], A: P(180, [12, 6, 70], [30, -60], [-12, -6, -70], [-30, 60]), B: P(180, [60, 0, 75], [30, -60], [-40, -40, -70], [-30, 60]), M: P(180, [40, -8, 75], [30, -60], [-24, -20, -70], [-30, 60]), areas: ['koleno'], hl: ['legN', 'legF'] }));
  like('pocep_ena', 'pocep_stol', 'Počep na eni nogi na stol', 'Druga noga je pred tabo. Počasi sedi in vstani po eni nogi.', { reps: 5, sides: 2, tempo: [3, .5, 1.5, 0],
    A: P(180, S, ARM, [25, 15, 100]), B: P(146, [80, -22, 90], HIPS, [72, 62, 130]), M: P(158, [38, -18, 90], [62, 52], [55, 42, 120]), hl: ['legN'] });
  ex('soleus_sede', 'Dvigi na prste sede z utežjo', 'Utež na kolenu, peto dvigni visoko in počasi spusti.', reps(12, 2, [1.5, 1, 2, 0], {
    sides: 2, A: P(178, [90, 0, 90], [30, 70]), B: P(178, [96, 8, 45], [30, 70]), anchor: ['toeN', 185, 221], props: [['bench', 92, 184, 54], ['db', 'kneeN']], areas: ['gleženj'], hl: ['legN'] }));
  like('poskoki_ena', 'poskoki', 'Poskoki na eni nogi', 'Majhni, tihi odrivi. Gleženj, koleno in kolk ostanejo v liniji.', { sec: 12, sides: 2,
    A: P(178, [10, -8, 90], [20, 80], [10, -80, 0]), B: P(180, [0, 0, 45], [30, 90], [10, -80, 0]), hl: ['legN'] });

  const wallA = ['ankN', 150, 221];
  ex('skleca_stena', 'Skleca ob steni', 'Telo v ravni črti, prsi proti steni, lopatici mirno nazaj.', reps(12, 2, [2, .5, 1.5, 0], {
    anchor: wallA, A: reach(P(168, [-12, -12, 90], ARM), wallA, 226, 112, -1), B: reach(P(155, [-25, -25, 90], ARM), wallA, 226, 112, -1), props: [['wall', 229]], areas: ['rama'], hl: ['armN', 'torso'] }));
  const toes = ['toeN', 80, 222];
  ex('skleca', 'Skleca', 'Trebuh in zadnjica napeta, komolci rahlo ob telesu.', reps(6, 2, [2, .5, 1.5, 0], {
    anchor: toes, A: reach(P(108, [-72, -72, 0], ARM), toes, 214, 222, -1), B: reach(P(96, [-84, -84, 0], ARM), toes, 214, 222, -1), areas: ['rama'], hl: ['armN', 'torso'] }));
  like('dotik_ramen', 'skleca_plus', 'Opora z dotikom ramen', 'V opori se z dlanjo dotakni nasprotne rame. Boki mirujejo.', { kind: 'reps', reps: 10, tempo: [1, .5, 1, .3],
    anchor: ['handF', 214, 222], A: P(108, [-70, -70, 0], [0, 0]), B: P(108, [-70, -70, 0], [35, 215], [-70, -70, 0], [0, 0]), arrow: ['handN'], areas: ['rama', 'križ'], hl: ['torso', 'armN'] });

  ex('superman', 'Dvig rok in nog na trebuhu', 'Hkrati rahlo dvigni roke in noge. Pogled v tla.', reps(8, 2, [1.5, 1.5, 1.5, .5], {
    A: P(91, [-90, -90, -90], [90, 90]), B: P(103, [-102, -102, -100], [108, 108]), anchor: ['hip', 140, 217], areas: ['križ'], hl: ['torso', 'armN', 'legN'], mat: true }));
  ex('w_leze', 'W na trebuhu', 'Iz Y povleci komolce proti bokom v črko W in stisni lopatici.', reps(8, 2, [1.5, 1.5, 1.5, .5], {
    view: 'top', anchor: ['hip', 160, 150], A: top(180, [8, 4, 20], [150, 160], [-150, -160]), B: top(180, [8, 4, 20], [65, 160], [-65, -160]), areas: ['rama'], hl: ['armN', 'armF'], arrow: ['handN', 'handF'] }));
  ex('veslanje_elastika', 'Veslanje z elastiko', 'Elastika pred tabo. Komolce potegni ob telesu nazaj.', reps(12, 2, [1.5, 1, 2, 0], {
    A: P(180, [8, -4, 90], [90, 90]), B: P(180, [8, -4, 90], [-40, 90]), props: [['band', 'handN', 268, 110]], areas: ['rama'], hl: ['armN', 'armF'] }));
  ex('poteg_dol', 'Poteg elastike navzdol', 'Iztegnjene roke povleci od zgoraj do bokov.', reps(12, 2, [1.5, .5, 2, 0], {
    A: P(174, [8, -4, 90], [125, 125]), B: P(174, [8, -4, 90], [8, 8]), props: [['band', 'handN', 258, 42]], areas: ['rama'], hl: ['armN', 'armF'] }));

  ex('hollow', 'Drža v čolničku', 'Ledveni del pritisnjen ob tla. Dvigni ramena in noge.', hold(15, 2, {
    A: P(270, [135, 100, 100], [200, 210], null, null, 265), B: P(256, [108, 108, 108], [240, 240], null, null, 245), anchor: ['hip', 165, 216], areas: ['križ'], hl: ['torso'], mat: true }));
  ex('curl_up', 'Kratek upogib trupa', 'Ena noga pokrčena. Dvigni samo glavo in ramena, ledveni del miruje.', reps(8, 2, [1.5, 2, 1.5, 0], {
    A: P(270, [140, 15, 90], [75, 80], [92, 92, 92], null, 270), B: P(252, [140, 15, 90], [78, 84], [92, 92, 92], null, 238), anchor: ['hip', 165, 216], areas: ['križ'], hl: ['torso'], mat: true }));
  ex('stranska_kolena', 'Stranska deska s kolen', 'Kolena pokrčena, komolec pod ramo, dvigni boke.', hold(20, 2, {
    sides: 2, A: P(126, [-80, -106, -106], [0, 90], null, [-90, -90]), B: P(115, [-65, -108, -108], [0, 90], null, [-180, -180]), anchor: ['elbN', 215, 213], areas: ['rama', 'križ'], hl: ['torso'], mat: true }));
  ex('nosenje', 'Korakanje z utežmi', 'Uteži ob telesu, ramena dol, visoka in mirna kolena.', hold(35, 2, {
    A: P(180, [65, 0, 90], [2, 2], S, [-2, -2]), B: P(180, S, [2, 2], [65, 0, 90], [-2, -2]), anchor: ['hip', 160, 131], beat: 1.1, props: [['db', 'handN'], ['db', 'handF']], hl: ['torso', 'legN', 'legF'] }));
  ex('kvadriceps_raz', 'Razteg sprednjega stegna', 'Primi gleženj, koleni skupaj, medenico podvihaj.', hold(30, 1, {
    sides: 2, A: P(180, [-5, -55, -40], [-20, -10], S, [70, 100]), B: P(180, [-12, -158, -130], [-32, -14], S, [70, 100]), anchor: ['ankF', 160, 221], props: [['wall', 218]], hl: ['legN'] }));

  window.EX = E;
})();
