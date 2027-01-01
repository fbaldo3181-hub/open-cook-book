import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { mkdir, readdir, rm, rmdir, writeFile } from 'fs/promises';
import { basename, join, resolve } from 'path';
import { DATA_FOLDER } from '../../constants.js';

/** Relatif au dossier depuis lequel l'application est lancée */
export const PHOTO_DIR = resolve(DATA_FOLDER, 'photos');

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

@Injectable()
export class FileService {
  private readonly logger = new Logger(FileService.name);

  /** Enregistre la photo dans PHOTO_DIR/<recipeId>/ sous un nom unique */
  async saveFile(
    recipeId: number,
    file: Express.Multer.File,
  ): Promise<{ name: string; url: string }> {
    const extension = EXTENSIONS[file.mimetype];
    if (!extension || !file.buffer?.length) {
      throw new BadRequestException('Unsupported or empty image');
    }

    const folder = join(PHOTO_DIR, String(recipeId));
    const name = `${randomUUID()}${extension}`;
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, name), file.buffer);
    this.logger.log(`Photo ${name} saved for recipe ${recipeId}.`);

    return { name, url: `${recipeId}/${name}` };
  }

  /** Supprime une photo, puis le dossier de la recette s'il est vide */
  async deleteFile(recipeId: number, fileName: string): Promise<void> {
    const folder = join(PHOTO_DIR, String(recipeId));
    // force : pas d'erreur si le fichier a déjà disparu
    await rm(join(folder, basename(fileName)), { force: true });

    try {
      if ((await readdir(folder)).length === 0) {
        await rmdir(folder);
      }
    } catch (error) {
      // La photo est supprimée : un échec du ménage n'est pas bloquant
      this.logger.warn((error as Error).message);
    }
  }
}
