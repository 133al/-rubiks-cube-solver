# Rubik's Cube solver

One program, `main.ts` (Node 22, plain JavaScript, no installs, no network). It reads
`/input/i001..i010/cube.txt` and writes `/output/<id>/solution.txt` for each.

## Approach

The search is Herbert Kociemba's two-phase algorithm as cubejs 1.3.2 implements it
(`cube.mjs`, `twophase.mjs`, MIT — see `NOTICE` for the upstream copyright and licence).
The house baseline takes the first solution that search finds in one orientation
(21–22 moves on the practice set). This entry finds shorter ones by exploiting two
facts about that search:

1. **Orientation matters.** The search tries moves in a fixed order, so the answer it
   finds depends on which way round it sees the cube. The solver runs the search in
   all 24 orientations of the cube (`rot.mjs`) and keeps the shortest result.
2. **The inverse cube is a second cube.** Solving the inverse cube gives a solution
   whose inverse solves the original — a genuinely different solution, sometimes
   several moves shorter. The solver runs every orientation on the inverse too.

Each attempt is bounded by a fixed node budget (1,000,000 search nodes), never by the
clock, so two runs write byte-identical outputs. A first-solution search with no node
limit runs first as a fallback, so every cube is always answered.

## Practice-set result

| | score (of 1,000,000) | mean moves |
|---|---|---|
| House baseline (two-phase 1.0.0) | 564,967 | 21.7 |
| This entry | 703,035 | 18.7 |

One run over the 10 practice cubes takes about 25 seconds (limit 60 seconds).
Whole repository is about 30 KB (limit 1 MiB).

## Files

- `main.ts` — the driver: orientations × (cube, inverse), fixed node budget, keep shortest.
- `rot.mjs` — the 24 cube rotations (facelet permutation + face map), generated from two
  90-degree rotations; rotating a cube and mapping its solution back is verified by
  replay (every rotated solution, mapped back, solves the original cube).
- `cube.mjs`, `twophase.mjs` — the two-phase solver, ported from cubejs 1.3.2 (MIT).
- `LICENSE`, `NOTICE` — cubejs's MIT licence and the attribution for the reused code.
