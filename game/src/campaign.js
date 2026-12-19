// ASHLINE MEDEVAC — campaign data and decision economy.
// 5 sorties, 9 named patients, 1 volcano, 37 minutes of fuel in one tank.
// Every number here is a lever the player can see: vitals fall per minute,
// payload burns fuel, refits trade one weakness for another.

export const FUEL_MINUTES = 37;
export const PILOT = 'Capt. Sari Wulandari';
export const PLANE = 'PK-ASH "Kutilang"';

// Sites on Pulau Semberani (world units, island radius ~1500).
export const SITES = {
  runway:   { name: 'Semberani Strip 09', x: 0,     z: 980,  kind: 'runway' },
  klinik:   { name: 'Klinik Raya',        x: -620,  z: 420,  kind: 'clinic' },
  pelabuhan:{ name: 'Pelabuhan Tua',      x: 760,   z: 560,  kind: 'harbour' },
  lereng:   { name: 'Pos Lereng Laras',   x: -260,  z: -430, kind: 'slope' },
  desa:     { name: 'Desa Watu Geni',     x: 540,   z: -560, kind: 'village' },
  mercusuar:{ name: 'Mercusuar Utara',    x: 120,   z: -1020,kind: 'lighthouse' },
  tambang:  { name: 'Tambang Belerang',   x: -820,  z: -240, kind: 'mine' },
};

// vitals: 100 stable -> 0 lost. fall = vitals lost per game-minute waiting.
export const PATIENTS = [
  { id: 'bima',  name: 'Bima, 9',        note: 'asthma, ash in lungs',     site: 'klinik',    vitals: 82, fall: 2.2 },
  { id: 'sari2', name: 'Ibu Ratna, 61',  note: 'crushed leg, tourniquet',  site: 'klinik',    vitals: 64, fall: 3.4 },
  { id: 'dewi',  name: 'Dewi, 24',       note: 'in labour, twins',         site: 'desa',      vitals: 78, fall: 2.6 },
  { id: 'joko',  name: 'Joko, 38',       note: 'sulphur burns, critical',  site: 'tambang',   vitals: 41, fall: 5.2 },
  { id: 'ani',   name: 'Ani, 7',         note: 'fever, stable',            site: 'pelabuhan', vitals: 88, fall: 1.4 },
  { id: 'budi',  name: 'Budi, 7',        note: 'fever, stable (twin)',     site: 'pelabuhan', vitals: 86, fall: 1.4 },
  { id: 'pakdhe',name: 'Pakdhe Slamet, 72', note: 'heart, needs oxygen',   site: 'lereng',    vitals: 52, fall: 4.1 },
  { id: 'maya',  name: 'Maya, 31',       note: 'radio operator, smoke',    site: 'mercusuar', vitals: 70, fall: 3.0 },
  { id: 'rudi',  name: 'Rudi, 45',       note: 'fractured spine, splinted',site: 'desa',      vitals: 58, fall: 3.8 },
];

// Each sortie: fly the ring chain to the site, slow low pass to load,
// fly home to Strip 09 and land. ash = visibility density 0..1.
export const SORTIES = [
  { n: 1, title: 'FIRST LIGHT AT KLINIK RAYA', site: 'klinik', rings: 3, ash: 0.18, wind: 2,
    brief: 'Two waiting at Klinik Raya. Easy air, thin ash. Learn the Kutilang.' },
  { n: 2, title: 'THE TRIAGE BOARD', site: null, rings: 4, ash: 0.34, wind: 5, triage: true,
    brief: 'Joko is critical at the sulphur mine, far west. Ani and Budi are stable at the harbour, close east. One tank. Choose who waits.' },
  { n: 3, title: 'OXYGEN FOR THE SLOPE', site: 'lereng', rings: 4, ash: 0.5, wind: 8,
    brief: 'Pakdhe Slamet needs oxygen on the volcano slope. Extra bottles weigh 90 kg — or fly light and fast.' },
  { n: 4, title: 'TWO AT WATU GENI', site: 'desa', rings: 5, ash: 0.66, wind: 11,
    brief: 'Dewi in labour and Rudi splinted at Desa Watu Geni. Ash is eating the island. Maya still holds the lighthouse radio.' },
  { n: 5, title: 'LAST APPROACH THROUGH ASH', site: 'mercusuar', rings: 5, ash: 0.85, wind: 15,
    brief: 'Maya kept the light burning for everyone else. Now the ash front closes Strip 09 behind you. Bring her home on fumes.' },
];

// Refit pick-1-of-3 between sorties. Rarity + a set bonus for pairing.
export const REFITS = [
  { id: 'lamp',  name: 'Searchlight Array', rarity: 'RARE',   set: 'EYES',
    desc: 'Pickup pads glow through ash. +40% ring visibility.' },
  { id: 'tank',  name: 'Ferry Tank 120 L',  rarity: 'COMMON', set: 'LEGS',
    desc: '+6 minutes of fuel, but climb rate -12%.' },
  { id: 'winch', name: 'Fast Winch Crew',   rarity: 'RARE',   set: 'HANDS',
    desc: 'Loading pass can be 25% faster and higher.' },
  { id: 'o2',    name: 'Oxygen Rack',       rarity: 'EPIC',   set: 'HANDS',
    desc: 'Patients aboard stop losing vitals. Payload +40 kg.' },
  { id: 'filter',name: 'Ash Filter Kit',    rarity: 'EPIC',   set: 'EYES',
    desc: 'Engine ignores ash damage; turbulence halved.' },
  { id: 'prop',  name: 'Climb Propeller',   rarity: 'COMMON', set: 'LEGS',
    desc: '+18% climb and acceleration, top speed -6%.' },
];
export const SET_BONUS = {
  EYES: 'EYES set: ash visibility penalty halved.',
  LEGS: 'LEGS set: fuel burn -15%.',
  HANDS: 'HANDS set: every patient delivered +150, vitals frozen on the pad.',
};

export function refitChoices(sortieIndex, owned) {
  const pool = REFITS.filter(r => !owned.includes(r.id));
  const out = [];
  for (let i = 0; i < 3 && pool.length; i++) {
    out.push(pool.splice((sortieIndex * 2 + i * 3) % pool.length, 1)[0]);
  }
  return out;
}

// Score: delivered patients by vitals at landing, feats, fuel left.
export const FEATS = [
  { id: 'all9',   name: 'ALL NINE HOME',        desc: 'Deliver every patient alive.', pts: 2000 },
  { id: 'bingo',  name: 'BINGO FUEL LANDING',   desc: 'Land the final sortie under 2:00 fuel.', pts: 600 },
  { id: 'gentle', name: 'FEATHER TOUCH',        desc: 'A landing under 120 ft/min sink.', pts: 400 },
  { id: 'triage', name: 'HARD CHOICE, RIGHT CALL', desc: 'The patient you made wait still lives.', pts: 500 },
  { id: 'ash',    name: 'THROUGH THE ASH FRONT', desc: 'Finish sortie 5 without airframe damage.', pts: 700 },
  { id: 'fast',   name: '37-MINUTE MIRACLE',    desc: 'Finish with 8+ minutes of fuel left.', pts: 800 },
];

export function gradeFor(score, delivered) {
  if (delivered === 9 && score >= 9000) return 'S';
  if (score >= 7000) return 'A';
  if (score >= 5000) return 'B';
  if (score >= 3000) return 'C';
  return 'D';
}
