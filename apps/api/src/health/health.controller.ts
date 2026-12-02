import { Controller, Get, Inject } from '@nestjs/common';

import { SESSION_STORE, type SessionStore } from '../sessions/session-store.js';

@Controller('health')
export class HealthController {
  constructor(@Inject(SESSION_STORE) private readonly sessionStore: SessionStore) {}

  @Get('live')
  live(): { status: 'ok' } {
    return { status: 'ok' };
  }

  @Get('ready')
  ready(): { status: 'ready'; dependencies: { sessionStore: 'ready' } } {
    this.sessionStore.getStats();
    return {
      status: 'ready',
      dependencies: { sessionStore: 'ready' },
    };
  }
}
