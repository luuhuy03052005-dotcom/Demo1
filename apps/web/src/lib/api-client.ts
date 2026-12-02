import {
  ApiErrorSchema,
  CreateReviewResponseSchema,
  LanguageCatalogSchema,
  ReviewInputSchema,
  ReviewSchema,
  SampleCatalogSchema,
  type CreateReviewResponse,
  type LanguageCatalog,
  type Review,
  type ReviewInput,
  type SampleCatalog,
} from '@codementor/contracts';

interface SchemaParser<T> {
  safeParse(
    input: unknown,
  ): { success: true; data: T } | { success: false; error: { issues: unknown[] } };
}

export interface ApiClientOptions {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

export interface ApiClientErrorInit {
  status: number;
  code: string;
  message: string;
  requestId?: string | undefined;
  retryAfterSeconds?: number | undefined;
  details?: Record<string, unknown> | undefined;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId: string | undefined;
  readonly retryAfterSeconds: number | undefined;
  readonly details: Record<string, unknown> | undefined;

  constructor(init: ApiClientErrorInit) {
    super(init.message);
    this.name = 'ApiClientError';
    this.status = init.status;
    this.code = init.code;
    this.requestId = init.requestId;
    this.retryAfterSeconds = init.retryAfterSeconds;
    this.details = init.details;
  }
}

export interface SampleQueryFilters {
  language?: string | undefined;
  category?: string | undefined;
}

export interface ApiClient {
  getLanguages(signal?: AbortSignal): Promise<LanguageCatalog>;
  getSamples(filters?: SampleQueryFilters, signal?: AbortSignal): Promise<SampleCatalog>;
  createReview(input: ReviewInput, signal?: AbortSignal): Promise<CreateReviewResponse>;
  getReview(reviewId: string, signal?: AbortSignal): Promise<Review>;
}

function parseRetryAfterSeconds(headerValue: string | null): number | undefined {
  if (!headerValue) {
    return undefined;
  }
  const parsed = Number.parseInt(headerValue, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

async function readJsonSafely(response: Response): Promise<unknown> {
  const text = await response.text();
  if (text.trim().length === 0) {
    return null;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return { rawMessage: text };
  }
}

function buildHttpError(status: number, body: unknown, retryAfterHeader: string | null): ApiClientError {
  const retryAfterSeconds = parseRetryAfterSeconds(retryAfterHeader);
  const parsedApiError = ApiErrorSchema.safeParse(body);
  if (parsedApiError.success) {
    const { code, message, requestId, details } = parsedApiError.data.error;
    return new ApiClientError({
      status,
      code,
      message,
      requestId,
      retryAfterSeconds,
      details,
    });
  }

  let fallbackMessage = `Yêu cầu thất bại (HTTP ${status}).`;
  if (body && typeof body === 'object' && 'message' in body && typeof body.message === 'string') {
    fallbackMessage = body.message;
  }

  return new ApiClientError({
    status,
    code: `HTTP_${status}`,
    message: fallbackMessage,
    retryAfterSeconds,
  });
}

function parseContractOrThrow<T>(schema: SchemaParser<T>, payload: unknown, endpoint: string): T {
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiClientError({
      status: 502,
      code: 'INVALID_RESPONSE_CONTRACT',
      message: `Phản hồi từ ${endpoint} không khớp hợp đồng dữ liệu.`,
      details: { issues: parsed.error.issues },
    });
  }
  return parsed.data;
}

export function createApiClient(options: ApiClientOptions = {}): ApiClient {
  const baseUrl = (options.baseUrl ?? '/api/v1').replace(/\/+$/, '');
  const fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis);

  async function requestJson<T>(
    path: string,
    init: RequestInit,
    schema: SchemaParser<T>,
  ): Promise<T> {
    const url = `${baseUrl}${path}`;
    let response: Response;
    try {
      response = await fetchImpl(url, {
        ...init,
        credentials: 'same-origin',
        headers: {
          Accept: 'application/json',
          ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(init.headers ?? {}),
        },
      });
    } catch (error) {
      throw new ApiClientError({
        status: 0,
        code: 'NETWORK_ERROR',
        message:
          error instanceof Error
            ? `Không thể kết nối tới API (${error.message}).`
            : 'Không thể kết nối tới API.',
      });
    }

    const body = await readJsonSafely(response);
    if (!response.ok) {
      throw buildHttpError(response.status, body, response.headers.get('Retry-After'));
    }

    return parseContractOrThrow(schema, body, url);
  }

  return {
    getLanguages(signal) {
      const init: RequestInit = { method: 'GET' };
      if (signal) {
        init.signal = signal;
      }
      return requestJson('/languages', init, LanguageCatalogSchema);
    },

    getSamples(filters, signal) {
      const params = new URLSearchParams();
      if (filters?.language) {
        params.set('language', filters.language);
      }
      if (filters?.category) {
        params.set('category', filters.category);
      }
      const query = params.toString();
      const path = query.length > 0 ? `/samples?${query}` : '/samples';
      const init: RequestInit = { method: 'GET' };
      if (signal) {
        init.signal = signal;
      }
      return requestJson(path, init, SampleCatalogSchema);
    },

    createReview(input, signal) {
      const validated = ReviewInputSchema.parse(input);
      const init: RequestInit = {
        method: 'POST',
        body: JSON.stringify(validated),
      };
      if (signal) {
        init.signal = signal;
      }
      return requestJson('/reviews', init, CreateReviewResponseSchema);
    },

    getReview(reviewId, signal) {
      const init: RequestInit = { method: 'GET' };
      if (signal) {
        init.signal = signal;
      }
      return requestJson(`/reviews/${encodeURIComponent(reviewId)}`, init, ReviewSchema);
    },
  };
}

export const apiClient = createApiClient();
