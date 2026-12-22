# Supply chain and artifact record

Status: updated 2026-08-04 against `voxel@1.0.0`. The October 31 audit and November 6 fixture font note cover `voxel@1.3.0`. The Vite row and latest audit note were updated on 2026-12-21.

This is the E-05 record: what this package redistributes, under what terms, and which checks hold each claim. Every figure about npm packages here is produced by `npm run test:supply-chain`, which runs inside `npm run verify`, and the figures for the one vendored file outside npm, the oak fixture's font, are held by `fixtures/oak-ecosystem-consumer/oak-browser-font.test.ts`, which runs there too. Nothing below is asserted by hand.

## What the tarball redistributes

**No third-party code.** The package declares zero runtime dependencies. That is
the load-bearing fact this whole record rests on: the published tarball contains
only this repository's own emitted ESM and declarations, so there is no upstream
code to attribute, no upstream notice to carry, and no transitive runtime tree to
audit. `test:supply-chain` pins the count at zero, because adding a runtime
dependency is a licensing decision rather than an implementation detail and
should fail a gate rather than surface at release.

`three` and `@types/three` are **optional peer dependencies**. The consumer
installs and owns them; this package never bundles or re-exports Three.js source.
The gate pins both the peer relationship and its optionality, since a portable
consumer of `voxel` and `voxel/meshing` must be able to install neither.

## Licensing

This package is MIT (`LICENSE`). No file in `src/` carries a third-party
copyright notice, an SPDX header, or an "adapted from" attribution, because no
external source was vendored.

The mesher is original work. The selection ADR records that no external candidate
reached benchmarking, so `voxel.greedy-opaque` carries no upstream provenance or
redistribution obligation. There are no imported shaders, textures, models, or
sample assets in the package. A sibling repository's
asset is not automatically appropriate for a reusable engine package; if one is
ever imported, its source, version, license, and redistribution terms belong in
this document before it ships.

One imported asset lives outside the package, in a test fixture: the oak case study's HUD typeface, `fixtures/oak-ecosystem-consumer/fonts/SourceSans3VF-Upright.woff2` (added 2026-11-06). It is Source Sans 3, variable, upright, Version 3.052, © 2023 Adobe, with Reserved Font Name 'Source', under the SIL Open Font License 1.1, whose text is beside it in `fonts/OFL.txt`; the font's own name table says all of that. It is Adobe's release file unmodified: Adobe's tag `3.052R` of `adobe-fonts/source-sans` holds `WOFF2/VF/SourceSans3VF-Upright.ttf.woff2` as Git blob `96cc9fd06ceb275ec3d6103ad97c5647212c88c5`, 170,188 bytes, the same blob as this file, compared through GitHub's tree listing on 2026-11-06. The copy itself was taken from streamlit 1.57.0's installed package (`streamlit/static/static/media/SourceSansVF-Upright.ttf.BsWL4Kly.woff2`), byte-identical. Its SHA-256 is `5f16566f7a40d39b339ad26be151fa5a1ab1f0c2574c7a2e619765584a1acbd8`. The tarball carries only `dist`, so npm never ships it. The repository does, which OFL 1.1 allows for an unmodified copy with its copyright notice and licence and not sold on its own. `test:supply-chain` walks npm packages only, so `oak-browser-font.test.ts` is the check that holds this file's size, hash and licence.

The 14 direct development dependencies tabulated below are MIT or Apache-2.0, and none of them is redistributed. The gate sweeps wider than that table: it checks every installed package — 145 of them on the machine this was last run against — and fails on an unknown or non-permissive license. Three build-time-only packages sit outside the permissive set and carry recorded exceptions naming their exact declared license, so a version that relicenses fails the gate rather than inheriting an old exception: `lightningcss` and whichever one of its eleven platform binaries the machine installed, both MPL-2.0, and `minimatch`, BlueOak-1.0.0. None of the three is redistributed either, because the packed tarball carries only `dist`. `@dimforge/rapier3d-compat` is used only by the headless Machine Works and Windmill consumer fixtures to generate committed numeric pose replays through their shared fixture-private exact-sidecar adapter; `src/`, `dist`, and the package tarball do not import or include its JS/WASM implementation. Its source is the npm registry package locked at `0.19.3`, its declared license is Apache-2.0, the lockfile records registry integrity, and generation tests bind each trace to SHA-256 input and final hashes.

| Dependency | Version | License |
| --- | --- | --- |
| `@dimforge/rapier3d-compat` | 0.19.3 | Apache-2.0 |
| `@eslint/js` | 10.0.1 | MIT |
| `@playwright/test` | 1.59.1 | Apache-2.0 |
| `@types/node` | 22.14.1 | MIT |
| `@types/three` | 0.185.0 | MIT |
| `eslint` | 10.7.0 | MIT |
| `globals` | 17.7.0 | MIT |
| `three` | 0.185.1 | MIT |
| `typescript` | 5.9.3 | Apache-2.0 |
| `typescript-5-7` (`typescript@5.7.3`) | 5.7.3 | Apache-2.0 |
| `typescript-6-0` (`typescript@6.0.3`) | 6.0.3 | Apache-2.0 |
| `typescript-eslint` | 8.63.0 | MIT |
| `vite` | 8.1.7 | MIT |
| `vitest` | 4.1.10 | MIT |

## Audits

Both audits npm supports run on every `verify`, and both reported zero findings on 2026-08-04 at `voxel@1.0.0`:

- **runtime-only** (`npm audit --omit=dev`) — the surface a consumer actually
  installs. With no runtime dependencies this is necessarily empty, which is the
  point.
- **full** (`npm audit`) — the development surface, which can still compromise a
  release through the toolchain that builds it.

That run followed one that did not. Earlier the same day the full audit blocked on GHSA-rgw5-rvv9-x895 against a `brace-expansion` the tree had carried unchanged since 2026-07-31: a newly published advisory, not a dependency change. This is the closing note below happening rather than an exception to it, and it is why the date above is a fact about one run and not a property of the tree.

It happened again at `voxel@1.3.0`. Five advisories published on 2026-10-20 and 2026-10-21 cover `vite` 8.0.0 to 8.1.5: GHSA-698v-4r3x-3vcv, GHSA-r825-w8mm-5pxw, GHSA-587h-7wmj-h5pm (high), GHSA-9jrq-w75r-8gcw and GHSA-rq7h-c2jc-7f22. Each names 8.1.6 as the first patched release on that line, so 8.1.6 is the lowest release above 8.1.4 that clears all five. On 2026-10-31 `vite` moved from 8.1.4 to 8.1.6. In the lockfile only the `vite` entry and the root's `vite` pin changed. That day the full audit reported 13 moderate findings and no high or critical one: two advisories against `@vitest/mocker` under `vitest`, and one against `minimatch` under `eslint` and `typescript-eslint`.

The December 2026 audit blocked on `vite` 8.1.6 and `cross-spawn` 7.0.6. Vite moved to 8.1.7 on the same patch line. It requires `rolldown` ~1.1.7, so the lock now selects 1.1.8 and its matching platform bindings. ESLint already accepts `cross-spawn` 7.1.2. Only its lock entry changed.

High and critical findings block. `npm audit` exits non-zero whenever it finds anything at all, so its exit code cannot distinguish "vulnerable" from "failed to run"; the gate parses the JSON report and treats a missing report as the real failure. [The support policy](../policies/support.md) permits a documented exception for a blocking finding, carrying owner, rationale, mitigation, and expiration; that is deliberately not a command-line flag, so granting one means editing the severity list in a reviewed commit.

## Artifact inspection

These gates already existed and are listed here because E-05 requires the
inspection, not a second implementation of it:

- **Packed contents and size** — `test:core-only-package` bounds the tarball to
  emitted ESM and declarations under hard 350,000-byte packed and 1,700,000-byte
  unpacked ceilings.
- **Source maps** — map files and directives are disabled, so the tarball is
  self-consistent and ships no path from a developer's machine.
- **Declarations** — `test:api` pins a hash per public declaration, so a change
  to the public surface cannot land unreviewed.
- **Worker URLs** — `test:mesh-worker-package` resolves and imports the packed
  worker offline, without Three.js, proving the packaged worker needs no network
  and no renderer.
- **Three externalization** — `test:three-package` resolves `voxel/three`,
  `three`, and `@types/three` in one consumer and typechecks them, proving Three
  is external to the build and that exactly one runtime instance is present.

## Reproducing

```
npm run test:supply-chain
```

Expected output at `voxel@1.0.0`:

```
[supply-chain] 0 runtime dependencies; @types/three and three optional peers; 14 direct dev dependencies and all 145 installed packages permissively licensed (3 recorded build-time exceptions); runtime-only audit 0 findings, full audit 0 findings, none high or critical
```

Which `lightningcss` platform binary is installed is machine-dependent — npm installs exactly one of eleven, chosen by the machine — so a Linux run covers a different binary than the Windows run above. The figures here were measured on Windows; the gate recomputes them on every run rather than comparing against anything recorded here.

Re-run before any release candidate. The audit result is a claim about a moment in time: advisories are published against versions that have not changed, so a green audit at `1.0.0` says nothing about the same tree next month, which is why this runs in `verify` rather than being recorded here once.
