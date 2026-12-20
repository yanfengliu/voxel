import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { createStudioCatalog } from '../../tools/studio/catalog.js';
import { validateModelV1 } from '../../tools/studio/model.js';
import { buildRecipe, validateRecipeV1 } from '../../tools/studio/recipe.js';
import { REPOSITORY_ROOT_V1, repositorySourceFilesV1 } from './repo-source-roots.js';

/**
 * Gates derived from the blinded Task 2 ablation eval on `voxel` (work unit 38):
 * - Ban silent-skip test guards (`if (!existsSync(...)) return;`) in Studio tests.
 * - Ban test-side `writeFileSync` writing checked-in artifacts inside Studio tests.
 * - Keep every shared catalog recipe valid, deterministic, and passing `validateModelV1`.
 * - Keep `docs/policies/` within the 8 KiB budget and prevent pruned skill prose from returning.
 */

const SILENT_SKIP_EXISTS_PATTERN = /\bif\s*\(\s*!\s*(?:[A-Za-z_$][\w$]*\.)?existsSync\s*\([^)]*\)\s*\)\s*(?:\{\s*)?return\b/;
const WRITE_FILE_SYNC_PATTERN = /\bwriteFileSync\s*\(/;
const TEMP_DIR_SCOPED_PATTERN = /\b(?:mkdtempSync|tmpdir)\s*\(/;
const POLICIES_MAX_LF_BYTES = 8_192;

function findSilentSkipOffenders(source: string): string[] {
  const offenders: string[] = [];
  const normalized = source.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  lines.forEach((line, index) => {
    if (SILENT_SKIP_EXISTS_PATTERN.test(line)) {
      offenders.push(`line ${String(index + 1)}: ${line.trim()}`);
    }
  });
  return offenders;
}

function hasUnscopedWriteFileSync(source: string): boolean {
  return WRITE_FILE_SYNC_PATTERN.test(source) && !TEMP_DIR_SCOPED_PATTERN.test(source);
}

function sumMarkdownLfBytes(dirPath: string): number {
  if (!existsSync(dirPath)) return 0;
  let total = 0;
  for (const entry of readdirSync(dirPath)) {
    const child = join(dirPath, entry);
    if (statSync(child).isDirectory()) {
      total += sumMarkdownLfBytes(child);
    } else if (entry.endsWith('.md')) {
      const normalized = readFileSync(child, 'utf8').replace(/\r\n/g, '\n');
      total += Buffer.byteLength(normalized, 'utf8');
    }
  }
  return total;
}

describe('studio test hygiene (ablation failure-mode gates)', () => {
  it('scanner catches silent-skip existsSync guards and unscoped writeFileSync', () => {
    const badSilentSkip = "if (!existsSync('output/bridges.json')) return;";
    const okAssertion = "expect(existsSync('output/bridges.json')).toBe(true);";
    expect(findSilentSkipOffenders(badSilentSkip)).toHaveLength(1);
    expect(findSilentSkipOffenders(okAssertion)).toEqual([]);

    expect(hasUnscopedWriteFileSync("writeFileSync('output/bridges.json', '{}');")).toBe(true);
    expect(hasUnscopedWriteFileSync("const d = mkdtempSync(join(tmpdir(), 'x-')); writeFileSync(join(d, 'a'), '{}');")).toBe(false);
  });

  it('forbids silent-skip existsSync guards and checked-in writeFileSync across tools/studio tests', () => {
    const studioTests = repositorySourceFilesV1({ roots: ['tools'] })
      .filter((file) => file.path.startsWith('tools/studio/') && /\.(?:test|spec)\.ts$/.test(file.path));
    expect(studioTests.length).toBeGreaterThan(10);

    const silentSkips: string[] = [];
    const artifactWriters: string[] = [];
    for (const file of studioTests) {
      for (const hit of findSilentSkipOffenders(file.text)) {
        silentSkips.push(`${file.path}: ${hit}`);
      }
      if (hasUnscopedWriteFileSync(file.text)) {
        artifactWriters.push(file.path);
      }
    }

    expect(
      silentSkips,
      'Studio tests must never silently return when an expected file is missing; assert or build the fixture instead.',
    ).toEqual([]);
    expect(
      artifactWriters,
      'Studio tests must not call writeFileSync outside a temp directory (mkdtempSync/tmpdir); generate artifacts via scripts.',
    ).toEqual([]);
  });

  it('validates every shared catalog recipe and compiled model deterministically', () => {
    const catalog = createStudioCatalog();
    const parts = catalog.parts ?? {};
    const recipes = catalog.recipes ?? {};
    const entries = Object.values(recipes);
    expect(Object.keys(parts).length).toBeGreaterThan(0);
    expect(entries.length).toBeGreaterThan(10);

    for (const recipe of entries) {
      expect(validateRecipeV1(recipe), `recipe ${recipe.id} failed schema validation`).toEqual([]);
      const first = buildRecipe(recipe, parts, recipes);
      const second = buildRecipe(recipe, parts, recipes);
      expect(validateModelV1(first.model), `compiled model ${recipe.id} failed validateModelV1`).toEqual([]);
      expect(second.model.voxels, `recipe ${recipe.id} build must be deterministic`).toEqual(first.model.voxels);
    }
  });

  it('keeps docs/policies within 8 KiB and prevents pruned ablation-failed skills from returning', () => {
    const policiesBytes = sumMarkdownLfBytes(join(REPOSITORY_ROOT_V1, 'docs', 'policies'));
    expect(policiesBytes).toBeGreaterThan(0);
    expect(policiesBytes).toBeLessThanOrEqual(POLICIES_MAX_LF_BYTES);
    expect(
      existsSync(join(REPOSITORY_ROOT_V1, 'docs', 'skills', 'create-diverse-voxel-assets')),
      'docs/skills/create-diverse-voxel-assets failed the blinded Task 2 ablation (-26.0 median pts) and must stay deleted.',
    ).toBe(false);
  });
});
