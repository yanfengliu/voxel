# Local rules — voxel

Repo-scoped rules consistent with the fleet constitution in [AGENTS.md](../../AGENTS.md). Fleet-wide rules live in `../fleet/FLEET.md`.

Each line names a rule and links its file, which holds the rule in full, why it exists and its evidence; open that file when the work reaches the rule.

- [Product direction](rules/product-direction.md): Power realistic 3D environment simulations at high performance, drawn in good-enough voxel graphics.
- [Review](rules/review.md): Browser-local notes and disposable preferences do not escalate as persistence risk under R10 unless they affect durable/shared data, migrations, or compatibility.
- [Docs](rules/docs.md): `README.md` is capability-oriented and not updated automatically; quantified, exhaustive, and causal claims require durable executable proof at the same scope (owner rule, 2026-08-02).
- [Physics and fluid simulation](rules/physics-and-fluids.md): Read existing solver resources first (owner, 2026-08-01), verify which motion a mechanism reads, test contact resolution at two rates, scope competing knobs by phase, and diagnose persistent failing cells as geometry or flow rather than sampling.
- [Performance](rules/performance.md): Watch allocation and repeated pure work on immutable data in per-frame paths rather than raw arithmetic.
- [Evidence and searches](rules/evidence-and-searches.md): Freeze everything a search's evidence hashes once it starts, and measure distinct populations separately before sharing a threshold.
- [Creative asset work](rules/creative-assets.md): Use `docs/skills/create-diverse-voxel-assets/SKILL.md` before generating, curating, reviewing, promoting, or integrating procedural creative assets or scenes.
- [Authored visible output](rules/authored-visible-output.md): Every authored visual choice must trace to a named need (no orphan pixels), and displacement channels need lighting or contrast to reveal them.
