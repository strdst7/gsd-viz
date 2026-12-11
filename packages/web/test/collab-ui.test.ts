import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { useProjectStore } from '../src/store/project-store.ts';
import type { Comment, Annotation, MentionWithComment } from '@gsd-viz/shared';

describe('Collaboration State & Actions', () => {
  beforeEach(() => {
    // Reset collaboration store state
    useProjectStore.setState({
      commentsByEntity: {},
      annotationsByFile: {},
      unreadMentions: [],
      activeCollabPanelOpen: false,
    });
  });

  test('toggleCollabPanel toggles or sets explicit open state', () => {
    const store = useProjectStore.getState();
    assert.equal(store.activeCollabPanelOpen, false);

    store.toggleCollabPanel();
    assert.equal(useProjectStore.getState().activeCollabPanelOpen, true);

    store.toggleCollabPanel(false);
    assert.equal(useProjectStore.getState().activeCollabPanelOpen, false);

    store.toggleCollabPanel(true);
    assert.equal(useProjectStore.getState().activeCollabPanelOpen, true);
  });

  test('handleCollabSSEEvent handles comment:added and comment:deleted events in real-time', () => {
    const store = useProjectStore.getState();
    const comment1: Comment = {
      id: 'a0000000-0000-0000-0000-000000000001',
      entity_type: 'plan',
      entity_id: '07-03',
      author: 'alice',
      content: 'Hello from real-time collaboration test',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    // Broadcast comment:added
    store.handleCollabSSEEvent('comment:added', comment1);

    const afterAdd = useProjectStore.getState();
    const comments = afterAdd.commentsByEntity['plan:07-03'];
    assert.ok(comments);
    assert.equal(comments.length, 1);
    assert.equal(comments[0].content, 'Hello from real-time collaboration test');

    // Broadcast comment:deleted
    store.handleCollabSSEEvent('comment:deleted', {
      id: comment1.id,
      entityType: 'plan',
      entityId: '07-03',
    });

    const afterDelete = useProjectStore.getState();
    assert.equal(afterDelete.commentsByEntity['plan:07-03'].length, 0);
  });

  test('handleCollabSSEEvent handles annotation:created and annotation:deleted', () => {
    const store = useProjectStore.getState();
    const ann1: Annotation = {
      id: 'b0000000-0000-0000-0000-000000000002',
      file_path: '.planning/phases/07/07-03-PLAN.md',
      anchor_type: 'node',
      anchor_target: 'COLLAB-01',
      text: 'Verify anchor target',
      author: 'bob',
      created_at: new Date().toISOString(),
    };

    store.handleCollabSSEEvent('annotation:created', ann1);

    const afterCreate = useProjectStore.getState();
    const fileAnns = afterCreate.annotationsByFile['.planning/phases/07/07-03-PLAN.md'];
    assert.ok(fileAnns);
    assert.equal(fileAnns.length, 1);
    assert.equal(fileAnns[0].anchor_target, 'COLLAB-01');

    store.handleCollabSSEEvent('annotation:deleted', {
      id: ann1.id,
      filePath: '.planning/phases/07/07-03-PLAN.md',
    });

    const afterDel = useProjectStore.getState();
    assert.equal(afterDel.annotationsByFile['.planning/phases/07/07-03-PLAN.md'].length, 0);
  });

  test('handleCollabSSEEvent handles mention:created', () => {
    const store = useProjectStore.getState();
    const mention: MentionWithComment = {
      id: 'c0000000-0000-0000-0000-000000000003',
      comment_id: 'a0000000-0000-0000-0000-000000000001',
      username: 'alice',
      acknowledged: false,
    };

    store.handleCollabSSEEvent('mention:created', mention);

    const afterMention = useProjectStore.getState();
    assert.equal(afterMention.unreadMentions.length, 1);
    assert.equal(afterMention.unreadMentions[0].username, 'alice');
  });

  test('multiple comments are grouped by entity correctly', () => {
    const store = useProjectStore.getState();
    const commentPlan: Comment = {
      id: 'd0000000-0000-0000-0000-000000000004',
      entity_type: 'plan',
      entity_id: '07-01',
      author: 'charlie',
      content: 'Plan discussion',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    const commentDoc: Comment = {
      id: 'e0000000-0000-0000-0000-000000000005',
      entity_type: 'doc',
      entity_id: '.planning/ROADMAP.md',
      author: 'alice',
      content: 'Roadmap discussion',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    store.handleCollabSSEEvent('comment:added', commentPlan);
    store.handleCollabSSEEvent('comment:added', commentDoc);

    const state = useProjectStore.getState();
    assert.equal(state.commentsByEntity['plan:07-01'].length, 1);
    assert.equal(state.commentsByEntity['doc:.planning/ROADMAP.md'].length, 1);
  });
});
