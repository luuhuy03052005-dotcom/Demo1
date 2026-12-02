import { z } from 'zod';

import {
  MAX_CODE_BYTES,
  MAX_CODE_LINES,
  countSourceLines,
  countUtf8Bytes,
  normalizeSourceText,
} from './text.js';

export const LanguageSchema = z.enum(['javascript', 'typescript']);
export const RuntimeSchema = z.enum(['node', 'browser']);
export const LearnerLevelSchema = z.enum(['beginner', 'intermediate', 'advanced']);
export const ReviewModeSchema = z.enum(['static', 'hybrid']);
export const ReviewStatusSchema = z.enum([
  'QUEUED',
  'STATIC_RUNNING',
  'STATIC_READY',
  'AI_RUNNING',
  'COMPLETED',
  'PARTIAL',
  'FAILED',
]);
export const AiStatusSchema = z.enum([
  'NOT_REQUESTED',
  'PENDING',
  'COMPLETED',
  'BLOCKED',
  'FAILED',
]);
export const IssueSourceSchema = z.enum(['static', 'ai', 'hybrid']);
export const IssueSeveritySchema = z.enum(['error', 'warning', 'suggestion', 'info']);
export const IssueCategorySchema = z.enum([
  'syntax',
  'correctness',
  'logic',
  'type',
  'security',
  'performance',
  'readability',
  'maintainability',
  'best_practice',
]);
export const VerificationStatusSchema = z.enum(['rule_detected', 'ai_suspected', 'needs_context']);

export const PositionSchema = z.object({
  line: z.number().int().positive(),
  column: z.number().int().positive(),
  offset: z.number().int().nonnegative(),
});

export const RangeSchema = z
  .object({
    start: PositionSchema,
    end: PositionSchema,
  })
  .refine((range) => range.end.offset >= range.start.offset, {
    message: 'Range end must not precede range start',
    path: ['end', 'offset'],
  });

export const ExplanationSchema = z.object({
  summary: z.string().min(1).max(500),
  why: z.string().min(1).max(500),
  impact: z.string().min(1).max(500),
  hint: z.string().min(1).max(500),
  concept: z.string().min(1).max(500),
  assumptions: z.array(z.string().min(1).max(500)).max(10),
});

export const IssueSchema = z.object({
  id: z.uuid(),
  reviewId: z.uuid(),
  versionId: z.uuid(),
  source: IssueSourceSchema,
  ruleId: z.string().min(1).nullable(),
  severity: IssueSeveritySchema,
  category: IssueCategorySchema,
  range: RangeSchema.nullable(),
  message: z.string().min(1).max(2_000),
  explanation: ExplanationSchema.nullable(),
  evidence: z.string().max(2_000).nullable(),
  assumptions: z.array(z.string().min(1).max(500)).max(10),
  verificationStatus: VerificationStatusSchema,
});

const SourceCodeSchema = z
  .string()
  .transform(normalizeSourceText)
  .superRefine((source, context) => {
    if (source.trim().length === 0) {
      context.addIssue({ code: 'custom', message: 'Code must not be empty' });
    }
    if (countSourceLines(source) > MAX_CODE_LINES) {
      context.addIssue({ code: 'custom', message: `Code must not exceed ${MAX_CODE_LINES} lines` });
    }
    if (countUtf8Bytes(source) > MAX_CODE_BYTES) {
      context.addIssue({ code: 'custom', message: `Code must not exceed ${MAX_CODE_BYTES} bytes` });
    }
  });

export const ReviewInputSchema = z
  .object({
    language: LanguageSchema,
    runtime: RuntimeSchema,
    code: SourceCodeSchema,
    expectedBehavior: z.string().max(1_000).optional(),
    level: LearnerLevelSchema,
    mode: ReviewModeSchema,
    aiConsent: z.boolean(),
    clientRequestId: z.uuid(),
  })
  .refine((input) => input.mode !== 'hybrid' || input.aiConsent, {
    message: 'Hybrid review requires explicit AI consent',
    path: ['aiConsent'],
  });

export const ReviewSchema = z.object({
  id: z.uuid(),
  versionId: z.uuid(),
  contentHash: z.string().regex(/^[a-f0-9]{64}$/),
  status: ReviewStatusSchema,
  aiStatus: AiStatusSchema,
  rulesetVersion: z.string().min(1),
  issues: z.array(IssueSchema),
  createdAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
});

export const SuggestionStatusSchema = z.enum([
  'PENDING',
  'VALIDATED',
  'BLOCKED',
  'APPLIED',
  'REJECTED',
]);

export const SuggestionSchema = z
  .object({
    id: z.uuid(),
    issueId: z.uuid(),
    baseVersionId: z.uuid(),
    startOffset: z.number().int().nonnegative(),
    endOffset: z.number().int().nonnegative(),
    originalText: z.string(),
    replacementText: z.string().max(10_240),
    status: SuggestionStatusSchema,
    candidateHash: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .nullable(),
  })
  .refine((suggestion) => suggestion.endOffset >= suggestion.startOffset, {
    message: 'Suggestion end must not precede start',
    path: ['endOffset'],
  });

export const ApiErrorSchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string().min(1),
    requestId: z.uuid(),
    details: z.record(z.string(), z.unknown()).optional(),
  }),
});

export type Language = z.infer<typeof LanguageSchema>;
export type Runtime = z.infer<typeof RuntimeSchema>;
export type LearnerLevel = z.infer<typeof LearnerLevelSchema>;
export type ReviewMode = z.infer<typeof ReviewModeSchema>;
export type ReviewStatus = z.infer<typeof ReviewStatusSchema>;
export type AiStatus = z.infer<typeof AiStatusSchema>;
export type IssueSource = z.infer<typeof IssueSourceSchema>;
export type IssueSeverity = z.infer<typeof IssueSeveritySchema>;
export type IssueCategory = z.infer<typeof IssueCategorySchema>;
export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;
export type SuggestionStatus = z.infer<typeof SuggestionStatusSchema>;
export type Explanation = z.infer<typeof ExplanationSchema>;
export type ReviewInput = z.infer<typeof ReviewInputSchema>;
export type Review = z.infer<typeof ReviewSchema>;
export type Issue = z.infer<typeof IssueSchema>;
export type Suggestion = z.infer<typeof SuggestionSchema>;
export type ApiError = z.infer<typeof ApiErrorSchema>;
export type Range = z.infer<typeof RangeSchema>;
