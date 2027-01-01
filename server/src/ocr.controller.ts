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
import type { Language } from './recipe/languages.js';
import { RecipeService } from './recipe/recipe.service.js';
import { ImageToTextService } from './services/image-to-text/image-to-text.service.js';
import { RecipeDto } from './dto/recipe.dto.js';
import { EXTENSIONS } from './constants.js';

@Controller('ocr')
export class OcrController {
  private logger = new Logger(OcrController.name);

  constructor(
    private readonly ocrService: ImageToTextService,
    private readonly recipeService: RecipeService,
  ) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { fileSize: 10 * 1024 * 1024, files: 1 },
    }),
  )
  async extractText(
    @UploadedFile() file?: Express.Multer.File,
    @Query('lang') language?: Language,
  ) {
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

      dto = await this.ocrService.convertImageToText(path, language);
    } catch (error) {
      this.logger.error((error as Error).message);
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
      this.logger.error((error as Error).message);
      throw new InternalServerErrorException(
        'Erreur lors de la création de la recette',
      );
    }
  }
}
