// Rubik's Cube solver: Herbert Kociemba's two-phase algorithm (cubejs 1.3.2, MIT; see NOTICE),
// run in all 24 orientations of the cube, on the cube and on its inverse, with a fixed node
// budget per attempt, keeping the shortest solution found.
//
// Why this beats the house baseline (two-phase 1.0.0): the baseline takes the first solution
// the search finds in one orientation (21-22 moves). The two-phase search's answer depends on
// the orientation it sees the cube in and on how long it keeps looking, so trying every
// orientation, and the inverse cube (whose solutions invert back to different solutions of the
// original), with a node budget each, finds substantially shorter solutions (16-20 moves).
//
// Deterministic: every search is bounded by a fixed node count, never by the clock; the
// orientations are tried in a fixed order; no Date, no Math.random, no environment input.
// One run over the whole set takes about 25 seconds, inside the 60-second wall.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { allRotations, rotateFacelets, inverseFaceMap, unrotateMove } from './rot.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
/** Search nodes spent per orientation attempt (direct and inverse alike). */
const NODES = 1_000_000;
/** The baseline's cap: solutions are never longer than this. */
const MAX_LENGTH = 22;

/** The inverse cube: cp'[cp[i]] = i, co'[cp[i]] = (3-co[i])%3, ep'[ep[i]] = i, eo'[ep[i]] = eo[i]. */
function invertCube(c) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) {
    inv.cp[c.cp[i]] = i;
    inv.co[c.cp[i]] = (3 - c.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    inv.ep[c.ep[i]] = i;
    inv.eo[c.ep[i]] = c.eo[i];
  }
  return inv;
}

/** Invert a move sequence: reverse the order, invert each move (quarter <-> counter-quarter). */
function invertMoves(moves) {
  return moves
    .slice()
    .reverse()
    .map((m) => {
      const f = (m / 3) | 0;
      const p = m % 3;
      return f * 3 + (p === 0 ? 2 : p === 2 ? 0 : 1);
    });
}

initTables();
const rots = allRotations();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const cube = Cube.fromFacelets(facelets);
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  // Fallback that always answers: the first two-phase solution (the house baseline's answer).
  let best = solve(cube, { maxLength: MAX_LENGTH, first: true }).moves;
  const invFacelets = invertCube(cube).toFacelets();
  for (const r of rots) {
    const inv = inverseFaceMap(r);
    // The cube in this orientation.
    const rc = Cube.fromFacelets(rotateFacelets(facelets, r));
    const s1 = solve(rc, { maxLength: MAX_LENGTH, nodes: NODES });
    if (s1.moves && s1.moves.length < best.length) {
      best = s1.moves.map((m) => unrotateMove(m, inv));
    }
    // The inverse cube in this orientation; its solutions invert back to solutions of the cube.
    const ric = Cube.fromFacelets(rotateFacelets(invFacelets, r));
    const s2 = solve(ric, { maxLength: MAX_LENGTH, nodes: NODES });
    if (s2.moves) {
      const back = invertMoves(s2.moves).map((m) => unrotateMove(m, inv));
      if (back.length < best.length) best = back;
    }
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), best.map(moveName).join(' ') + '\n');
}
