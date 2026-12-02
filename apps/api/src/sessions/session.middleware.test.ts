import type { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';

import type { AppConfig } from '../config/app-config.js';
import { MemorySessionStore } from './memory-session.store.js';
import { SessionMiddleware, type RequestWithGuestSession } from './session.middleware.js';

const config: AppConfig = {
  environment: 'test',
  port: 3000,
  appOrigin: 'http://localhost:5173',
  secureCookies: false,
  maxCodeBytes: 51_200,
  maxCodeLines: 500,
  sessionTtlSeconds: 1_800,
  sessionMaxEntries: 10,
  staticTimeoutMs: 3_000,
  ai: { enabled: false, apiKey: null, model: null, timeoutMs: 20_000 },
};

function createResponse() {
  const headers = new Map<string, string>();
  const response = {
    setHeader(name: string, value: string) {
      headers.set(name.toLowerCase(), value);
      return response;
    },
  } as unknown as Response;
  return { response, headers };
}

describe('SessionMiddleware', () => {
  it('creates a guest session and emits a hardened opaque cookie', () => {
    const store = new MemorySessionStore({ ttlMs: 1_800_000, maxEntries: 10 });
    const middleware = new SessionMiddleware(store, config);
    const request = { originalUrl: '/api/v1/reviews', headers: {} } as Request;
    const { response, headers } = createResponse();
    const next = vi.fn() as NextFunction;

    middleware.use(request, response, next);

    const cookie = headers.get('set-cookie');
    expect(cookie).toContain('codementor_session=');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).toContain('Path=/');
    expect(cookie).toContain('Max-Age=1800');
    expect((request as RequestWithGuestSession).guestSession.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(next).toHaveBeenCalledOnce();
  });

  it('touches a valid cookie without replacing it', () => {
    const store = new MemorySessionStore({ ttlMs: 1_800_000, maxEntries: 10 });
    const existing = store.create();
    const middleware = new SessionMiddleware(store, config);
    const request = {
      originalUrl: '/api/v1/reviews',
      headers: { cookie: `codementor_session=${encodeURIComponent(existing.token)}` },
    } as Request;
    const { response, headers } = createResponse();

    middleware.use(request, response, vi.fn());

    expect(headers.has('set-cookie')).toBe(false);
    expect((request as RequestWithGuestSession).guestSession.id).toBe(existing.session.id);
  });

  it.each(['/api/v1/health/live', '/api/docs', '/api/docs-json'])(
    'does not create sessions for operational route %s',
    (originalUrl) => {
      const store = new MemorySessionStore({ ttlMs: 1_800_000, maxEntries: 10 });
      const middleware = new SessionMiddleware(store, config);
      const request = { originalUrl, headers: {} } as Request;
      const { response, headers } = createResponse();
      const next = vi.fn();

      middleware.use(request, response, next);

      expect(store.getStats().activeSessions).toBe(0);
      expect(headers.has('set-cookie')).toBe(false);
      expect(next).toHaveBeenCalledOnce();
    },
  );
});
