import { z } from 'zod';

import {
  CreateReviewResponseSchema,
  LanguageCatalogSchema,
  SampleCatalogSchema,
  SampleSchema,
} from './catalog-contracts.js';
import {
  ApiErrorSchema,
  IssueSchema,
  ReviewInputSchema,
  ReviewSchema,
  SuggestionSchema,
} from './review-contracts.js';

function toInputJsonSchema(schema: z.ZodType): Record<string, unknown> {
  const component: Record<string, unknown> = { ...z.toJSONSchema(schema, { io: 'input' }) };
  delete component['$schema'];
  return component;
}

export function createOpenApiDocument() {
  return {
    openapi: '3.1.0' as const,
    info: {
      title: 'CodeMentor AI API',
      version: '0.1.0',
      description: 'P0 API contracts for static-first source-code review.',
    },
    paths: {},
    components: {
      schemas: {
        LanguageCatalog: toInputJsonSchema(LanguageCatalogSchema),
        Sample: toInputJsonSchema(SampleSchema),
        SampleCatalog: toInputJsonSchema(SampleCatalogSchema),
        CreateReviewResponse: toInputJsonSchema(CreateReviewResponseSchema),
        ReviewInput: toInputJsonSchema(ReviewInputSchema),
        Review: toInputJsonSchema(ReviewSchema),
        Issue: toInputJsonSchema(IssueSchema),
        Suggestion: toInputJsonSchema(SuggestionSchema),
        Error: toInputJsonSchema(ApiErrorSchema),
      },
    },
  };
}

export type CodeMentorOpenApiDocument = ReturnType<typeof createOpenApiDocument>;
