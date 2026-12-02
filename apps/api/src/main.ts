import 'reflect-metadata';
import 'dotenv/config';

import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module.js';
import { configureApplication } from './application.js';
import { APP_CONFIG, type AppConfig } from './config/app-config.js';

async function bootstrap(): Promise<void> {
  const application = await NestFactory.create(AppModule);
  configureApplication(application);
  const config = application.get<AppConfig>(APP_CONFIG);
  await application.listen(config.port);
}

bootstrap().catch(() => {
  console.error('CodeMentor API failed to start. Check server configuration.');
  process.exitCode = 1;
});
