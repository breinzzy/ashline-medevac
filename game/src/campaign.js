// ASHLINE MEDEVAC — campaign data and decision economy.
// 5 sorties, 9 patients, 1 volcano, 37 minutes of fuel. You race rival
// vitalss ring to gate; between sorties you pick 1 of 3 refits and
// choose your line: the fast low line through the rings or the safe
// high line that burns less fuel. One tank for the whole rally.

export const FUEL_MINUTES = 37;
export const PILOT = 'Sari Mayaati, post pilot';
export const PLANE = 'PK-ASH "Kutilang"';

export const SITES = {
  runway:   { name: 'Semberani Strip 09', x: 0,     z: 980,  kind: 'runway' },
  klinik:   { name: 'Klinik Raya Field',  x: -620,  z: 420,  kind: 'clinic' },
  pelabuhan:{ name: 'Pelabuhan Tua',      x: 760,   z: 560,  kind: 'harbour' },
  lereng:   { name: 'Maya Slope Gate',   x: -260,  z: -430, kind: 'slope' },
  desa:     { name: 'Watu Geni Village',  x: 540,   z: -560, kind: 'village' },
  mercusuar:{ name: 'North Lighthouse',   x: 120,   z: -1020,kind: 'lighthouse' },
  tambang:  { name: 'Sulphur Mine',       x: -820,  z: -240, kind: 'mine' },
};

// Checkpoint patients: bonus points that decay while you are slow.
export const PATIENTS = [
  { id: 'cp1', name: 'Patient 1 · Klinik',   note: 'sortie 1 checkpoint', site: 'klinik',    vitals: 82, fall: 2.2 },
  { id: 'cp2', name: 'Patient 2 · Klinik',   note: 'sortie 1 checkpoint', site: 'klinik',    vitals: 64, fall: 3.4 },
  { id: 'cp3', name: 'Patient 3 · Watu Geni',note: 'sortie 4 checkpoint', site: 'desa',      vitals: 78, fall: 2.6 },
  { id: 'cp4', name: 'Patient 4 · Mine',     note: 'sortie 2 checkpoint', site: 'tambang',   vitals: 41, fall: 5.2 },
  { id: 'cp5', name: 'Patient 5 · Harbour',  note: 'sortie 2 checkpoint', site: 'pelabuhan', vitals: 88, fall: 1.4 },
  { id: 'cp6', name: 'Patient 6 · Harbour',  note: 'sortie 2 checkpoint', site: 'pelabuhan', vitals: 86, fall: 1.4 },
  { id: 'cp7', name: 'Patient 7 · Slope',    note: 'sortie 3 checkpoint', site: 'lereng',    vitals: 52, fall: 4.1 },
  { id: 'cp8', name: 'Patient 8 · Lighthouse',note: 'sortie 5 checkpoint',site: 'mercusuar', vitals: 70, fall: 3.0 },
  { id: 'cp9', name: 'Patient 9 · Watu Geni',note: 'sortie 4 checkpoint', site: 'desa',      vitals: 58, fall: 3.8 },
];

// Each leg: thread the ring chain, patient the checkpoint low and slow,
// land back at Strip 09. ash = storm-front density 0..1.
export const SORTIES = [
  { n: 1, title: 'FIRST SORTIE — FIRST LIGHT AT KLINIK RAYA', site: 'klinik', rings: 3, ash: 0.08, wind: 2,
    brief: 'Opening sprint west. Beat Maya\'s vitals, patient the field, land clean.' },
  { n: 2, title: 'THE TRIAGE BOARD — MINE SORTIE OR HARBOUR ROUTE', site: null, rings: 4, ash: 0.16, wind: 5, triage: true,
    brief: 'The rally splits: the sulphur mine line is short and rough, the harbour line is long and clean. Pick your line.' },
  { n: 3, title: 'VOLCANO SLOPE PICKUP', site: 'lereng', rings: 4, ash: 0.28, wind: 8,
    brief: 'Climb the Maya slope rings in rising wind. Extra fuel drums weigh 90 kg — or fly light.' },
  { n: 4, title: 'WATU GENI IN LABOUR', site: 'desa', rings: 5, ash: 0.4, wind: 11,
    brief: 'Five rings down to Watu Geni village, rooftops under your wings.' },
  { n: 5, title: 'LIGHTHOUSE DASH — FRONT WALL', site: 'mercusuar', rings: 5, ash: 0.55, wind: 15,
    brief: 'The storm front closes over the north lighthouse. Thread it, patient it, bring her home.' },
  { n: 6, title: 'FINAL — BRING THEM HOME', site: 'pelabuhan', rings: 3, ash: 0.35, wind: 9,
    brief: 'Last leg: harbour rings and a showdown landing in front of the crowd.' },
];

export const REFITS = [
  { id: 'lamp',  name: 'Gate Beacon Array', rarity: 'RARE',   set: 'EYES',
    desc: 'Gates glow bigger and earlier. +40% ring visibility.' },
  { id: 'tank',  name: 'Ferry Tank 120 L',  rarity: 'COMMON', set: 'SORTIES',
    desc: '+6 minutes of fuel, but climb rate -12%.' },
  { id: 'winch', name: 'Fast Patient Crew',   rarity: 'RARE',   set: 'HANDS',
    desc: 'Checkpoint patient pass can be 25% faster and higher.' },
  { id: 'o2',    name: 'Turbocharger',      rarity: 'EPIC',   set: 'HANDS',
    desc: 'Bonus patients stop decaying aboard. Weight +40 kg.' },
  { id: 'filter',name: 'Storm Filter Kit',  rarity: 'EPIC',   set: 'EYES',
    desc: 'Engine ignores storm damage; turbulence halved.' },
  { id: 'prop',  name: 'Climb Propeller',   rarity: 'COMMON', set: 'SORTIES',
    desc: '+18% climb and acceleration, top speed -6%.' },
];
export const SET_BONUS = {
  EYES: 'EYES set: storm visibility penalty halved.',
  SORTIES: 'SORTIES set: fuel burn -15%.',
  HANDS: 'HANDS set: every patient delivered +150.',
};

export function refitChoices(sortieIndex, owned) {
  const pool = REFITS.filter(r => !owned.includes(r.id));
  const out = [];
  for (let i = 0; i < 3 && pool.length; i++) {
    out.push(pool.splice((sortieIndex * 2 + i * 3) % pool.length, 1)[0]);
  }
  return out;
}

export const FEATS = [
  { id: 'all9',   name: 'ALL NINE PATIENTS',      desc: 'Collect every checkpoint patient.', pts: 2000 },
  { id: 'bingo',  name: 'BINGO FUEL FINISH',    desc: 'Finish the rally under 2:00 fuel.', pts: 600 },
  { id: 'gentle', name: 'FEATHER TOUCH',        desc: 'A landing under 120 ft/min sink.', pts: 400 },
  { id: 'triage', name: 'RIGHT LINE AT THE TRIAGE BOARD', desc: 'The line you left still pays out.', pts: 500 },
  { id: 'ash',    name: 'THROUGH THE FRONT FRONT', desc: 'Finish sortie 5 without airframe damage.', pts: 700 },
  { id: 'fast',   name: '37-MINUTE MIRACLE',    desc: 'Finish with 8+ minutes of fuel left.', pts: 800 },
];

export function gradeFor(score, delivered) {
  if (delivered === 9 && score >= 9000) return 'S';
  if (score >= 7000) return 'A';
  if (score >= 5000) return 'B';
  if (score >= 3000) return 'C';
  return 'D';
}
