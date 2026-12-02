import { Module, RequestMethod, type MiddlewareConsumer, type NestModule } from '@nestjs/common';

import { HealthModule } from './health/health.module.js';
import { SessionMiddleware } from './sessions/session.middleware.js';
import { SessionsModule } from './sessions/sessions.module.js';

@Module({ imports: [SessionsModule, HealthModule] })
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(SessionMiddleware).forRoutes({ path: '{*path}', method: RequestMethod.ALL });
  }
}
