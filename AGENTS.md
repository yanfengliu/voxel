# AGENTS.md — voxel

## What this is

Browser-first TypeScript voxel & low-poly 3D rendering toolkit (`src/{core,physics,meshing,three,testing}`) and Model Studio (`tools/studio/`) for sibling games (`city`, `townscaper`, `aoe2`). Non-goals: simulation engine, ECS, game rules, durable consumer storage, or asset-evolution system.

Voxel's own rules live in [docs/policies/local-rules.md](docs/policies/local-rules.md).

<!-- FLEET-CANON:BEGIN sha=8b44e3e9b42d generated from ../fleet/FLEET.md by `npm run sync-canon` — do not edit inside this block; this repo's own rules go in docs/policies/local-rules.md -->
## Fleet constitution

Local rules cannot weaken `../fleet/FLEET.md`. [R13]

- Main agent owns delivery. Use subagents for independent work when they save main-thread tokens or improve speed or quality. Summarize bulky results. Keep small or tightly coupled tasks local. [R2, R3]
- `main` in primary checkout only. No side branches or linked worktrees. Check status first. Commit only your paths. Never revert or overwrite others' work. [R7]
- Push small coherent commits directly to `main`. Ask before force-pushing, history rewrites, deploying/publishing, major architecture/dependency/format/security changes, external actions or rule edits (propose in `../fleet/canon-candidates.md`). [R8, R14]
- Pass fast checks on intermediate commits. Pass full gates and inspect outgoing commits before push. Follow CI to completion. [R14, R15]
- Batch independent reads. Script routine work or lower effort. Back off after empty polls. At milestones trim stale context, keep evidence. [R5, R6]
- For substantial or high-risk changes, use independent review when available. Review the exact revision against the task's criteria; `../fleet/docs/skills/multi-cli-review.md` provides the review mechanics. [R10]
- Desktop only unless specified. Verify visuals headlessly at full resolution. Stop after 5 failed attempts per root cause. [R11, R16]
- Test or lint invariants and owner defects. Log owner defects in `docs/learning/defect-register.md`. Gitignore raw output. No binaries >512 KiB, files >1 MiB or `docs/devlog/`. Keep multi-session plans/reviews in `docs/work/`. [R9, R17, R23, R24]
- Node 24 baseline; plain words, one line per paragraph. Reviewers never hardcode CLI versions or model IDs; use the latest flagship model at highest thinking effort with fallback per `../fleet/docs/skills/multi-cli-review.md`. [R25, R28, R29]
<!-- FLEET-CANON:END -->

## Gates

Authoritative commands live in `package.json`: `npm run typecheck`, `npm run lint` (`--max-warnings 0`, enforces Three/DOM/clock isolation), `npm run build`, `npm test` (Vitest), and `npm run verify` (full build, test, compatibility, public-API, package-isolation, supply-chain, and Playwright browser gate).

## Domain guidelines & invariants

- Game simulations are authoritative; renderer state, meshes, GPU resources, and captures are disposable derived artifacts. Public inputs are bounded, structured-clone-safe plain data with explicit coordinates/colors/revisions and idempotent disposal; `three` stays an optional peer.
- Live scenes solve in real time at `LIVE_TIMESTEP_SECONDS_V1` (60 Hz); physics flaws are fixed as universal laws in `src/physics/`, never per-scene patches; placed solid parts never share volume or coincident same-facing planes.
- Author Studio assets as pure, deterministic plain-data `RecipeV1` definitions (`studio.voxel-recipe/1`) in `tools/studio/` compiled via `buildRecipe(recipe, createStudioParts(), book)`, using semantic role names (`roles[0] = 'empty'`) separate from RGB palettes.
- Reuse existing Studio parts from `createStudioParts()` (`box`, `brick-course`, `arch-span`, `truss-span`, `open-frame`, `stair-run`, `tapered-mass`, `picket-run`, etc.) and direct `voxels` steps where needed.
- Structural families must contrast genuinely across >= 2 independent geometric/topological axes (silhouette, span/height ratio, arch/truss/frame grammar, void fraction, deck/parapet profile) — never fake diversity via palette swaps, mirrors, or trivial rescaling — with 100% 6-connected grounded geometry and zero floating orphan voxels.
- Session start: read `docs/learning/lessons.md`; consult `docs/design/spec.md` section map only for architecture/contract changes. Never modify sibling repos unless the task explicitly includes them.
