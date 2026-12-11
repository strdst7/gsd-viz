import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {
  extractProjectSummary,
  scanWorkspaceRoots,
  IGNORED_DIRECTORIES,
} from '../src/services/project-scanner.js';
import { DiscoveredProjectSchema, ProjectScanResultSchema } from '@gsd-viz/shared';

describe('Project Scanner & Metadata Extraction Service (HUB-01, HUB-02)', () => {
  let testTempDir: string;

  before(async () => {
    testTempDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'gsd-viz-scanner-test-'));
  });

  after(async () => {
    if (testTempDir && fs.existsSync(testTempDir)) {
      await fsp.rm(testTempDir, { recursive: true, force: true });
    }
  });

  describe('extractProjectSummary (HUB-02)', () => {
    it('extracts metadata accurately from standard PROJECT.md and STATE.md', async () => {
      const projectDir = path.join(testTempDir, 'mock-project-1');
      const planningDir = path.join(projectDir, '.planning');
      await fsp.mkdir(planningDir, { recursive: true });

      const projectMd = `# Acme Route Navigator

## What This Is
A GPS route navigator.

## Core Value
Get users from A to B with zero tracking.

## Current Milestone: v1.0 Launch
`;

      const stateMd = `---
milestone: v1.0
milestone_name: Launch Edition
current_phase: 3
current_phase_name: Turn Guidance
status: in_progress
last_activity: 2026-11-10
progress:
  total_phases: 6
  completed_phases: 2
  total_plans: 8
  completed_plans: 4
  percent: 33
---

# Project State
`;

      await fsp.writeFile(path.join(planningDir, 'PROJECT.md'), projectMd, 'utf8');
      await fsp.writeFile(path.join(planningDir, 'STATE.md'), stateMd, 'utf8');

      const summary = await extractProjectSummary(projectDir);

      // Verify schema conformance
      const validated = DiscoveredProjectSchema.parse(summary);
      assert.equal(validated.name, 'Acme Route Navigator');
      assert.equal(validated.coreValue, 'Get users from A to B with zero tracking.');
      assert.equal(validated.milestone, 'v1.0');
      assert.equal(validated.currentPhase, 'Phase 3 (Turn Guidance)');
      assert.equal(validated.status, 'in_progress');
      assert.equal(validated.lastActivity, '2026-11-10');
      assert.equal(validated.progress.phases, 6);
      assert.equal(validated.progress.completedPhases, 2);
      assert.equal(validated.progress.plans, 8);
      assert.equal(validated.progress.completedPlans, 4);
      assert.equal(validated.progress.percent, 33);
      assert.ok(validated.path.includes('mock-project-1'));
      assert.ok(validated.planningPath.endsWith('.planning'));
    });

    it('falls back gracefully when PROJECT.md and STATE.md are missing or empty', async () => {
      const projectDir = path.join(testTempDir, 'empty-project');
      const planningDir = path.join(projectDir, '.planning');
      await fsp.mkdir(planningDir, { recursive: true });

      const summary = await extractProjectSummary(projectDir);
      const validated = DiscoveredProjectSchema.parse(summary);

      assert.equal(validated.name, 'empty-project');
      assert.equal(validated.milestone, 'Unknown');
      assert.equal(validated.status, 'active');
      assert.equal(validated.progress.percent, 0);
      assert.equal(validated.coreValue, undefined);
      assert.equal(validated.currentPhase, undefined);
    });

    it('handles alternative markdown headings and body text styles in STATE.md', async () => {
      const projectDir = path.join(testTempDir, 'alt-style-project');
      const planningDir = path.join(projectDir, '.planning');
      await fsp.mkdir(planningDir, { recursive: true });

      const projectMd = `**Legacy Tool**
**Core Value:** Fast performance with low footprint.
`;

      const stateMd = `
# Project State
**Current milestone:** v2.0-beta
Phase: 4 — Security Hardening
Status: completed
Last activity: 2026-10-15
Progress: [████████░░] 80%
Phases: 4 / 5
`;

      await fsp.writeFile(path.join(planningDir, 'PROJECT.md'), projectMd, 'utf8');
      await fsp.writeFile(path.join(planningDir, 'STATE.md'), stateMd, 'utf8');

      const summary = await extractProjectSummary(projectDir);
      const validated = DiscoveredProjectSchema.parse(summary);

      assert.equal(validated.name, 'Legacy Tool');
      assert.equal(validated.coreValue, 'Fast performance with low footprint.');
      assert.equal(validated.milestone, 'v2.0-beta');
      assert.equal(validated.currentPhase, 'Phase 4');
      assert.equal(validated.status, 'completed');
      assert.equal(validated.progress.percent, 80);
      assert.equal(validated.progress.completedPhases, 4);
      assert.equal(validated.progress.phases, 5);
    });
  });

  describe('scanWorkspaceRoots (HUB-01)', () => {
    let scanTreeRoot: string;

    before(async () => {
      scanTreeRoot = path.join(testTempDir, 'scan-workspace-tree');
      await fsp.mkdir(scanTreeRoot, { recursive: true });

      // Structure:
      // scanTreeRoot/
      // ├── proj-a/ (.planning/)
      // ├── apps/
      // │   ├── proj-b/ (.planning/)
      // │   └── sub-apps/
      // │       └── proj-c/ (.planning/) -> depth 3
      // ├── deep/ (depth 1)
      // │   └── level2/ (depth 2)
      // │       └── level3/ (depth 3)
      // │           └── level4/ (depth 4)
      // │               └── deep-proj/ (.planning/) -> depth 5
      // ├── node_modules/ (should be skipped!)
      // │   └── ignored-proj/ (.planning/)
      // └── .git/ (should be skipped!)
      //     └── ignored-git/ (.planning/)

      // 1. proj-a
      await fsp.mkdir(path.join(scanTreeRoot, 'proj-a', '.planning'), { recursive: true });
      await fsp.writeFile(
        path.join(scanTreeRoot, 'proj-a', '.planning', 'PROJECT.md'),
        '# Project Alpha',
        'utf8'
      );

      // 2. apps/proj-b
      await fsp.mkdir(path.join(scanTreeRoot, 'apps', 'proj-b', '.planning'), { recursive: true });
      await fsp.writeFile(
        path.join(scanTreeRoot, 'apps', 'proj-b', '.planning', 'PROJECT.md'),
        '# Project Beta',
        'utf8'
      );

      // 3. apps/sub-apps/proj-c
      await fsp.mkdir(path.join(scanTreeRoot, 'apps', 'sub-apps', 'proj-c', '.planning'), {
        recursive: true,
      });
      await fsp.writeFile(
        path.join(scanTreeRoot, 'apps', 'sub-apps', 'proj-c', '.planning', 'PROJECT.md'),
        '# Project Gamma',
        'utf8'
      );

      // 4. deep-proj at depth 5
      await fsp.mkdir(
        path.join(scanTreeRoot, 'deep', 'level2', 'level3', 'level4', 'deep-proj', '.planning'),
        { recursive: true }
      );
      await fsp.writeFile(
        path.join(
          scanTreeRoot,
          'deep',
          'level2',
          'level3',
          'level4',
          'deep-proj',
          '.planning',
          'PROJECT.md'
        ),
        '# Deep Project',
        'utf8'
      );

      // 5. node_modules ignored
      await fsp.mkdir(path.join(scanTreeRoot, 'node_modules', 'ignored-proj', '.planning'), {
        recursive: true,
      });

      // 6. .git ignored
      await fsp.mkdir(path.join(scanTreeRoot, '.git', 'ignored-git', '.planning'), {
        recursive: true,
      });
    });

    it('scans with default maxDepth (3) and discovers reachable projects while ignoring node_modules and .git', async () => {
      const result = await scanWorkspaceRoots(scanTreeRoot, { maxDepth: 3 });

      // Verify schema conformance
      const validated = ProjectScanResultSchema.parse(result);
      const projectNames = validated.projects.map((p) => p.name).sort();

      // Proj Alpha (depth 1), Proj Beta (depth 2), Proj Gamma (depth 3) should be found
      assert.ok(projectNames.includes('Project Alpha'), 'Must discover Project Alpha');
      assert.ok(projectNames.includes('Project Beta'), 'Must discover Project Beta');
      assert.ok(projectNames.includes('Project Gamma'), 'Must discover Project Gamma');

      // deep-proj at depth 5 should NOT be found with depth 3
      assert.ok(
        !projectNames.includes('Deep Project'),
        'Deep Project at depth 5 must not be included when maxDepth=3'
      );

      // node_modules and .git must be completely excluded
      assert.ok(
        !validated.projects.some((p) => p.path.includes('node_modules')),
        'Must ignore node_modules'
      );
      assert.ok(!validated.projects.some((p) => p.path.includes('.git')), 'Must ignore .git');
    });

    it('finds deeper projects when maxDepth is increased up to 5', async () => {
      const result = await scanWorkspaceRoots(scanTreeRoot, { maxDepth: 5 });
      const names = result.projects.map((p) => p.name);

      assert.ok(names.includes('Deep Project'), 'Should discover Deep Project when maxDepth=5');
    });

    it('caps maxDepth at 5 even if a higher number is requested (Mitigation T-12-01)', async () => {
      // Create a project at depth 7: level1/2/3/4/5/6/proj-7
      await fsp.mkdir(
        path.join(
          scanTreeRoot,
          'deep',
          'level2',
          'level3',
          'level4',
          'level5',
          'level6',
          'proj-7',
          '.planning'
        ),
        { recursive: true }
      );
      await fsp.writeFile(
        path.join(
          scanTreeRoot,
          'deep',
          'level2',
          'level3',
          'level4',
          'level5',
          'level6',
          'proj-7',
          '.planning',
          'PROJECT.md'
        ),
        '# Proj 7',
        'utf8'
      );

      // Request maxDepth: 10 - must cap at 5
      const result = await scanWorkspaceRoots(scanTreeRoot, { maxDepth: 10 });
      const names = result.projects.map((p) => p.name);
      assert.ok(!names.includes('Proj 7'), 'Projects beyond depth 5 must be excluded due to cap');
    });

    it('handles non-existent or invalid root directory gracefully with clear error', async () => {
      await assert.rejects(
        async () => {
          await scanWorkspaceRoots(path.join(testTempDir, 'does-not-exist'));
        },
        /Cannot scan root/
      );
    });

    it('handles symlink loops without infinite recursion (Mitigation T-12-02)', async () => {
      const symlinkRoot = path.join(testTempDir, 'symlink-test-root');
      const dirA = path.join(symlinkRoot, 'dirA');
      await fsp.mkdir(dirA, { recursive: true });

      try {
        // Try creating circular symlink dirA/loop -> dirA
        fs.symlinkSync(dirA, path.join(dirA, 'loop'), 'junction');
      } catch {
        // If symlink creation fails due to Windows privileges, skip this specific check
        return;
      }

      // Should complete quickly and terminate without stack overflow
      const result = await scanWorkspaceRoots(symlinkRoot, { maxDepth: 4 });
      assert.ok(result.scannedCount >= 1);
    });

    it('contains all standard ignored directories in IGNORED_DIRECTORIES set', () => {
      assert.ok(IGNORED_DIRECTORIES.has('node_modules'));
      assert.ok(IGNORED_DIRECTORIES.has('.git'));
      assert.ok(IGNORED_DIRECTORIES.has('.cache'));
      assert.ok(IGNORED_DIRECTORIES.has('dist'));
      assert.ok(IGNORED_DIRECTORIES.has('build'));
      assert.ok(IGNORED_DIRECTORIES.has('.turbo'));
      assert.ok(IGNORED_DIRECTORIES.has('.next'));
    });
  });
});
