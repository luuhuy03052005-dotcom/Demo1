import { z } from 'zod';

import {
  IssueCategorySchema,
  LanguageSchema,
  LearnerLevelSchema,
  ReviewStatusSchema,
  RuntimeSchema,
} from './review-contracts.js';
import { normalizeSourceText } from './text.js';

export const LanguageCatalogEntrySchema = z.object({
  id: LanguageSchema,
  label: z.string().min(1).max(80),
  runtimes: z.array(RuntimeSchema).min(1),
  rulesetVersion: z.string().min(1).max(120),
  enabled: z.boolean(),
});

export const LanguageCatalogSchema = z.object({
  languages: z.array(LanguageCatalogEntrySchema),
});

export const SampleSchema = z.object({
  id: z.string().min(1).max(120),
  title: z.string().min(1).max(160),
  description: z.string().max(500).optional(),
  category: IssueCategorySchema,
  difficulty: LearnerLevelSchema,
  language: LanguageSchema,
  runtime: RuntimeSchema,
  code: z.string().min(1).transform(normalizeSourceText),
  expectedBehavior: z.string().max(1_000).optional(),
  expectedIssues: z.array(z.string().min(1).max(120)),
});

export const SampleCatalogSchema = z.object({
  samples: z.array(SampleSchema),
});

export const CreateReviewResponseSchema = z.object({
  reviewId: z.uuid(),
  versionId: z.uuid(),
  status: ReviewStatusSchema,
});

export type LanguageCatalogEntry = z.infer<typeof LanguageCatalogEntrySchema>;
export type LanguageCatalog = z.infer<typeof LanguageCatalogSchema>;
export type Sample = z.infer<typeof SampleSchema>;
export type SampleCatalog = z.infer<typeof SampleCatalogSchema>;
export type CreateReviewResponse = z.infer<typeof CreateReviewResponseSchema>;
