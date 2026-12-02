import { Inject, Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { SESSION_STORE, type SessionRecord, type SessionStore } from './session-store.js';

const SESSION_COOKIE = 'codementor_session';
const OPERATIONAL_PATHS = ['/api/v1/health', '/api/docs'];

export interface RequestWithGuestSession extends Request {
  guestSession: SessionRecord;
}

@Injectable()
export class SessionMiddleware implements NestMiddleware {
  constructor(
    @Inject(SESSION_STORE) private readonly store: SessionStore,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  use(request: Request, response: Response, next: NextFunction): void {
    if (OPERATIONAL_PATHS.some((path) => request.originalUrl.startsWith(path))) {
      next();
      return;
    }

    try {
      const token = readCookie(request.headers.cookie, SESSION_COOKIE);
      const existing = token === undefined ? null : this.store.touch(token);
      if (existing !== null) {
        (request as RequestWithGuestSession).guestSession = existing;
        next();
        return;
      }

      const created = this.store.create();
      (request as RequestWithGuestSession).guestSession = created.session;
      response.setHeader('Set-Cookie', this.createCookie(created.token));
      next();
    } catch (error: unknown) {
      next(error);
    }
  }

  private createCookie(token: string): string {
    const attributes = [
      `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
      'HttpOnly',
      'SameSite=Lax',
      'Path=/',
      `Max-Age=${this.config.sessionTtlSeconds}`,
    ];
    if (this.config.secureCookies) {
      attributes.push('Secure');
    }
    return attributes.join('; ');
  }
}

function readCookie(header: string | undefined, name: string): string | undefined {
  if (header === undefined) {
    return undefined;
  }

  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator === -1 || part.slice(0, separator).trim() !== name) {
      continue;
    }
    try {
      return decodeURIComponent(part.slice(separator + 1).trim());
    } catch {
      return undefined;
    }
  }
  return undefined;
}
