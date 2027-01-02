import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { fork } from 'node:child_process';
import { dirname, resolve as resolvePath } from 'node:path';
import { DATA_FOLDER } from '../../constants.js';
import { RecipeDto } from '../../dto/recipe.dto.js';
import { createWriteStream, existsSync } from 'node:fs';
import { mkdir, rename, rm } from 'fs/promises';
import type { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import { firstValueFrom } from 'rxjs';


const DEFAULT_LANGUAGE = 'fra';

@Injectable()
export class ImageToTextService {
  private logger = new Logger(ImageToTextService.name);

  constructor(private readonly http: HttpService) {}

  async downloadTrainedData(lang: string): Promise<void> {
  const target = resolvePath(DATA_FOLDER, `traineddata/${lang}.traineddata`);
  // const temp = `${target}.part`;
  await mkdir(dirname(target), { recursive: true });

  const { data } = await firstValueFrom(
    this.http.get<Readable>(
      `https://github.com/tesseract-ocr/tessdata/raw/4.00/${lang}.traineddata`,
      { responseType: 'stream' },
    ),
  );

  try {
    await pipeline(data, createWriteStream(target));
  } catch (error) {
    // await rm(temp, { force: true });
    throw error;
  }
}

  // async ensureTrainedData(lang: string): Promise<void> {
  //   return new Promise<void>((resolve, reject) => {
  //     // Implement logic to ensure the OCR model is trained and ready
  //     const trainedDataExists = existsSync(
  //       resolvePath(DATA_FOLDER, `traineddata/${DEFAULT_LANGUAGE}.traineddata`),
  //     );
  //     if (!trainedDataExists) {
  //       return this.downloadTrainedData(lang).then(resolve).catch(reject);
  //     } else {
  //       resolve();
  //     }
  //   });
  // }

  async convertImageToText(
    imagePath: string,
    language: string = DEFAULT_LANGUAGE,
  ): Promise<RecipeDto> {
    // await this.ensureTrainedData(language);
    const scriptPath = resolvePath(
      'dist',
      'services',
      'image-to-text',
      'ocr-worker.js',
    );

    const child = fork(scriptPath, [imagePath, language], {
      cwd: DATA_FOLDER,
    });

    return new Promise<RecipeDto>((resolve, reject) => {
      child.on('message', (resultat: { json: string }) => {
        if (resultat?.json) {
          this.logger.log('Received data from worker:', resultat.json);
          resolve(JSON.parse(resultat.json));
        } else {
          reject(new Error('No data received from worker'));
        }
      });
      child.on('error', (err) => {
        reject(err);
      });
      child.on('exit', (code) => {
        if (code !== 0) {
          reject(new Error(`Worker exited with code ${code}`));
        }
      });
    });
  }
}
