import {
  normalizeSourceText,
  type CreateReviewResponse,
  type Review,
  type ReviewInput,
  type ReviewStatus,
} from '@codementor/contracts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';

import { useApiClient } from '../../app/providers.js';
import type { ApiClientError } from '../../lib/api-client.js';
import {
  isReviewStale,
  useDraftStore,
  type SubmittedReviewSnapshot,
} from './draft-store.js';

const TERMINAL_REVIEW_STATUSES: ReadonlySet<ReviewStatus> = new Set([
  'COMPLETED',
  'PARTIAL',
  'FAILED',
]);

function generateClientRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return '00000000-0000-4000-8000-000000000001';
}

export function isTerminalReviewStatus(status: ReviewStatus | undefined): boolean {
  return status !== undefined && TERMINAL_REVIEW_STATUSES.has(status);
}

export function useLanguageCatalog() {
  const apiClient = useApiClient();
  return useQuery({
    queryKey: ['languages'],
    queryFn: ({ signal }) => apiClient.getLanguages(signal),
    staleTime: 60_000,
  });
}

export interface ReviewFlowState {
  readonly review: Review | null;
  readonly activeReviewId: string | null;
  readonly isSubmitting: boolean;
  readonly isPolling: boolean;
  readonly isStale: boolean;
  readonly submitError: ApiClientError | Error | null;
  readonly pollError: ApiClientError | Error | null;
  readonly submitReview: () => Promise<CreateReviewResponse | null>;
}

export function useReviewFlow(): ReviewFlowState {
  const apiClient = useApiClient();
  const submittedSnapshot = useDraftStore((state) => state.submittedSnapshot);
  const code = useDraftStore((state) => state.code);
  const language = useDraftStore((state) => state.language);
  const runtime = useDraftStore((state) => state.runtime);

  const [activeReviewId, setActiveReviewId] = useState<string | null>(
    () => submittedSnapshot?.reviewId ?? null,
  );
  const [activeGeneration, setActiveGeneration] = useState(0);

  const generationRef = useRef(0);
  const inFlightRef = useRef(false);
  const pollCountRef = useRef(0);

  const createMutation = useMutation({
    mutationFn: async (params: { input: ReviewInput; generation: number }) => {
      return apiClient.createReview(params.input);
    },
  });

  const reviewQuery = useQuery({
    queryKey: ['review', activeReviewId, activeGeneration],
    enabled: activeReviewId !== null,
    queryFn: ({ signal }) => {
      if (activeReviewId === null) {
        throw new Error('Review ID is required to fetch review state');
      }
      return apiClient.getReview(activeReviewId, signal);
    },
    refetchInterval: (query) => {
      const current = query.state.data;
      if (query.state.error) {
        return false;
      }
      if (current && isTerminalReviewStatus(current.status)) {
        return false;
      }
      pollCountRef.current += 1;
      return Math.min(1_000 + pollCountRef.current * 500, 3_000);
    },
  });

  const submitReview = useCallback(async (): Promise<CreateReviewResponse | null> => {
    if (inFlightRef.current || createMutation.isPending) {
      return null;
    }

    const draft = useDraftStore.getState();
    const normalizedCode = normalizeSourceText(draft.code);
    const clientRequestId = generateClientRequestId();
    const nextGeneration = generationRef.current + 1;

    generationRef.current = nextGeneration;
    inFlightRef.current = true;
    pollCountRef.current = 0;

    const snapshot: SubmittedReviewSnapshot = {
      reviewId: null,
      versionId: null,
      clientRequestId,
      code: normalizedCode,
      language: draft.language,
      runtime: draft.runtime,
      level: draft.level,
      mode: draft.mode,
      expectedBehavior: draft.expectedBehavior,
      aiConsent: draft.aiConsent,
      submittedAt: Date.now(),
    };

    useDraftStore.getState().recordSubmittedSnapshot(snapshot);
    setActiveReviewId(null);
    setActiveGeneration(nextGeneration);

    const payload: ReviewInput = {
      language: snapshot.language,
      runtime: snapshot.runtime,
      code: snapshot.code,
      ...(snapshot.expectedBehavior.trim().length > 0
        ? { expectedBehavior: snapshot.expectedBehavior }
        : {}),
      level: snapshot.level,
      mode: snapshot.mode,
      aiConsent: snapshot.aiConsent,
      clientRequestId: snapshot.clientRequestId,
    };

    try {
      const created = await createMutation.mutateAsync({
        input: payload,
        generation: nextGeneration,
      });

      if (generationRef.current !== nextGeneration) {
        return null;
      }

      useDraftStore.getState().attachReviewIdentity(created.reviewId, created.versionId);
      setActiveReviewId(created.reviewId);
      return created;
    } finally {
      if (generationRef.current === nextGeneration) {
        inFlightRef.current = false;
      }
    }
  }, [createMutation]);

  const stale = isReviewStale({ code, language, runtime, submittedSnapshot });
  const review = activeReviewId ? (reviewQuery.data ?? null) : null;
  const isPolling =
    activeReviewId !== null &&
    !reviewQuery.isError &&
    !isTerminalReviewStatus(review?.status);

  return {
    review,
    activeReviewId,
    isSubmitting: createMutation.isPending,
    isPolling,
    isStale: stale,
    submitError: createMutation.error,
    pollError: reviewQuery.error,
    submitReview,
  };
}
