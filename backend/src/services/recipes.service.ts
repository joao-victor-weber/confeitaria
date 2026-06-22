import { AppError } from "../errors/app-error";
import { ingredientsRepository } from "../repositories/ingredients.repository";
import { recipesRepository, type PersistRecipeVersionInput } from "../repositories/recipes.repository";
import { toNumber } from "../utils/decimal";
import type {
  CreateRecipeInput,
  CreateRecipeVersionInput,
  ListQuery,
  UpdateRecipeInput,
} from "../validators/catalog.validators";
import { unitsService } from "./units.service";

function mapUnit(unit: { id: string; code: string; name: string; symbol: string; dimension: string }) {
  return {
    id: unit.id,
    code: unit.code,
    name: unit.name,
    symbol: unit.symbol,
    dimension: unit.dimension,
  };
}

function mapVersion(version: NonNullable<Awaited<ReturnType<typeof recipesRepository.findById>>>["currentVersion"]) {
  if (!version) {
    return null;
  }

  return {
    id: version.id,
    version: version.version,
    instructions: version.instructions,
    yieldQuantity: toNumber(version.yieldQuantity),
    yieldUnit: mapUnit(version.yieldUnit),
    preparationTimeMinutes: version.preparationTimeMinutes,
    ovenTimeMinutes: version.ovenTimeMinutes,
    refrigerationTimeMinutes: version.refrigerationTimeMinutes,
    restTimeMinutes: version.restTimeMinutes,
    costAmount: toNumber(version.costAmount),
    ingredients: version.ingredients.map((recipeIngredient) => ({
      id: recipeIngredient.id,
      ingredientId: recipeIngredient.ingredientId,
      ingredientName: recipeIngredient.ingredient.name,
      quantity: toNumber(recipeIngredient.quantity),
      unit: mapUnit(recipeIngredient.unit),
    })),
    createdAt: version.createdAt.toISOString(),
  };
}

function mapRecipe(recipe: Awaited<ReturnType<typeof recipesRepository.findById>>) {
  if (!recipe) {
    return null;
  }

  return {
    id: recipe.id,
    name: recipe.name,
    category: recipe.category,
    description: recipe.description,
    status: recipe.status,
    currentVersion: mapVersion(recipe.currentVersion),
    createdAt: recipe.createdAt.toISOString(),
    updatedAt: recipe.updatedAt.toISOString(),
  };
}

async function getRequiredRecipe(id: string) {
  const recipe = await recipesRepository.findById(id);

  if (!recipe) {
    throw new AppError({
      code: "RECIPE_NOT_FOUND",
      message: "Receita nao encontrada.",
      statusCode: 404,
    });
  }

  return recipe;
}

async function prepareVersionInput(
  input: CreateRecipeVersionInput,
  createdById?: string,
): Promise<PersistRecipeVersionInput> {
  const yieldUnit = await unitsService.getRequiredUnitByCode(input.yieldUnitCode);
  const ingredientIds = input.ingredients.map((ingredient) => ingredient.ingredientId);
  const uniqueIngredientIds = Array.from(new Set(ingredientIds));

  if (uniqueIngredientIds.length > 0) {
    const existingIngredients = await recipesRepository.countIngredientsByIds(uniqueIngredientIds);

    if (existingIngredients !== uniqueIngredientIds.length) {
      throw new AppError({
        code: "INGREDIENT_NOT_FOUND",
        message: "Um ou mais ingredientes da receita nao foram encontrados.",
        statusCode: 404,
      });
    }
  }

  const ingredients = await Promise.all(
    input.ingredients.map(async (ingredient) => {
      const ingredientRecord = await ingredientsRepository.findById(ingredient.ingredientId);
      const unit = await unitsService.getRequiredUnitByCode(ingredient.unitCode);

      if (!ingredientRecord) {
        throw new AppError({
          code: "INGREDIENT_NOT_FOUND",
          message: "Ingrediente da receita nao encontrado.",
          statusCode: 404,
        });
      }

      return {
        ingredientId: ingredient.ingredientId,
        quantity: ingredient.quantity,
        unitId: unit.id,
      };
    }),
  );

  return {
    instructions: input.instructions,
    yieldQuantity: input.yieldQuantity,
    yieldUnitId: yieldUnit.id,
    preparationTimeMinutes: input.preparationTimeMinutes,
    ovenTimeMinutes: input.ovenTimeMinutes,
    refrigerationTimeMinutes: input.refrigerationTimeMinutes,
    restTimeMinutes: input.restTimeMinutes,
    costAmount: input.costAmount,
    createdById,
    ingredients,
  };
}

export const recipesService = {
  async list(query: ListQuery) {
    const recipes = await recipesRepository.list(query);
    return recipes.map((recipe) => mapRecipe(recipe)).filter(Boolean);
  },

  async getById(id: string) {
    return mapRecipe(await getRequiredRecipe(id));
  },

  async listVersions(id: string) {
    await getRequiredRecipe(id);
    const versions = await recipesRepository.listVersions(id);
    return versions.map(mapVersion);
  },

  async create(input: CreateRecipeInput, createdById?: string) {
    const version = await prepareVersionInput(input.version, createdById);
    return mapRecipe(
      await recipesRepository.create({
        name: input.name,
        category: input.category,
        description: input.description,
        version,
      }),
    );
  },

  async update(id: string, input: UpdateRecipeInput, createdById?: string) {
    await getRequiredRecipe(id);

    if (input.name || input.category || input.description || input.status) {
      await recipesRepository.updateMetadata(id, {
        name: input.name,
        category: input.category,
        description: input.description,
        status: input.status,
      });
    }

    if (input.version) {
      const version = await prepareVersionInput(input.version, createdById);
      return mapRecipe(await recipesRepository.createVersion(id, version));
    }

    return mapRecipe(await getRequiredRecipe(id));
  },

  async createVersion(id: string, input: CreateRecipeVersionInput, createdById?: string) {
    await getRequiredRecipe(id);
    const version = await prepareVersionInput(input, createdById);
    return mapRecipe(await recipesRepository.createVersion(id, version));
  },

  async deactivate(id: string) {
    await getRequiredRecipe(id);
    return mapRecipe(await recipesRepository.deactivate(id));
  },
};
