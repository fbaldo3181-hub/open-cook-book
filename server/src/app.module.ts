import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { DrizzleModule } from '@nestjs/drizzle';
import { MulterModule } from '@nestjs/platform-express';
import { ConfigModule } from '@nestjs/config';
import { memoryStorage } from 'multer';
import { HttpModule } from '@nestjs/axios';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { drizzle } from 'drizzle-orm/libsql/node';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { DATA_FOLDER } from './constants.js';

import { AppService } from './app.service.js';
import { RecipeService } from './recipe/recipe.service.js';
import { RecipeController } from './recipe/recipe.controller.js';
import { AppController } from './app.controller.js';
import { relations } from './database/relations.js';
import { FileService } from './services/file/file.service.js';
import { ImageToTextService } from './services/image-to-text/image-to-text.service.js';
import { OcrController } from './ocr.controller.js';

async function createDrizzleConfig() {
  try {
    await readFile(join(DATA_FOLDER, 'token.txt'), 'utf-8');
  } catch (err) {
    console.error('Auth token not found', err);
    process.exit(1);
  }
  const authToken = await readFile(join(DATA_FOLDER, 'token.txt'), 'utf-8');
  const connection = {
    authToken,
    url: `file:${join(DATA_FOLDER, 'db.sqlite')}`,
  };

  const db = drizzle({ connection, relations });
  console.log('static folder:', join(DATA_FOLDER, 'photos'));
  await migrate(db, { migrationsFolder: './drizzle' });
  return { db };
}

@Module({
  imports: [
    MulterModule.register({ storage: memoryStorage() }),
    ConfigModule.forRoot({ envFilePath: '../.env' }),
    DrizzleModule.forRootAsync({ useFactory: createDrizzleConfig }),
    HttpModule,
    ServeStaticModule.forRoot({
      rootPath: join(DATA_FOLDER, 'photos'),
      exclude: ['/api/{*test}'],
      serveStaticOptions: {
        fallthrough: false,
        immutable: true,
        extensions: ['jpg', 'jpeg', 'png', 'gif'],
        setHeaders: (res) => {
          res.setHeader('Cache-Control', 'public, max-age=31536000');
        },
      },
    }),
  ],
  controllers: [AppController, RecipeController, OcrController],
  providers: [AppService, FileService, RecipeService, ImageToTextService],
})
export class AppModule {}
