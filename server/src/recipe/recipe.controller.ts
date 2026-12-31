import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

import type { RecipeDto } from '../dto/recipe.dto.js';
import { RecipeService } from './recipe.service.js';
import { Recipe } from '../database/schema.js';
import type { RecipeWithRelations } from '../interfaces.js';
import { EXTENSIONS } from '../constants.js';

@Controller('recipes')
export class RecipeController {
  constructor(private service: RecipeService) {}

  @Get()
  getAll(
    @Query() query: { limit?: number; offset?: number; search?: string },
  ): Promise<{ data: RecipeWithRelations[]; total: number }> {
    return this.service.findAll(query.limit, query.offset, query.search);
  }

  @Get('/count')
  getCount(): Promise<number> {
    return this.service.count();
  }

  @Get('/:id')
  getOneById(@Param('id') id: string): Promise<RecipeWithRelations> {
    return this.service.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RecipeDto,
  ): Promise<RecipeWithRelations> {
    return this.service.updateRecipe(id, dto);
  }

  @Post()
  create(@Body() recipe: RecipeDto): Promise<RecipeWithRelations> {
    return this.service.create(recipe);
  }

  @Delete(':id')
  delete(@Param('id') id: string): Promise<void> {
    return this.service.delete(+id);
  }

  @Post('/:id/photo')
  @UseInterceptors(FileInterceptor('file'))
  addPhoto(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() photo: Express.Multer.File,
  ): Promise<RecipeWithRelations> {
    console.log(photo)
    if (!photo) {
      throw new BadRequestException('Aucun fichier reçu (champ "image")');
    }

    const extension = EXTENSIONS[photo.mimetype];
    if (!extension) {
      throw new BadRequestException('Seuls les PNG et JPEG sont acceptés');
    }
    return this.service.addPhoto(id, [photo]);
  }
}
