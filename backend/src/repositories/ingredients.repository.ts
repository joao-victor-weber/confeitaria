import { Prisma } from "@prisma/client";

import { prisma } from "../database/prisma";
import type { ListQuery } from "../validators/catalog.validators";

const ingredientInclude = {
  defaultUnit: true,
  unitConversions: {
    include: {
      fromUnit: true,
      toUnit: true,
    },
    orderBy: {
      createdAt: "asc",
    },
  },
} satisfies Prisma.IngredientInclude;

function buildWhere(query: ListQuery): Prisma.IngredientWhereInput {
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

export const ingredientsRepository = {
  list(query: ListQuery) {
    return prisma.ingredient.findMany({
      where: buildWhere(query),
      include: ingredientInclude,
      orderBy: { name: "asc" },
    });
  },

  findById(id: string) {
    return prisma.ingredient.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include: ingredientInclude,
    });
  },

  create(data: {
    name: string;
    category?: string;
    defaultUnitId: string;
    minimumQuantity: number;
    idealQuantity?: number;
    averagePrice?: number;
  }) {
    return prisma.ingredient.create({
      data: {
        name: data.name,
        category: data.category,
        defaultUnitId: data.defaultUnitId,
        minimumQuantity: new Prisma.Decimal(data.minimumQuantity),
        idealQuantity:
          data.idealQuantity === undefined ? undefined : new Prisma.Decimal(data.idealQuantity),
        averagePrice:
          data.averagePrice === undefined ? undefined : new Prisma.Decimal(data.averagePrice),
      },
      include: ingredientInclude,
    });
  },

  update(
    id: string,
    data: Partial<{
      name: string;
      category?: string;
      defaultUnitId: string;
      minimumQuantity: number;
      idealQuantity?: number;
      averagePrice?: number;
    }>,
  ) {
    return prisma.ingredient.update({
      where: { id },
      data: {
        name: data.name,
        category: data.category,
        defaultUnitId: data.defaultUnitId,
        minimumQuantity:
          data.minimumQuantity === undefined
            ? undefined
            : new Prisma.Decimal(data.minimumQuantity),
        idealQuantity:
          data.idealQuantity === undefined ? undefined : new Prisma.Decimal(data.idealQuantity),
        averagePrice:
          data.averagePrice === undefined ? undefined : new Prisma.Decimal(data.averagePrice),
      },
      include: ingredientInclude,
    });
  },

  deactivate(id: string) {
    return prisma.ingredient.update({
      where: { id },
      data: {
        status: "INACTIVE",
        deletedAt: new Date(),
      },
      include: ingredientInclude,
    });
  },
};
