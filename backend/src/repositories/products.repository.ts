import { Prisma } from "@prisma/client";

import { prisma } from "../database/prisma";
import type { CreateProductInput, ListQuery, UpdateProductInput } from "../validators/catalog.validators";

const productInclude = {
  recipes: {
    include: {
      recipe: true,
    },
    orderBy: {
      createdAt: "asc",
    },
  },
} satisfies Prisma.ProductInclude;

function buildWhere(query: ListQuery): Prisma.ProductWhereInput {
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

export const productsRepository = {
  list(query: ListQuery) {
    return prisma.product.findMany({
      where: buildWhere(query),
      include: productInclude,
      orderBy: { name: "asc" },
    });
  },

  findById(id: string) {
    return prisma.product.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include: productInclude,
    });
  },

  countRecipesByIds(recipeIds: string[]) {
    return prisma.recipe.count({
      where: {
        id: { in: recipeIds },
        deletedAt: null,
      },
    });
  },

  create(input: CreateProductInput) {
    return prisma.$transaction(async (transaction) => {
      const product = await transaction.product.create({
        data: {
          name: input.name,
          category: input.category,
          description: input.description,
          size: input.size,
          weight: input.weight,
          flavor: input.flavor,
          doughType: input.doughType,
          fillingType: input.fillingType,
          frostingType: input.frostingType,
          servings: input.servings,
          basePrice: new Prisma.Decimal(input.basePrice),
          productionTimeMinutes: input.productionTimeMinutes,
          complexity: input.complexity,
        },
      });

      if (input.recipes.length > 0) {
        await transaction.productRecipe.createMany({
          data: input.recipes.map((recipe) => ({
            productId: product.id,
            recipeId: recipe.recipeId,
            recipeRole: recipe.recipeRole,
            quantityFactor: new Prisma.Decimal(recipe.quantityFactor),
          })),
        });
      }

      return transaction.product.findUniqueOrThrow({
        where: { id: product.id },
        include: productInclude,
      });
    });
  },

  update(id: string, input: UpdateProductInput) {
    return prisma.$transaction(async (transaction) => {
      await transaction.product.update({
        where: { id },
        data: {
          name: input.name,
          category: input.category,
          description: input.description,
          size: input.size,
          weight: input.weight,
          flavor: input.flavor,
          doughType: input.doughType,
          fillingType: input.fillingType,
          frostingType: input.frostingType,
          servings: input.servings,
          basePrice: input.basePrice === undefined ? undefined : new Prisma.Decimal(input.basePrice),
          productionTimeMinutes: input.productionTimeMinutes,
          complexity: input.complexity,
        },
      });

      if (input.recipes) {
        await transaction.productRecipe.deleteMany({
          where: { productId: id },
        });

        if (input.recipes.length > 0) {
          await transaction.productRecipe.createMany({
            data: input.recipes.map((recipe) => ({
              productId: id,
              recipeId: recipe.recipeId,
              recipeRole: recipe.recipeRole,
              quantityFactor: new Prisma.Decimal(recipe.quantityFactor),
            })),
          });
        }
      }

      return transaction.product.findUniqueOrThrow({
        where: { id },
        include: productInclude,
      });
    });
  },

  deactivate(id: string) {
    return prisma.product.update({
      where: { id },
      data: {
        status: "INACTIVE",
        deletedAt: new Date(),
      },
      include: productInclude,
    });
  },
};
