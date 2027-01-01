// Script called by the ImageToTextService as child process
import { Logger } from '@nestjs/common';
import { ProgressMessage } from '../../scribe.js';
import { parseRecipe } from '../../recipe/recipe.parser.js';
import { Language } from '../../recipe/languages.js';

const logger = new Logger('OCR Worker');
const [filePath, language] = process.argv.slice(2);
let scribe;
let doc;
let err;
try {
  // @ts-ignore: scribe.js-ocr is an ESM module and may not have type definitions
  scribe = await import('scribe.js-ocr').then((m) => m.default);
  scribe.opt.progressHandler = (msg: ProgressMessage) => {
    logger.log('OCR Progress: ' + msg.type, msg.info);
  };
  scribe.opt.langPath = `traineddata/${language}.traineddata`;
  doc = await scribe.openDocument([filePath]);
  await doc.recognize({ langs: [language] });
  const page = doc.getPage(0);
  await scribe.terminate();
  const data = parseRecipe(page, language as Language);

  // console.log('Exported data:', Buffer.from(data).toString());
  // @ts-ignore
  process.send({ json: JSON.stringify(data) });
  process.exit(0);
} catch (e) {
  err = e;
  logger.error('OCR Error: ' + (err as Error).message, err);
  // @ts-ignore
  process.send({ error: (err as Error).message });
  process.exit(1);
} finally {
  if (doc) {
    await doc.close();
    await scribe.terminate();
  }
}
