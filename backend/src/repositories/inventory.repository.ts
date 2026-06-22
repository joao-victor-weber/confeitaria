import { Prisma } from "@prisma/client";

import { prisma } from "../database/prisma";
import type {
  InventoryListQuery,
  InventoryMovementQuery,
} from "../validators/inventory.validators";

export type InventoryTransactionClient = Prisma.TransactionClient;

const inventoryIngredientInclude = {
  defaultUnit: true,
  preferredSupplier: true,
  inventoryBatches: {
    include: {
      supplier: true,
      unit: true,
    },
    orderBy: [{ expiresAt: "asc" }, { createdAt: "asc" }],
  },
} satisfies Prisma.IngredientInclude;

const batchInclude = {
  ingredient: {
    include: {
      defaultUnit: true,
    },
  },
  supplier: true,
  unit: true,
} satisfies Prisma.InventoryBatchInclude;

const movementInclude = {
  ingredient: {
    include: {
      defaultUnit: true,
    },
  },
  batch: true,
  order: {
    select: {
      id: true,
      number: true,
    },
  },
  unit: true,
  user: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
  shoppingTrip: true,
} satisfies Prisma.InventoryMovementInclude;

function buildInventoryWhere(query: InventoryListQuery): Prisma.IngredientWhereInput {
  return {
    deletedAt: null,
    status: query.status === "ACTIVE" || query.status === "INACTIVE" ? query.status : undefined,
    OR: query.search
      ? [
          { name: { contains: query.search, mode: "insensitive" } },
          { category: { contains: query.search, mode: "insensitive" } },
        ]
      : undefined,
  };
}

export const inventoryRepository = {
  async transaction<T>(operation: (tx: InventoryTransactionClient) => Promise<T>): Promise<T> {
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        return await prisma.$transaction(operation, {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        });
      } catch (error) {
        const isSerializationConflict =
          error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034";

        if (!isSerializationConflict || attempt === maxAttempts) {
          throw error;
        }
      }
    }

    throw new Error("Falha inesperada ao executar transacao de estoque.");
  },

  async lockIngredient(tx: InventoryTransactionClient, ingredientId: string): Promise<void> {
    await tx.$queryRaw<{ id: string }[]>(
      Prisma.sql`SELECT "id" FROM "ingredients" WHERE "id" = ${ingredientId}::uuid FOR UPDATE`,
    );
  },

  async lockBatch(tx: InventoryTransactionClient, batchId: string): Promise<void> {
    await tx.$queryRaw<{ id: string }[]>(
      Prisma.sql`SELECT "id" FROM "inventory_batches" WHERE "id" = ${batchId}::uuid FOR UPDATE`,
    );
  },

  listInventory(query: InventoryListQuery) {
    return prisma.ingredient.findMany({
      where: buildInventoryWhere(query),
      include: inventoryIngredientInclude,
      orderBy: { name: "asc" },
    });
  },

  findIngredientById(id: string) {
    return prisma.ingredient.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include: inventoryIngredientInclude,
    });
  },

  findIngredientByIdInTransaction(tx: InventoryTransactionClient, id: string) {
    return tx.ingredient.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include: inventoryIngredientInclude,
    });
  },

  updateIngredientQuantities(
    tx: InventoryTransactionClient,
    id: string,
    data: {
      physicalQuantity: Prisma.Decimal;
      reservedQuantity?: Prisma.Decimal;
    },
  ) {
    return tx.ingredient.update({
      where: { id },
      data: {
        physicalQuantity: data.physicalQuantity,
        reservedQuantity: data.reservedQuantity,
      },
      include: inventoryIngredientInclude,
    });
  },

  listBatches(query: InventoryListQuery) {
    return prisma.inventoryBatch.findMany({
      where: {
        status:
          query.status === "ACTIVE" || query.status === "EXPIRED" || query.status === "DEPLETED"
            ? query.status
            : undefined,
        OR: query.search
          ? [
              { lotNumber: { contains: query.search, mode: "insensitive" } },
              { storageLocation: { contains: query.search, mode: "insensitive" } },
              { ingredient: { name: { contains: query.search, mode: "insensitive" } } },
            ]
          : undefined,
      },
      include: batchInclude,
      orderBy: [{ expiresAt: "asc" }, { createdAt: "desc" }],
    });
  },

  findBatchByIdInTransaction(tx: InventoryTransactionClient, id: string) {
    return tx.inventoryBatch.findUnique({
      where: { id },
      include: batchInclude,
    });
  },

  createBatch(
    tx: InventoryTransactionClient,
    data: {
      ingredientId: string;
      supplierId?: string;
      initialQuantity: Prisma.Decimal;
      currentQuantity: Prisma.Decimal;
      unitId: string;
      expiresAt?: Date;
      lotNumber?: string;
      storageLocation?: string;
    },
  ) {
    return tx.inventoryBatch.create({
      data,
      include: batchInclude,
    });
  },

  updateBatchQuantity(
    tx: InventoryTransactionClient,
    id: string,
    data: {
      currentQuantity: Prisma.Decimal;
      status: "ACTIVE" | "EXPIRED" | "DEPLETED";
    },
  ) {
    return tx.inventoryBatch.update({
      where: { id },
      data,
      include: batchInclude,
    });
  },

  listMovements(query: InventoryMovementQuery) {
    return prisma.inventoryMovement.findMany({
      where: {
        ingredientId: query.ingredientId,
        type: query.type,
      },
      include: movementInclude,
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  },

  createMovement(
    tx: InventoryTransactionClient,
    data: {
      ingredientId: string;
      batchId?: string;
      orderId?: string;
      type: "ENTRY" | "ADJUSTMENT" | "LOSS" | "PURCHASE" | "CONSUMPTION";
      quantity: Prisma.Decimal;
      convertedQuantity: Prisma.Decimal;
      unitId: string;
      previousPhysicalQuantity: Prisma.Decimal;
      newPhysicalQuantity: Prisma.Decimal;
      previousReservedQuantity: Prisma.Decimal;
      newReservedQuantity: Prisma.Decimal;
      reason?: string;
      userId?: string;
      shoppingTripId?: string;
    },
  ) {
    return tx.inventoryMovement.create({
      data,
      include: movementInclude,
    });
  },
};
