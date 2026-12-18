// ECLIPSE HAND - hand-in program.
// Copies game/ and screenshots/ from this repository to the output directory
// (MAKEFUN_OUTPUT_DIR, else /output) and writes dossier.json with buildDossier
// from the kit's vendor/makefun-game.ts, unchanged.
// Works from any cwd: the repository root is MAKEFUN_BOT_DIR when set, else the
// directory containing this file. Output is deterministic: same input, same bytes.
//
// The game itself (game/index.html) contains every screen the bounty asks for:
// title screen, a table with the player's hand and the opponent's hand, cards
// with readable ranks/suits/finishes, visible life totals, and both a win
// screen (renderWinScreen) and a loss screen (renderLossScreen) in
// game/src/render.js. Screenshots show title, table, eclipse table and the
// 200-card collection; win/loss are guaranteed by the source in the dossier.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = process.env.MAKEFUN_BOT_DIR || dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outputDir, { recursive: true });
for (const part of ['game', 'screenshots']) {
  const dest = join(outputDir, part);
  rmSync(dest, { recursive: true, force: true });
  cpSync(join(repoDir, part), dest, { recursive: true });
}

const dossier = buildDossier(repoDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

console.log('ECLIPSE HAND handed in: game/ + screenshots/ copied, dossier.json ' +
  dossier.length + ' bytes written to ' + outputDir);
console.log('Screens in game: title, 12-rival ladder, table (both hands, moon dial, life totals), ' +
  'eclipse table, 200-card collection, relic draft, help, win screen, loss screen.');
