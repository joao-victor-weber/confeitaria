import { AppError } from "../errors/app-error";
import { ingredientsRepository } from "../repositories/ingredients.repository";
import { unitsService } from "./units.service";
import { toNumber } from "../utils/decimal";
import type {
  CreateIngredientInput,
  CreateIngredientUnitConversionInput,
  ListQuery,
  UpdateIngredientInput,
} from "../validators/catalog.validators";

function mapUnit(unit: { id: string; code: string; name: string; symbol: string; dimension: string }) {
  return {
    id: unit.id,
    code: unit.code,
    name: unit.name,
    symbol: unit.symbol,
    dimension: unit.dimension,
  };
}

function mapIngredient(ingredient: Awaited<ReturnType<typeof ingredientsRepository.findById>>) {
  if (!ingredient) {
    return null;
  }

  return {
    id: ingredient.id,
    name: ingredient.name,
    category: ingredient.category,
    defaultUnit: mapUnit(ingredient.defaultUnit),
    minimumQuantity: toNumber(ingredient.minimumQuantity),
    idealQuantity: toNumber(ingredient.idealQuantity),
    averagePrice: toNumber(ingredient.averagePrice),
    status: ingredient.status,
    unitConversions: ingredient.unitConversions.map((conversion) => ({
      id: conversion.id,
      fromUnit: mapUnit(conversion.fromUnit),
      toUnit: mapUnit(conversion.toUnit),
      factor: toNumber(conversion.factor),
    })),
    createdAt: ingredient.createdAt.toISOString(),
    updatedAt: ingredient.updatedAt.toISOString(),
  };
}

async function getRequiredIngredient(id: string) {
  const ingredient = await ingredientsRepository.findById(id);

  if (!ingredient) {
    throw new AppError({
      code: "INGREDIENT_NOT_FOUND",
      message: "Ingrediente nao encontrado.",
      statusCode: 404,
    });
  }

  return ingredient;
}

export const ingredientsService = {
  async list(query: ListQuery) {
    const ingredients = await ingredientsRepository.list(query);
    return ingredients.map((ingredient) => mapIngredient(ingredient)).filter(Boolean);
  },

  async getById(id: string) {
    return mapIngredient(await getRequiredIngredient(id));
  },

  async create(input: CreateIngredientInput) {
    const defaultUnit = await unitsService.getRequiredUnitByCode(input.defaultUnitCode);

    return mapIngredient(
      await ingredientsRepository.create({
        name: input.name,
        category: input.category,
        defaultUnitId: defaultUnit.id,
        minimumQuantity: input.minimumQuantity,
        idealQuantity: input.idealQuantity,
        averagePrice: input.averagePrice,
      }),
    );
  },

  async update(id: string, input: UpdateIngredientInput) {
    await getRequiredIngredient(id);
    const defaultUnit = input.defaultUnitCode
      ? await unitsService.getRequiredUnitByCode(input.defaultUnitCode)
      : null;

    return mapIngredient(
      await ingredientsRepository.update(id, {
        name: input.name,
        category: input.category,
        defaultUnitId: defaultUnit?.id,
        minimumQuantity: input.minimumQuantity,
        idealQuantity: input.idealQuantity,
        averagePrice: input.averagePrice,
      }),
    );
  },

  async deactivate(id: string) {
    await getRequiredIngredient(id);
    return mapIngredient(await ingredientsRepository.deactivate(id));
  },

  async createConversion(id: string, input: CreateIngredientUnitConversionInput) {
    await getRequiredIngredient(id);
    return unitsService.upsertIngredientConversion(id, input);
  },
};
