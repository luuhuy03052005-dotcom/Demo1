export interface SessionRecord {
  readonly id: string;
  readonly createdAt: number;
  readonly lastActiveAt: number;
  readonly expiresAt: number;
}

export interface CreatedSession {
  readonly token: string;
  readonly session: SessionRecord;
}

export interface SessionStoreStats {
  readonly activeSessions: number;
  readonly maxEntries: number;
}

export interface SessionStore {
  create(): CreatedSession;
  get(token: string): SessionRecord | null;
  touch(token: string): SessionRecord | null;
  delete(token: string): boolean;
  cleanupExpired(): number;
  getStats(): SessionStoreStats;
}

export const SESSION_STORE = Symbol('SESSION_STORE');
