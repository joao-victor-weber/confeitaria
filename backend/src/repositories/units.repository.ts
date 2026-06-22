import { Prisma } from "@prisma/client";

import { prisma } from "../database/prisma";

export const unitsRepository = {
  list() {
    return prisma.measurementUnit.findMany({
      orderBy: [{ dimension: "asc" }, { name: "asc" }],
    });
  },

  findByCode(code: string) {
    return prisma.measurementUnit.findUnique({
      where: { code },
    });
  },

  findById(id: string) {
    return prisma.measurementUnit.findUnique({
      where: { id },
    });
  },

  create(data: {
    code: string;
    name: string;
    symbol: string;
    dimension: "MASS" | "VOLUME" | "COUNT" | "PACKAGE";
    isBase: boolean;
  }) {
    return prisma.measurementUnit.create({
      data,
    });
  },

  findGlobalConversion(fromUnitId: string, toUnitId: string) {
    return prisma.unitConversion.findUnique({
      where: {
        fromUnitId_toUnitId: {
          fromUnitId,
          toUnitId,
        },
      },
      include: {
        fromUnit: true,
        toUnit: true,
      },
    });
  },

  findIngredientConversion(input: {
    ingredientId: string;
    fromUnitId: string;
    toUnitId: string;
  }) {
    return prisma.ingredientUnitConversion.findUnique({
      where: {
        ingredientId_fromUnitId_toUnitId: input,
      },
      include: {
        fromUnit: true,
        toUnit: true,
      },
    });
  },

  upsertIngredientConversion(input: {
    ingredientId: string;
    fromUnitId: string;
    toUnitId: string;
    factor: number;
  }) {
    return prisma.ingredientUnitConversion.upsert({
      where: {
        ingredientId_fromUnitId_toUnitId: {
          ingredientId: input.ingredientId,
          fromUnitId: input.fromUnitId,
          toUnitId: input.toUnitId,
        },
      },
      update: {
        factor: new Prisma.Decimal(input.factor),
      },
      create: {
        ingredientId: input.ingredientId,
        fromUnitId: input.fromUnitId,
        toUnitId: input.toUnitId,
        factor: new Prisma.Decimal(input.factor),
      },
      include: {
        fromUnit: true,
        toUnit: true,
      },
    });
  },
};
