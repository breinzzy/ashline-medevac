// ASHLINE MEDEVAC — dense-but-readable HUD: flight instruments, fuel and
// BINGO state, patient vitals board, minimap, triage/refit boards, and the
// flight-recorder debrief. Rules are printed on screen, always.
import { SITES, gradeFor } from './campaign.js';

const INK = '#eaf6ff', AMBER = '#ffb37a', GREEN = '#7cffb2', RED = '#ff5a5a', CYAN = '#8fd8ff';

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(5,13,26,0.66)';
  ctx.strokeStyle = 'rgba(143,216,255,0.45)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
  if (title) {
    ctx.fillStyle = AMBER; ctx.font = 'bold 13px system-ui';
    ctx.fillText(title, x + 12, y + 20);
  }
}
function bar(ctx, x, y, w, frac, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x, y, w, 9);
  ctx.fillStyle = color; ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), 9);
}
export const fmtFuel = (min) => {
  const s = Math.max(0, Math.round(min * 60));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function drawHud(ctx, W, H, g) {
  ctx.clearRect(0, 0, W, H);
  ctx.textBaseline = 'alphabetic';

  // Top strip: sortie + objective.
  panel(ctx, W / 2 - 400, 12, 800, 58);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK; ctx.font = 'bold 19px system-ui';
  ctx.fillText(`ASHLINE MEDEVAC · SORTIE ${g.sortie.n}/5 — ${g.sortie.title}`, W / 2, 38);
  ctx.fillStyle = CYAN; ctx.font = '15px system-ui';
  ctx.fillText(g.objective, W / 2, 60);
  ctx.textAlign = 'left';

  // Left: instruments.
  panel(ctx, 14, 84, 238, 252, 'PK-ASH "KUTILANG" · INSTRUMENTS');
  const rows = [
    ['ALT', `${Math.round(g.altFt)} ft`, g.altFt < 220 ? RED : INK],
    ['SPD', `${Math.round(g.speedKt)} kt`, g.speedKt < 62 ? RED : INK],
    ['HDG', `${String(Math.round(g.heading)).padStart(3, '0')}°`, INK],
    ['V/S', `${g.vsFpm > 0 ? '+' : ''}${Math.round(g.vsFpm)} fpm`, Math.abs(g.vsFpm) > 900 ? RED : INK],
    ['WIND', `${g.sortie.wind} kt ash shear`, AMBER],
    ['ASH', `${Math.round(g.ash * 100)}% density`, g.ash > 0.6 ? RED : AMBER],
    ['AIRFRAME', `${Math.round(g.airframe)}%`, g.airframe < 55 ? RED : GREEN],
  ];
  ctx.font = 'bold 17px ui-monospace,monospace';
  rows.forEach(([k, v, c], i) => {
    ctx.fillStyle = CYAN; ctx.fillText(k, 28, 132 + i * 27);
    ctx.fillStyle = c; ctx.fillText(v, 118, 132 + i * 27);
  });
  // Artificial horizon mini.
  ctx.save();
  ctx.beginPath(); ctx.arc(120, 306, 0, 0, 0); ctx.restore();

  // Fuel gauge with BINGO line.
  panel(ctx, 14, 348, 238, 96, 'FUEL — ONE TANK, 37:00');
  ctx.font = 'bold 30px ui-monospace,monospace';
  ctx.fillStyle = g.fuelMin < 5 ? RED : g.fuelMin < 10 ? AMBER : GREEN;
  ctx.fillText(fmtFuel(g.fuelMin), 28, 398);
  bar(ctx, 28, 410, 210, g.fuelMin / 37, g.fuelMin < 5 ? RED : AMBER);
  ctx.fillStyle = RED; ctx.fillRect(28 + 210 * (5 / 37), 406, 2, 17);
  ctx.font = 'bold 12px system-ui'; ctx.fillText('BINGO 5:00', 66, 438);
  if (g.fuelMin < 5) {
    ctx.fillStyle = RED; ctx.font = 'bold 16px system-ui';
    if (Math.floor(performance.now() / 450) % 2 === 0) ctx.fillText('⚠ BINGO FUEL', 118, 398);
  }

  // Right: patient board.
  panel(ctx, W - 306, 84, 292, 330, 'PATIENT BOARD — VITALS FALL WAITING');
  ctx.font = '14px system-ui';
  g.patients.forEach((p, i) => {
    const y = 132 + i * 31;
    const tag = p.state === 'delivered' ? 'HOME ✓' : p.state === 'aboard' ? 'ABOARD'
      : p.state === 'lost' ? 'LOST ✗' : SITES[p.site].name.split(' ')[0].toUpperCase();
    ctx.fillStyle = p.state === 'lost' ? RED : p.state === 'delivered' ? GREEN : INK;
    ctx.font = 'bold 14px system-ui';
    ctx.fillText(`${p.name}`, W - 292, y);
    ctx.font = '12px system-ui'; ctx.fillStyle = CYAN;
    ctx.fillText(tag, W - 118, y);
    if (p.state === 'waiting' || p.state === 'aboard') {
      bar(ctx, W - 292, y + 5, 180, p.vitals / 100,
        p.vitals < 30 ? RED : p.vitals < 55 ? AMBER : GREEN);
      ctx.fillStyle = INK; ctx.font = 'bold 12px ui-monospace,monospace';
      ctx.fillText(String(Math.round(p.vitals)), W - 104, y + 14);
    }
  });

  // Minimap: island, volcano, sites, plane.
  const mx = W - 306, my = 428, mw = 292, mh = 196;
  panel(ctx, mx, my, mw, mh, 'PULAU SEMBERANI · ASH FRONT');
  const px = (x) => mx + mw / 2 + x * 0.082, pz = (z) => my + mh / 2 + 14 + z * 0.062;
  ctx.fillStyle = 'rgba(70,110,80,0.85)';
  ctx.beginPath(); ctx.ellipse(mx + mw / 2, my + mh / 2 + 14, 118, 76, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,90,40,0.9)';
  ctx.beginPath(); ctx.arc(px(-180), pz(-260), 13 + g.ash * 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd9a0'; ctx.font = 'bold 11px system-ui';
  ctx.fillText('MT LARAS', px(-180) - 24, pz(-260) - 20);
  for (const [key, s] of Object.entries(SITES)) {
    ctx.fillStyle = key === g.targetSite ? GREEN : '#d7e9f7';
    ctx.beginPath(); ctx.arc(px(s.x), pz(s.z), key === g.targetSite ? 6 : 4, 0, Math.PI * 2); ctx.fill();
    ctx.font = '10px system-ui'; ctx.fillText(s.name.split(' ')[0], px(s.x) + 7, pz(s.z) + 3);
  }
  ctx.save();
  ctx.translate(px(g.pos.x), pz(g.pos.z)); ctx.rotate(g.headingRad);
  ctx.fillStyle = '#fff'; ctx.beginPath();
  ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
  ctx.restore();

  // Centre reticle + target cue.
  ctx.strokeStyle = 'rgba(124,255,178,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(W / 2, H / 2, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(W / 2 - 44, H / 2); ctx.lineTo(W / 2 - 30, H / 2);
  ctx.moveTo(W / 2 + 30, H / 2); ctx.lineTo(W / 2 + 44, H / 2); ctx.stroke();
  if (g.targetDist != null) {
    ctx.textAlign = 'center'; ctx.fillStyle = GREEN; ctx.font = 'bold 17px system-ui';
    ctx.fillText(`${g.targetLabel} · ${Math.round(g.targetDist)} m ${g.targetArrow}`, W / 2, H / 2 + 58);
    ctx.textAlign = 'left';
  }
  if (g.message) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(5,13,26,0.8)';
    const w = ctx.measureText(g.message).width + 90;
    ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, H - 166, w, 44, 10); ctx.fill();
    ctx.fillStyle = '#ffd9a0'; ctx.font = 'bold 19px system-ui';
    ctx.fillText(g.message, W / 2, H - 137);
    ctx.textAlign = 'left';
  }
  if (g.radio) {
    panel(ctx, 14, H - 238, 400, 62, 'RADIO — MAYA, MERCUSUAR UTARA');
    ctx.fillStyle = INK; ctx.font = '15px system-ui';
    wrap(ctx, `“${g.radio}”`, 28, H - 202, 372, 19);
  }
  // Score + delivered.
  panel(ctx, W / 2 - 190, H - 104, 380, 46);
  ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.font = 'bold 19px system-ui';
  ctx.fillText(`SCORE ${g.score} · HOME ${g.delivered}/9 · ABOARD ${g.aboard}`, W / 2, H - 75);
  ctx.textAlign = 'left';
  // Rules footer, printed on screen.
  ctx.fillStyle = 'rgba(5,13,26,0.72)'; ctx.fillRect(0, H - 34, W, 34);
  ctx.fillStyle = '#cfe6f7'; ctx.font = '14px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('WASD/arrows pitch+roll · Shift/Z throttle · thread the ring, slow low pass over the green pad to load · land Strip 09 to deliver · 1/2/3 triage+refit · C camera · P pause · R restart sortie', W / 2, H - 12);
  ctx.textAlign = 'left';
}

function wrap(ctx, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW) { ctx.fillText(line, x, yy); line = ''; yy += lh; }
    line += w + ' ';
  }
  ctx.fillText(line, x, yy);
}

// Triage / refit choice board (pick 1 of 2-3, consequences printed).
export function drawChoice(ctx, W, H, title, sub, options) {
  ctx.fillStyle = 'rgba(3,8,18,0.62)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd9a0'; ctx.font = 'bold 40px Georgia,serif';
  ctx.fillText(title, W / 2, 150);
  ctx.fillStyle = INK; ctx.font = '18px system-ui';
  wrapCenter(ctx, sub, W / 2, 188, 980, 24);
  const cw = 360, gap = 26, total = options.length * cw + (options.length - 1) * gap;
  options.forEach((o, i) => {
    const x = W / 2 - total / 2 + i * (cw + gap), y = 300;
    panel(ctx, x, y, cw, 300);
    ctx.fillStyle = o.color || AMBER; ctx.font = 'bold 15px system-ui';
    ctx.fillText(o.tag, x + cw / 2, y + 42);
    ctx.fillStyle = INK; ctx.font = 'bold 25px system-ui';
    wrapCenter(ctx, o.name, x + cw / 2, y + 84, cw - 36, 30);
    ctx.font = '16px system-ui'; ctx.fillStyle = '#cfe6f7';
    wrapCenter(ctx, o.desc, x + cw / 2, y + 168, cw - 44, 22);
    ctx.fillStyle = GREEN; ctx.font = 'bold 30px ui-monospace,monospace';
    ctx.fillText(`[ ${i + 1} ]`, x + cw / 2, y + 268);
  });
  ctx.textAlign = 'left';
}
function wrapCenter(ctx, text, cx, y, maxW, lh) {
  const words = text.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW) { ctx.fillText(line, cx, yy); line = ''; yy += lh; }
    line += w + ' ';
  }
  ctx.fillText(line, cx, yy);
}

// Flight-recorder debrief: per-sortie bars, patients, feats, grade.
export function drawDebrief(ctx, W, H, g) {
  ctx.fillStyle = 'rgba(3,8,18,0.66)'; ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 470, y = 56, w = 940, h = H - 112;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd9a0'; ctx.font = 'bold 38px Georgia,serif';
  ctx.fillText(g.finished ? 'FLIGHT RECORDER — CAMPAIGN DEBRIEF' : `SORTIE ${g.sortie.n} DEBRIEF`, W / 2, y + 52);
  ctx.fillStyle = CYAN; ctx.font = '16px system-ui';
  ctx.fillText(`${g.pilot} · PK-ASH "Kutilang" · Pulau Semberani · seed ${g.seed} · fuel left ${fmtFuel(g.fuelMin)} · airframe ${Math.round(g.airframe)}%`, W / 2, y + 80);
  ctx.textAlign = 'left';
  // Per-sortie bars.
  ctx.fillStyle = AMBER; ctx.font = 'bold 15px system-ui';
  ctx.fillText('SORTIES — PATIENTS HOME / TIME / FUEL BURNED', x + 36, y + 122);
  g.sortieLog.forEach((s, i) => {
    const yy = y + 146 + i * 36;
    ctx.fillStyle = INK; ctx.font = 'bold 15px system-ui';
    ctx.fillText(`${s.n}. ${s.title}`, x + 36, yy);
    bar(ctx, x + 430, yy - 13, 240, Math.min(1, s.home / 3), GREEN);
    ctx.font = '14px ui-monospace,monospace'; ctx.fillStyle = CYAN;
    ctx.fillText(`${s.home} home · ${fmtFuel(s.minutes)} · ${s.fuel.toFixed(1)} min fuel`, x + 686, yy);
  });
  // Patients + decisions.
  const py = y + 146 + 5 * 36 + 14;
  ctx.fillStyle = AMBER; ctx.font = 'bold 15px system-ui';
  ctx.fillText('PATIENTS & THE DECISIONS THAT CARRIED THEM', x + 36, py);
  ctx.font = '15px system-ui';
  g.patients.forEach((p, i) => {
    const col = i < 5 ? 0 : 1, row = i % 5;
    const xx = x + 36 + col * 460, yy = py + 26 + row * 24;
    ctx.fillStyle = p.state === 'delivered' ? GREEN : p.state === 'lost' ? RED : INK;
    ctx.fillText(`${p.state === 'delivered' ? '✓' : p.state === 'lost' ? '✗' : '…'} ${p.name} — ${p.note}`, xx, yy);
  });
  ctx.fillStyle = CYAN; ctx.font = '15px system-ui';
  g.decisions.slice(-2).forEach((d, i) => ctx.fillText(`▸ ${d}`, x + 36, py + 152 + i * 22));
  // Feats + grade.
  const fy = py + 196;
  ctx.fillStyle = AMBER; ctx.font = 'bold 15px system-ui';
  ctx.fillText('FEATS', x + 36, fy);
  ctx.font = '14px system-ui';
  g.feats.forEach((f, i) => {
    ctx.fillStyle = f.earned ? GREEN : 'rgba(207,230,247,0.45)';
    ctx.fillText(`${f.earned ? '★' : '☆'} ${f.name} +${f.pts}`, x + 36 + (i % 3) * 310, fy + 28 + Math.floor(i / 3) * 26);
  });
  ctx.textAlign = 'right';
  ctx.fillStyle = INK; ctx.font = 'bold 30px system-ui';
  ctx.fillText(`SCORE ${g.score}`, x + w - 150, fy + 28);
  ctx.fillStyle = '#ffd9a0'; ctx.font = 'bold 64px Georgia,serif';
  ctx.fillText(gradeFor(g.score, g.delivered), x + w - 44, fy + 44);
  ctx.textAlign = 'center'; ctx.fillStyle = GREEN; ctx.font = 'bold 19px system-ui';
  ctx.fillText(g.finished ? 'PRESS ENTER — FLY THE NIGHT AGAIN' : 'PRESS ENTER — REFIT, THEN NEXT SORTIE', W / 2, y + 104);
  ctx.textAlign = 'left';
}
