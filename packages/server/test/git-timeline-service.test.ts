import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GitTimelineService } from '../src/services/git-timeline-service.js';

describe('GitTimelineService (Tracer Slice)', () => {
  const workspaceRoot = process.cwd();

  it('reads historical commits touching .planning/ without checkout or lock files', async () => {
    const service = new GitTimelineService(workspaceRoot);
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
    const service = new GitTimelineService(workspaceRoot);
    const snapshot = await service.getSnapshot('HEAD');

    assert.ok(snapshot, 'snapshot must exist');
    assert.ok(snapshot.projectName, 'snapshot should have projectName');
    assert.ok(Array.isArray(snapshot.phases), 'phases should be an array');
    assert.ok(Array.isArray(snapshot.requirements), 'requirements should be an array');
    assert.ok(snapshot.state, 'state should exist');
    assert.ok(snapshot.state.metrics, 'state metrics should exist');
  });
});
