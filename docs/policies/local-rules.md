# Local rules — voxel

Repo-scoped domain rules consistent with [AGENTS.md](../../AGENTS.md) and `../fleet/FLEET.md`.

- **Product direction:** Power realistic 3D environment simulations at high performance, drawn in good-enough voxel graphics.
- **Review scope:** Browser-local notes and disposable preferences do not escalate as persistence risk under R10 unless they affect durable/shared data, migrations, or compatibility.
- **Docs & claims:** Keep `README.md` capability-oriented (no Studio scene inventories or per-scene metrics); quantified, exhaustive, and causal claims require durable executable proof at the same scope (owner rule, 2026-08-02).
- **Physics & fluids:** Read existing solver resources first (owner, 2026-08-01), verify which motion a mechanism reads, test contact resolution at two rates, scope competing knobs by phase, and diagnose persistent failing cells as geometry or flow rather than sampling.
- **Performance:** Watch allocation and repeated pure work on immutable data in per-frame paths rather than raw arithmetic.
- **Evidence & searches:** Freeze everything a search's evidence hashes once it starts, and measure distinct populations separately before sharing a threshold.
- **Authored visible output:** Every authored visual choice should serve a clear functional or silhouette need, and displacement channels need lighting or contrast to reveal them. Record source, version, and license for imported assets.
