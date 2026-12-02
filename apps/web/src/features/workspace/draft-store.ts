import {
  normalizeSourceText,
  type Language,
  type LearnerLevel,
  type ReviewMode,
  type Runtime,
  type Sample,
} from '@codementor/contracts';
import { create } from 'zustand';

export interface SubmittedReviewSnapshot {
  readonly reviewId: string | null;
  readonly versionId: string | null;
  readonly clientRequestId: string;
  readonly code: string;
  readonly language: Language;
  readonly runtime: Runtime;
  readonly level: LearnerLevel;
  readonly mode: ReviewMode;
  readonly expectedBehavior: string;
  readonly aiConsent: boolean;
  readonly submittedAt: number;
}

export type SampleDraftPayload = Pick<
  Sample,
  'id' | 'code' | 'language' | 'runtime' | 'expectedBehavior'
>;

export interface DraftData {
  code: string;
  baselineCode: string;
  language: Language;
  runtime: Runtime;
  level: LearnerLevel;
  expectedBehavior: string;
  mode: ReviewMode;
  aiConsent: boolean;
  activeSampleId: string | null;
  selectedIssueId: string | null;
  submittedSnapshot: SubmittedReviewSnapshot | null;
}

export interface DraftStore extends DraftData {
  setCode: (code: string) => void;
  setLanguage: (language: Language) => void;
  setRuntime: (runtime: Runtime) => void;
  setLevel: (level: LearnerLevel) => void;
  setExpectedBehavior: (expectedBehavior: string) => void;
  setMode: (mode: ReviewMode) => void;
  setAiConsent: (aiConsent: boolean) => void;
  setSelectedIssueId: (issueId: string | null) => void;
  loadSample: (sample: SampleDraftPayload) => void;
  recordSubmittedSnapshot: (snapshot: SubmittedReviewSnapshot) => void;
  attachReviewIdentity: (reviewId: string, versionId: string) => void;
  clearSubmittedSnapshot: () => void;
  resetDraft: () => void;
}

const INITIAL_DRAFT_DATA: DraftData = {
  code: '',
  baselineCode: '',
  language: 'javascript',
  runtime: 'node',
  level: 'beginner',
  expectedBehavior: '',
  mode: 'static',
  aiConsent: false,
  activeSampleId: null,
  selectedIssueId: null,
  submittedSnapshot: null,
};

export function isDraftDirty(state: Pick<DraftData, 'code' | 'baselineCode'>): boolean {
  return normalizeSourceText(state.code) !== normalizeSourceText(state.baselineCode);
}

export function isReviewStale(
  state: Pick<DraftData, 'code' | 'language' | 'runtime' | 'submittedSnapshot'>,
): boolean {
  if (state.submittedSnapshot === null) {
    return false;
  }
  return (
    normalizeSourceText(state.code) !== state.submittedSnapshot.code ||
    state.language !== state.submittedSnapshot.language ||
    state.runtime !== state.submittedSnapshot.runtime
  );
}

export const useDraftStore = create<DraftStore>()((set) => ({
  ...INITIAL_DRAFT_DATA,

  setCode: (code) =>
    set((state) => {
      const nextState = { ...state, code };
      const stale = isReviewStale(nextState);
      return {
        code,
        selectedIssueId: stale ? null : state.selectedIssueId,
      };
    }),

  setLanguage: (language) =>
    set((state) => ({
      language,
      selectedIssueId:
        state.submittedSnapshot && state.submittedSnapshot.language !== language
          ? null
          : state.selectedIssueId,
    })),

  setRuntime: (runtime) =>
    set((state) => ({
      runtime,
      selectedIssueId:
        state.submittedSnapshot && state.submittedSnapshot.runtime !== runtime
          ? null
          : state.selectedIssueId,
    })),

  setLevel: (level) => set({ level }),

  setExpectedBehavior: (expectedBehavior) => set({ expectedBehavior }),

  setMode: (mode) => set({ mode }),

  setAiConsent: (aiConsent) => set({ aiConsent }),

  setSelectedIssueId: (selectedIssueId) => set({ selectedIssueId }),

  loadSample: (sample) => {
    const normalized = normalizeSourceText(sample.code);
    set({
      code: normalized,
      baselineCode: normalized,
      language: sample.language,
      runtime: sample.runtime,
      expectedBehavior: sample.expectedBehavior ?? '',
      activeSampleId: sample.id,
      selectedIssueId: null,
      submittedSnapshot: null,
    });
  },

  recordSubmittedSnapshot: (snapshot) =>
    set({
      submittedSnapshot: Object.freeze({
        ...snapshot,
        code: normalizeSourceText(snapshot.code),
      }),
      selectedIssueId: null,
    }),

  attachReviewIdentity: (reviewId, versionId) =>
    set((state) => {
      if (!state.submittedSnapshot) {
        return state;
      }
      return {
        submittedSnapshot: Object.freeze({
          ...state.submittedSnapshot,
          reviewId,
          versionId,
        }),
      };
    }),

  clearSubmittedSnapshot: () => set({ submittedSnapshot: null, selectedIssueId: null }),

  resetDraft: () => set({ ...INITIAL_DRAFT_DATA }),
}));
