import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

export enum Difficulty {
  EASY = 'Facile',
  MEDIUM = 'Moyen',
  HARD = 'Difficile',
}

export enum Units {
  gramme = 'g',
  kilo = 'kg',
  millilitre = 'ml',
  centilitre = 'cl',
  décilitre = 'dl',
  litre = 'l',
  pincée = 'pincées',
  'cuillère à soupe' = 'c.à.s',
  'cuillère à café' = 'c.à.c',
  tasse = 't',
  pièce = '',
  pot = 'pot',
  sachet = 'sachet',
  gousse = 'gousse',
  tete = 'tête',
  zeste = 'zeste',
  'un peu' = 'un peu',
}

export const UNITS = {
  gramme: 'g',
  kilo: 'kg',
  millilitre: 'ml',
  centilitre: 'cl',
  décilitre: 'dl',
  litre: 'l',
  pincée: 'pincée',
  'cuillère à soupe': 'c. à s.',
  'cuillère à café': 'c. à c.',
  tasse: 't',
  pièce: '',
  pot: 'pot',
  sachet: 'sachet',
  gousse: 'gousse',
  tete: 'tête',
  zeste: 'zeste',
  'un peu': 'un peu',
};

export const EXTENSIONS: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
};

export const DATA_FOLDER = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'data',
);
