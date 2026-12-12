# Concurrency and commits

One of [voxel's local rules](../local-rules.md).

The browser gate serves the files on disk. Sessions sharing `main` also share the index, dependencies and browser inputs.

- When commits and pushes are authorized, use the smallest coherent units that pass their gates. Most cross-session collisions come from two large uncommitted diffs overlapping for hours; short-lived diffs barely overlap at all.
- Agree on file ownership before concurrent work starts. Collisions land on the files neither session owns — the 2026-07-31 pair collided only on `tools/studio/live-physics.ts`, which both a physics change and a windmill change had reason to touch.
- Coordinate a pause in edits to the inputs of `npm run test:browser` and other whole-app gates during each run. Check which files changed before attributing a failure. On 2026-07-30 concurrent studio edits caused four failures, including a `.scene-canvas` that never appeared. Rerun with stable inputs on `main` if a writer changed them mid-run.
