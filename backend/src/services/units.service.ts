import { AppError } from "../errors/app-error";
import { unitsRepository } from "../repositories/units.repository";
import type {
  ConvertUnitInput,
  CreateIngredientUnitConversionInput,
  CreateUnitInput,
} from "../validators/catalog.validators";
import { toNumber } from "../utils/decimal";
import { calculateConvertedQuantity } from "../utils/unit-conversion";

function mapUnit(unit: {
  id: string;
  code: string;
  name: string;
  symbol: string;
  dimension: string;
  isBase: boolean;
}) {
  return {
    id: unit.id,
    code: unit.code,
    name: unit.name,
    symbol: unit.symbol,
    dimension: unit.dimension,
    isBase: unit.isBase,
  };
}

export const unitsService = {
  async list() {
    const units = await unitsRepository.list();
    return units.map(mapUnit);
  },

  async create(input: CreateUnitInput) {
    const existingUnit = await unitsRepository.findByCode(input.code);

    if (existingUnit) {
      throw new AppError({
        code: "UNIT_ALREADY_EXISTS",
        message: "Unidade de medida ja cadastrada.",
        statusCode: 409,
      });
    }

    return mapUnit(await unitsRepository.create(input));
  },

  async getRequiredUnitByCode(code: string) {
    const unit = await unitsRepository.findByCode(code);

    if (!unit) {
      throw new AppError({
        code: "UNIT_NOT_FOUND",
        message: "Unidade de medida nao encontrada.",
        statusCode: 404,
      });
    }

    return unit;
  },

  async convert(input: ConvertUnitInput) {
    const fromUnit = await this.getRequiredUnitByCode(input.fromUnitCode);
    const toUnit = await this.getRequiredUnitByCode(input.toUnitCode);

    if (fromUnit.id === toUnit.id) {
      return {
        quantity: input.quantity,
        convertedQuantity: input.quantity,
        fromUnit: mapUnit(fromUnit),
        toUnit: mapUnit(toUnit),
        source: "IDENTICAL",
      };
    }

    const globalConversion = await unitsRepository.findGlobalConversion(fromUnit.id, toUnit.id);

    if (globalConversion) {
      const factor = toNumber(globalConversion.factor) ?? 0;

      return {
        quantity: input.quantity,
        convertedQuantity: calculateConvertedQuantity(input.quantity, factor),
        fromUnit: mapUnit(globalConversion.fromUnit),
        toUnit: mapUnit(globalConversion.toUnit),
        factor,
        source: "GLOBAL",
      };
    }

    if (input.ingredientId) {
      const ingredientConversion = await unitsRepository.findIngredientConversion({
        ingredientId: input.ingredientId,
        fromUnitId: fromUnit.id,
        toUnitId: toUnit.id,
      });

      if (ingredientConversion) {
        const factor = toNumber(ingredientConversion.factor) ?? 0;

        return {
          quantity: input.quantity,
          convertedQuantity: calculateConvertedQuantity(input.quantity, factor),
          fromUnit: mapUnit(ingredientConversion.fromUnit),
          toUnit: mapUnit(ingredientConversion.toUnit),
          factor,
          source: "INGREDIENT",
        };
      }
    }

    throw new AppError({
      code: "INCOMPATIBLE_UNITS",
      message: "Nao existe conversao cadastrada para essas unidades.",
      statusCode: 400,
    });
  },

  async upsertIngredientConversion(
    ingredientId: string,
    input: CreateIngredientUnitConversionInput,
  ) {
    const fromUnit = await this.getRequiredUnitByCode(input.fromUnitCode);
    const toUnit = await this.getRequiredUnitByCode(input.toUnitCode);

    const conversion = await unitsRepository.upsertIngredientConversion({
      ingredientId,
      fromUnitId: fromUnit.id,
      toUnitId: toUnit.id,
      factor: input.factor,
    });

    return {
      id: conversion.id,
      ingredientId: conversion.ingredientId,
      fromUnit: mapUnit(conversion.fromUnit),
      toUnit: mapUnit(conversion.toUnit),
      factor: toNumber(conversion.factor),
    };
  },
};
