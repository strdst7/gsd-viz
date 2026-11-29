import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  useProjectStore,
  useActiveSnapshot,
  useIsTimeTraveling,
  getClientSnapshotCache,
  clearClientSnapshotCache,
} from '../src/store/project-store.ts';
import type {
  ProjectSnapshot,
  TimelineCommitItem,
  TimelineCommitsResponse,
  TimelineSnapshotResponse,
} from '@gsd-viz/shared';

describe('Timeline Scrubber Store Slice & Client LRU Cache (Phase 45 / TIME-01, TIME-04)', () => {
  const originalFetch = globalThis.fetch;

  const mockLiveSnapshot: ProjectSnapshot = {
    workspaceRoot: '/test',
    projectName: 'gsd-viz-live',
    lastUpdated: '2026-11-29T12:00:00Z',
    milestones: [],
    phases: [
      {
        number: 1,
        name: 'Phase 1',
        slug: '01-phase-1',
        status: 'completed',
        requirements: [],
        plans: [],
      },
      {
        number: 2,
        name: 'Phase 2',
        slug: '02-phase-2',
        status: 'in-progress',
        requirements: [],
        plans: [],
      },
    ],
    requirements: [],
    state: {
      activePhase: '02-phase-2',
      activePlan: null,
      decisions: [],
      blockers: [],
      metrics: {
        totalPhases: 2,
        completedPhases: 1,
        totalPlans: 0,
        completedPlans: 0,
        totalRequirements: 0,
        completedRequirements: 0,
        percentComplete: 50,
      },
    },
  };

  const mockHistoricalSnapshotA: ProjectSnapshot = {
    workspaceRoot: '/test',
    projectName: 'gsd-viz-history-a',
    lastUpdated: '2026-11-20T10:00:00Z',
    milestones: [],
    phases: [
      {
        number: 1,
        name: 'Phase 1',
        slug: '01-phase-1',
        status: 'completed',
        requirements: [],
        plans: [],
      },
    ],
    requirements: [],
    state: {
      activePhase: '01-phase-1',
      activePlan: null,
      decisions: [],
      blockers: [],
      metrics: {
        totalPhases: 1,
        completedPhases: 1,
        totalPlans: 0,
        completedPlans: 0,
        totalRequirements: 0,
        completedRequirements: 0,
        percentComplete: 100,
      },
    },
  };

  const mockHistoricalSnapshotB: ProjectSnapshot = {
    workspaceRoot: '/test',
    projectName: 'gsd-viz-history-b',
    lastUpdated: '2026-11-10T10:00:00Z',
    milestones: [],
    phases: [],
    requirements: [],
    state: {
      activePhase: null,
      activePlan: null,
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
  };

  const commitOldest: TimelineCommitItem = {
    hash: 'sha-oldest-1111',
    shortHash: '1111111',
    author: 'Dev',
    date: '2026-11-10T10:00:00Z',
    subject: 'feat(01): initial commit',
    stateType: 'COMMITTED_HISTORICAL',
    filesChanged: ['.planning/ROADMAP.md'],
  };

  const commitMid: TimelineCommitItem = {
    hash: 'sha-mid-2222',
    shortHash: '2222222',
    author: 'Dev',
    date: '2026-11-20T10:00:00Z',
    subject: 'feat(02): phase 2 setup',
    stateType: 'COMMITTED_HISTORICAL',
    filesChanged: ['.planning/STATE.md'],
  };

  const commitHead: TimelineCommitItem = {
    hash: 'sha-head-3333',
    shortHash: '3333333',
    author: 'Dev',
    date: '2026-11-29T12:00:00Z',
    subject: 'feat(45): live HEAD',
    stateType: 'COMMITTED_HEAD',
    filesChanged: ['.planning/STATE.md'],
  };

  beforeEach(() => {
    clearClientSnapshotCache();
    useProjectStore.getState().exitTimeTravel();
    useProjectStore.getState().setSnapshot(mockLiveSnapshot);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    useProjectStore.getState().exitTimeTravel();
  });

  test('fetchTimelineCommits fetches from GET /api/timeline/commits and normalizes to chronological order', async () => {
    // API returns newest first (git log order)
    const mockApiResponse: TimelineCommitsResponse = {
      commits: [commitHead, commitMid, commitOldest],
      hasWorkingTreeDiff: false,
      workingTreeChangesCount: 0,
      totalCommits: 3,
      timestamp: '2026-11-29T12:00:00Z',
    };

    globalThis.fetch = async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/timeline/commits')) {
        return new Response(JSON.stringify(mockApiResponse), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response('Not found', { status: 404 });
    };

    await useProjectStore.getState().fetchTimelineCommits();

    const commits = useProjectStore.getState().timelineCommits;
    assert.equal(commits.length, 3);
    // Chronological normalization: oldest first (index 0), HEAD last (index 2)
    assert.equal(commits[0].hash, 'sha-oldest-1111');
    assert.equal(commits[1].hash, 'sha-mid-2222');
    assert.equal(commits[2].hash, 'sha-head-3333');
    assert.equal(useProjectStore.getState().timelineLoading, false);
    assert.equal(useProjectStore.getState().timelineError, null);
  });

  test('scrubToCommit updates activeCommitHash and projects historical snapshot via useActiveSnapshot()', async () => {
    let requestedHash = '';

    globalThis.fetch = async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/timeline/snapshot/sha-mid-2222')) {
        requestedHash = 'sha-mid-2222';
        const response: TimelineSnapshotResponse = {
          commit: commitMid,
          snapshot: mockHistoricalSnapshotA,
          cached: false,
        };
        return new Response(JSON.stringify(response), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response('Not found', { status: 404 });
    };

    assert.equal(useIsTimeTraveling(), false);
    assert.equal(useActiveSnapshot()?.projectName, 'gsd-viz-live');

    await useProjectStore.getState().scrubToCommit('sha-mid-2222');

    assert.equal(requestedHash, 'sha-mid-2222');
    assert.equal(useProjectStore.getState().activeCommitHash, 'sha-mid-2222');
    assert.equal(useIsTimeTraveling(), true);

    // useActiveSnapshot() now projects historical snapshot
    const active = useActiveSnapshot();
    assert.ok(active);
    assert.equal(active.projectName, 'gsd-viz-history-a');
    assert.equal(active.phases.length, 1);
  });

  test('client LRU cache serves cached snapshots on second access without redundant network fetch', async () => {
    let networkFetchCount = 0;

    globalThis.fetch = async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/timeline/snapshot/sha-oldest-1111')) {
        networkFetchCount++;
        const response: TimelineSnapshotResponse = {
          commit: commitOldest,
          snapshot: mockHistoricalSnapshotB,
          cached: false,
        };
        return new Response(JSON.stringify(response), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response('Not found', { status: 404 });
    };

    // First scrub: misses cache and triggers fetch
    await useProjectStore.getState().scrubToCommit('sha-oldest-1111');
    assert.equal(networkFetchCount, 1);
    assert.equal(useActiveSnapshot()?.projectName, 'gsd-viz-history-b');
    assert.equal(getClientSnapshotCache().size, 1);

    // Second scrub to null/live
    await useProjectStore.getState().scrubToCommit(null);
    assert.equal(useActiveSnapshot()?.projectName, 'gsd-viz-live');

    // Third scrub to same commit: must be served from client LRU cache without network fetch
    await useProjectStore.getState().scrubToCommit('sha-oldest-1111');
    assert.equal(networkFetchCount, 1, 'Should not have made a second network request');
    assert.equal(useActiveSnapshot()?.projectName, 'gsd-viz-history-b');
  });

  test('client LRU cache bounds memory to 50 snapshots with oldest eviction', async () => {
    const cache = getClientSnapshotCache();
    assert.equal(cache.size, 0);

    // Mock fetch that generates unique snapshots
    globalThis.fetch = async (input: RequestInfo | URL) => {
      const hash = String(input).split('/').pop() || 'unknown';
      const response: TimelineSnapshotResponse = {
        commit: { ...commitOldest, hash },
        snapshot: { ...mockHistoricalSnapshotB, projectName: `snapshot-${hash}` },
        cached: false,
      };
      return new Response(JSON.stringify(response), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    // Populate 52 snapshots into cache
    for (let i = 1; i <= 52; i++) {
      await useProjectStore.getState().scrubToCommit(`commit-${i}`);
    }

    assert.equal(cache.size, 50, 'LRU cache must be strictly bounded at 50 snapshots');
    assert.equal(cache.has('commit-1'), false, 'Oldest item commit-1 must be evicted');
    assert.equal(cache.has('commit-2'), false, 'Oldest item commit-2 must be evicted');
    assert.equal(cache.has('commit-52'), true, 'Newest item commit-52 must be cached');
  });

  test('stepCommit navigates chronologically and exitTimeTravel resets to live state', async () => {
    const commits = [commitOldest, commitMid, commitHead];
    useProjectStore.getState().setTimelineCommits(commits);

    globalThis.fetch = async (input: RequestInfo | URL) => {
      const url = String(input);
      let snapshot = mockHistoricalSnapshotB;
      if (url.includes(commitMid.hash)) snapshot = mockHistoricalSnapshotA;
      if (url.includes(commitHead.hash)) snapshot = mockLiveSnapshot;

      const response: TimelineSnapshotResponse = {
        commit: commitMid,
        snapshot,
        cached: false,
      };
      return new Response(JSON.stringify(response), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    // Initially at live HEAD (activeCommitHash is null)
    assert.equal(useProjectStore.getState().activeCommitHash, null);

    // Step backward: goes to commitMid (index 1)
    useProjectStore.getState().stepCommit('prev');
    assert.equal(useProjectStore.getState().activeCommitHash, commitMid.hash);

    // Step backward again: goes to commitOldest (index 0)
    useProjectStore.getState().stepCommit('prev');
    assert.equal(useProjectStore.getState().activeCommitHash, commitOldest.hash);

    // Step backward at beginning: stays at commitOldest
    useProjectStore.getState().stepCommit('prev');
    assert.equal(useProjectStore.getState().activeCommitHash, commitOldest.hash);

    // Step forward: goes to commitMid
    useProjectStore.getState().stepCommit('next');
    assert.equal(useProjectStore.getState().activeCommitHash, commitMid.hash);

    // Step forward: goes to commitHead
    useProjectStore.getState().stepCommit('next');
    assert.equal(useProjectStore.getState().activeCommitHash, commitHead.hash);

    // Step forward past HEAD: exits time travel to live working-tree
    useProjectStore.getState().stepCommit('next');
    assert.equal(useProjectStore.getState().activeCommitHash, null);
    assert.equal(useIsTimeTraveling(), false);
    assert.equal(useActiveSnapshot()?.projectName, 'gsd-viz-live');
  });

  test('AbortController cancels superseded fast-scrub requests without race condition overwrites', async () => {
    let requestCount = 0;

    globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      requestCount++;
      const url = String(input);
      const isSlow = url.includes('slow-commit');

      if (isSlow) {
        // Simulate slow network response
        await new Promise((resolve, reject) => {
          const timeout = setTimeout(resolve, 80);
          init?.signal?.addEventListener('abort', () => {
            clearTimeout(timeout);
            const err = new Error('The operation was aborted');
            err.name = 'AbortError';
            reject(err);
          });
        });
        const resp: TimelineSnapshotResponse = {
          commit: { ...commitOldest, hash: 'slow-commit' },
          snapshot: { ...mockHistoricalSnapshotB, projectName: 'SLOWER_STALE_SNAPSHOT' },
          cached: false,
        };
        return new Response(JSON.stringify(resp));
      }

      // Fast request
      const resp: TimelineSnapshotResponse = {
        commit: { ...commitOldest, hash: 'fast-commit' },
        snapshot: { ...mockHistoricalSnapshotA, projectName: 'FASTER_LATEST_SNAPSHOT' },
        cached: false,
      };
      return new Response(JSON.stringify(resp));
    };

    // Trigger slow scrub followed immediately by fast scrub
    const p1 = useProjectStore.getState().scrubToCommit('slow-commit');
    const p2 = useProjectStore.getState().scrubToCommit('fast-commit');

    await Promise.all([p1, p2]);

    assert.equal(useProjectStore.getState().activeCommitHash, 'fast-commit');
    assert.equal(useActiveSnapshot()?.projectName, 'FASTER_LATEST_SNAPSHOT');
  });
});
