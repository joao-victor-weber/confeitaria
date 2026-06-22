import { AppError } from "../errors/app-error";
import { productsRepository } from "../repositories/products.repository";
import { toNumber } from "../utils/decimal";
import type { CreateProductInput, ListQuery, UpdateProductInput } from "../validators/catalog.validators";

function mapProduct(product: Awaited<ReturnType<typeof productsRepository.findById>>) {
  if (!product) {
    return null;
  }

  return {
    id: product.id,
    name: product.name,
    category: product.category,
    description: product.description,
    size: product.size,
    weight: product.weight,
    flavor: product.flavor,
    doughType: product.doughType,
    fillingType: product.fillingType,
    frostingType: product.frostingType,
    servings: product.servings,
    basePrice: toNumber(product.basePrice),
    productionTimeMinutes: product.productionTimeMinutes,
    complexity: product.complexity,
    status: product.status,
    recipes: product.recipes.map((productRecipe) => ({
      id: productRecipe.id,
      recipeId: productRecipe.recipeId,
      recipeName: productRecipe.recipe.name,
      recipeRole: productRecipe.recipeRole,
      quantityFactor: toNumber(productRecipe.quantityFactor),
    })),
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

async function getRequiredProduct(id: string) {
  const product = await productsRepository.findById(id);

  if (!product) {
    throw new AppError({
      code: "PRODUCT_NOT_FOUND",
      message: "Produto nao encontrado.",
      statusCode: 404,
    });
  }

  return product;
}

async function ensureRecipesExist(input: CreateProductInput | UpdateProductInput) {
  if (!input.recipes || input.recipes.length === 0) {
    return;
  }

  const uniqueRecipeIds = Array.from(new Set(input.recipes.map((recipe) => recipe.recipeId)));
  const existingRecipes = await productsRepository.countRecipesByIds(uniqueRecipeIds);

  if (existingRecipes !== uniqueRecipeIds.length) {
    throw new AppError({
      code: "RECIPE_NOT_FOUND",
      message: "Uma ou mais receitas vinculadas ao produto nao foram encontradas.",
      statusCode: 404,
    });
  }
}

export const productsService = {
  async list(query: ListQuery) {
    const products = await productsRepository.list(query);
    return products.map((product) => mapProduct(product)).filter(Boolean);
  },

  async getById(id: string) {
    return mapProduct(await getRequiredProduct(id));
  },

  async create(input: CreateProductInput) {
    await ensureRecipesExist(input);
    return mapProduct(await productsRepository.create(input));
  },

  async update(id: string, input: UpdateProductInput) {
    await getRequiredProduct(id);
    await ensureRecipesExist(input);
    return mapProduct(await productsRepository.update(id, input));
  },

  async deactivate(id: string) {
    await getRequiredProduct(id);
    return mapProduct(await productsRepository.deactivate(id));
  },
};
