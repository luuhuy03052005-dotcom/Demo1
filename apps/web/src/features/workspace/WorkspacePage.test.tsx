import type { Issue, Review } from '@codementor/contracts';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { forwardRef, useImperativeHandle } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AppProviders } from '../../app/providers.js';
import type { ApiClient } from '../../lib/api-client.js';
import { createAppQueryClient } from '../../lib/query-client.js';
import type { EditorAdapterHandle, EditorAdapterProps } from '../editor/editor-adapter.js';
import { useDraftStore } from './draft-store.js';
import { WorkspacePage } from './WorkspacePage.js';

const REVIEW_ID = '11111111-1111-4111-8111-111111111111';
const VERSION_ID = '22222222-2222-4222-8222-222222222222';

const RANGE_ISSUE: Issue = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  reviewId: REVIEW_ID,
  versionId: VERSION_ID,
  source: 'static',
  ruleId: 'no-undef',
  severity: 'error',
  category: 'correctness',
  range: {
    start: { line: 1, column: 13, offset: 12 },
    end: { line: 1, column: 20, offset: 19 },
  },
  message: "'missing' is not defined.",
  explanation: null,
  evidence: null,
  assumptions: [],
  verificationStatus: 'rule_detected',
};

const FILE_LEVEL_ISSUE: Issue = {
  id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  reviewId: REVIEW_ID,
  versionId: VERSION_ID,
  source: 'ai',
  ruleId: null,
  severity: 'info',
  category: 'maintainability',
  range: null,
  message: 'Nhận xét cấp tệp không có tọa độ dòng.',
  explanation: null,
  evidence: null,
  assumptions: [],
  verificationStatus: 'needs_context',
};

const revealRangeMock = vi.fn();

const TestEditorStub = forwardRef<EditorAdapterHandle, EditorAdapterProps>(function TestEditorStub(
  { value, onChange, markers = [] },
  ref,
) {
  useImperativeHandle(ref, () => ({
    getValue: () => value,
    setValue: (next) => onChange(next),
    focus: vi.fn(),
    revealRange: revealRangeMock,
    setMarkers: vi.fn(),
    clearMarkers: vi.fn(),
    undo: vi.fn(),
  }));

  return (
    <div data-testid="workspace-editor-stub" data-marker-count={markers.length}>
      <textarea
        aria-label="Trình soạn thảo mã nguồn"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
});

function createApiStub(review: Review): ApiClient {
  return {
    getLanguages: vi.fn().mockResolvedValue({
      languages: [
        {
          id: 'javascript',
          label: 'JavaScript',
          runtimes: ['node', 'browser'],
          rulesetVersion: 'eslint-js-1.0.0',
          enabled: true,
        },
        {
          id: 'typescript',
          label: 'TypeScript',
          runtimes: ['node', 'browser'],
          rulesetVersion: 'eslint-ts-1.0.0',
          enabled: true,
        },
      ],
    }),
    getSamples: vi.fn().mockResolvedValue({ samples: [] }),
    createReview: vi.fn().mockResolvedValue({
      reviewId: REVIEW_ID,
      versionId: VERSION_ID,
      status: 'QUEUED',
    }),
    getReview: vi.fn().mockResolvedValue(review),
  };
}

describe('WorkspacePage', () => {
  beforeEach(() => {
    useDraftStore.getState().resetDraft();
    revealRangeMock.mockReset();
  });

  it('uses mobile tabs (Code/Issues/Diff) while preserving draft code across tab switches', async () => {
    const apiClient = createApiStub({
      id: REVIEW_ID,
      versionId: VERSION_ID,
      contentHash: 'a'.repeat(64),
      status: 'COMPLETED',
      aiStatus: 'NOT_REQUESTED',
      rulesetVersion: 'eslint-js-1.0.0',
      issues: [],
      createdAt: '2026-12-02T05:00:00.000Z',
      expiresAt: '2026-12-02T05:30:00.000Z',
    });

    render(
      <AppProviders apiClient={apiClient} queryClient={createAppQueryClient()}>
        <MemoryRouter initialEntries={['/workspace']}>
          <WorkspacePage
            layoutOverride="mobile"
            loadDesktopEditor={async () => ({ default: TestEditorStub })}
            loadMobileEditor={async () => ({ default: TestEditorStub })}
          />
        </MemoryRouter>
      </AppProviders>,
    );

    const editorInput = await screen.findByLabelText(/Trình soạn thảo mã nguồn/i);
    fireEvent.change(editorInput, { target: { value: 'const keepMe = 42;' } });

    fireEvent.click(screen.getByRole('tab', { name: /Issues/i }));
    expect(screen.getByRole('tabpanel')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Diff/i }));
    expect(screen.getByText(/Chưa có bản vá để xem diff/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Code/i }));
    expect(await screen.findByLabelText(/Trình soạn thảo mã nguồn/i)).toHaveValue(
      'const keepMe = 42;',
    );
  });

  it('supports desktop split view, reveals ranged issues, skips fake markers for range=null, and clears markers when code becomes stale', async () => {
    const apiClient = createApiStub({
      id: REVIEW_ID,
      versionId: VERSION_ID,
      contentHash: 'a'.repeat(64),
      status: 'COMPLETED',
      aiStatus: 'NOT_REQUESTED',
      rulesetVersion: 'eslint-js-1.0.0',
      issues: [RANGE_ISSUE, FILE_LEVEL_ISSUE],
      createdAt: '2026-12-02T05:00:00.000Z',
      expiresAt: '2026-12-02T05:30:00.000Z',
    });

    render(
      <AppProviders apiClient={apiClient} queryClient={createAppQueryClient()}>
        <MemoryRouter initialEntries={['/workspace']}>
          <WorkspacePage
            layoutOverride="desktop"
            loadDesktopEditor={async () => ({ default: TestEditorStub })}
            loadMobileEditor={async () => ({ default: TestEditorStub })}
          />
        </MemoryRouter>
      </AppProviders>,
    );

    expect(screen.getByRole('separator', { name: /Thay đổi kích thước khung/i })).toBeInTheDocument();

    const editorInput = await screen.findByLabelText(/Trình soạn thảo mã nguồn/i);
    fireEvent.change(editorInput, { target: { value: 'const val = missing;' } });

    fireEvent.click(screen.getByRole('button', { name: /Review code/i }));

    await waitFor(() => {
      expect(screen.getByTestId('workspace-editor-stub')).toHaveAttribute('data-marker-count', '1');
    });

    fireEvent.click(screen.getByRole('button', { name: /'missing' is not defined/i }));
    expect(revealRangeMock).toHaveBeenCalledWith(RANGE_ISSUE.range);

    revealRangeMock.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /Nhận xét cấp tệp/i }));
    expect(revealRangeMock).not.toHaveBeenCalled();

    // Editing code makes review stale and immediately clears editor markers
    fireEvent.change(editorInput, { target: { value: 'const val = 10;' } });

    expect(screen.getByText(/Code đã thay đổi/i)).toBeInTheDocument();
    expect(screen.getByTestId('workspace-editor-stub')).toHaveAttribute('data-marker-count', '0');
  });
});
