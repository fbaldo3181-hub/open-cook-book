import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { existsSync, writeFileSync } from 'fs';
import { randomUUID } from 'crypto';
import { join } from 'path';
import { DATA_FOLDER } from './constants.js';
const PHOTO_DIR = join(DATA_FOLDER, 'photos');

async function bootstrap() {
  const tokenPath = join(DATA_FOLDER, 'token.txt');
  const exists = existsSync(tokenPath);
  if (!exists) {
    const token = randomUUID();
    writeFileSync(tokenPath, token);
  }
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableCors();
  app.setGlobalPrefix('api');
  app.useStaticAssets(PHOTO_DIR, { prefix: '/photos/' });
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
