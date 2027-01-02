// Script called by the ImageToTextService as child process
import { Logger } from '@nestjs/common';
import { ProgressMessage } from '../../scribe.js';
import { parseRecipe } from '../../recipe/recipe.parser.js';
import { Language } from '../../recipe/languages.js';

const logger = new Logger('OCR Worker');
const [filePath, language] = process.argv.slice(2);

let scribe: any;
let doc: any;
let reply: { json: string } | { error: string };

try {
  // @ts-ignore: scribe.js-ocr is an ESM module and may not have type definitions
  scribe = (await import('scribe.js-ocr')).default;
  scribe.opt.workerN = 1; // une image à la fois : limite la mémoire utilisée
  scribe.opt.progressHandler = (msg: ProgressMessage) => {
    logger.log('OCR Progress: ' + msg.type);
  };
  doc = await scribe.openDocument([filePath]);
  await doc.recognize({ langs: [language] });
  const data = parseRecipe(doc.getPage(0), language as Language);
  reply = { json: JSON.stringify(data) };
} catch (e) {
  logger.error('OCR Error: ' + (e as Error).message, (e as Error).stack);
  reply = { error: (e as Error).message };
}

// Le message doit être parti avant de quitter : send() est asynchrone
await new Promise<void>((done) => process.send!(reply, () => done()));

try {
  await doc?.close();
  await scribe?.terminate();
} catch (e) {
  logger.warn('Cleanup failed: ' + (e as Error).message);
}
process.exit('error' in reply ? 1 : 0);