import { createOpenApiDocument } from '@codementor/contracts';
import type { OpenAPIObject } from '@nestjs/swagger';

export function createApiOpenApiDocument(): OpenAPIObject {
  const sharedDocument = createOpenApiDocument();

  return {
    ...sharedDocument,
    paths: {
      '/api/v1/health/live': {
        get: {
          operationId: 'healthLive',
          summary: 'Process liveness',
          responses: {
            '200': { description: 'The API process is alive.' },
          },
        },
      },
      '/api/v1/health/ready': {
        get: {
          operationId: 'healthReady',
          summary: 'Required dependency readiness',
          responses: {
            '200': { description: 'Required local dependencies are ready.' },
          },
        },
      },
    },
  } as unknown as OpenAPIObject;
}
