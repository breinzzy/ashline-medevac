// NUSANTARA AIR RALLY — campaign data and decision economy.
// 6 legs, 24 gates, 3 island landings, 1 storm front. You race rival
// split times gate to gate; between legs you pick 1 of 3 refits and
// choose your line: the fast low line through the gates or the safe
// high line that burns less fuel. One tank for the whole rally.

export const FUEL_MINUTES = 37;
export const PILOT = 'Raka Pradana, #7';
export const PLANE = 'PK-RAL "Garuda Muda"';

export const SITES = {
  runway:   { name: 'Semberani Strip 09', x: 0,     z: 980,  kind: 'runway' },
  klinik:   { name: 'Klinik Raya Field',  x: -620,  z: 420,  kind: 'clinic' },
  pelabuhan:{ name: 'Pelabuhan Tua',      x: 760,   z: 560,  kind: 'harbour' },
  lereng:   { name: 'Laras Slope Gate',   x: -260,  z: -430, kind: 'slope' },
  desa:     { name: 'Watu Geni Village',  x: 540,   z: -560, kind: 'village' },
  mercusuar:{ name: 'North Lighthouse',   x: 120,   z: -1020,kind: 'lighthouse' },
  tambang:  { name: 'Sulphur Mine',       x: -820,  z: -240, kind: 'mine' },
};

// Checkpoint stamps: bonus points that decay while you are slow.
export const PATIENTS = [
  { id: 'cp1', name: 'Stamp 1 · Klinik',   note: 'leg 1 checkpoint', site: 'klinik',    vitals: 82, fall: 2.2 },
  { id: 'cp2', name: 'Stamp 2 · Klinik',   note: 'leg 1 checkpoint', site: 'klinik',    vitals: 64, fall: 3.4 },
  { id: 'cp3', name: 'Stamp 3 · Watu Geni',note: 'leg 4 checkpoint', site: 'desa',      vitals: 78, fall: 2.6 },
  { id: 'cp4', name: 'Stamp 4 · Mine',     note: 'leg 2 checkpoint', site: 'tambang',   vitals: 41, fall: 5.2 },
  { id: 'cp5', name: 'Stamp 5 · Harbour',  note: 'leg 2 checkpoint', site: 'pelabuhan', vitals: 88, fall: 1.4 },
  { id: 'cp6', name: 'Stamp 6 · Harbour',  note: 'leg 2 checkpoint', site: 'pelabuhan', vitals: 86, fall: 1.4 },
  { id: 'cp7', name: 'Stamp 7 · Slope',    note: 'leg 3 checkpoint', site: 'lereng',    vitals: 52, fall: 4.1 },
  { id: 'cp8', name: 'Stamp 8 · Lighthouse',note: 'leg 5 checkpoint',site: 'mercusuar', vitals: 70, fall: 3.0 },
  { id: 'cp9', name: 'Stamp 9 · Watu Geni',note: 'leg 4 checkpoint', site: 'desa',      vitals: 58, fall: 3.8 },
];

// Each leg: thread the gate chain, stamp the checkpoint low and slow,
// land back at Strip 09. ash = storm-front density 0..1.
export const SORTIES = [
  { n: 1, title: 'FIRST LEG — KLINIK RAYA SPRINT', site: 'klinik', rings: 3, ash: 0.08, wind: 2,
    brief: 'Opening sprint west. Beat Sinta\'s split, stamp the field, land clean.' },
  { n: 2, title: 'THE FORK — MINE OR HARBOUR', site: null, rings: 4, ash: 0.16, wind: 5, triage: true,
    brief: 'The rally forks: the sulphur mine line is short and rough, the harbour line is long and clean. Pick your line.' },
  { n: 3, title: 'VOLCANO SLOPE CLIMB', site: 'lereng', rings: 4, ash: 0.28, wind: 8,
    brief: 'Climb the Laras slope gates in rising wind. Extra fuel drums weigh 90 kg — or fly light.' },
  { n: 4, title: 'WATU GENI LOW PASS', site: 'desa', rings: 5, ash: 0.4, wind: 11,
    brief: 'Five gates down to Watu Geni village, rooftops under your wings.' },
  { n: 5, title: 'LIGHTHOUSE RUN — STORM FRONT', site: 'mercusuar', rings: 5, ash: 0.55, wind: 15,
    brief: 'The storm front closes over the north lighthouse. Thread it, stamp it, bring her home.' },
  { n: 6, title: 'FINAL — STRIP 09 SHOWDOWN', site: 'pelabuhan', rings: 3, ash: 0.35, wind: 9,
    brief: 'Last leg: harbour gates and a showdown landing in front of the crowd.' },
];

export const REFITS = [
  { id: 'lamp',  name: 'Gate Beacon Array', rarity: 'RARE',   set: 'EYES',
    desc: 'Gates glow bigger and earlier. +40% gate visibility.' },
  { id: 'tank',  name: 'Ferry Tank 120 L',  rarity: 'COMMON', set: 'LEGS',
    desc: '+6 minutes of fuel, but climb rate -12%.' },
  { id: 'winch', name: 'Fast Stamp Crew',   rarity: 'RARE',   set: 'HANDS',
    desc: 'Checkpoint stamp pass can be 25% faster and higher.' },
  { id: 'o2',    name: 'Turbocharger',      rarity: 'EPIC',   set: 'HANDS',
    desc: 'Bonus stamps stop decaying aboard. Weight +40 kg.' },
  { id: 'filter',name: 'Storm Filter Kit',  rarity: 'EPIC',   set: 'EYES',
    desc: 'Engine ignores storm damage; turbulence halved.' },
  { id: 'prop',  name: 'Climb Propeller',   rarity: 'COMMON', set: 'LEGS',
    desc: '+18% climb and acceleration, top speed -6%.' },
];
export const SET_BONUS = {
  EYES: 'EYES set: storm visibility penalty halved.',
  LEGS: 'LEGS set: fuel burn -15%.',
  HANDS: 'HANDS set: every stamp delivered +150.',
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
  { id: 'all9',   name: 'ALL NINE STAMPS',      desc: 'Collect every checkpoint stamp.', pts: 2000 },
  { id: 'bingo',  name: 'BINGO FUEL FINISH',    desc: 'Finish the rally under 2:00 fuel.', pts: 600 },
  { id: 'gentle', name: 'FEATHER TOUCH',        desc: 'A landing under 120 ft/min sink.', pts: 400 },
  { id: 'triage', name: 'RIGHT LINE AT THE FORK', desc: 'The line you left still pays out.', pts: 500 },
  { id: 'ash',    name: 'THROUGH THE STORM FRONT', desc: 'Finish leg 5 without airframe damage.', pts: 700 },
  { id: 'fast',   name: '37-MINUTE MIRACLE',    desc: 'Finish with 8+ minutes of fuel left.', pts: 800 },
];

export function gradeFor(score, delivered) {
  if (delivered === 9 && score >= 9000) return 'S';
  if (score >= 7000) return 'A';
  if (score >= 5000) return 'B';
  if (score >= 3000) return 'C';
  return 'D';
}
