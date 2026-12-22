// SUNSET DOCKS GP — Harbour Kart Rush: dossier entrypoint.
// Written by Muse in this post-open production session (2026-12-23).
// Run from the repo root with Node 22:
//   MAKEFUN_OUTPUT_DIR=/tmp/docks-out node main.ts
// Preflight refuses to package a build whose page does not load the game
// module, whose shot plan is not the four staged race views, or whose
// screenshots folder does not hold exactly those four captures.
import { cpSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, htmlFacts, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const VIEWS: ReadonlyArray<{ file: string; scene: string }> = [
  { file: '1-grid.jpg', scene: '1' },
  { file: '2-race.jpg', scene: '2' },
  { file: '3-item.jpg', scene: '3' },
  { file: '4-finish.jpg', scene: '4' },
];

const LIMITS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function refuse(message: string): never {
  throw new Error(`SunsetDocks preflight: ${message}`);
}

function verifyPageLoadsGameModule(): void {
  const page = readFileSync(join(here, 'game/index.html'), 'utf8');
  const wanted = './src/main.js';
  const loadsModule = htmlFacts(page).scripts
    .some((s) => s.type === 'module' && s.src === wanted);
  const moduleOnDisk = statSync(join(here, 'game', wanted)).isFile();
  if (!loadsModule || !moduleOnDisk) {
    refuse(`game/index.html must load ${wanted} as a module and the file must exist`);
  }
}

function verifyShotPlan(): void {
  const plan = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));
  if (!Array.isArray(plan) || plan.length !== VIEWS.length) {
    refuse(`shots.json must list exactly ${VIEWS.length} staged views`);
  }
  VIEWS.forEach((view, i) => {
    const entry = plan[i];
    const query = `?shot=${view.scene}`;
    if (entry?.name !== view.file || entry?.query !== query) {
      refuse(`shots.json entry ${i + 1} must be ${view.file} with query ${query}`);
    }
  });
}

function verifyScreenshotFolder(): void {
  const names = readdirSync(join(here, 'screenshots'), { withFileTypes: true })
    .filter((f) => f.isFile() && !f.name.startsWith('.'))
    .map((f) => f.name)
    .sort();
  const wanted = VIEWS.map((v) => v.file).join('/');
  if (names.join('/') !== wanted) {
    refuse(`screenshots/ must contain ${wanted.split('/').join(', ')}; found ${names.join(', ') || 'nothing'}`);
  }
}

function packageKartRacer(): void {
  verifyPageLoadsGameModule();
  verifyShotPlan();
  verifyScreenshotFolder();
  mkdirSync(outDir, { recursive: true });
  for (const folder of ['game', 'screenshots']) {
    cpSync(join(here, folder), join(outDir, folder), { recursive: true });
  }
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, LIMITS));
}

try {
  packageKartRacer();
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(`SunsetDocks dossier refused — ${error.message}`);
  process.exitCode = 1;
}
