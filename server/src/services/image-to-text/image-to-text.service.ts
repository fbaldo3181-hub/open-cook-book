import { Injectable, Logger } from '@nestjs/common';
import { fork } from 'node:child_process';
import { resolve as resolvePath } from 'node:path';
import { DATA_FOLDER } from '../../constants.js';
import { RecipeDto } from '../../dto/recipe.dto.js';

const DEFAULT_LANGUAGE = 'fra';
const TIMEOUT = 110_000; // sous le proxy_read_timeout de nginx (120 s)

@Injectable()
export class ImageToTextService {
  private logger = new Logger(ImageToTextService.name);

  async convertImageToText(
    imagePath: string,
    language: string = DEFAULT_LANGUAGE,
  ): Promise<RecipeDto> {
    const scriptPath = resolvePath(
      'dist',
      'services',
      'image-to-text',
      'ocr-worker.js',
    );

    const child = fork(scriptPath, [imagePath, language], {
      cwd: DATA_FOLDER,
      stdio: ['ignore', 'inherit', 'pipe', 'ipc'],
      timeout: TIMEOUT,
    });

    // Garde la fin de stderr : un plantage natif n'écrit que là
    let stderr = '';
    child.stderr?.on('data', (chunk: Buffer) => {
      process.stderr.write(chunk);
      stderr = (stderr + chunk.toString()).slice(-2000);
    });

    return new Promise<RecipeDto>((resolve, reject) => {
      child.on('message', (result: { json?: string; error?: string }) => {
        if (result.json) {
          resolve(JSON.parse(result.json));
        } else {
          reject(new Error(result.error ?? 'No data received from worker'));
        }
      });
      child.on('error', reject);
      // Sans effet si la promesse est déjà résolue
      child.on('close', (code, signal) => {
        const reason = signal ? `signal ${signal}` : `code ${code}`;
        this.logger.log(`Worker closed with ${reason}`);
        reject(new Error(`Worker stopped with ${reason}. ${stderr}`));
      });
    });
  }
}