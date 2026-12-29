import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { getEnv } from './config/env';

async function bootstrap(): Promise<void> {
  const env = getEnv();
  const app = await NestFactory.create(AppModule, {
    logger: env.NODE_ENV === 'production' ? ['error', 'warn'] : ['log', 'error', 'warn'],
  });
  app.enableCors({
    origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(',').map((s) => s.trim()),
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-player-token'],
  });
  app.enableShutdownHooks();
  await app.listen(env.PORT, env.HOST);
  process.stdout.write(
    `${JSON.stringify({ level: 'info', event: 'ma_soi_api_started', port: env.PORT })}\n`,
  );
}

void bootstrap();
