// main.ts — Meridian Grand Prix hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ from this repository into $MAKEFUN_OUTPUT_DIR
// (or /output) and writes /output/dossier.json with buildDossier from
// vendor/makefun-game.ts. Never deletes anything: the output directory is only
// created and written into, because the grader cannot delete the mountpoint.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const GAME_DIR = join(REPO_ROOT, 'game');
const SHOTS_DIR = join(REPO_ROOT, 'screenshots');

function requireDir(path: string, label: string): void {
  if (!existsSync(path)) throw new Error('missing ' + label + ' directory: ' + path);
}

function main(): void {
  requireDir(GAME_DIR, 'game');
  requireDir(SHOTS_DIR, 'screenshots');
  mkdirSync(OUTPUT_DIR, { recursive: true });
  const outGame = join(OUTPUT_DIR, 'game');
  const outShots = join(OUTPUT_DIR, 'screenshots');
  mkdirSync(outGame, { recursive: true });
  mkdirSync(outShots, { recursive: true });
  cpSync(GAME_DIR, outGame, { recursive: true });
  cpSync(SHOTS_DIR, outShots, { recursive: true });
  const dossier = buildDossier(OUTPUT_DIR, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
  console.log('Meridian Grand Prix handed in: game/ + screenshots/ + dossier.json (' + dossier.length + ' bytes)');
}

main();
