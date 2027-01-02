import {
  Injectable,
  InternalServerErrorException,
  Logger,
  ConflictException,
  HttpException,
  NotFoundException,
} from '@nestjs/common';
import { count } from 'drizzle-orm/sql/functions/index';
import { eq, ilike } from 'drizzle-orm/sql/expressions/index';
import { InjectDrizzle } from '@nestjs/drizzle';
import { BadRequestException } from '@nestjs/common';

import { FileService } from '../services/file/file.service.js';
import { Units } from '../constants.js';
import {
  steps,
  recipes,
  ingredientsQuantities,
  ingredients,
  units,
  photos,
} from '../database/schema.js';
import { RecipeDto } from '../dto/recipe.dto.js';
import { IngredientsQuantityDto } from '../dto/ingredientQuantity.dto.js';
import { type Database } from '../database/database.js';
import { RecipeWithRelations } from '../interfaces.js';
import { DrizzleQueryError } from 'drizzle-orm/errors';

/** La base ou une transaction en cours */
type Executor =
  Database | Parameters<Parameters<Database['transaction']>[0]>[0];

const UNIT_ALIASES: Record<string, { label: string; slug: string }> = {
  cac: { label: 'cuillère à café', slug: 'c. à c.' },
  cas: { label: 'cuillère à soupe', slug: 'c. à s.' },
};

const RECIPE_RELATIONS = {
  ingredients: { with: { unit: true, ingredient: true } },
  photos: true,
  steps: { orderBy: { position: 'asc' } },
} as const;

@Injectable()
export class RecipeService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly fileService: FileService,
  ) {}

  count(): Promise<number> {
    return this.db
      .select({ count: count() })
      .from(recipes)
      .then((result) => result[0].count);
  }

  async findAll(
    limit = 100,
    offset = 0,
    q?: string,
  ): Promise<{ data: RecipeWithRelations[]; total: number }> {
    let query: any = {
      with: RECIPE_RELATIONS,
      limit,
      offset,
    };
    if (q) {
      query.where = { title: { ilike: `%${q}%` } };
    }

    const data = await this.db.query.recipes.findMany(query);
    const countParams = q ? ilike(recipes.title, `%${q}%`) : undefined;
    const total = await this.db.$count(recipes, countParams);
    return { data: data as RecipeWithRelations[], total };
  }

  async findOne(id: number): Promise<RecipeWithRelations> {
    const recipe = await this.db.query.recipes.findFirst({
      where: { id },
      with: RECIPE_RELATIONS,
    });
    return recipe as RecipeWithRelations;
  }

  async create(recipeDto: RecipeDto): Promise<RecipeWithRelations> {
    this.assertComplete(recipeDto);

    const existingRecipe = await this.db.query.recipes.findFirst({
      where: { title: recipeDto.title },
    });
    if (existingRecipe) {
      throw new ConflictException(
        `Recipe with title ${recipeDto.title} already exists`,
      );
    }

    try {
      // ts-ignore for Drizzle type inference
      // @ts-ignore
      const id: number = await this.db.transaction(async (tx) => {
        const [recipe] = await tx
          .insert(recipes)
          .values(this.toRecipeValues(recipeDto))
          .returning();
        await this.addContent(tx, recipe.id, recipeDto);
        return recipe.id;
      });
      Logger.log(
        `New recipe ${recipeDto.title} created.`,
        'RecipeService.create',
      );
      return this.findOne(id);
    } catch (error) {
      this.handleError(error, 'RecipeService.create');
    }
  }

  /** Remplace les informations, les ingrédients et les étapes d'une recette */
  async updateRecipe(
    id: number,
    recipeDto: RecipeDto,
  ): Promise<RecipeWithRelations> {
    this.assertComplete(recipeDto);

    try {
      // ts-ignore for Drizzle type inference
      // @ts-ignore
      await this.db.transaction(async (tx) => {
        const [recipe] = await tx
          .update(recipes)
          .set(this.toRecipeValues(recipeDto))
          .where(eq(recipes.id, id))
          .returning();
        if (!recipe) {
          throw new NotFoundException(`Recipe ${id} not found`);
        }

        const oldIngredients = await tx
          .select({ id: ingredientsQuantities.id })
          .from(ingredientsQuantities)
          .where(eq(ingredientsQuantities.recipeId, id));
        for (const row of oldIngredients) {
          await this.removeIngredient(row.id, tx);
        }

        const oldSteps = await tx
          .select({ id: steps.id })
          .from(steps)
          .where(eq(steps.recipeId, id));
        for (const row of oldSteps) {
          await this.removeStep(row.id, tx);
        }

        await this.addContent(tx, id, recipeDto);
      });
      Logger.log(`Recipe ${id} updated.`, 'RecipeService.updateRecipe');
      return this.findOne(id);
    } catch (error) {
      this.handleError(error, 'RecipeService.updateRecipe');
    }
  }

  async addIngredient(
    recipeId: number,
    dto: IngredientsQuantityDto,
    db: Executor = this.db,
  ): Promise<void> {
    const [ingredient] = await db
      .insert(ingredients)
      .values({ name: dto.name })
      .onConflictDoUpdate({ target: ingredients.name, set: { name: dto.name } })
      .returning();
    const unit = await this.findOrCreateUnit(dto.unit, db);

    await db.insert(ingredientsQuantities).values({
      ingredientId: ingredient.id,
      unitId: unit.id,
      quantity: dto.quantity,
      recipeId,
    });
  }

  /** Retire un ingrédient d'une recette (l'ingrédient reste au catalogue) */
  async removeIngredient(
    ingredientQuantityId: number,
    db: Executor = this.db,
  ): Promise<void> {
    await db
      .delete(ingredientsQuantities)
      .where(eq(ingredientsQuantities.id, ingredientQuantityId));
  }

  async addStep(
    recipeId: number,
    position: number,
    text: string,
    db: Executor = this.db,
  ): Promise<void> {
    await db.insert(steps).values({ recipeId, position, text });
  }

  async removeStep(stepId: number, db: Executor = this.db): Promise<void> {
    await db.delete(steps).where(eq(steps.id, stepId));
  }

  /** Retrouve une unité par libellé ou abréviation, sinon la crée */
  async findOrCreateUnit(input?: string, db: Executor = this.db) {
    const value = input?.trim() || 'pièce';
    const alias =
      UNIT_ALIASES[value.toLowerCase().replace(/[\s.]/g, '').replace('à', 'a')];
    const label = alias?.label ?? value;
    const slug =
      alias?.slug ?? (Units as Record<string, string>)[label] ?? label;

    const allUnits = await db.select().from(units);
    const existing = allUnits.find(
      (u) => u.label === label || u.slug === value,
    );
    if (existing) {
      return existing;
    }

    const [created] = await db
      .insert(units)
      .values({ label, slug })
      .onConflictDoUpdate({ target: units.label, set: { label } })
      .returning();
    Logger.debug(
      `Unit created: ${created.label} (${created.slug})`,
      'RecipeService.findOrCreateUnit',
    );
    return created;
  }

  /** Séquentiel : une transaction n'utilise qu'une seule connexion */
  private async addContent(
    db: Executor,
    recipeId: number,
    dto: RecipeDto,
  ): Promise<void> {
    for (const ingredient of dto.ingredients) {
      await this.addIngredient(recipeId, ingredient, db);
    }
    for (const [index, step] of dto.steps.entries()) {
      await this.addStep(recipeId, step.position ?? index, step.text || '', db);
    }
  }

  private assertComplete(dto: RecipeDto): void {
    if (!dto.ingredients?.length) {
      throw new BadRequestException('No ingredient provided');
    }
    if (!dto.steps?.length) {
      throw new BadRequestException('No step provided');
    }
  }

  private toRecipeValues({
    title,
    preparationTime,
    cookingTime,
    difficulty,
  }: RecipeDto) {
    return { title, preparationTime, cookingTime, difficulty };
  }

  private handleError(error: unknown, context: string): never {
    if (error instanceof HttpException) {
      throw error;
    }
    const { code, cause } = error as {
      code?: string;
      cause?: { code?: string };
    };
    if ((cause?.code ?? code) === '23505') {
      throw new ConflictException(
        'A record with the same unique value already exists',
      );
    }
    Logger.error(
      'Database error: ' + (error as DrizzleQueryError).cause?.message,
      context,
    );
    throw new InternalServerErrorException((error as Error).message);
  }

  async addPhoto(recipeId: number, data: Express.Multer.File[]): Promise<any> {
    const [recipe] = await this.db
      .select()
      .from(recipes)
      .where(eq(recipes.id, recipeId));
    if (!recipe || !data) {
      return;
    }
    await Promise.all(
      data.map(async (file) => {
        Logger.log(`Save photo ${file.filename}`, 'RecipeService.addPhoto');

        const { name, url } = await this.fileService.saveFile(recipe.id, file);
        await this.db.insert(photos).values({
          name,
          label: file.originalname,
          url,
          recipeId,
        });
      }),
    );
    return this.findOne(recipeId);
  }

  async delete(id: number): Promise<void> {
    const [recipe] = await this.db
      .select()
      .from(recipes)
      .where(eq(recipes.id, id));
    if (!recipe) {
      return;
    }
    try {
      const files = await this.db
        .select()
        .from(photos)
        .where(eq(photos.recipeId, recipe.id));
      await this.db.delete(recipes).where(eq(recipes.id, recipe.id));
      await Promise.all(
        files.map(async (file) => {
          await this.fileService.deleteFile(recipe.id, file.name);
        }),
      );
    } catch (error) {
      Logger.error((error as Error).message, 'RecipeService.delete');
      throw error;
    }
  }
}
