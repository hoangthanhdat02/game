import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { getEnv } from './config/env';

async function bootstrap(): Promise<void> {
  const env = getEnv();
  const app = await NestFactory.create(AppModule, {
    logger: env.NODE_ENV === 'production' ? ['error', 'warn'] : ['log', 'error', 'warn'],
  });

  const corsOrigin =
    env.CORS_ORIGIN === '*'
      ? true
      : env.CORS_ORIGIN.split(',').map((item) => item.trim());

  app.enableCors({
    origin: corsOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-player-token', 'x-request-id'],
  });

  app.enableShutdownHooks();

  await app.listen(env.PORT, env.HOST);
  process.stdout.write(
    `${JSON.stringify({
      level: 'info',
      event: 'server_started',
      host: env.HOST,
      port: env.PORT,
      env: env.NODE_ENV,
      timestamp: new Date().toISOString(),
    })}\n`,
  );
}

void bootstrap();
