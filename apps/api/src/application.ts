import type { INestApplication } from '@nestjs/common';
import { SwaggerModule } from '@nestjs/swagger';

import { createApiOpenApiDocument } from './openapi.js';

export function configureApplication(application: INestApplication): void {
  application.setGlobalPrefix('api/v1');
  SwaggerModule.setup('api/docs', application, createApiOpenApiDocument(), {
    jsonDocumentUrl: '/api/docs-json',
    raw: ['json'],
    customSiteTitle: 'CodeMentor AI API',
  });
}
