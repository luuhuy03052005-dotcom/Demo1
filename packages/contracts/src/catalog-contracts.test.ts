import { describe, expect, it } from 'vitest';

import {
  CreateReviewResponseSchema,
  LanguageCatalogSchema,
  SampleCatalogSchema,
  SampleSchema,
} from './catalog-contracts.js';

describe('catalog contracts', () => {
  it('accepts a valid language catalog response', () => {
    const parsed = LanguageCatalogSchema.parse({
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
    });

    expect(parsed.languages).toHaveLength(2);
    expect(parsed.languages[0]?.rulesetVersion).toBe('eslint-js-1.0.0');
  });

  it('rejects unsupported languages in the language catalog', () => {
    const result = LanguageCatalogSchema.safeParse({
      languages: [
        {
          id: 'python',
          label: 'Python',
          runtimes: ['node'],
          rulesetVersion: 'ruff-1.0.0',
          enabled: true,
        },
      ],
    });

    expect(result.success).toBe(false);
  });

  it('normalizes sample code line endings and validates sample catalog metadata', () => {
    const sample = SampleSchema.parse({
      id: 'js-no-undef-01',
      title: 'Biến chưa khai báo',
      category: 'correctness',
      difficulty: 'beginner',
      language: 'javascript',
      runtime: 'browser',
      code: 'function greet() {\r\n  return userName;\r\n}',
      expectedBehavior: 'Hàm trả về tên người dùng đã khai báo.',
      expectedIssues: ['no-undef'],
    });

    expect(sample.code).toBe('function greet() {\n  return userName;\n}');

    const catalog = SampleCatalogSchema.parse({
      samples: [sample],
    });

    expect(catalog.samples).toHaveLength(1);
  });

  it('validates POST /reviews 202 response shape', () => {
    const parsed = CreateReviewResponseSchema.parse({
      reviewId: '11111111-1111-4111-8111-111111111111',
      versionId: '22222222-2222-4222-8222-222222222222',
      status: 'QUEUED',
    });

    expect(parsed.status).toBe('QUEUED');
  });
});
