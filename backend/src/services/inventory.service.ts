import { Prisma } from "@prisma/client";

import { AppError } from "../errors/app-error";
import {
  inventoryRepository,
  type InventoryTransactionClient,
} from "../repositories/inventory.repository";
import { toNumber } from "../utils/decimal";
import type { AuthenticatedUser } from "../types/auth";
import type {
  CreateInventoryAdjustmentInput,
  CreateInventoryEntryInput,
  CreateInventoryLossInput,
  InventoryListQuery,
  InventoryMovementQuery,
} from "../validators/inventory.validators";
import { suppliersService } from "./suppliers.service";
import { unitsService } from "./units.service";
import { ordersService } from "./orders.service";

const expiryAlertWindowInDays = 7;

type UnitRecord = {
  id: string;
  code: string;
  name: string;
  symbol: string;
  dimension: string;
};

type SupplierRecord = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
} | null;

type BatchRecord = {
  id: string;
  initialQuantity: Prisma.Decimal;
  currentQuantity: Prisma.Decimal;
  expiresAt: Date | null;
  lotNumber: string | null;
  storageLocation: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  supplier: SupplierRecord;
  unit: UnitRecord;
  ingredient?: {
    id: string;
    name: string;
    defaultUnit: UnitRecord;
  };
};

type IngredientRecord = {
  id: string;
  name: string;
  category: string | null;
  physicalQuantity: Prisma.Decimal;
  reservedQuantity: Prisma.Decimal;
  minimumQuantity: Prisma.Decimal;
  idealQuantity: Prisma.Decimal | null;
  status: string;
  defaultUnit: UnitRecord;
  preferredSupplier: SupplierRecord;
  inventoryBatches: BatchRecord[];
};

type MovementRecord = {
  id: string;
  type: string;
  quantity: Prisma.Decimal;
  convertedQuantity: Prisma.Decimal;
  previousPhysicalQuantity: Prisma.Decimal;
  newPhysicalQuantity: Prisma.Decimal;
  previousReservedQuantity: Prisma.Decimal;
  newReservedQuantity: Prisma.Decimal;
  reason: string | null;
  createdAt: Date;
  ingredient: {
    id: string;
    name: string;
    defaultUnit: UnitRecord;
  };
  batch: { id: string; lotNumber: string | null } | null;
  order: { id: string; number: number } | null;
  unit: UnitRecord;
  user: { id: string; name: string; email: string } | null;
  shoppingTripId: string | null;
};

function decimal(value: number): Prisma.Decimal {
  return new Prisma.Decimal(value);
}

function mapUnit(unit: UnitRecord) {
  return {
    id: unit.id,
    code: unit.code,
    name: unit.name,
    symbol: unit.symbol,
    dimension: unit.dimension,
  };
}

function mapSupplier(supplier: SupplierRecord) {
  if (!supplier) {
    return null;
  }

  return {
    id: supplier.id,
    name: supplier.name,
    phone: supplier.phone,
    email: supplier.email,
  };
}

export function calculateAvailableQuantity(input: {
  physicalQuantity: Prisma.Decimal | number;
  reservedQuantity: Prisma.Decimal | number;
}): number {
  const physical =
    input.physicalQuantity instanceof Prisma.Decimal
      ? input.physicalQuantity
      : decimal(input.physicalQuantity);
  const reserved =
    input.reservedQuantity instanceof Prisma.Decimal
      ? input.reservedQuantity
      : decimal(input.reservedQuantity);

  return toNumber(physical.minus(reserved)) ?? 0;
}

function ensureAvailableQuantityIsNotNegative(
  physicalQuantity: Prisma.Decimal,
  reservedQuantity: Prisma.Decimal,
): void {
  if (physicalQuantity.lt(reservedQuantity)) {
    throw new AppError({
      code: "NEGATIVE_AVAILABLE_STOCK",
      message: "A operacao deixaria o estoque disponivel negativo.",
      statusCode: 409,
    });
  }
}

function parseDate(value: string | undefined): Date | undefined {
  return value ? new Date(value) : undefined;
}

function mapBatch(batch: BatchRecord) {
  return {
    id: batch.id,
    ingredient: batch.ingredient
      ? {
          id: batch.ingredient.id,
          name: batch.ingredient.name,
          defaultUnit: mapUnit(batch.ingredient.defaultUnit),
        }
      : undefined,
    supplier: mapSupplier(batch.supplier),
    initialQuantity: toNumber(batch.initialQuantity),
    currentQuantity: toNumber(batch.currentQuantity),
    unit: mapUnit(batch.unit),
    expiresAt: batch.expiresAt?.toISOString().slice(0, 10) ?? null,
    lotNumber: batch.lotNumber,
    storageLocation: batch.storageLocation,
    status: batch.status,
    createdAt: batch.createdAt.toISOString(),
    updatedAt: batch.updatedAt.toISOString(),
  };
}

function mapInventoryItem(ingredient: IngredientRecord) {
  const availableQuantity = calculateAvailableQuantity(ingredient);

  return {
    id: ingredient.id,
    name: ingredient.name,
    category: ingredient.category,
    status: ingredient.status,
    defaultUnit: mapUnit(ingredient.defaultUnit),
    preferredSupplier: mapSupplier(ingredient.preferredSupplier),
    physicalQuantity: toNumber(ingredient.physicalQuantity),
    reservedQuantity: toNumber(ingredient.reservedQuantity),
    availableQuantity,
    minimumQuantity: toNumber(ingredient.minimumQuantity),
    idealQuantity: toNumber(ingredient.idealQuantity),
    isBelowMinimum: availableQuantity <= (toNumber(ingredient.minimumQuantity) ?? 0),
    isBelowIdeal:
      ingredient.idealQuantity === null
        ? false
        : availableQuantity < (toNumber(ingredient.idealQuantity) ?? 0),
    batches: ingredient.inventoryBatches.map(mapBatch),
  };
}

function mapMovement(movement: MovementRecord) {
  return {
    id: movement.id,
    type: movement.type,
    ingredient: {
      id: movement.ingredient.id,
      name: movement.ingredient.name,
      defaultUnit: mapUnit(movement.ingredient.defaultUnit),
    },
    batch: movement.batch
      ? {
          id: movement.batch.id,
          lotNumber: movement.batch.lotNumber,
        }
      : null,
    order: movement.order,
    quantity: toNumber(movement.quantity),
    convertedQuantity: toNumber(movement.convertedQuantity),
    unit: mapUnit(movement.unit),
    previousPhysicalQuantity: toNumber(movement.previousPhysicalQuantity),
    newPhysicalQuantity: toNumber(movement.newPhysicalQuantity),
    previousReservedQuantity: toNumber(movement.previousReservedQuantity),
    newReservedQuantity: toNumber(movement.newReservedQuantity),
    reason: movement.reason,
    user: movement.user,
    shoppingTripId: movement.shoppingTripId,
    createdAt: movement.createdAt.toISOString(),
  };
}

async function getRequiredInventoryIngredient(id: string) {
  const ingredient = await inventoryRepository.findIngredientById(id);

  if (!ingredient) {
    throw new AppError({
      code: "INGREDIENT_NOT_FOUND",
      message: "Ingrediente nao encontrado.",
      statusCode: 404,
    });
  }

  return ingredient;
}

async function convertToIngredientDefaultUnit(input: {
  ingredientId: string;
  ingredientDefaultUnitCode: string;
  quantity: number;
  unitCode: string;
}) {
  const conversion = await unitsService.convert({
    quantity: input.quantity,
    fromUnitCode: input.unitCode,
    toUnitCode: input.ingredientDefaultUnitCode,
    ingredientId: input.ingredientId,
  });

  return {
    inputUnit: conversion.fromUnit,
    convertedQuantity: decimal(conversion.convertedQuantity),
  };
}

function getBatchStatus(currentQuantity: Prisma.Decimal, expiresAt: Date | null): "ACTIVE" | "EXPIRED" | "DEPLETED" {
  if (currentQuantity.lte(0)) {
    return "DEPLETED";
  }

  if (expiresAt && expiresAt < new Date(new Date().toISOString().slice(0, 10))) {
    return "EXPIRED";
  }

  return "ACTIVE";
}

export async function addStockInTransaction(input: {
  tx: InventoryTransactionClient;
  ingredientId: string;
  quantity: number;
  unitCode: string;
  type: "ENTRY" | "PURCHASE";
  reason?: string;
  supplierId?: string;
  expiresAt?: string;
  lotNumber?: string;
  storageLocation?: string;
  userId?: string;
  shoppingTripId?: string;
}) {
  const ingredientBeforeConversion = await getRequiredInventoryIngredient(input.ingredientId);
  const conversion = await convertToIngredientDefaultUnit({
    ingredientId: input.ingredientId,
    ingredientDefaultUnitCode: ingredientBeforeConversion.defaultUnit.code,
    quantity: input.quantity,
    unitCode: input.unitCode,
  });

  await inventoryRepository.lockIngredient(input.tx, input.ingredientId);
  const ingredient = await inventoryRepository.findIngredientByIdInTransaction(
    input.tx,
    input.ingredientId,
  );

  if (!ingredient) {
    throw new AppError({
      code: "INGREDIENT_NOT_FOUND",
      message: "Ingrediente nao encontrado.",
      statusCode: 404,
    });
  }

  const previousPhysicalQuantity = ingredient.physicalQuantity;
  const previousReservedQuantity = ingredient.reservedQuantity;
  const newPhysicalQuantity = previousPhysicalQuantity.plus(conversion.convertedQuantity);

  ensureAvailableQuantityIsNotNegative(newPhysicalQuantity, previousReservedQuantity);

  const batch = await inventoryRepository.createBatch(input.tx, {
    ingredientId: ingredient.id,
    supplierId: input.supplierId,
    initialQuantity: conversion.convertedQuantity,
    currentQuantity: conversion.convertedQuantity,
    unitId: ingredient.defaultUnit.id,
    expiresAt: parseDate(input.expiresAt),
    lotNumber: input.lotNumber,
    storageLocation: input.storageLocation,
  });

  const updatedIngredient = await inventoryRepository.updateIngredientQuantities(
    input.tx,
    ingredient.id,
    {
      physicalQuantity: newPhysicalQuantity,
    },
  );

  const movement = await inventoryRepository.createMovement(input.tx, {
    ingredientId: ingredient.id,
    batchId: batch.id,
    type: input.type,
    quantity: decimal(input.quantity),
    convertedQuantity: conversion.convertedQuantity,
    unitId: conversion.inputUnit.id,
    previousPhysicalQuantity,
    newPhysicalQuantity,
    previousReservedQuantity,
    newReservedQuantity: previousReservedQuantity,
    reason: input.reason,
    userId: input.userId,
    shoppingTripId: input.shoppingTripId,
  });

  return {
    inventoryItem: mapInventoryItem(updatedIngredient),
    batch: mapBatch(batch),
    movement: mapMovement(movement),
  };
}

async function reduceBatchesForLoss(input: {
  tx: InventoryTransactionClient;
  ingredientId: string;
  batchId?: string;
  quantity: Prisma.Decimal;
}): Promise<string | undefined> {
  if (input.batchId) {
    await inventoryRepository.lockBatch(input.tx, input.batchId);
    const batch = await inventoryRepository.findBatchByIdInTransaction(input.tx, input.batchId);

    if (!batch || batch.ingredientId !== input.ingredientId) {
      throw new AppError({
        code: "BATCH_NOT_FOUND",
        message: "Lote nao encontrado para o ingrediente informado.",
        statusCode: 404,
      });
    }

    if (batch.currentQuantity.lt(input.quantity)) {
      throw new AppError({
        code: "INSUFFICIENT_BATCH_QUANTITY",
        message: "O lote nao possui quantidade suficiente para a perda.",
        statusCode: 409,
      });
    }

    const newBatchQuantity = batch.currentQuantity.minus(input.quantity);
    await inventoryRepository.updateBatchQuantity(input.tx, batch.id, {
      currentQuantity: newBatchQuantity,
      status: getBatchStatus(newBatchQuantity, batch.expiresAt),
    });

    return batch.id;
  }

  const batches = await input.tx.inventoryBatch.findMany({
    where: {
      ingredientId: input.ingredientId,
      currentQuantity: { gt: new Prisma.Decimal(0) },
    },
    orderBy: [{ expiresAt: "asc" }, { createdAt: "asc" }],
  });

  let remaining = input.quantity;
  const touchedBatchIds: string[] = [];

  for (const batch of batches) {
    if (remaining.lte(0)) {
      break;
    }

    await inventoryRepository.lockBatch(input.tx, batch.id);
    const currentBatch = await inventoryRepository.findBatchByIdInTransaction(input.tx, batch.id);

    if (!currentBatch) {
      continue;
    }

    const quantityToReduce = Prisma.Decimal.min(currentBatch.currentQuantity, remaining);
    const newBatchQuantity = currentBatch.currentQuantity.minus(quantityToReduce);

    await inventoryRepository.updateBatchQuantity(input.tx, currentBatch.id, {
      currentQuantity: newBatchQuantity,
      status: getBatchStatus(newBatchQuantity, currentBatch.expiresAt),
    });

    remaining = remaining.minus(quantityToReduce);
    touchedBatchIds.push(currentBatch.id);
  }

  return touchedBatchIds.length === 1 ? touchedBatchIds[0] : undefined;
}

export const inventoryService = {
  async list(query: InventoryListQuery) {
    const ingredients = await inventoryRepository.listInventory(query);
    return ingredients.map((ingredient) => mapInventoryItem(ingredient));
  },

  async listBatches(query: InventoryListQuery) {
    const batches = await inventoryRepository.listBatches(query);
    return batches.map(mapBatch);
  },

  async listMovements(query: InventoryMovementQuery) {
    const movements = await inventoryRepository.listMovements(query);
    return movements.map(mapMovement);
  },

  async listAlerts() {
    const ingredients = await inventoryRepository.listInventory({});
    const today = new Date(new Date().toISOString().slice(0, 10));
    const expiryLimit = new Date(today);
    expiryLimit.setDate(expiryLimit.getDate() + expiryAlertWindowInDays);

    return ingredients.flatMap((ingredient) => {
      const alerts: Array<{
        type: "LOW_STOCK" | "BELOW_IDEAL" | "EXPIRING_BATCH" | "EXPIRED_BATCH";
        severity: "INFO" | "WARNING" | "CRITICAL";
        ingredientId: string;
        ingredientName: string;
        message: string;
        batchId?: string;
        expiresAt?: string;
      }> = [];
      const availableQuantity = calculateAvailableQuantity(ingredient);
      const minimumQuantity = toNumber(ingredient.minimumQuantity) ?? 0;
      const idealQuantity = toNumber(ingredient.idealQuantity);

      if (availableQuantity <= minimumQuantity) {
        alerts.push({
          type: "LOW_STOCK",
          severity: "CRITICAL",
          ingredientId: ingredient.id,
          ingredientName: ingredient.name,
          message: `${ingredient.name} esta abaixo do estoque minimo.`,
        });
      } else if (idealQuantity !== null && availableQuantity < idealQuantity) {
        alerts.push({
          type: "BELOW_IDEAL",
          severity: "WARNING",
          ingredientId: ingredient.id,
          ingredientName: ingredient.name,
          message: `${ingredient.name} esta abaixo do estoque ideal.`,
        });
      }

      for (const batch of ingredient.inventoryBatches) {
        if (!batch.expiresAt || batch.currentQuantity.lte(0)) {
          continue;
        }

        if (batch.expiresAt < today) {
          alerts.push({
            type: "EXPIRED_BATCH",
            severity: "CRITICAL",
            ingredientId: ingredient.id,
            ingredientName: ingredient.name,
            batchId: batch.id,
            expiresAt: batch.expiresAt.toISOString().slice(0, 10),
            message: `Lote de ${ingredient.name} esta vencido.`,
          });
        } else if (batch.expiresAt <= expiryLimit) {
          alerts.push({
            type: "EXPIRING_BATCH",
            severity: "WARNING",
            ingredientId: ingredient.id,
            ingredientName: ingredient.name,
            batchId: batch.id,
            expiresAt: batch.expiresAt.toISOString().slice(0, 10),
            message: `Lote de ${ingredient.name} vence em breve.`,
          });
        }
      }

      return alerts;
    });
  },

  async createEntry(input: CreateInventoryEntryInput, user: AuthenticatedUser) {
    if (input.supplierId) {
      await suppliersService.getRequiredSupplier(input.supplierId);
    }

    const result = await inventoryRepository.transaction((tx) =>
      addStockInTransaction({
        tx,
        ingredientId: input.ingredientId,
        quantity: input.quantity,
        unitCode: input.unitCode,
        type: "ENTRY",
        reason: input.reason,
        supplierId: input.supplierId,
        expiresAt: input.expiresAt,
        lotNumber: input.lotNumber,
        storageLocation: input.storageLocation,
        userId: user.id,
      }),
    );

    await ordersService.reprocessPending(user);
    return result;
  },

  async createAdjustment(input: CreateInventoryAdjustmentInput, user: AuthenticatedUser) {
    const ingredientBeforeConversion = await getRequiredInventoryIngredient(input.ingredientId);
    const conversion = await convertToIngredientDefaultUnit({
      ingredientId: input.ingredientId,
      ingredientDefaultUnitCode: ingredientBeforeConversion.defaultUnit.code,
      quantity: input.newPhysicalQuantity,
      unitCode: input.unitCode,
    });

    const result = await inventoryRepository.transaction(async (tx) => {
      await inventoryRepository.lockIngredient(tx, input.ingredientId);
      const ingredient = await inventoryRepository.findIngredientByIdInTransaction(
        tx,
        input.ingredientId,
      );

      if (!ingredient) {
        throw new AppError({
          code: "INGREDIENT_NOT_FOUND",
          message: "Ingrediente nao encontrado.",
          statusCode: 404,
        });
      }

      const previousPhysicalQuantity = ingredient.physicalQuantity;
      const previousReservedQuantity = ingredient.reservedQuantity;
      const newPhysicalQuantity = conversion.convertedQuantity;

      ensureAvailableQuantityIsNotNegative(newPhysicalQuantity, previousReservedQuantity);

      const movementQuantity = previousPhysicalQuantity.minus(newPhysicalQuantity).abs();

      if (movementQuantity.lte(0)) {
        throw new AppError({
          code: "ADJUSTMENT_WITHOUT_CHANGE",
          message: "Ajuste sem alteracao de quantidade fisica.",
          statusCode: 400,
        });
      }

      const updatedIngredient = await inventoryRepository.updateIngredientQuantities(
        tx,
        ingredient.id,
        {
          physicalQuantity: newPhysicalQuantity,
        },
      );

      const movement = await inventoryRepository.createMovement(tx, {
        ingredientId: ingredient.id,
        type: "ADJUSTMENT",
        quantity: movementQuantity,
        convertedQuantity: movementQuantity,
        unitId: ingredient.defaultUnit.id,
        previousPhysicalQuantity,
        newPhysicalQuantity,
        previousReservedQuantity,
        newReservedQuantity: previousReservedQuantity,
        reason: input.reason,
        userId: user.id,
      });

      return {
        inventoryItem: mapInventoryItem(updatedIngredient),
        movement: mapMovement(movement),
      };
    });

    await ordersService.reprocessPending(user);
    return result;
  },

  async createLoss(input: CreateInventoryLossInput, user: AuthenticatedUser) {
    const ingredientBeforeConversion = await getRequiredInventoryIngredient(input.ingredientId);
    const conversion = await convertToIngredientDefaultUnit({
      ingredientId: input.ingredientId,
      ingredientDefaultUnitCode: ingredientBeforeConversion.defaultUnit.code,
      quantity: input.quantity,
      unitCode: input.unitCode,
    });

    const result = await inventoryRepository.transaction(async (tx) => {
      await inventoryRepository.lockIngredient(tx, input.ingredientId);
      const ingredient = await inventoryRepository.findIngredientByIdInTransaction(
        tx,
        input.ingredientId,
      );

      if (!ingredient) {
        throw new AppError({
          code: "INGREDIENT_NOT_FOUND",
          message: "Ingrediente nao encontrado.",
          statusCode: 404,
        });
      }

      const previousPhysicalQuantity = ingredient.physicalQuantity;
      const previousReservedQuantity = ingredient.reservedQuantity;
      const newPhysicalQuantity = previousPhysicalQuantity.minus(conversion.convertedQuantity);

      ensureAvailableQuantityIsNotNegative(newPhysicalQuantity, previousReservedQuantity);

      const batchId = await reduceBatchesForLoss({
        tx,
        ingredientId: ingredient.id,
        batchId: input.batchId,
        quantity: conversion.convertedQuantity,
      });

      const updatedIngredient = await inventoryRepository.updateIngredientQuantities(
        tx,
        ingredient.id,
        {
          physicalQuantity: newPhysicalQuantity,
        },
      );

      const movement = await inventoryRepository.createMovement(tx, {
        ingredientId: ingredient.id,
        batchId,
        type: "LOSS",
        quantity: decimal(input.quantity),
        convertedQuantity: conversion.convertedQuantity,
        unitId: conversion.inputUnit.id,
        previousPhysicalQuantity,
        newPhysicalQuantity,
        previousReservedQuantity,
        newReservedQuantity: previousReservedQuantity,
        reason: input.reason,
        userId: user.id,
      });

      return {
        inventoryItem: mapInventoryItem(updatedIngredient),
        movement: mapMovement(movement),
      };
    });

    await ordersService.reprocessPending(user);
    return result;
  },
};
