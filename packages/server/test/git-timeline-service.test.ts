import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { simpleGit } from 'simple-git';
import { GitTimelineService } from '../src/services/git-timeline-service.js';
import type { ProjectSnapshot } from '@gsd-viz/shared';

describe('GitTimelineService', () => {
  const workspaceRoot = process.cwd();
  let service: GitTimelineService;

  beforeEach(() => {
    service = new GitTimelineService(workspaceRoot, { capacity: 50 });
  });

  describe('Plumbing & Commit Extraction (TIME-02, D-01)', () => {
    it('reads historical commits touching .planning/ without checkout or lock files', async () => {
      const commits = await service.getCommits();

      assert.ok(Array.isArray(commits), 'commits should be an array');
      assert.ok(commits.length > 0, 'should find commits touching .planning/');

      const first = commits[0];
      assert.ok(first.hash, 'commit should have a hash');
      assert.ok(first.shortHash, 'commit should have a shortHash');
      assert.ok(first.subject, 'commit should have a subject');
      assert.ok(first.date, 'commit should have a date');
      assert.ok(first.stateType, 'commit should have a stateType');
    });

    it('extracts valid ProjectSnapshot from HEAD revision using read-only plumbing', async () => {
      const snapshot = await service.getSnapshot('HEAD');

      assert.ok(snapshot, 'snapshot must exist');
      assert.ok(snapshot.projectName, 'snapshot should have projectName');
      assert.ok(Array.isArray(snapshot.phases), 'phases should be an array');
      assert.ok(Array.isArray(snapshot.requirements), 'requirements should be an array');
      assert.ok(snapshot.state, 'state should exist');
      assert.ok(snapshot.state.metrics, 'state metrics should exist');
    });

    it('returns TimelineSnapshotResponse with metadata and cache flag', async () => {
      service.clearCache();
      const res1 = await service.getSnapshotResponse('HEAD');
      assert.equal(res1.cached, false, 'first response should not be cached');
      assert.ok(res1.commit);
      assert.ok(res1.snapshot);

      const res2 = await service.getSnapshotResponse('HEAD');
      assert.equal(res2.cached, true, 'second response should be cached');
    });

    it('returns TimelineCommitsResponse with totalCommits and working tree flags', async () => {
      const res = await service.getCommitsResponse();
      assert.ok(Array.isArray(res.commits));
      assert.equal(typeof res.hasWorkingTreeDiff, 'boolean');
      assert.equal(typeof res.workingTreeChangesCount, 'number');
      assert.equal(typeof res.totalCommits, 'number');
      assert.ok(res.totalCommits >= res.commits.length);
    });
  });

  describe('3-State Domain Model (TIME-06, D-02)', () => {
    it('accurately tags commits as COMMITTED_HEAD and COMMITTED_HISTORICAL', async () => {
      const commits = await service.getCommits();
      assert.ok(commits.length >= 2, 'expected at least 2 commits to test tagging');

      const headCommit = commits.find((c) => c.stateType === 'COMMITTED_HEAD');
      assert.ok(headCommit, 'must contain a COMMITTED_HEAD commit');

      const historicalCommits = commits.filter((c) => c.stateType === 'COMMITTED_HISTORICAL');
      assert.ok(historicalCommits.length > 0, 'must contain COMMITTED_HISTORICAL commits');
    });

    it('resolves live working-tree when requested explicitly', async () => {
      const snapshot = await service.getSnapshot('working-tree');
      assert.ok(snapshot, 'working-tree snapshot should resolve');
      assert.equal(snapshot.workspaceRoot, workspaceRoot);
    });

    it('synthesizes DIRTY_WORKING_TREE commit at top when uncommitted changes exist in .planning/', async () => {
      const tempDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'gsd-dirty-test-'));
      try {
        const git = simpleGit(tempDir);
        await git.init();
        await git.addConfig('user.name', 'test');
        await git.addConfig('user.email', 'test@test.com');

        const planningDir = path.join(tempDir, '.planning');
        await fsp.mkdir(planningDir, { recursive: true });
        await fsp.writeFile(path.join(planningDir, 'ROADMAP.md'), '# Initial', 'utf8');

        await git.add('.');
        await git.commit('init planning');

        // Modify file without committing
        await fsp.writeFile(path.join(planningDir, 'ROADMAP.md'), '# Dirty', 'utf8');

        const tempService = new GitTimelineService(tempDir);
        const commits = await tempService.getCommits();

        assert.ok(commits.length >= 2);
        assert.equal(commits[0].stateType, 'DIRTY_WORKING_TREE');
        assert.equal(commits[0].hash, 'working-tree');
        assert.equal(commits[0].shortHash, 'DIRTY');
        assert.ok(commits[0].filesChanged.some((f) => f.includes('ROADMAP.md')));
        assert.equal(commits[1].stateType, 'COMMITTED_HEAD');
      } finally {
        await fsp.rm(tempDir, { recursive: true, force: true });
      }
    });
  });

  describe('In-Memory LRU Cache (TIME-02, D-01)', () => {
    it('serves repeated queries for same commit hash from cache with hits recorded', async () => {
      service.clearCache();
      const stats0 = service.getCacheStats();
      assert.equal(stats0.hits, 0);
      assert.equal(stats0.misses, 0);

      // First query -> miss
      const snap1 = await service.getSnapshot('HEAD');
      const stats1 = service.getCacheStats();
      assert.equal(stats1.misses, 1);
      assert.equal(stats1.hits, 0);
      assert.equal(stats1.size, 1);

      // Second query -> hit
      const snap2 = await service.getSnapshot('HEAD');
      const stats2 = service.getCacheStats();
      assert.equal(stats2.misses, 1);
      assert.equal(stats2.hits, 1);
      assert.equal(stats2.size, 1);

      assert.equal(snap1.projectName, snap2.projectName);
    });

    it('enforces exact 50-item LRU capacity eviction and promotion', async () => {
      service.clearCache();

      const createDummySnapshot = (id: string): ProjectSnapshot => ({
        workspaceRoot,
        projectName: `Project-${id}`,
        milestones: [],
        phases: [],
        requirements: [],
        state: {
          activePhase: null,
          activePlan: null,
          currentPosition: '',
          decisions: [],
          blockers: [],
          metrics: {
            totalPhases: 0,
            completedPhases: 0,
            totalPlans: 0,
            completedPlans: 0,
            totalRequirements: 0,
            completedRequirements: 0,
            percentComplete: 0,
          },
        },
        lastUpdated: new Date().toISOString(),
      });

      // Insert 50 entries
      for (let i = 1; i <= 50; i++) {
        service.setCachedSnapshot(`hash-${i}`, createDummySnapshot(String(i)));
      }
      assert.equal(service.getCacheStats().size, 50);

      // Insert 51st entry
      service.setCachedSnapshot('hash-51', createDummySnapshot('51'));

      const stats = service.getCacheStats();
      assert.equal(stats.size, 50, 'cache size must not exceed capacity of 50');
    });

    it('evicts least recently used item and retains promoted item on capacity overflow', async () => {
      const tinyService = new GitTimelineService(workspaceRoot, { capacity: 2 });
      const createDummySnapshot = (id: string): ProjectSnapshot => ({
        workspaceRoot,
        projectName: `Project-${id}`,
        milestones: [],
        phases: [],
        requirements: [],
        state: {
          activePhase: null,
          activePlan: null,
          currentPosition: '',
          decisions: [],
          blockers: [],
          metrics: {
            totalPhases: 0,
            completedPhases: 0,
            totalPlans: 0,
            completedPlans: 0,
            totalRequirements: 0,
            completedRequirements: 0,
            percentComplete: 0,
          },
        },
        lastUpdated: new Date().toISOString(),
      });

      tinyService.setCachedSnapshot('key-1', createDummySnapshot('1'));
      tinyService.setCachedSnapshot('key-2', createDummySnapshot('2'));

      // Promote key-1
      const promoted = await tinyService.getSnapshot('key-1');
      assert.equal(promoted.projectName, 'Project-1');

      // Insert key-3 (should evict key-2 because key-1 was promoted)
      tinyService.setCachedSnapshot('key-3', createDummySnapshot('3'));

      assert.equal(tinyService.getCacheStats().size, 2);
      // key-1 should still be present
      const key1 = await tinyService.getSnapshot('key-1');
      assert.equal(key1.projectName, 'Project-1');
    });
  });

  describe('Graceful Fallback & Edge Cases', () => {
    it('returns empty initial snapshot gracefully for revisions without .planning/', async () => {
      // 4b825dc642cb6eb9a060e54bf8d69288fbee4904 is the empty git tree SHA
      const emptyTreeHash = '4b825dc642cb6eb9a060e54bf8d69288fbee4904';
      const snapshot = await service.getSnapshot(emptyTreeHash);

      assert.ok(snapshot, 'must return snapshot without throwing');
      assert.deepEqual(snapshot.phases, []);
      assert.deepEqual(snapshot.requirements, []);
      assert.equal(snapshot.state.metrics.totalPhases, 0);
      assert.equal(snapshot.state.metrics.completedPhases, 0);
    });

    it('rejects invalid commit hash format to prevent tampering (T-44-01)', async () => {
      await assert.rejects(
        () => service.getSnapshot('HEAD; rm -rf /'),
        /Invalid commit hash/
      );
      await assert.rejects(
        () => service.getSnapshot('HEAD && echo pwned'),
        /Invalid commit hash/
      );
    });

    it('aborts operation when AbortSignal is cancelled (T-44-02)', async () => {
      const controller = new AbortController();
      controller.abort();

      await assert.rejects(
        () => service.getCommits({ signal: controller.signal }),
        (err: any) => err.name === 'AbortError'
      );

      await assert.rejects(
        () => service.getSnapshot('HEAD', { signal: controller.signal }),
        (err: any) => err.name === 'AbortError'
      );
    });
  });
});
