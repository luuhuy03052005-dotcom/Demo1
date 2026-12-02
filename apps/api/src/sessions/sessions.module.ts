import { Global, Module } from '@nestjs/common';

import { APP_CONFIG, loadAppConfig, type AppConfig } from '../config/app-config.js';
import { MemorySessionStore } from './memory-session.store.js';
import { SessionMiddleware } from './session.middleware.js';
import { SESSION_STORE } from './session-store.js';

@Global()
@Module({
  providers: [
    {
      provide: APP_CONFIG,
      useFactory: () => loadAppConfig(process.env),
    },
    {
      provide: SESSION_STORE,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) =>
        new MemorySessionStore({
          ttlMs: config.sessionTtlSeconds * 1_000,
          maxEntries: config.sessionMaxEntries,
        }),
    },
    SessionMiddleware,
  ],
  exports: [APP_CONFIG, SESSION_STORE, SessionMiddleware],
})
export class SessionsModule {}
