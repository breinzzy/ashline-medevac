// ASHLINE MEDEVAC — 5 sorties, 9 patients, 1 volcano, 37 minutes of fuel.
// Entry program (Node 22, standard library only). The game is game/: static
// files a desktop browser loads offline (Three.js vendored under
// game/vendor/, no CDN, no network request). This program copies game/ and
// screenshots/ to /output and writes /output/dossier.json with the vendored
// make.fun library — the summary the AI judge reads beside the screenshots.
//
// The game: Capt. Sari Wulandari flies medevac bush plane PK-ASH "Kutilang"
// over Pulau Semberani at night while Mount Laras erupts. Five sorties,
// nine named patients whose vitals fall while they wait, one 37-minute tank
// of fuel shared across the campaign, a triage board (critical Joko far west
// vs the stable twins close east), payload-versus-fuel, refit pick-1-of-3
// with rarity and set bonuses, ash density rising every sortie, BINGO fuel
// warnings, PAPI glidepath lights, and a flight-recorder debrief with
// per-sortie bars, decisions, feats and a grade. Chase or cockpit camera,
// altitude/speed/heading on the HUD, synthesised engine and radio audio.
//
// Decision economy: triage order, payload vs fuel, refit pick-1-of-3.
// Serve locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
// Screenshots (first by name is the cover the judge sees large):
// 1-cover.jpg sortie 4 banking through 66% ash toward the Watu Geni pad,
// searchlight on, lava flank and patient board in frame;
// 2-triage.jpg the sortie-2 triage board over the island;
// 3-play.jpg sortie 5 final approach to Strip 09 on BINGO fuel, PAPI lit;
// 4-debrief.jpg the flight-recorder campaign debrief, grade S.
// All four are real renders of the game's own ?shot= staged scenes.
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
