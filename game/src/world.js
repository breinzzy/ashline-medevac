// ISLAND POST — Pulau Semberani at dawn: displaced island terrain,
// Mount Damar with a lava throat, sea, lit runway, villages, forest, clouds,
// checkpoint pads and the rally plane PK-POS "Merpati".
import * as THREE from 'three';
import { SITES } from './campaign.js';

export const VOLCANO = { x: -180, z: -260, h: 520, r: 620 };

export function terrainHeight(x, z) {
  const d = Math.hypot(x, z);
  let h = Math.max(0, 190 * Math.exp(-(d * d) / (2 * 950 * 950)));
  const vd = Math.hypot(x - VOLCANO.x, z - VOLCANO.z);
  h += VOLCANO.h * Math.exp(-(vd * vd) / (2 * 330 * 330));
  h += 26 * Math.sin(x * 0.006) * Math.cos(z * 0.005);
  h += 14 * Math.sin(x * 0.017 + z * 0.011);
  if (d > 1450) h *= Math.max(0, 1 - (d - 1450) / 420);
  // Flatten the strip and every pickup pad so landings read cleanly.
  for (const s of Object.values(SITES)) {
    const sd = Math.hypot(x - s.x, z - s.z);
    if (sd < 260) {
      const padH = s.kind === 'runway' ? 26 : 30 + 40 * Math.exp(-(Math.hypot(s.x, s.z) ** 2) / (2 * 950 * 950));
      const t = Math.min(1, sd / 260);
      h = padH * (1 - t * t) + h * t * t;
    }
  }
  return h;
}

function canvasTexture(draw, w = 256, h = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildWorld(scene) {
  scene.background = new THREE.Color(0x7fb2d9);
  scene.fog = new THREE.FogExp2(0xc7b299, 0.00022);
  scene.add(new THREE.HemisphereLight(0xd8ecff, 0x6a7a4a, 2.4));
  const moon = new THREE.DirectionalLight(0xffd9a0, 3.4);
  moon.position.set(1600, 900, 700); scene.add(moon);
  const lavaLight = new THREE.PointLight(0xff5a26, 900000, 2600, 1.8);
  lavaLight.position.set(VOLCANO.x, VOLCANO.h + 190, VOLCANO.z); scene.add(lavaLight);

  // Stars
  const starGeo = new THREE.BufferGeometry();
  const sp = [];
  for (let i = 0; i < 1400; i++) {
    const a = Math.random() * Math.PI * 2, e = Math.random() * 0.9 + 0.12, r = 5200;
    sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdceaff, size: 2.2, sizeAttenuation: false, fog: false })));

  // Sea
  const sea = new THREE.Mesh(
    new THREE.CircleGeometry(5600, 48),
    new THREE.MeshStandardMaterial({ color: 0x1b8fb4, roughness: 0.22, metalness: 0.45 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = 2; scene.add(sea);

  const foam = new THREE.Mesh(new THREE.RingGeometry(1180, 1420, 64),
    new THREE.MeshBasicMaterial({ color: 0xbfeef2, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
  foam.rotation.x = -Math.PI / 2; foam.position.y = 3.5; scene.add(foam);
  // Distant sister islands on the horizon.
  for (const [ix, iz, ir, ih] of [[-2600, -1900, 620, 300], [2900, -1400, 520, 240], [2400, 2300, 700, 260], [-2800, 1700, 480, 200]]) {
    const isl = new THREE.Mesh(new THREE.ConeGeometry(ir, ih, 24),
      new THREE.MeshStandardMaterial({ color: 0x4d7d5a, roughness: 1, flatShading: true }));
    isl.position.set(ix, ih / 2 - 30, iz); scene.add(isl);
  }

  // Island terrain with ash-darkened vertex colours.
  const SIZE = 3400, SEG = 150;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cSand = new THREE.Color(0xe3cf9e), cLow = new THREE.Color(0x3e8f47),
        cMid = new THREE.Color(0x74b657), cDry = new THREE.Color(0xb5b06a),
        cAsh = new THREE.Color(0x9a8d7d), cRock = new THREE.Color(0x6f655c),
        cPeak = new THREE.Color(0x8d8378), tmp = new THREE.Color();
  const noise = (x, z) => 0.5 + 0.5 * Math.sin(x * 0.011 + Math.sin(z * 0.017) * 2.4) * Math.cos(z * 0.009 + Math.sin(x * 0.013) * 2.1);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = terrainHeight(x, z);
    pos.setY(i, h);
    const vd = Math.hypot(x - VOLCANO.x, z - VOLCANO.z);
    const slope = Math.abs(terrainHeight(x + 26, z) - h) + Math.abs(terrainHeight(x, z + 26) - h);
    if (h < 16) tmp.copy(cSand);
    else if (h < 130) tmp.copy(cLow).lerp(cMid, noise(x, z) * 0.7);
    else if (h < 300) tmp.copy(cMid).lerp(cDry, noise(z, x) * 0.55);
    else tmp.copy(cRock).lerp(cPeak, Math.min(1, (h - 300) / 260));
    if (slope > 26) tmp.lerp(cRock, Math.min(0.8, (slope - 26) / 60));
    if (vd < 640) tmp.lerp(cAsh, 0.72 * (1 - vd / 640));
    const shade = 0.92 + noise(x * 2.7, z * 2.7) * 0.16;
    colors.set([tmp.r * shade, tmp.g * shade, tmp.b * shade], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  scene.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));

  // Lava throat + glowing flow down the south flank.
  const lava = new THREE.Mesh(new THREE.CircleGeometry(120, 28),
    new THREE.MeshBasicMaterial({ color: 0xff6a22 }));
  lava.rotation.x = -Math.PI / 2;
  lava.position.set(VOLCANO.x, terrainHeight(VOLCANO.x, VOLCANO.z) + 6, VOLCANO.z);
  scene.add(lava);
  const flowMat = new THREE.MeshBasicMaterial({ color: 0xe84e14, transparent: true, opacity: 0.9 });
  for (let i = 0; i < 26; i++) {
    const t = i / 25, x = VOLCANO.x + 60 * Math.sin(t * 5) + t * 130, z = VOLCANO.z + t * 560;
    const seg = new THREE.Mesh(new THREE.CircleGeometry(46 - t * 22, 10), flowMat);
    seg.rotation.x = -Math.PI / 2;
    seg.position.set(x, terrainHeight(x, z) + 4, z);
    scene.add(seg);
  }
  // Smoke/ash plume column.
  const plume = new THREE.Group();
  const plumeMat = new THREE.MeshStandardMaterial({ color: 0x4a4a52, transparent: true, opacity: 0.34, roughness: 1 });
  for (let i = 0; i < 22; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(90 + i * 26, 10, 8), plumeMat);
    s.position.set(VOLCANO.x + i * 34, VOLCANO.h + 210 + i * 62, VOLCANO.z - i * 18);
    s.scale.y = 0.62; plume.add(s);
  }
  scene.add(plume);

  // Runway Strip 09: asphalt, threshold, edge lights, PAPI, windsock.
  const rw = SITES.runway, rwY = terrainHeight(rw.x, rw.z);
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(64, 560),
    new THREE.MeshStandardMaterial({ color: 0x22262c, roughness: 0.9 }));
  strip.rotation.x = -Math.PI / 2; strip.position.set(rw.x, rwY + 1.2, rw.z); scene.add(strip);
  const markMat = new THREE.MeshBasicMaterial({ color: 0xf2f5f8 });
  for (let i = 0; i < 9; i++) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(4, 34), markMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(rw.x, rwY + 2, rw.z - 230 + i * 58); scene.add(dash);
  }
  const lightGeo = new THREE.SphereGeometry(2.6, 8, 6);
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  for (let i = 0; i < 15; i++) for (const side of [-34, 34]) {
    const l = new THREE.Mesh(lightGeo, edgeMat);
    l.position.set(rw.x + side, rwY + 4, rw.z - 270 + i * 39); scene.add(l);
  }
  const papi = [];
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(lightGeo, new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
    p.position.set(rw.x - 52 - i * 9, rwY + 4, rw.z - 190); scene.add(p); papi.push(p);
  }

  // Sites: pad ring, buildings, red-cross sign, light mast.
  const pads = {};
  for (const [key, s] of Object.entries(SITES)) {
    if (s.kind === 'runway') continue;
    const y = terrainHeight(s.x, s.z);
    const g = new THREE.Group(); g.position.set(s.x, y, s.z);
    const pad = new THREE.Mesh(new THREE.CircleGeometry(52, 28),
      new THREE.MeshStandardMaterial({ color: 0x2c3138, roughness: 0.95 }));
    pad.rotation.x = -Math.PI / 2; pad.position.y = 1.4; g.add(pad);
    const ring = new THREE.Mesh(new THREE.RingGeometry(44, 50, 36),
      new THREE.MeshBasicMaterial({ color: 0x7cffb2, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 2.2; g.add(ring);
    const crossTex = canvasTexture((ctx) => {
      ctx.fillStyle = '#f4f7fa'; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#e5323e'; ctx.fillRect(98, 28, 60, 200); ctx.fillRect(28, 98, 200, 60);
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(34, 34),
      new THREE.MeshBasicMaterial({ map: crossTex, side: THREE.DoubleSide }));
    sign.position.set(0, 26, -58); g.add(sign);
    const houseMat = new THREE.MeshStandardMaterial({ color: 0x8a7a66, roughness: 1 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x6e3b2a, roughness: 1 });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + key.length;
      const hx = Math.cos(a) * (95 + (i % 3) * 34), hz = Math.sin(a) * (95 + (i % 3) * 34);
      const house = new THREE.Mesh(new THREE.BoxGeometry(26, 15, 20), houseMat);
      house.position.set(hx, terrainHeight(s.x + hx, s.z + hz) - y + 8, hz);
      house.rotation.y = a; g.add(house);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(20, 11, 4), roofMat);
      roof.position.copy(house.position); roof.position.y += 13; roof.rotation.y = a + Math.PI / 4; g.add(roof);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(6, 5),
        new THREE.MeshBasicMaterial({ color: 0xffc46b }));
      win.position.set(hx * 0.92, house.position.y + 1, hz * 0.92); win.lookAt(0, house.position.y + 1, 0); g.add(win);
    }
    if (s.kind === 'lighthouse') {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(11, 15, 120, 12),
        new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.8 }));
      tower.position.set(70, 60, 40); g.add(tower);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(9, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xfff2b0 }));
      lamp.position.set(70, 126, 40); g.add(lamp);
      const beam = new THREE.Mesh(new THREE.ConeGeometry(46, 620, 18, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }));
      beam.position.set(70, 126, 40); beam.rotation.z = Math.PI / 2.25; g.add(beam);
      g.userData.beam = beam;
    }
    scene.add(g); pads[key] = { group: g, ring, y };
  }

  // Ashfall particles around the camera volume.
  const ashCount = 2600, ashPos = new Float32Array(ashCount * 3);
  for (let i = 0; i < ashCount; i++) {
    ashPos.set([(Math.random() - 0.5) * 900, Math.random() * 520, (Math.random() - 0.5) * 900], i * 3);
  }
  const ashGeo = new THREE.BufferGeometry();
  ashGeo.setAttribute('position', new THREE.BufferAttribute(ashPos, 3));
  const ash = new THREE.Points(ashGeo, new THREE.PointsMaterial({
    color: 0xd8d2c6, size: 1.7, transparent: true, opacity: 0.55 }));
  scene.add(ash);

  // Dawn sky dome: ash-orange horizon under a blue morning.
  const skyTex = canvasTexture((ctx, w2, h2) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h2);
    grad.addColorStop(0, '#2e5a94'); grad.addColorStop(0.4, '#7fb2dd');
    grad.addColorStop(0.66, '#f7c489'); grad.addColorStop(0.85, '#ff9a5c');
    grad.addColorStop(1, '#ff7a45');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w2, h2);
  }, 64, 512);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(6200, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }));
  scene.add(sky);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(260, 32),
    new THREE.MeshBasicMaterial({ color: 0xfff0c0, fog: false }));
  sun.position.set(4200, 1150, 1900); sun.lookAt(0, 300, 0); scene.add(sun);
  // Clouds: flattened white puffs catching dawn light.
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.82, roughness: 1 });
  for (let i = 0; i < 42; i++) {
    const cloud = new THREE.Group();
    const cx = (Math.random() - 0.5) * 5200, cz = (Math.random() - 0.5) * 5200, cy = 780 + Math.random() * 420;
    for (let j = 0; j < 5; j++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(90 + Math.random() * 130, 10, 8), cloudMat);
      puff.position.set(j * 120 - 240, Math.random() * 36, Math.random() * 80 - 40);
      puff.scale.y = 0.42; cloud.add(puff);
    }
    cloud.position.set(cx, cy, cz); scene.add(cloud);
  }
  // Forest: instanced pine cones on the green slopes, ash-killed near crater.
  const treeGeo = new THREE.ConeGeometry(13, 44, 7);
  const treeMat = new THREE.MeshStandardMaterial({ color: 0x2e6b34, roughness: 1 });
  const trees = new THREE.InstancedMesh(treeGeo, treeMat, 900);
  const dummy = new THREE.Object3D(); let placed = 0;
  for (let i = 0; i < 4000 && placed < 900; i++) {
    const x = (Math.random() - 0.5) * 3000, z = (Math.random() - 0.5) * 3000;
    const h = terrainHeight(x, z);
    if (h < 34 || h > 330) continue;
    if (Math.hypot(x - VOLCANO.x, z - VOLCANO.z) < 560) continue;
    if (Object.values(SITES).some(s => Math.hypot(x - s.x, z - s.z) < 150)) continue;
    dummy.position.set(x, h + 20, z);
    dummy.scale.setScalar(0.8 + Math.random() * 0.9);
    dummy.rotation.y = Math.random() * Math.PI;
    dummy.updateMatrix(); trees.setMatrixAt(placed, dummy.matrix);
    trees.setColorAt(placed, new THREE.Color().setHSL(0.33 + Math.random() * 0.05, 0.52, 0.2 + Math.random() * 0.14));
    placed++;
  }
  trees.count = placed; scene.add(trees);

  return { pads, papi, ash, lava, plume, lavaLight, rwY };
}

// PK-POS "Merpati": high-wing rally plane, racing stripes, drop ring beacon.
export function buildPlane() {
  const plane = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xf2f4f6, roughness: 0.45, metalness: 0.15 });
  const red = new THREE.MeshStandardMaterial({ color: 0xd92b3a, roughness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1c2733, roughness: 0.35, metalness: 0.4 });
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 1.5, 17, 14), white);
  fus.rotation.x = Math.PI / 2; plane.add(fus);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(2.5, 14, 10), red);
  nose.position.z = -8.4; nose.scale.z = 0.8; plane.add(nose);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.6, 6.5), dark);
  cabin.position.set(0, 1.7, -2.6); plane.add(cabin);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(2.15, 14, 10),
    new THREE.MeshStandardMaterial({ color: 0x9fd4e8, roughness: 0.12, metalness: 0.55, transparent: true, opacity: 0.85 }));
  canopy.position.set(0, 2.5, -3.6); canopy.scale.set(0.92, 0.72, 1.5); plane.add(canopy);
  for (const side of [-1, 1]) {
    const float_ = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.6, 13, 10), red);
    float_.rotation.x = Math.PI / 2; float_.position.set(side * 3.1, -5.6, -1.5); plane.add(float_);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 3.4, 6), dark);
    leg.position.set(side * 3.1, -3.9, -3.2); plane.add(leg);
  }
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.4, 12), red);
  spinner.rotation.x = -Math.PI / 2; spinner.position.z = -10.6; plane.add(spinner);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(26, 0.55, 4.4), white);
  wing.position.set(0, 3.1, -2.2); plane.add(wing);
  for (const side of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.7, 4.5), red);
    tip.position.set(side * 11.6, 3.1, -2.2); plane.add(tip);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 8.6, 6), dark);
    strut.position.set(side * 4.6, 0.6, -2.2); strut.rotation.z = side * 0.98; plane.add(strut);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.9, 14), dark);
    wheel.rotation.z = Math.PI / 2; wheel.position.set(side * 3.1, -3.4, -3.4); plane.add(wheel);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.1, 11), red);
    stripe.position.set(side * 2.45, 0.2, 1.5); plane.add(stripe);
    const roundel = new THREE.Mesh(new THREE.CircleGeometry(1.5, 20),
      new THREE.MeshBasicMaterial({ color: 0x14406e, side: THREE.DoubleSide }));
    roundel.position.set(side * 2.56, 0.9, 4.6); roundel.rotation.y = side * Math.PI / 2; plane.add(roundel);
    const nav = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6),
      new THREE.MeshBasicMaterial({ color: side < 0 ? 0xff3b30 : 0x2bff6a }));
    nav.position.set(side * 13, 3.1, -2.2); plane.add(nav);
  }
  const tail = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.45, 3), white);
  tail.position.set(0, 1.2, 8.2); plane.add(tail);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.6, 3.4), red);
  fin.position.set(0, 3, 8.2); plane.add(fin);
  const prop = new THREE.Group(); prop.position.z = -10.6;
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.85, 6.4, 0.22), dark);
    blade.position.y = 3; const holder = new THREE.Group();
    holder.rotation.z = (i / 3) * Math.PI * 2; holder.add(blade); prop.add(holder);
  }
  plane.add(prop);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
  beacon.position.set(0, 3.6, 1.5); plane.add(beacon);
  const search = new THREE.SpotLight(0xfff3cf, 0, 700, 0.34, 0.5, 1.2);
  search.position.set(0, -1, -6); plane.add(search);
  search.target.position.set(0, -60, -190); plane.add(search.target);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(34, 210, 18, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfff3cf, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }));
  cone.position.set(0, -28, -95); cone.rotation.x = -Math.PI / 2.55; plane.add(cone);
  plane.userData = { prop, beacon, search, cone };
  return plane;
}

// Guidance ring the player threads on the way to a site.
export function buildRing(color = 0xffb37a) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(46, 2.6, 10, 40),
    new THREE.MeshBasicMaterial({ color }));
  const inner = new THREE.Mesh(new THREE.TorusGeometry(38, 0.9, 8, 40),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 }));
  ring.add(inner);
  return ring;
}
