export interface TextPatch {
  readonly startOffset: number;
  readonly endOffset: number;
  readonly originalText: string;
  readonly replacementText: string;
}

export interface PatchCandidate {
  readonly baseVersionId: string;
  readonly patch: TextPatch;
}
