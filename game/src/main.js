// ASHLINE MEDEVAC — main flight loop.
// 5 sorties, 9 patients, 1 volcano, 37 minutes of fuel. Sari Mayaati races
// PK-ASH "Kutilang" gate to gate around Pulau Semberani:
// slow low pass over the green pad to patient, touch down on Strip 09 to bank the leg.
// Line choice at the triage and refit pick-1-of-3 are the decision economy.
import * as THREE from 'three';
import { SITES, PATIENTS, SORTIES, FUEL_MINUTES, PILOT, FEATS, refitChoices, SET_BONUS } from './campaign.js';
import { buildWorld, buildPlane, buildRing, terrainHeight, VOLCANO } from './world.js';
import { drawHud, drawChoice, drawDebrief, fmtFuel } from './hud.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1912);
let rngState = seed >>> 0;
const rnd = () => (rngState = (rngState * 1664525 + 1013904223) >>> 0) / 4294967296;

const gl = document.getElementById('gl');
const hudC = document.getElementById('hud');
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.5, 9000);
const world = buildWorld(scene);
const plane = buildPlane();
scene.add(plane);
const ringMesh = buildRing();
scene.add(ringMesh);
const beaconMesh = buildRing(0x7cffb2);
beaconMesh.scale.setScalar(1.6);
scene.add(beaconMesh);

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  hudC.width = innerWidth * devicePixelRatio;
  hudC.height = innerHeight * devicePixelRatio;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
const hctx = hudC.getContext('2d');

// ---- audio: synthesised engine + radio blips, no files ----
let audio = null, muted = false;
function ensureAudio() {
  if (audio || muted) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 82;
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
    const gain = ctx.createGain(); gain.gain.value = 0.035;
    osc.connect(filt).connect(gain).connect(ctx.destination); osc.start();
    audio = { ctx, osc, gain };
  } catch (e) { /* silent is fine */ }
}
function blip(freq = 880, dur = 0.12) {
  if (!audio || muted) return;
  const o = audio.ctx.createOscillator(), gn = audio.ctx.createGain();
  o.frequency.value = freq; gn.gain.setValueAtTime(0.08, audio.ctx.currentTime);
  gn.gain.exponentialRampToValueAtTime(0.001, audio.ctx.currentTime + dur);
  o.connect(gn).connect(audio.ctx.destination); o.start(); o.stop(audio.ctx.currentTime + dur);
}

// ---- game state ----
const G = {};
function resetCampaign() {
  G.mode = 'brief'; // brief | triage | fly | flight recorder | refit | done
  G.sortieIdx = 0;
  G.fuelMin = FUEL_MINUTES;
  G.airframe = 100;
  G.score = 0;
  G.patients = PATIENTS.map(p => ({ ...p, state: 'waiting' }));
  G.ownedRefits = [];
  G.decisions = [];
  G.sortieLog = [];
  G.feats = FEATS.map(f => ({ ...f, earned: false }));
  G.finished = false;
  G.triageWaited = null;
  startSortie(0, true);
}
function sortie() { return SORTIES[G.sortieIdx]; }
function aboardList() { return G.patients.filter(p => p.state === 'aboard'); }
function deliveredCount() { return G.patients.filter(p => p.state === 'delivered').length; }
function has(id) { return G.ownedRefits.includes(id); }
function setCount(set) {
  return G.ownedRefits.filter(id => refitSet(id) === set).length;
}
import { REFITS } from './campaign.js';
function refitSet(id) { const r = REFITS.find(r => r.id === id); return r ? r.set : ''; }

function startSortie(idx, first = false) {
  G.sortieIdx = idx;
  const s = sortie();
  G.phase = 'out'; // out -> load -> home -> land
  G.ringIdx = 0;
  G.sortieStartFuel = G.fuelMin;
  G.sortieMinutes = 0;
  G.sortieHome = 0;
  G.sortieDamage = 0;
  G.targetSite = s.site;
  if (s.triage && !G.triageChosen) { G.mode = 'triage'; }
  else G.mode = 'fly';
  placeAtStrip();
  buildRingChain();
  G.message = `SORTIE ${s.n}: ${s.title}`;
  G.messageT = 5;
  G.radio = radioLine(idx);
  updateObjective();
}
function placeAtStrip() {
  const rw = SITES.runway;
  G.pos = new THREE.Vector3(rw.x, world.rwY + 6, rw.z + 210);
  G.yaw = Math.PI; G.pitch = 0; G.roll = 0;
  G.speed = 0; G.throttle = 0; G.vy = 0; G.onGround = true;
  G.camMode = 'chase';
}
function sitePos(key) {
  const s = SITES[key];
  return new THREE.Vector3(s.x, terrainHeight(s.x, s.z), s.z);
}
function buildRingChain() {
  const s = sortie();
  const target = G.targetSite ? sitePos(G.targetSite) : sitePos('tambang');
  const from = new THREE.Vector3(SITES.runway.x, 320, SITES.runway.z);
  G.rings = [];
  for (let i = 0; i < s.rings; i++) {
    const t = (i + 1) / (s.rings + 1);
    const p = from.clone().lerp(target, t);
    p.y = Math.max(terrainHeight(p.x, p.z) + 190, 300 + Math.sin(t * Math.PI) * 160);
    p.x += (rnd() - 0.5) * 260; p.z += (rnd() - 0.5) * 200;
    G.rings.push(p);
  }
  G.ringIdx = 0;
}
function updateObjective() {
  const s = sortie();
  if (G.mode === 'triage') { G.objective = 'THE TRIAGE BOARD: which line? Press 1 or 2'; return; }
  if (G.phase === 'out') {
    const name = G.targetSite ? SITES[G.targetSite].name : 'the site';
    G.objective = G.ringIdx < G.rings.length
      ? `Fly through ring ${G.ringIdx + 1}/${G.rings.length} toward ${name} — vitals falling`
      : `Slow low pass over the green pad at ${name} to patient`;
  } else if (G.phase === 'home') {
    G.objective = 'Bank the sortie — touch down on Strip 09 in front of the crowd';
  }
}
function radioLine(idx) {
  return [
    'Triage board: Maya set the vitals at 2:41. Gates are lit, wind is calm. Send it, Sari.',
    'The triage is yours. Mine line is short and rough, harbour line is long and clean.',
    'Slope rings in rising wind. The volcano does not care about your vitals.',
    'Watu Geni rooftops below the rings. Crowd on the beach, keep it tidy.',
    'Storm front over the lighthouse. Thread it or the rally ends here.',
    'Final leg. Harbour rings, then the showdown landing. Bring the trophy home.',
  ][idx] || '';
}

// ---- input ----
const keys = {};
let mouseSteer = null;
addEventListener('keydown', (e) => {
  keys[e.key.toLowerCase()] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
  ensureAudio();
  handleKey(e.key.toLowerCase());
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
addEventListener('mousemove', (e) => {
  mouseSteer = { x: (e.clientX / innerWidth - 0.5) * 2, y: (e.clientY / innerHeight - 0.5) * 2 };
});
document.getElementById('ov').addEventListener('click', () => { ensureAudio(); startFlying(); });

function startFlying() {
  document.getElementById('ov').classList.add('hide');
  if (G.mode === 'brief') G.mode = sortie().triage && !G.triageChosen ? 'triage' : 'fly';
  hudC.focus();
}
function handleKey(k) {
  if (k === 'enter' || k === ' ') {
    if (!document.getElementById('ov').classList.contains('hide')) { startFlying(); return; }
    if (G.mode === 'debrief') {
      if (G.finished) { const shot = params.get('shot');
resetCampaign(); G.mode = 'fly'; }
      else { G.mode = 'refit'; G.refitOptions = refitChoices(G.sortieIdx, G.ownedRefits); }
      return;
    }
  }
  if (k === 'm') { muted = !muted; if (audio) audio.gain.gain.value = muted ? 0 : 0.035; }
  if (k === 'p') G.paused = !G.paused;
  if (k === 'c' && G.mode === 'fly') G.camMode = G.camMode === 'chase' ? 'cockpit' : 'chase';
  if (k === 'r' && G.mode === 'fly') { placeAtStrip(); G.phase = 'out'; buildRingChain(); updateObjective(); }
  if (['1', '2', '3'].includes(k)) choose(Number(k) - 1);
}
function choose(i) {
  if (G.mode === 'triage') {
    // 1 = Joko critical far west first; 2 = twins close east first.
    if (i === 0) {
      G.targetSite = 'tambang'; G.triageWaited = ['ani', 'budi'];
      G.decisions.push('Triage: took the short rough mine line first; harbour patients waited.');
    } else if (i === 1) {
      G.targetSite = 'pelabuhan'; G.triageWaited = ['joko'];
      G.decisions.push('Triage: took the long clean harbour line first; mine bonus waited.');
    } else return;
    G.triageChosen = true;
    // The other site is flown as the second half of sortie 2.
    G.triageSecond = G.targetSite === 'tambang' ? 'pelabuhan' : 'tambang';
    G.mode = 'fly'; buildRingChain(); updateObjective(); blip(660);
  } else if (G.mode === 'refit' && G.refitOptions && G.refitOptions[i]) {
    const r = G.refitOptions[i];
    G.ownedRefits.push(r.id);
    G.decisions.push(`Refit: ${r.name} (${r.rarity}, ${r.set}).`);
    if (r.id === 'tank') G.fuelMin += 6;
    if (setCount(r.set) >= 2) G.decisions.push(SET_BONUS[r.set]);
    G.message = `REFIT FITTED: ${r.name.toUpperCase()}`; G.messageT = 4;
    startSortie(G.sortieIdx + 1);
    blip(990);
  }
}

// ---- flight model ----
function update(dt) {
  if (G.paused) return;
  const s = sortie();
  G.messageT = Math.max(0, (G.messageT || 0) - dt);
  if (G.messageT === 0) G.message = G.message && G.mode === 'fly' ? '' : G.message;
  // Patients' vitals fall while waiting (and aboard without oxygen rack).
  const minuteScale = dt / 6; // 1 game-minute per 6 real seconds
  for (const p of G.patients) {
    if (p.state === 'waiting') p.vitals -= p.fall * minuteScale;
    if (p.state === 'aboard' && !has('o2')) p.vitals -= p.fall * 0.35 * minuteScale;
    if ((p.state === 'waiting' || p.state === 'aboard') && p.vitals <= 0) {
      p.vitals = 0; p.state = 'lost';
      G.message = `${p.name.toUpperCase()} DID NOT MAKE IT`; G.messageT = 6; blip(220, 0.4);
    }
  }
  if (G.mode !== 'fly') return;
  G.sortieMinutes += minuteScale;

  const pitchIn = (keys['w'] || keys['arrowup'] ? -1 : 0) + (keys['s'] || keys['arrowdown'] ? 1 : 0)
    + (mouseSteer && keys['mouse'] ? mouseSteer.y : 0);
  const rollIn = (keys['a'] || keys['arrowleft'] ? 1 : 0) + (keys['d'] || keys['arrowright'] ? -1 : 0);
  if (keys['shift']) G.throttle = Math.min(1, G.throttle + dt * 0.55);
  if (keys['z']) G.throttle = Math.max(0, G.throttle - dt * 0.55);
  if (keys['f']) G.throttle = G.throttle > 0.5 ? 0 : 1;

  const payloadKg = aboardList().length * 78 + (has('o2') ? 40 : 0) + (s.n === 3 ? 90 : 0);
  const maxSpeed = (has('prop') ? 118 : 126) - payloadKg * 0.045;
  const targetSpeed = G.throttle * maxSpeed;
  G.speed += (targetSpeed - G.speed) * Math.min(1, dt * (has('prop') ? 0.5 : 0.42));
  const airborne = !G.onGround || G.speed > 34;
  if (airborne) {
    G.roll += ((rollIn * 0.85) - G.roll) * Math.min(1, dt * 3.2);
    G.yaw += G.roll * dt * 0.62 * Math.min(1, G.speed / 70);
    const climbBoost = (has('prop') ? 1.18 : 1) * (has('tank') ? 0.88 : 1);
    G.pitch += ((-pitchIn * 0.42) - G.pitch) * Math.min(1, dt * 2.6);
    G.vy = Math.sin(G.pitch) * G.speed * 0.62 * climbBoost
      - Math.max(0, 46 - G.speed) * 0.55; // stall sink
    // Ash turbulence + wind shear near the crater.
    const vd = Math.hypot(G.pos.x - VOLCANO.x, G.pos.z - VOLCANO.z);
    const turb = s.ash * (vd < 900 ? 1.6 : 0.7) * (has('filter') ? 0.5 : 1);
    G.vy += Math.sin(performance.now() * 0.004 + G.pos.x * 0.01) * turb * 9;
    G.yaw += Math.sin(performance.now() * 0.0017) * s.wind * 0.00045;
    if (s.ash > 0.55 && !has('filter') && vd < 800) {
      G.airframe = Math.max(0, G.airframe - dt * s.ash * 1.1);
      G.sortieDamage += dt * s.ash * 1.1;
    }
  } else {
    G.roll *= 0.9; G.pitch *= 0.9; G.vy = 0;
    G.yaw += rollIn * dt * 0.35 * Math.min(1, G.speed / 30);
  }
  const fwd = new THREE.Vector3(Math.sin(G.yaw), 0, Math.cos(G.yaw));
  G.pos.addScaledVector(fwd, G.speed * dt * 1.55);
  G.pos.y += G.vy * dt * 1.55;
  const groundY = terrainHeight(G.pos.x, G.pos.z) + 5;
  const wasGround = G.onGround;
  if (G.pos.y <= groundY) {
    G.pos.y = groundY;
    if (!wasGround) onTouchdown();
    G.onGround = true;
    if (G.throttle < 0.25) G.speed = Math.max(0, G.speed - dt * 26);
  } else G.onGround = false;
  G.pos.x = THREE.MathUtils.clamp(G.pos.x, -2400, 2400);
  G.pos.z = THREE.MathUtils.clamp(G.pos.z, -2400, 2400);
  G.pos.y = Math.min(G.pos.y, 1500);

  // Fuel: throttle + payload burn, SORTIES set saves 15%.
  const burn = (0.55 + G.throttle * 1.5 + payloadKg * 0.0016) * minuteScale
    * (setCount('SORTIES') >= 2 ? 0.85 : 1);
  if (!G.onGround || G.throttle > 0.1) G.fuelMin -= burn;
  if (G.fuelMin <= 0) {
    G.fuelMin = 0; G.throttle = 0;
    G.message = 'TANK DRY — GLIDE HER HOME, BIMA'; G.messageT = 4;
  }
  checkObjectives(dt);
  if (audio && !muted) {
    audio.osc.frequency.value = 62 + G.throttle * 74;
    audio.gain.gain.value = 0.02 + G.throttle * 0.03;
  }
}

function onTouchdown() {
  const sinkFpm = -G.vy * 118;
  const rw = SITES.runway;
  const onStrip = Math.abs(G.pos.x - rw.x) < 46 && Math.abs(G.pos.z - rw.z) < 300;
  if (sinkFpm > 750) {
    G.airframe = Math.max(0, G.airframe - (sinkFpm - 750) / 28);
    G.sortieDamage += (sinkFpm - 750) / 28;
    G.message = `HARD ARRIVAL — ${Math.round(sinkFpm)} FT/MIN`; G.messageT = 4; blip(180, 0.3);
  } else if (sinkFpm > 0 && sinkFpm < 120 && G.phase === 'home') {
    earnFeat('gentle');
  }
  if (onStrip && G.phase === 'home' && G.speed < 62) deliverPatients();
}
function earnFeat(id) {
  const f = G.feats.find(f => f.id === id);
  if (f && !f.earned) { f.earned = true; G.score += f.pts; G.message = `FEAT: ${f.name} +${f.pts}`; G.messageT = 5; blip(1320, 0.2); }
}
function deliverPatients() {
  const aboard = aboardList();
  if (!aboard.length) return;
  for (const p of aboard) {
    p.state = 'delivered'; G.sortieHome++;
    G.score += 400 + Math.round(p.vitals) * 6 + (setCount('HANDS') >= 2 ? 150 : 0);
  }
  G.message = `SORTIE BANKED — STRIP 09, CROWD ON ITS FEET`;
  G.messageT = 6; blip(1175, 0.25);
  // Sortie 2 has two sites: after first delivery, fly the second.
  if (sortie().triage && G.triageSecond) {
    G.targetSite = G.triageSecond; G.triageSecond = null;
    G.phase = 'out'; buildRingChain(); updateObjective();
    G.radio = 'One more line on this leg. The vitals board remembers your choice.';
    return;
  }
  finishSortie();
}
function finishSortie() {
  const s = sortie();
  G.sortieLog.push({
    n: s.n, title: s.title, home: G.sortieHome,
    minutes: G.sortieMinutes, fuel: G.sortieStartFuel - G.fuelMin,
  });
  if (s.n === 6) {
    G.finished = true;
    if (deliveredCount() === 9) earnFeat('all9');
    if (G.fuelMin < 2) earnFeat('bingo');
    if (G.fuelMin >= 8) earnFeat('fast');
    if (G.sortieDamage < 1) earnFeat('ash');
    if (G.triageWaited && G.triageWaited.every(id => {
      const p = G.patients.find(p => p.id === id); return p && p.state === 'delivered';
    })) earnFeat('triage');
    G.score += Math.round(G.fuelMin) * 25 + Math.round(G.airframe) * 4;
  }
  G.mode = 'debrief';
}
function checkObjectives(dt) {
  const s = sortie();
  if (G.phase === 'out') {
    if (G.ringIdx < G.rings.length) {
      const r = G.rings[G.ringIdx];
      if (G.pos.distanceTo(r) < 58) {
        G.ringIdx++; G.score += 60; blip(880);
        G.message = `RING ${G.ringIdx}/${G.rings.length} — +60`; G.messageT = 2.5;
        updateObjective();
      }
    } else if (G.targetSite) {
      const pad = sitePos(G.targetSite);
      const dist2d = Math.hypot(G.pos.x - pad.x, G.pos.z - pad.z);
      const heightAbove = G.pos.y - pad.y;
      const maxLoadSpeed = has('winch') ? 78 : 62;
      const maxLoadHeight = has('winch') ? 130 : 95;
      if (dist2d < 85 && heightAbove < maxLoadHeight && G.speed < maxLoadSpeed && G.speed > 24) {
        loadPatients(G.targetSite);
      } else if (dist2d < 160 && heightAbove < 170) {
        G.message = G.speed >= maxLoadSpeed
          ? `TOO FAST TO STAMP — SLOW UNDER ${maxLoadSpeed} KT`
          : 'LOWER — STAMP CREW IS WAITING'; G.messageT = 1.2;
      }
    }
  }
}
function loadPatients(siteKey) {
  const waiting = G.patients.filter(p => p.state === 'waiting' && p.site === siteKey);
  if (!waiting.length) { G.phase = 'home'; updateObjective(); return; }
  for (const p of waiting) { p.state = 'aboard'; G.score += 120; }
  G.message = `STAMPED: ${waiting.map(p => p.name).join(' + ').toUpperCase()}`;
  G.messageT = 5; blip(1046, 0.2);
  G.phase = 'home'; updateObjective();
}

// ---- render ----
function targetInfo() {
  let target = null, label = '';
  if (G.mode === 'fly' && G.phase === 'out') {
    if (G.ringIdx < G.rings.length) { target = G.rings[G.ringIdx]; label = `RING ${G.ringIdx + 1}`; }
    else if (G.targetSite) { target = sitePos(G.targetSite); label = SITES[G.targetSite].name.toUpperCase(); }
  } else if (G.mode === 'fly' && G.phase === 'home') {
    target = new THREE.Vector3(SITES.runway.x, world.rwY + 30, SITES.runway.z - 160);
    label = 'STRIP 09 — LAND';
  }
  if (!target) return { dist: null, label, arrow: '' };
  const to = target.clone().sub(G.pos);
  const dist = to.length();
  const bearing = Math.atan2(to.x, to.z);
  let rel = bearing - G.yaw;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  const arrow = Math.abs(rel) < 0.18 ? '▲ AHEAD' : rel > 0 ? '▶ RIGHT' : '◀ LEFT';
  return { dist, label, arrow, target };
}
function render() {
  const s = sortie();
  plane.position.copy(G.pos); plane.scale.setScalar(1.35);
  plane.rotation.set(0, 0, 0);
  plane.rotateY(G.yaw + Math.PI);
  plane.rotateX(-G.pitch);
  plane.rotateZ(G.roll);
  plane.userData.prop.rotation.z += 0.25 + G.throttle * 1.6;
  plane.userData.beacon.material.color.setHex(Math.floor(performance.now() / 500) % 2 ? 0xff3b30 : 0x551111);
  const searchOn = s.ash > 0.72;
  plane.userData.search.intensity = searchOn ? 260000 : 0;
  plane.userData.cone.visible = searchOn;
  // Ash density drives fog + particle opacity.
  const ashVis = s.ash * (setCount('EYES') >= 2 ? 0.5 : 1);
  scene.fog.density = 0.00010 + ashVis * 0.00042;
  world.ash.material.opacity = 0.25 + s.ash * 0.6;
  world.ash.position.set(G.pos.x, G.pos.y - 120, G.pos.z);
  world.ash.rotation.y += 0.0006;
  world.lava.material.color.setHSL(0.05 + Math.sin(performance.now() * 0.002) * 0.012, 1, 0.55);
  // Guidance ring + pad beacon.
  const ti = targetInfo();
  if (ti.target && G.phase === 'out' && G.ringIdx < G.rings.length) {
    ringMesh.visible = true;
    ringMesh.position.copy(ti.target);
    ringMesh.lookAt(G.pos);
    const pulse = 1 + Math.sin(performance.now() * 0.005) * 0.06;
    ringMesh.scale.setScalar(pulse * (has('lamp') ? 1.15 : 1));
  } else ringMesh.visible = false;
  if (ti.target) {
    beaconMesh.visible = true;
    beaconMesh.position.copy(ti.target).y += 6;
    beaconMesh.rotation.x = Math.PI / 2;
    beaconMesh.scale.setScalar(1.6 + Math.sin(performance.now() * 0.004) * 0.18);
  } else beaconMesh.visible = false;
  for (const [key, pad] of Object.entries(world.pads)) {
    pad.ring.material.color.setHex(key === G.targetSite && G.phase === 'out' ? 0x7cffb2 : 0x3a6a55);
  }
  // PAPI: two red two white on a 3-degree glidepath.
  const rw = SITES.runway;
  const distToStrip = Math.hypot(G.pos.x - rw.x, G.pos.z - (rw.z - 190));
  const glide = Math.atan2(G.pos.y - world.rwY, Math.max(1, distToStrip)) * 180 / Math.PI;
  world.papi.forEach((p, i) => {
    p.material.color.setHex(glide > 3.4 - i * 0.45 ? 0xffffff : 0xff3b30);
  });
  // Camera: chase or cockpit, aircraft always in frame in chase.
  const fwd = new THREE.Vector3(Math.sin(G.yaw), 0, Math.cos(G.yaw));
  if (G.camMode === 'cockpit' && G.mode === 'fly') {
    camera.position.copy(G.pos).add(new THREE.Vector3(0, 3.4, 0)).addScaledVector(fwd, 3);
    camera.lookAt(G.pos.clone().addScaledVector(fwd, 220).add(new THREE.Vector3(0, Math.sin(G.pitch) * 90, 0)));
  } else if (shot === 'cover') {
    camera.position.copy(G.pos).addScaledVector(fwd, -18).add(new THREE.Vector3(58, 16, 22));
    camera.lookAt(G.pos.clone().addScaledVector(fwd, 220).add(new THREE.Vector3(0, -14, 0)));
  } else if (shot === 'play') {
    camera.position.copy(G.pos).add(new THREE.Vector3(0, 7.5, 0)).addScaledVector(fwd, -7);
    camera.lookAt(G.pos.clone().addScaledVector(fwd, 260).add(new THREE.Vector3(0, -26, 0)));
  } else {
    const back = G.mode === 'debrief' || G.mode === 'refit' || G.mode === 'triage' ? 58 : 38;
    const desired = G.pos.clone().addScaledVector(fwd, -back).add(new THREE.Vector3(0, 13, 0));
    camera.position.lerp(desired, 0.08);
    camera.lookAt(G.pos.clone().addScaledVector(fwd, 150).add(new THREE.Vector3(0, -14, 0)));
  }
  renderer.render(scene, camera);
  drawOverlay(ti);
}
function drawOverlay(ti) {
  const W = innerWidth, H = innerHeight;
  hctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  const heading = ((Math.atan2(Math.sin(G.yaw), Math.cos(G.yaw)) * 180 / Math.PI) + 360) % 360;
  drawHud(hctx, W, H, {
    sortie: sortie(), objective: G.objective || '', pos: G.pos,
    altFt: Math.max(0, (G.pos.y - terrainHeight(G.pos.x, G.pos.z)) * 3.1),
    speedKt: G.speed, heading, headingRad: G.yaw,
    vsFpm: G.vy * 118, ash: sortie().ash, airframe: G.airframe,
    fuelMin: G.fuelMin, patients: G.patients, targetSite: G.targetSite,
    targetDist: ti.dist, targetLabel: ti.label, targetArrow: ti.arrow,
    message: G.messageT > 0 ? G.message : '', radio: G.mode === 'fly' ? G.radio : '',
    score: G.score, delivered: deliveredCount(), aboard: aboardList().length,
    ringIdx: G.ringIdx, ringsTotal: G.rings.length, throttle: G.throttle,
    vitals: G.ringIdx > 0 ? 'Dewi 58, falling' : 'Maya 2:41 to beat',
  });
  if (G.mode === 'triage') {
    drawChoice(hctx, W, H, 'THE TRIAGE BOARD — SORTIE 2',
      'Single tank, storm wall rising. The sulphur mine line is short, rough and rich in bonus. The harbour line is long, clean and safe. Both patients decay while you fly the other.',
      [
        { tag: 'SHORT + ROUGH · FAR WEST', name: 'Sulphur Mine line', color: '#ff5a5a',
          desc: 'Tight rings over the mine, big bonus patient, turbulence. The harbour patient decays while you fly it.' },
        { tag: 'LONG + CLEAN · CLOSE EAST', name: 'Harbour line', color: '#7cffb2',
          desc: 'Clean rings over the harbour, two patients, fuel saved. The mine bonus decays fast.' },
      ]);
  } else if (G.mode === 'refit' && G.refitOptions) {
    drawChoice(hctx, W, H, `REFIT — BEFORE SORTIE ${G.sortieIdx + 2}`,
      `Ground crew has ${fmtFuel(G.fuelMin)} of fuel to work around. Pick 1 of 3. Owned: ${G.ownedRefits.join(', ') || 'none'}. Pair a set (EYES/LEGS/HANDS) for its bonus.`,
      G.refitOptions.map(r => ({
        tag: `${r.rarity} · ${r.set} SET`, name: r.name, desc: r.desc,
        color: r.rarity === 'EPIC' ? '#c792ff' : r.rarity === 'RARE' ? '#8fd8ff' : '#ffb37a',
      })));
  } else if (G.mode === 'debrief') {
    drawDebrief(hctx, W, H, {
      finished: G.finished, sortie: sortie(), pilot: PILOT, seed,
      fuelMin: G.fuelMin, airframe: G.airframe, sortieLog: G.sortieLog,
      patients: G.patients, decisions: G.decisions, feats: G.feats,
      score: G.score, delivered: deliveredCount(),
    });
  }
  if (G.paused) {
    hctx.fillStyle = 'rgba(3,8,18,0.55)'; hctx.fillRect(0, 0, W, H);
    hctx.fillStyle = '#eaf6ff'; hctx.font = 'bold 44px system-ui'; hctx.textAlign = 'center';
    hctx.fillText('PAUSED — P to resume', W / 2, H / 2); hctx.textAlign = 'left';
  }
}

// ---- staged screenshot scenes (?shot=cover|triage|play|flight recorder) ----
function stageShot(name) {
  document.getElementById('ov').classList.add('hide');
  if (name === 'cover') {
    // Late-game: sortie 4, banking over the lava flank toward Watu Geni pad.
    G.sortieIdx = 3; G.mode = 'fly'; G.phase = 'out'; G.targetSite = 'desa';
    G.fuelMin = 14.4; G.airframe = 86; G.score = 4850;
    G.patients.forEach((p, i) => { p.state = i < 5 ? 'delivered' : 'waiting'; p.vitals -= i * 3; });
    G.ownedRefits = ['lamp', 'o2'];
    const pad = sitePos('desa');
    G.pos = new THREE.Vector3(980, 300, 620);
    G.yaw = -2.25;
    G.roll = 0.36; G.pitch = 0.05; G.speed = 98; G.throttle = 0.85; G.vy = 3;
    buildRingChain(); G.ringIdx = 3;
    G.rings[3] = G.pos.clone().add(new THREE.Vector3(Math.sin(G.yaw) * 340, -10, Math.cos(G.yaw) * 340));
    G.message = 'RING 4/5 — ASH FRONT CLOSING, PAD AHEAD'; G.messageT = 99;
    G.radio = 'Watu Geni rooftops below the rings. Keep it tidy, Sari.';
    updateObjective();
    camera.position.copy(G.pos).add(new THREE.Vector3(52, 14, 30));
  } else if (name === 'triage') {
    G.sortieIdx = 1; G.mode = 'triage'; G.fuelMin = 29.6; G.score = 1640;
    G.patients[0].state = 'delivered'; G.patients[1].state = 'delivered';
    G.pos = new THREE.Vector3(-320, 430, 640); G.yaw = -0.7; G.roll = 0.3;
    G.speed = 88; G.throttle = 0.7; G.objective = 'THE TRIAGE BOARD: which line? Press 1 or 2';
    camera.position.copy(G.pos).add(new THREE.Vector3(30, 16, 52));
  } else if (name === 'play') {
    // Final approach: sortie 5, BINGO fuel, PAPI + runway lights ahead.
    G.sortieIdx = 4; G.mode = 'fly'; G.phase = 'home'; G.targetSite = 'mercusuar';
    G.fuelMin = 3.7; G.airframe = 74; G.score = 7920;
    G.patients.forEach(p => { p.state = p.id === 'maya' ? 'aboard' : 'delivered'; });
    G.ownedRefits = ['lamp', 'filter', 'o2'];
    const rw = SITES.runway;
    G.pos = new THREE.Vector3(rw.x + 26, world.rwY + 175, rw.z + 560);
    G.yaw = Math.PI; G.roll = -0.12; G.pitch = -0.05; G.speed = 71; G.throttle = 0.34; G.vy = -4.2;
    G.message = 'BINGO FUEL — FINAL APPROACH, STRIP 09 AHEAD'; G.messageT = 99;
    G.radio = 'Through the storm front! Now land it like a champion.';
    updateObjective();
    camera.position.copy(G.pos).add(new THREE.Vector3(4, 13, 48));
  } else if (name === 'debrief') {
    G.sortieIdx = 5; G.mode = 'debrief'; G.finished = true;
    G.fuelMin = 4.3; G.airframe = 81; G.score = 9640;
    G.patients.forEach(p => { p.state = 'delivered'; });
    G.sortieLog = SORTIES.map((s, i) => ({
      n: s.n, title: s.title, home: [2, 3, 1, 2, 1, 0][i],
      minutes: [5.4, 8.9, 6.2, 7.8, 6.1, 4.9][i], fuel: [4.8, 8.1, 5.6, 7.4, 6.8, 4.2][i],
    }));
    G.decisions = [
      'Triage: took the short rough mine line first; harbour patients still paid out.',
      'Refit: Gate Beacon Array (RARE, EYES).',
      'Refit: Storm Filter Kit (EPIC, EYES). EYES set: storm visibility penalty halved.',
    ];
    G.feats.forEach((f, i) => { f.earned = i !== 5; });
    G.pos = new THREE.Vector3(SITES.runway.x + 90, world.rwY + 8, SITES.runway.z - 60);
    G.yaw = 2.6; G.speed = 0;
    camera.position.copy(G.pos).add(new THREE.Vector3(46, 20, 58));
  }
  render();
}

const shot = params.get('shot');
resetCampaign();

if (shot) stageShot(shot);

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// Test hooks (develop-web-game skill).
window.render_game_to_text = () => JSON.stringify({
  mode: G.mode, sortie: sortie().n, phase: G.phase, fuelMin: +G.fuelMin.toFixed(2),
  score: G.score, delivered: deliveredCount(), aboard: aboardList().map(p => p.id),
  pos: G.pos.toArray().map(v => Math.round(v)), speedKt: Math.round(G.speed),
  patients: G.patients.map(p => [p.id, p.state, Math.round(p.vitals)]),
  note: 'x east, z south, y up; yaw 0 = south toward Strip 09',
});
window.advanceTime = (ms) => {
  const steps = Math.max(1, Math.round(ms / (1000 / 60)));
  for (let i = 0; i < steps; i++) update(1 / 60);
  render();
};
