import { z } from 'zod';

const OptionalEnvironmentStringSchema = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.string().min(1).optional(),
);

const EnvironmentSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().max(65_535).default(3_000),
    APP_ORIGIN: z.url().default('http://localhost:5173'),
    MAX_CODE_BYTES: z.coerce.number().int().positive().default(51_200),
    MAX_CODE_LINES: z.coerce.number().int().positive().default(500),
    SESSION_TTL_SECONDS: z.coerce.number().int().positive().default(1_800),
    SESSION_MAX_ENTRIES: z.coerce.number().int().positive().default(1_000),
    AI_TIMEOUT_MS: z.coerce.number().int().positive().default(20_000),
    STATIC_TIMEOUT_MS: z.coerce.number().int().positive().default(3_000),
    AI_ENABLED: z.enum(['true', 'false']).default('false'),
    GEMINI_API_KEY: OptionalEnvironmentStringSchema,
    GEMINI_MODEL: OptionalEnvironmentStringSchema,
  })
  .superRefine((environment, context) => {
    if (environment.NODE_ENV === 'production') {
      const productionOrigin = new URL(environment.APP_ORIGIN);
      const { hostname } = productionOrigin;
      if (productionOrigin.protocol !== 'https:') {
        context.addIssue({
          code: 'custom',
          message: 'APP_ORIGIN must use HTTPS in production',
          path: ['APP_ORIGIN'],
        });
      }
      if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') {
        context.addIssue({
          code: 'custom',
          message: 'APP_ORIGIN must not use localhost in production',
          path: ['APP_ORIGIN'],
        });
      }
    }

    if (environment.AI_ENABLED === 'true') {
      if (environment.GEMINI_API_KEY === undefined) {
        context.addIssue({
          code: 'custom',
          message: 'GEMINI_API_KEY is required when AI_ENABLED=true',
          path: ['GEMINI_API_KEY'],
        });
      }
      if (environment.GEMINI_MODEL === undefined) {
        context.addIssue({
          code: 'custom',
          message: 'GEMINI_MODEL is required when AI_ENABLED=true',
          path: ['GEMINI_MODEL'],
        });
      }
    }
  });

export interface AppConfig {
  readonly environment: 'development' | 'test' | 'production';
  readonly port: number;
  readonly appOrigin: string;
  readonly secureCookies: boolean;
  readonly maxCodeBytes: number;
  readonly maxCodeLines: number;
  readonly sessionTtlSeconds: number;
  readonly sessionMaxEntries: number;
  readonly staticTimeoutMs: number;
  readonly ai: {
    readonly enabled: boolean;
    readonly apiKey: string | null;
    readonly model: string | null;
    readonly timeoutMs: number;
  };
}

export const APP_CONFIG = Symbol('APP_CONFIG');

export function loadAppConfig(environment: NodeJS.ProcessEnv): AppConfig {
  const parsed = EnvironmentSchema.parse(environment);

  return {
    environment: parsed.NODE_ENV,
    port: parsed.PORT,
    appOrigin: parsed.APP_ORIGIN,
    secureCookies: parsed.NODE_ENV === 'production',
    maxCodeBytes: parsed.MAX_CODE_BYTES,
    maxCodeLines: parsed.MAX_CODE_LINES,
    sessionTtlSeconds: parsed.SESSION_TTL_SECONDS,
    sessionMaxEntries: parsed.SESSION_MAX_ENTRIES,
    staticTimeoutMs: parsed.STATIC_TIMEOUT_MS,
    ai: {
      enabled: parsed.AI_ENABLED === 'true',
      apiKey: parsed.GEMINI_API_KEY ?? null,
      model: parsed.GEMINI_MODEL ?? null,
      timeoutMs: parsed.AI_TIMEOUT_MS,
    },
  };
}
