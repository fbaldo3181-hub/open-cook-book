import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import type { PageLike } from '../../interfaces.js';

const DEFAULT_LANGUAGE = 'spa';

@Injectable()
export class ImageToTextService implements OnModuleDestroy {
  // scribe.js-ocr est un module ESM : on le charge avec un import dynamique
  private scribe?: Promise<any>;
  private logger: Logger;

  constructor() {
    this.logger = new Logger(ImageToTextService.name);
  }

  private loadWorker() {
    this.scribe ??= import('scribe.js-ocr').then((m) => m.default);
    return this.scribe;
  }

  async convertImageToText(imagePath: string, language: string = DEFAULT_LANGUAGE): Promise<PageLike> {
    const scribe = await this.loadWorker();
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
    }
  }

  async onModuleDestroy() {
    // Arrête les workers OCR à la fermeture de l'application
    if (this.scribe) await (await this.scribe).terminate();
  }
}
