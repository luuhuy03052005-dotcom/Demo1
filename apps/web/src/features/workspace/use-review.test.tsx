import type { CreateReviewResponse, Review } from '@codementor/contracts';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AppProviders } from '../../app/providers.js';
import type { ApiClient } from '../../lib/api-client.js';
import { createAppQueryClient } from '../../lib/query-client.js';
import { isReviewStale, useDraftStore } from './draft-store.js';
import { useReviewFlow } from './use-review.js';

const REVIEW_ID = '11111111-1111-4111-8111-111111111111';
const VERSION_ID = '22222222-2222-4222-8222-222222222222';

function makeWrapper(apiClient: ApiClient) {
  const queryClient = createAppQueryClient();
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <AppProviders apiClient={apiClient} queryClient={queryClient}>
        {children}
      </AppProviders>
    );
  };
}

describe('useReviewFlow', () => {
  beforeEach(() => {
    useDraftStore.getState().resetDraft();
  });

  it('deduplicates rapid double submits and preserves an immutable submitted snapshot when code changes', async () => {
    let resolveCreate: ((value: CreateReviewResponse) => void) | undefined;
    const createReview = vi.fn<ApiClient['createReview']>(
      () =>
        new Promise<CreateReviewResponse>((resolve) => {
          resolveCreate = resolve;
        }),
    );

    const completedReview: Review = {
      id: REVIEW_ID,
      versionId: VERSION_ID,
      contentHash: 'a'.repeat(64),
      status: 'COMPLETED',
      aiStatus: 'NOT_REQUESTED',
      rulesetVersion: 'eslint-js-1.0.0',
      issues: [],
      createdAt: '2026-12-02T05:00:00.000Z',
      expiresAt: '2026-12-02T05:30:00.000Z',
    };

    const getReview = vi.fn().mockResolvedValue(completedReview);
    const apiClient: ApiClient = {
      getLanguages: vi.fn(),
      getSamples: vi.fn(),
      createReview,
      getReview,
    };

    useDraftStore.getState().setCode('const initial = 1;');

    const { result } = renderHook(() => useReviewFlow(), {
      wrapper: makeWrapper(apiClient),
    });

    act(() => {
      void result.current.submitReview();
      void result.current.submitReview();
    });

    await waitFor(() => {
      expect(createReview).toHaveBeenCalledTimes(1);
    });
    expect(createReview.mock.calls[0]?.[0]?.code).toBe('const initial = 1;');

    // Mutate editor draft while request is in-flight
    act(() => {
      useDraftStore.getState().setCode('const editedAfterSubmit = 2;');
    });

    expect(useDraftStore.getState().submittedSnapshot?.code).toBe('const initial = 1;');
    expect(isReviewStale(useDraftStore.getState())).toBe(true);

    act(() => {
      resolveCreate?.({
        reviewId: REVIEW_ID,
        versionId: VERSION_ID,
        status: 'QUEUED',
      });
    });

    await waitFor(() => {
      expect(result.current.review?.id).toBe(REVIEW_ID);
    });

    expect(result.current.isStale).toBe(true);
    expect(useDraftStore.getState().submittedSnapshot?.code).toBe('const initial = 1;');
  });
});
