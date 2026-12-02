import { describe, expect, it } from 'vitest';

import { ReviewInputSchema, createOpenApiDocument, type ReviewInput } from './index.js';

const validInput: ReviewInput = {
  language: 'javascript',
  runtime: 'node',
  code: 'const answer = 42;',
  level: 'beginner',
  mode: 'static',
  aiConsent: false,
  clientRequestId: 'c6714b63-9fec-4c4c-ae8f-3a4e350c18df',
};

describe('ReviewInputSchema', () => {
  it.each(['', '   ', '\r\n\t'])('rejects empty or whitespace-only code: %j', (code) => {
    expect(ReviewInputSchema.safeParse({ ...validInput, code }).success).toBe(false);
  });

  it('accepts exactly 500 lines and rejects 501 lines', () => {
    const fiveHundredLines = Array.from({ length: 500 }, () => 'x').join('\n');
    const fiveHundredOneLines = `${fiveHundredLines}\nx`;

    expect(ReviewInputSchema.safeParse({ ...validInput, code: fiveHundredLines }).success).toBe(
      true,
    );
    expect(ReviewInputSchema.safeParse({ ...validInput, code: fiveHundredOneLines }).success).toBe(
      false,
    );
  });

  it('measures the 50 KiB limit using UTF-8 bytes', () => {
    const exactLimit = 'a'.repeat(51_200);
    const overLimitWithMultibyteText = `${'a'.repeat(51_199)}é`;

    expect(ReviewInputSchema.safeParse({ ...validInput, code: exactLimit }).success).toBe(true);
    expect(
      ReviewInputSchema.safeParse({ ...validInput, code: overLimitWithMultibyteText }).success,
    ).toBe(false);
  });

  it('rejects hybrid mode without explicit AI consent', () => {
    const result = ReviewInputSchema.safeParse({
      ...validInput,
      mode: 'hybrid',
      aiConsent: false,
    });

    expect(result.success).toBe(false);
  });

  it('rejects unsupported language, runtime, and malformed request IDs', () => {
    expect(
      ReviewInputSchema.safeParse({
        ...validInput,
        language: 'python',
        runtime: 'deno',
        clientRequestId: 'not-a-uuid',
      }).success,
    ).toBe(false);
  });
});

describe('createOpenApiDocument', () => {
  it('publishes the normative schemas as OpenAPI 3.1 components', () => {
    const document = createOpenApiDocument();

    expect(document.openapi).toBe('3.1.0');
    expect(Object.keys(document.components.schemas)).toEqual(
      expect.arrayContaining(['ReviewInput', 'Review', 'Issue', 'Suggestion', 'Error']),
    );
  });
});
