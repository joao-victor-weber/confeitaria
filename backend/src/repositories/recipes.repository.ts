import { Prisma } from "@prisma/client";

import { prisma } from "../database/prisma";
import type { ListQuery } from "../validators/catalog.validators";

const recipeInclude = {
  currentVersion: {
    include: {
      yieldUnit: true,
      ingredients: {
        include: {
          ingredient: true,
          unit: true,
        },
        orderBy: {
          createdAt: "asc",
        },
      },
    },
  },
} satisfies Prisma.RecipeInclude;

const recipeVersionInclude = {
  yieldUnit: true,
  ingredients: {
    include: {
      ingredient: true,
      unit: true,
    },
    orderBy: {
      createdAt: "asc",
    },
  },
} satisfies Prisma.RecipeVersionInclude;

export type PersistRecipeVersionInput = {
  instructions?: string;
  yieldQuantity: number;
  yieldUnitId: string;
  preparationTimeMinutes: number;
  ovenTimeMinutes: number;
  refrigerationTimeMinutes: number;
  restTimeMinutes: number;
  costAmount?: number;
  createdById?: string;
  ingredients: Array<{
    ingredientId: string;
    quantity: number;
    unitId: string;
  }>;
};

function buildWhere(query: ListQuery): Prisma.RecipeWhereInput {
  return {
    deletedAt: null,
    status: query.status,
    OR: query.search
      ? [
          { name: { contains: query.search, mode: "insensitive" } },
          { category: { contains: query.search, mode: "insensitive" } },
        ]
      : undefined,
  };
}

async function createVersion(
  transaction: Prisma.TransactionClient,
  recipeId: string,
  version: number,
  input: PersistRecipeVersionInput,
) {
  const recipeVersion = await transaction.recipeVersion.create({
    data: {
      recipeId,
      version,
      instructions: input.instructions,
      yieldQuantity: new Prisma.Decimal(input.yieldQuantity),
      yieldUnitId: input.yieldUnitId,
      preparationTimeMinutes: input.preparationTimeMinutes,
      ovenTimeMinutes: input.ovenTimeMinutes,
      refrigerationTimeMinutes: input.refrigerationTimeMinutes,
      restTimeMinutes: input.restTimeMinutes,
      costAmount: input.costAmount === undefined ? undefined : new Prisma.Decimal(input.costAmount),
      createdById: input.createdById,
    },
  });

  if (input.ingredients.length > 0) {
    await transaction.recipeIngredient.createMany({
      data: input.ingredients.map((ingredient) => ({
        recipeVersionId: recipeVersion.id,
        ingredientId: ingredient.ingredientId,
        quantity: new Prisma.Decimal(ingredient.quantity),
        unitId: ingredient.unitId,
      })),
    });
  }

  await transaction.recipe.update({
    where: { id: recipeId },
    data: {
      currentVersionId: recipeVersion.id,
    },
  });

  return recipeVersion;
}

export const recipesRepository = {
  list(query: ListQuery) {
    return prisma.recipe.findMany({
      where: buildWhere(query),
      include: recipeInclude,
      orderBy: { name: "asc" },
    });
  },

  findById(id: string) {
    return prisma.recipe.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include: recipeInclude,
    });
  },

  listVersions(recipeId: string) {
    return prisma.recipeVersion.findMany({
      where: { recipeId },
      include: recipeVersionInclude,
      orderBy: { version: "desc" },
    });
  },

  countIngredientsByIds(ingredientIds: string[]) {
    return prisma.ingredient.count({
      where: {
        id: { in: ingredientIds },
        deletedAt: null,
      },
    });
  },

  create(input: {
    name: string;
    category: string;
    description?: string;
    version: PersistRecipeVersionInput;
  }) {
    return prisma.$transaction(async (transaction) => {
      const recipe = await transaction.recipe.create({
        data: {
          name: input.name,
          category: input.category,
          description: input.description,
        },
      });

      await createVersion(transaction, recipe.id, 1, input.version);

      return transaction.recipe.findUniqueOrThrow({
        where: { id: recipe.id },
        include: recipeInclude,
      });
    });
  },

  updateMetadata(id: string, input: { name?: string; category?: string; description?: string; status?: "ACTIVE" | "INACTIVE" }) {
    return prisma.recipe.update({
      where: { id },
      data: input,
      include: recipeInclude,
    });
  },

  createVersion(recipeId: string, input: PersistRecipeVersionInput) {
    return prisma.$transaction(async (transaction) => {
      const latestVersion = await transaction.recipeVersion.aggregate({
        where: { recipeId },
        _max: { version: true },
      });

      await createVersion(transaction, recipeId, (latestVersion._max.version ?? 0) + 1, input);

      return transaction.recipe.findUniqueOrThrow({
        where: { id: recipeId },
        include: recipeInclude,
      });
    });
  },

  deactivate(id: string) {
    return prisma.recipe.update({
      where: { id },
      data: {
        status: "INACTIVE",
        deletedAt: new Date(),
      },
      include: recipeInclude,
    });
  },
};
