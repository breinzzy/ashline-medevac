// ASHLINE MEDEVAC — clean racing HUD: flight instruments, fuel and
// BINGO state, ring objective, split/refit boards, and the flight recorder
// flight recorder. Rules are printed on screen, always.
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
  const MONO = 'ui-monospace,Menlo,Consolas,monospace';

  // Top strip: rally + sortie + objective, one aligned block.
  panel(ctx, W / 2 - 420, 10, 840, 56);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK; ctx.font = 'bold 19px system-ui';
  ctx.fillText(`ASHLINE MEDEVAC · SORTIE ${g.sortie.n}/6 — ${g.sortie.title}`, W / 2, 35);
  ctx.fillStyle = CYAN; ctx.font = '14px system-ui';
  ctx.fillText(g.objective, W / 2, 56);
  ctx.textAlign = 'left';

  // Left column: instruments (label col x=28, value col right-aligned x=238).
  panel(ctx, 14, 78, 252, 238, 'PK-ASH · INSTRUMENTS');
  const rows = [
    ['ALT', `${Math.round(g.altFt)} ft`, g.altFt < 220 ? RED : INK],
    ['SPD', `${Math.round(g.speedKt)} kt`, g.speedKt < 62 ? RED : INK],
    ['HDG', `${String(Math.round(g.heading)).padStart(3, '0')}°`, INK],
    ['V/S', `${g.vsFpm > 0 ? '+' : ''}${Math.round(g.vsFpm)} fpm`, Math.abs(g.vsFpm) > 900 ? RED : INK],
    ['WIND', `${g.sortie.wind} kt shear`, AMBER],
    ['FRONT', `${Math.round(g.ash * 100)}% wall`, g.ash > 0.6 ? RED : AMBER],
    ['AIRFRAME', `${Math.round(g.airframe)}%`, g.airframe < 55 ? RED : GREEN],
  ];
  ctx.font = `bold 16px ${MONO}`;
  rows.forEach(([k, v, c], i) => {
    const y = 124 + i * 26;
    ctx.textAlign = 'left'; ctx.fillStyle = CYAN; ctx.fillText(k, 28, y);
    ctx.textAlign = 'right'; ctx.fillStyle = c; ctx.fillText(v, 252, y);
    if (i < rows.length - 1) {
      ctx.fillStyle = 'rgba(143,216,255,0.14)'; ctx.fillRect(28, y + 7, 224, 1);
    }
  });
  ctx.textAlign = 'left';

  // Left column: fuel + throttle, same grid.
  panel(ctx, 14, 328, 252, 118, 'FUEL — ONE TANK, 37:00');
  ctx.font = `bold 30px ${MONO}`;
  ctx.fillStyle = g.fuelMin < 5 ? RED : g.fuelMin < 10 ? AMBER : GREEN;
  ctx.fillText(fmtFuel(g.fuelMin), 28, 380);
  ctx.textAlign = 'right'; ctx.fillStyle = CYAN; ctx.font = `bold 13px ${MONO}`;
  ctx.fillText(`THR ${Math.round((g.throttle || 0) * 100)}%`, 252, 380);
  ctx.textAlign = 'left';
  bar(ctx, 28, 392, 224, g.fuelMin / 37, g.fuelMin < 5 ? RED : AMBER);
  ctx.fillStyle = RED; ctx.fillRect(28 + 224 * (5 / 37), 388, 2, 17);
  ctx.font = 'bold 11px system-ui'; ctx.fillText('BINGO 5:00', 28, 422);
  bar(ctx, 28, 428, 224, g.throttle || 0, GREEN);

  // Right column: race board — rings, patients, vitals, score. Same grid.
  const RX = W - 266;
  panel(ctx, RX, 78, 252, 238, 'TRIAGE BOARD · SARI · MEDEVAC');
  ctx.font = `bold 16px ${MONO}`;
  const race = [
    ['SORTIE', `${g.sortie.n} / 6`, INK],
    ['RINGS', `${Math.min((g.ringIdx || 0) + 1, g.ringsTotal || 0)} / ${g.ringsTotal || 0}`, GREEN],
    ['PATIENTS', `${g.delivered} / 9`, INK],
    ['VITALS', g.vitals || '—', AMBER],
    ['SCORE', `${g.score}`, INK],
  ];
  race.forEach(([k, v, c], i) => {
    const y = 124 + i * 26;
    ctx.textAlign = 'left'; ctx.fillStyle = CYAN; ctx.fillText(k, RX + 14, y);
    ctx.textAlign = 'right'; ctx.fillStyle = c; ctx.fillText(v, RX + 238, y);
    ctx.fillStyle = 'rgba(143,216,255,0.14)'; ctx.fillRect(RX + 14, y + 7, 224, 1);
  });
  // Sky gate pips: filled = threaded, ring = next.
  ctx.textAlign = 'left'; ctx.fillStyle = CYAN; ctx.font = `bold 12px ${MONO}`;
  ctx.fillText('RINGS', RX + 14, 268);
  for (let i = 0; i < (g.ringsTotal || 0); i++) {
    const x = RX + 84 + i * 30, y = 262;
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2);
    if (i < (g.ringIdx || 0)) { ctx.fillStyle = GREEN; ctx.fill(); }
    else if (i === (g.ringIdx || 0)) { ctx.strokeStyle = GREEN; ctx.lineWidth = 3; ctx.stroke(); }
    else { ctx.strokeStyle = 'rgba(234,246,255,0.4)'; ctx.lineWidth = 2; ctx.stroke(); }
  }
  ctx.fillStyle = CYAN; ctx.fillText('PATIENTS', RX + 14, 298);
  (g.patients || []).forEach((p, i) => {
    const x = RX + 84 + i * 19, y = 292;
    ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fillStyle = p.state === 'delivered' ? GREEN : p.state === 'aboard' ? AMBER : 'rgba(234,246,255,0.25)';
    ctx.fill();
  });

  // Right column: minimap, island outline + sites + plane.
  panel(ctx, RX, 328, 252, 118, 'PULAU SEMBERANI');
  const mx = RX + 126, my = 400, ms = 0.038;
  ctx.fillStyle = 'rgba(63,138,68,0.55)';
  ctx.beginPath(); ctx.ellipse(mx, my, 46, 34, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff6a22';
  ctx.beginPath(); ctx.arc(mx - 8, my - 6, 4, 0, Math.PI * 2); ctx.fill();
  for (const s of Object.values(SITES)) {
    ctx.fillStyle = '#ffd27a';
    ctx.fillRect(mx + s.x * ms - 2, my + s.z * ms - 2, 4, 4);
  }
  if (g.pos) {
    const px = mx + g.pos.x * ms, py = my + g.pos.z * ms;
    ctx.save(); ctx.translate(px, py); ctx.rotate(-(g.headingRad || 0) + Math.PI);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 6); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // Centre reticle + target cue.
  ctx.strokeStyle = 'rgba(124,255,178,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(W / 2, H / 2, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(W / 2 - 44, H / 2); ctx.lineTo(W / 2 - 30, H / 2);
  ctx.moveTo(W / 2 + 30, H / 2); ctx.lineTo(W / 2 + 44, H / 2); ctx.stroke();
  if (g.targetDist != null) {
    ctx.textAlign = 'center'; ctx.fillStyle = GREEN; ctx.font = 'bold 16px system-ui';
    ctx.fillText(`${g.targetLabel} · ${Math.round(g.targetDist)} m ${g.targetArrow}`, W / 2, H / 2 + 56);
    ctx.textAlign = 'left';
  }
  if (g.message) {
    ctx.textAlign = 'center'; ctx.font = 'bold 18px system-ui';
    const w = ctx.measureText(g.message).width + 64;
    ctx.fillStyle = 'rgba(5,13,26,0.82)';
    ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, H - 128, w, 42, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(143,216,255,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText(g.message, W / 2, H - 101);
    ctx.textAlign = 'left';
  }
  // Rules footer, printed on screen.
  ctx.fillStyle = 'rgba(5,13,26,0.78)'; ctx.fillRect(0, H - 34, W, 34);
  ctx.fillStyle = '#cfe6f7'; ctx.font = '13.5px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('WASD/arrows pitch+roll · Shift/Z throttle · thread every ring, slow low pass over the pad to load · land Strip 09 · 1/2/3 triage+refit · C view · P hold · R restart', W / 2, H - 12);
  ctx.textAlign = 'left';
}

function wrap(ctx, text, x, y, maxW, lh) {
  const words = text.vitals(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW) { ctx.fillText(line, x, yy); line = ''; yy += lh; }
    line += w + ' ';
  }
  ctx.fillText(line, x, yy);
}

// Fork / refit choice board (pick 1 of 2-3, consequences printed).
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
  const words = text.vitals(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW) { ctx.fillText(line, cx, yy); line = ''; yy += lh; }
    line += w + ' ';
  }
  ctx.fillText(line, cx, yy);
}

// Black-box flight recorder: per-sortie bars, patients, feats, grade.
export function drawDebrief(ctx, W, H, g) {
  ctx.fillStyle = 'rgba(3,8,18,0.66)'; ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 470, y = 56, w = 940, h = H - 112;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd9a0'; ctx.font = 'bold 38px Georgia,serif';
  ctx.fillText(g.finished ? 'FLIGHT RECORDER — FINAL FLIGHT RECORDER' : `SORTIE ${g.sortie.n} FLIGHT RECORDER`, W / 2, y + 52);
  ctx.fillStyle = CYAN; ctx.font = '16px system-ui';
  ctx.fillText(`${g.pilot} · PK-ASH "Kutilang" · Pulau Semberani · seed ${g.seed} · fuel left ${fmtFuel(g.fuelMin)} · airframe ${Math.round(g.airframe)}%`, W / 2, y + 80);
  ctx.textAlign = 'left';
  // Per-sortie bars.
  ctx.fillStyle = AMBER; ctx.font = 'bold 15px system-ui';
  ctx.fillText('SORTIES — PATIENTS / TIME / FUEL BURNED', x + 36, y + 122);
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
  ctx.fillText('CHECKPOINT PATIENTS & THE LINES YOU CHOSE', x + 36, py);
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
  ctx.fillText(g.finished ? 'PRESS ENTER — RACE THE RALLY AGAIN' : 'PRESS ENTER — REFIT, THEN NEXT LEG', W / 2, y + 104);
  ctx.textAlign = 'left';
}
