import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  isDraftDirty,
  isReviewStale,
  useDraftStore,
} from './draft-store.js';

describe('useDraftStore', () => {
  beforeEach(() => {
    useDraftStore.getState().resetDraft();
  });

  it('starts with clean static-only defaults and never persists source code to browser storage', () => {
    const localSetItem = vi.spyOn(Storage.prototype, 'setItem');

    const state = useDraftStore.getState();
    expect(state.code).toBe('');
    expect(state.language).toBe('javascript');
    expect(state.runtime).toBe('node');
    expect(state.level).toBe('beginner');
    expect(state.mode).toBe('static');
    expect(state.aiConsent).toBe(false);
    expect(isDraftDirty(state)).toBe(false);
    expect(isReviewStale(state)).toBe(false);

    useDraftStore.getState().setCode('const secret = "keep-in-memory";');
    expect(isDraftDirty(useDraftStore.getState())).toBe(true);
    expect(localSetItem).not.toHaveBeenCalled();

    localSetItem.mockRestore();
  });

  it('loads a sample cleanly, resets dirty state, and clears prior submitted snapshot', () => {
    useDraftStore.getState().setCode('const oldCode = 1;');
    useDraftStore.getState().recordSubmittedSnapshot({
      reviewId: '11111111-1111-4111-8111-111111111111',
      versionId: '22222222-2222-4222-8222-222222222222',
      clientRequestId: '33333333-3333-4333-8333-333333333333',
      code: 'const oldCode = 1;',
      language: 'javascript',
      runtime: 'node',
      level: 'beginner',
      mode: 'static',
      expectedBehavior: '',
      aiConsent: false,
      submittedAt: 1_700_000_000_000,
    });

    useDraftStore.getState().loadSample({
      id: 'ts-sample-1',
      code: 'const value: number = 42;\nexport { value };',
      language: 'typescript',
      runtime: 'browser',
      expectedBehavior: 'Xuất giá trị số hợp lệ.',
    });

    const next = useDraftStore.getState();
    expect(next.activeSampleId).toBe('ts-sample-1');
    expect(next.language).toBe('typescript');
    expect(next.runtime).toBe('browser');
    expect(next.expectedBehavior).toBe('Xuất giá trị số hợp lệ.');
    expect(next.submittedSnapshot).toBeNull();
    expect(isDraftDirty(next)).toBe(false);

    useDraftStore.getState().setCode('const value: number = 99;\nexport { value };');
    expect(isDraftDirty(useDraftStore.getState())).toBe(true);
  });

  it('derives stale state immediately when draft code changes after recording an immutable snapshot', () => {
    useDraftStore.getState().setCode('const a = 1;\r\nconsole.log(a);');
    useDraftStore.getState().recordSubmittedSnapshot({
      reviewId: '11111111-1111-4111-8111-111111111111',
      versionId: '22222222-2222-4222-8222-222222222222',
      clientRequestId: '33333333-3333-4333-8333-333333333333',
      code: 'const a = 1;\nconsole.log(a);',
      language: 'javascript',
      runtime: 'node',
      level: 'beginner',
      mode: 'static',
      expectedBehavior: '',
      aiConsent: false,
      submittedAt: 1_700_000_000_000,
    });

    expect(Object.isFrozen(useDraftStore.getState().submittedSnapshot)).toBe(true);
    expect(isReviewStale(useDraftStore.getState())).toBe(false);

    useDraftStore.getState().setCode('const a = 2;\nconsole.log(a);');
    expect(isReviewStale(useDraftStore.getState())).toBe(true);
    expect(useDraftStore.getState().submittedSnapshot?.code).toBe('const a = 1;\nconsole.log(a);');
  });

  it('resets draft state back to initial values', () => {
    useDraftStore.getState().setCode('let x = 1;');
    useDraftStore.getState().setLanguage('typescript');
    useDraftStore.getState().setMode('hybrid');
    useDraftStore.getState().setAiConsent(true);
    useDraftStore.getState().setSelectedIssueId('issue-1');

    useDraftStore.getState().resetDraft();

    const state = useDraftStore.getState();
    expect(state.code).toBe('');
    expect(state.language).toBe('javascript');
    expect(state.mode).toBe('static');
    expect(state.aiConsent).toBe(false);
    expect(state.selectedIssueId).toBeNull();
    expect(state.submittedSnapshot).toBeNull();
  });
});
