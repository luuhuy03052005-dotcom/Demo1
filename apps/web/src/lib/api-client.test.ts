import { describe, expect, it, vi } from 'vitest';

import { ApiClientError, createApiClient } from './api-client.js';

const REQUEST_ID = '33333333-3333-4333-8333-333333333333';

describe('createApiClient', () => {
  it('validates GET /api/v1/languages responses against the shared schema', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          languages: [
            {
              id: 'javascript',
              label: 'JavaScript',
              runtimes: ['node', 'browser'],
              rulesetVersion: 'eslint-js-1.0.0',
              enabled: true,
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const client = createApiClient({ fetchImpl: fetchMock });
    const catalog = await client.getLanguages();

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/languages',
      expect.objectContaining({ method: 'GET', credentials: 'same-origin' }),
    );
    expect(catalog.languages[0]?.id).toBe('javascript');
  });

  it('preserves HTTP status, error code, message, and requestId from API error responses', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: 'RATE_LIMITED',
            message: 'Quá giới hạn yêu cầu, vui lòng thử lại sau.',
            requestId: REQUEST_ID,
          },
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': '15',
          },
        },
      ),
    );

    const client = createApiClient({ fetchImpl: fetchMock });

    await expect(client.getSamples()).rejects.toMatchObject({
      name: 'ApiClientError',
      status: 429,
      code: 'RATE_LIMITED',
      message: 'Quá giới hạn yêu cầu, vui lòng thử lại sau.',
      requestId: REQUEST_ID,
      retryAfterSeconds: 15,
    });
  });

  it('surfaces real HTTP 404 errors when an endpoint is not yet available instead of faking data', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ message: 'Cannot GET /api/v1/samples' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const client = createApiClient({ fetchImpl: fetchMock });

    const error = await client.getSamples().catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiClientError);
    expect(error).toMatchObject({
      status: 404,
      code: 'HTTP_404',
    });
  });

  it('rejects responses that violate the shared Zod contract', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ languages: [{ id: 'ruby' }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const client = createApiClient({ fetchImpl: fetchMock });

    await expect(client.getLanguages()).rejects.toMatchObject({
      name: 'ApiClientError',
      code: 'INVALID_RESPONSE_CONTRACT',
      status: 502,
    });
  });

  it('sends validated ReviewInput to POST /api/v1/reviews and parses 202 response', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          reviewId: '11111111-1111-4111-8111-111111111111',
          versionId: '22222222-2222-4222-8222-222222222222',
          status: 'QUEUED',
        }),
        { status: 202, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const client = createApiClient({ fetchImpl: fetchMock });
    const created = await client.createReview({
      language: 'javascript',
      runtime: 'node',
      code: 'const x = 1;\nconsole.log(x);',
      level: 'beginner',
      mode: 'static',
      aiConsent: false,
      clientRequestId: REQUEST_ID,
    });

    expect(created.reviewId).toBe('11111111-1111-4111-8111-111111111111');
    expect(created.status).toBe('QUEUED');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/reviews',
      expect.objectContaining({
        method: 'POST',
        credentials: 'same-origin',
      }),
    );
  });
});
