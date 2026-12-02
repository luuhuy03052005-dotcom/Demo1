import { describe, expect, it } from 'vitest';

import { MemorySessionStore, SessionCapacityError } from './memory-session.store.js';

function createHarness(maxEntries = 2) {
  let now = 1_000;
  let tokenSequence = 0;
  const store = new MemorySessionStore({
    ttlMs: 1_000,
    maxEntries,
    clock: () => now,
    tokenFactory: () => `opaque-token-${++tokenSequence}`,
  });

  return {
    store,
    advance(milliseconds: number) {
      now += milliseconds;
    },
  };
}

describe('MemorySessionStore', () => {
  it('creates an opaque token separate from the server session ID', () => {
    const { store } = createHarness();

    const created = store.create();

    expect(created.token).toBe('opaque-token-1');
    expect(created.session.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(created.session.id).not.toBe(created.token);
    expect(store.get(created.token)?.id).toBe(created.session.id);
  });

  it('touches a live session and extends expiry from valid activity', () => {
    const { store, advance } = createHarness();
    const created = store.create();
    advance(900);

    const touched = store.touch(created.token);
    advance(900);

    expect(touched?.expiresAt).toBe(2_900);
    expect(store.get(created.token)?.id).toBe(created.session.id);
  });

  it('deletes an expired session on lookup instead of reviving it', () => {
    const { store, advance } = createHarness();
    const created = store.create();
    advance(1_001);

    expect(store.get(created.token)).toBeNull();
    expect(store.touch(created.token)).toBeNull();
    expect(store.getStats().activeSessions).toBe(0);
  });

  it('cleans expired entries before enforcing the capacity limit', () => {
    const { store, advance } = createHarness(1);
    store.create();
    advance(1_001);

    const replacement = store.create();

    expect(replacement.token).toBe('opaque-token-2');
    expect(store.getStats().activeSessions).toBe(1);
  });

  it('rejects a new session rather than evicting an active session', () => {
    const { store } = createHarness(1);
    const active = store.create();

    expect(() => store.create()).toThrow(SessionCapacityError);
    expect(store.get(active.token)?.id).toBe(active.session.id);
  });
});
