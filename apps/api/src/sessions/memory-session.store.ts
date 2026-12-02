import { createHash, randomBytes, randomUUID } from 'node:crypto';

import type {
  CreatedSession,
  SessionRecord,
  SessionStore,
  SessionStoreStats,
} from './session-store.js';

export class SessionCapacityError extends Error {
  constructor() {
    super('Guest session store is at capacity');
    this.name = 'SessionCapacityError';
  }
}

export interface MemorySessionStoreOptions {
  readonly ttlMs: number;
  readonly maxEntries: number;
  readonly clock?: () => number;
  readonly tokenFactory?: () => string;
}

export class MemorySessionStore implements SessionStore {
  readonly #sessions = new Map<string, SessionRecord>();
  readonly #ttlMs: number;
  readonly #maxEntries: number;
  readonly #clock: () => number;
  readonly #tokenFactory: () => string;

  constructor(options: MemorySessionStoreOptions) {
    if (!Number.isInteger(options.ttlMs) || options.ttlMs <= 0) {
      throw new TypeError('ttlMs must be a positive integer');
    }
    if (!Number.isInteger(options.maxEntries) || options.maxEntries <= 0) {
      throw new TypeError('maxEntries must be a positive integer');
    }

    this.#ttlMs = options.ttlMs;
    this.#maxEntries = options.maxEntries;
    this.#clock = options.clock ?? Date.now;
    this.#tokenFactory = options.tokenFactory ?? (() => randomBytes(32).toString('base64url'));
  }

  create(): CreatedSession {
    this.cleanupExpired();
    if (this.#sessions.size >= this.#maxEntries) {
      throw new SessionCapacityError();
    }

    const now = this.#clock();
    const token = this.#tokenFactory();
    const tokenHash = hashToken(token);
    if (this.#sessions.has(tokenHash)) {
      throw new Error('Session token collision');
    }

    const session: SessionRecord = {
      id: randomUUID(),
      createdAt: now,
      lastActiveAt: now,
      expiresAt: now + this.#ttlMs,
    };
    this.#sessions.set(tokenHash, session);

    return { token, session };
  }

  get(token: string): SessionRecord | null {
    const tokenHash = hashToken(token);
    const session = this.#sessions.get(tokenHash);
    if (session === undefined) {
      return null;
    }
    if (session.expiresAt <= this.#clock()) {
      this.#sessions.delete(tokenHash);
      return null;
    }
    return session;
  }

  touch(token: string): SessionRecord | null {
    const current = this.get(token);
    if (current === null) {
      return null;
    }

    const now = this.#clock();
    const updated: SessionRecord = {
      ...current,
      lastActiveAt: now,
      expiresAt: now + this.#ttlMs,
    };
    this.#sessions.set(hashToken(token), updated);
    return updated;
  }

  delete(token: string): boolean {
    return this.#sessions.delete(hashToken(token));
  }

  cleanupExpired(): number {
    const now = this.#clock();
    let removed = 0;
    for (const [tokenHash, session] of this.#sessions) {
      if (session.expiresAt <= now) {
        this.#sessions.delete(tokenHash);
        removed += 1;
      }
    }
    return removed;
  }

  getStats(): SessionStoreStats {
    this.cleanupExpired();
    return {
      activeSessions: this.#sessions.size,
      maxEntries: this.#maxEntries,
    };
  }
}

function hashToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}
