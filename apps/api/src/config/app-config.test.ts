import { describe, expect, it } from 'vitest';

import { loadAppConfig } from './app-config.js';

describe('loadAppConfig', () => {
  it('loads safe P0 defaults with AI disabled', () => {
    const config = loadAppConfig({});

    expect(config).toMatchObject({
      environment: 'development',
      port: 3000,
      appOrigin: 'http://localhost:5173',
      maxCodeBytes: 51_200,
      maxCodeLines: 500,
      sessionTtlSeconds: 1_800,
      ai: {
        enabled: false,
        apiKey: null,
        model: null,
        timeoutMs: 20_000,
      },
      staticTimeoutMs: 3_000,
    });
  });

  it.each([
    ['PORT', 'abc'],
    ['MAX_CODE_BYTES', '0'],
    ['MAX_CODE_LINES', '-1'],
    ['SESSION_TTL_SECONDS', '1.5'],
  ])('rejects malformed numeric configuration %s=%s', (name, value) => {
    expect(() => loadAppConfig({ [name]: value })).toThrow();
  });

  it('accepts an HTTPS production origin and enables secure cookies', () => {
    const config = loadAppConfig({
      NODE_ENV: 'production',
      APP_ORIGIN: 'https://codementor.example',
    });

    expect(config.appOrigin).toBe('https://codementor.example');
    expect(config.secureCookies).toBe(true);
  });

  it('treats empty optional Gemini values from .env as unset while AI is disabled', () => {
    const config = loadAppConfig({
      AI_ENABLED: 'false',
      GEMINI_API_KEY: '',
      GEMINI_MODEL: '',
    });

    expect(config.ai.apiKey).toBeNull();
    expect(config.ai.model).toBeNull();
  });

  it('rejects a localhost origin in production', () => {
    expect(() =>
      loadAppConfig({ NODE_ENV: 'production', APP_ORIGIN: 'http://localhost:5173' }),
    ).toThrow();
  });

  it('rejects a non-HTTPS origin in production', () => {
    expect(() =>
      loadAppConfig({ NODE_ENV: 'production', APP_ORIGIN: 'http://codementor.example' }),
    ).toThrow();
  });

  it.each([
    { AI_ENABLED: 'true', GEMINI_MODEL: 'gemini-configured-by-operator' },
    { AI_ENABLED: 'true', GEMINI_API_KEY: 'test-key-not-a-real-secret' },
  ])('rejects AI_ENABLED without both key and model', (environment) => {
    expect(() => loadAppConfig(environment)).toThrow();
  });
});
