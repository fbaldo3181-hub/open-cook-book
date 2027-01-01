import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import type { PageLike } from '../../interfaces.js';
import { DATA_FOLDER } from '../../constants.js';
import { join } from 'path';
import * as Scribe from '../../scribe.js';
import type { ProgressMessage } from '../../scribe.js';
import { existsSync, rename } from 'fs';


const DEFAULT_LANGUAGE = 'spa';

@Injectable()
export class ImageToTextService implements OnModuleDestroy {
  // scribe.js-ocr est un module ESM : on le charge avec un import dynamique
  private scribe?: Promise<any>;
  private logger: Logger;

  constructor() {
    this.logger = new Logger(ImageToTextService.name);
  }

  private async loadWorker(language: string = DEFAULT_LANGUAGE): Promise<any> {
    // @ts-ignore: scribe.js-ocr is an ESM module and may not have type definitions
    this.scribe ??= import('scribe.js-ocr').then((m) => m.default);
    const scribe = await this.scribe;
    if (existsSync(join(DATA_FOLDER, 'traineddata', language + '.traineddata'))) {
      scribe.opt.langPath = join(DATA_FOLDER, 'traineddata'); 
    }
    scribe.opt.progressHandler = (msg: ProgressMessage) => {
      this.logger.log('OCR Progress: ' + msg.type, msg.info);
    };
    return scribe;
  }

  async convertImageToText(imagePath: string, language: string = DEFAULT_LANGUAGE): Promise<PageLike> {
    const scribe = await this.loadWorker(language);
    const doc = await scribe.openDocument([imagePath]);
    await doc.recognize({ langs: [language] });
    try {
      const page = doc.getPage(0);
      return page;
    } catch (error) {
      this.logger.error('Error converting image to text', error);
      throw error;
    } finally {
      await doc.close();
      if (existsSync(join(process.cwd(), language + '.traineddata'))) {
        const oldPath = join(process.cwd(), language + '.traineddata');
        const newPath = join(DATA_FOLDER, 'traineddata', language + '.traineddata.gz');
        rename(oldPath, newPath, (err) => {
          if (err) this.logger.error('Error moving traineddata file', err);
        });
      }
    }
  }

  async onModuleDestroy() {
    // Arrête les workers OCR à la fermeture de l'application
    if (this.scribe) await (await this.scribe).terminate();
  }
}
