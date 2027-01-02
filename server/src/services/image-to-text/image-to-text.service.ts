import { Injectable, Logger } from '@nestjs/common';
import { fork } from 'node:child_process';
import { resolve } from 'node:path';
import { DATA_FOLDER } from '../../constants.js';
import { RecipeDto } from '../../dto/recipe.dto.js';


const DEFAULT_LANGUAGE = 'fra';

@Injectable()
export class ImageToTextService {
  private logger = new Logger(ImageToTextService.name);

  constructor() {}

  async convertImageToText(imagePath: string, language: string = DEFAULT_LANGUAGE): Promise<RecipeDto> {
    const scriptPath = resolve('dist', 'services', 'image-to-text', 'ocr-worker.js');

    const child = fork(scriptPath, [imagePath, language], {
      cwd: DATA_FOLDER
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
