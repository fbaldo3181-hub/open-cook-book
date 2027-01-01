import {
  BadRequestException,
  Controller,
  InternalServerErrorException,
  Logger,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseRecipe } from './recipe/recipe.parser.js';
import type { Language } from './recipe/languages.js';
import { RecipeService } from './recipe/recipe.service.js';
import { ImageToTextService } from './services/image-to-text/image-to-text.service.js';
import { RecipeDto } from './dto/recipe.dto.js';
import { EXTENSIONS } from './constants.js';

@Controller('ocr')
export class OcrController {
  constructor(
    private readonly ocrService: ImageToTextService,
    private readonly recipeService: RecipeService,
  ) {}

  @Post()
  @UseInterceptors(
    // Sans option "storage", Multer garde le fichier en mémoire (file.buffer)
    FileInterceptor('image', {
      limits: { fileSize: 10 * 1024 * 1024, files: 1 },
    }),
  )
  async extractText(@UploadedFile() file?: Express.Multer.File, @Query('lang') language?: Language) {
    if (!file) {
      throw new BadRequestException('Aucun fichier reçu (champ "image")');
    }

    const extension = EXTENSIONS[file.mimetype];
    if (!extension) {
      throw new BadRequestException('Seuls les PNG et JPEG sont acceptés');
    }

    let dto = {};

    // Dossier unique par requête ; le nom envoyé par le client n'est pas utilisé
    const dir = await mkdtemp(join(tmpdir(), 'ocr-'));
    try {
      const path = join(dir, `image${extension}`);
      await writeFile(path, file.buffer);

      const page = await this.ocrService.convertImageToText(path, language);
      dto = parseRecipe(page, language);
    } catch (error) {
      console.error(error);
      Logger.error((error as Error).message);
      throw new InternalServerErrorException(
        "Erreur lors de l'extraction du texte " +
          join(dir, `image${extension}`),
      );
    } finally {
      await rm(dir, { recursive: true, force: true });
    }

    try {
      return this.recipeService.create(dto as RecipeDto);
    } catch (error) {
      console.error(error);
      Logger.error((error as Error).message);
      throw new InternalServerErrorException(
        'Erreur lors de la création de la recette',
      );
    }
  }
}
