import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { AppModule } from '../app.module.js';
import { configureApplication } from '../application.js';

describe('operational API', () => {
  let application: INestApplication;

  beforeEach(async () => {
    const moduleReference = await Test.createTestingModule({ imports: [AppModule] }).compile();
    application = moduleReference.createNestApplication();
    configureApplication(application);
    await application.init();
  });

  afterEach(async () => {
    await application.close();
  });

  it('reports liveness without creating a guest session', async () => {
    const response = await request(application.getHttpServer())
      .get('/api/v1/health/live')
      .expect(200);

    expect(response.body).toEqual({ status: 'ok' });
    expect(response.headers['set-cookie']).toBeUndefined();
  });

  it('reports readiness from required local dependencies only', async () => {
    const response = await request(application.getHttpServer())
      .get('/api/v1/health/ready')
      .expect(200);

    expect(response.body).toEqual({
      status: 'ready',
      dependencies: { sessionStore: 'ready' },
    });
  });

  it('serves OpenAPI JSON generated from the shared contracts', async () => {
    const response = await request(application.getHttpServer()).get('/api/docs-json').expect(200);

    expect(response.body.openapi).toBe('3.1.0');
    expect(response.body.components.schemas.ReviewInput).toBeDefined();
    expect(response.body.paths['/api/v1/health/live']).toBeDefined();
  });
});
