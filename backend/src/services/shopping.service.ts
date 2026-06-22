import { Prisma } from "@prisma/client";

import { AppError } from "../errors/app-error";
import { inventoryRepository } from "../repositories/inventory.repository";
import { shoppingRepository } from "../repositories/shopping.repository";
import { toNumber } from "../utils/decimal";
import type { AuthenticatedUser } from "../types/auth";
import type {
  CompleteShoppingTripInput,
  CreateShoppingListInput,
  CreateShoppingListItemInput,
  CreateShoppingTripInput,
  InventoryListQuery,
  UpdateShoppingListInput,
  UpdateShoppingListItemInput,
} from "../validators/inventory.validators";
import { addStockInTransaction } from "./inventory.service";
import { ordersService } from "./orders.service";
import { suppliersService } from "./suppliers.service";
import { unitsService } from "./units.service";

type UnitRecord = {
  id: string;
  code: string;
  name: string;
  symbol: string;
  dimension: string;
};

type IngredientRecord = {
  id: string;
  name: string;
  defaultUnit: UnitRecord;
};

type SupplierRecord = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
} | null;

type ShoppingListItemRecord = {
  id: string;
  quantity: Prisma.Decimal;
  purchasedQuantity: Prisma.Decimal;
  status: string;
  isManual: boolean;
  notes: string | null;
  ingredient: IngredientRecord;
  supplier: SupplierRecord;
  unit: UnitRecord;
  createdAt: Date;
  updatedAt: Date;
};

type ShoppingListRecord = {
  id: string;
  status: string;
  plannedDate: Date | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  createdBy: { id: string; name: string; email: string } | null;
  items: ShoppingListItemRecord[];
  trips: Array<{ id: string; status: string; scheduledAt: Date | null; completedAt: Date | null }>;
};

type ShoppingTripItemRecord = {
  id: string;
  shoppingListItemId: string | null;
  plannedQuantity: Prisma.Decimal;
  purchasedQuantity: Prisma.Decimal;
  unitPrice: Prisma.Decimal | null;
  notes: string | null;
  ingredient: IngredientRecord;
  supplier: SupplierRecord;
  unit: UnitRecord;
  batch: { id: string; lotNumber: string | null } | null;
  shoppingListItem: {
    id: string;
    quantity: Prisma.Decimal;
    purchasedQuantity: Prisma.Decimal;
    status: string;
  } | null;
  createdAt: Date;
  updatedAt: Date;
};

type ShoppingTripRecord = {
  id: string;
  status: string;
  scheduledAt: Date | null;
  completedAt: Date | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  shoppingList: { id: string; status: string } | null;
  responsibleUser: { id: string; name: string; email: string } | null;
  items: ShoppingTripItemRecord[];
};

function decimal(value: number): Prisma.Decimal {
  return new Prisma.Decimal(value);
}

function parseDate(value: string | undefined): Date | undefined {
  return value ? new Date(value) : undefined;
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

function mapShoppingListItem(item: ShoppingListItemRecord) {
  return {
    id: item.id,
    ingredient: {
      id: item.ingredient.id,
      name: item.ingredient.name,
      defaultUnit: mapUnit(item.ingredient.defaultUnit),
    },
    supplier: mapSupplier(item.supplier),
    quantity: toNumber(item.quantity),
    purchasedQuantity: toNumber(item.purchasedQuantity),
    remainingQuantity: toNumber(item.quantity.minus(item.purchasedQuantity)),
    unit: mapUnit(item.unit),
    status: item.status,
    isManual: item.isManual,
    notes: item.notes,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}

function mapShoppingList(list: ShoppingListRecord) {
  return {
    id: list.id,
    status: list.status,
    plannedDate: list.plannedDate?.toISOString().slice(0, 10) ?? null,
    notes: list.notes,
    createdBy: list.createdBy,
    items: list.items.map(mapShoppingListItem),
    trips: list.trips.map((trip) => ({
      id: trip.id,
      status: trip.status,
      scheduledAt: trip.scheduledAt?.toISOString() ?? null,
      completedAt: trip.completedAt?.toISOString() ?? null,
    })),
    createdAt: list.createdAt.toISOString(),
    updatedAt: list.updatedAt.toISOString(),
  };
}

function mapShoppingTripItem(item: ShoppingTripItemRecord) {
  return {
    id: item.id,
    shoppingListItemId: item.shoppingListItemId,
    ingredient: {
      id: item.ingredient.id,
      name: item.ingredient.name,
      defaultUnit: mapUnit(item.ingredient.defaultUnit),
    },
    supplier: mapSupplier(item.supplier),
    plannedQuantity: toNumber(item.plannedQuantity),
    purchasedQuantity: toNumber(item.purchasedQuantity),
    unitPrice: toNumber(item.unitPrice),
    unit: mapUnit(item.unit),
    batch: item.batch
      ? {
          id: item.batch.id,
          lotNumber: item.batch.lotNumber,
        }
      : null,
    notes: item.notes,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}

function mapShoppingTrip(trip: ShoppingTripRecord) {
  return {
    id: trip.id,
    status: trip.status,
    scheduledAt: trip.scheduledAt?.toISOString() ?? null,
    completedAt: trip.completedAt?.toISOString() ?? null,
    notes: trip.notes,
    shoppingList: trip.shoppingList,
    responsibleUser: trip.responsibleUser,
    items: trip.items.map(mapShoppingTripItem),
    createdAt: trip.createdAt.toISOString(),
    updatedAt: trip.updatedAt.toISOString(),
  };
}

async function getRequiredShoppingList(id: string) {
  const shoppingList = await shoppingRepository.findShoppingListById(id);

  if (!shoppingList) {
    throw new AppError({
      code: "SHOPPING_LIST_NOT_FOUND",
      message: "Lista de compras nao encontrada.",
      statusCode: 404,
    });
  }

  return shoppingList;
}

async function getRequiredIngredient(id: string) {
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

async function validateUnitForIngredient(input: {
  ingredientId: string;
  unitCode: string;
  quantity: number;
}): Promise<UnitRecord> {
  const ingredient = await getRequiredIngredient(input.ingredientId);
  const conversion = await unitsService.convert({
    quantity: input.quantity,
    fromUnitCode: input.unitCode,
    toUnitCode: ingredient.defaultUnit.code,
    ingredientId: ingredient.id,
  });

  return conversion.fromUnit;
}

function getItemStatus(input: {
  quantity: Prisma.Decimal;
  purchasedQuantity: Prisma.Decimal;
}): "PENDING" | "PARTIAL" | "PURCHASED" {
  if (input.purchasedQuantity.lte(0)) {
    return "PENDING";
  }

  if (input.purchasedQuantity.gte(input.quantity)) {
    return "PURCHASED";
  }

  return "PARTIAL";
}

function getListStatus(items: Array<{ status: string; purchasedQuantity: Prisma.Decimal }>) {
  const activeItems = items.filter((item) => item.status !== "CANCELLED");

  if (activeItems.length === 0) {
    return "OPEN" as const;
  }

  if (activeItems.every((item) => item.status === "PURCHASED")) {
    return "PURCHASED" as const;
  }

  if (
    activeItems.some(
      (item) => item.status === "PARTIAL" || item.status === "PURCHASED" || item.purchasedQuantity.gt(0),
    )
  ) {
    return "PARTIALLY_PURCHASED" as const;
  }

  return "OPEN" as const;
}

async function prepareTripItems(input: CreateShoppingTripInput) {
  if (!input.shoppingListId || input.items.length > 0) {
    return Promise.all(
      input.items.map(async (item) => {
        const unit = await validateUnitForIngredient({
          ingredientId: item.ingredientId,
          unitCode: item.unitCode,
          quantity: item.plannedQuantity,
        });

        if (item.supplierId) {
          await suppliersService.getRequiredSupplier(item.supplierId);
        }

        return {
          shoppingListItemId: item.shoppingListItemId,
          ingredientId: item.ingredientId,
          supplierId: item.supplierId,
          plannedQuantity: decimal(item.plannedQuantity),
          unitId: unit.id,
          notes: item.notes,
        };
      }),
    );
  }

  const shoppingList = await getRequiredShoppingList(input.shoppingListId);

  return shoppingList.items
    .filter((item) => item.status !== "CANCELLED" && item.status !== "PURCHASED")
    .map((item) => ({
      shoppingListItemId: item.id,
      ingredientId: item.ingredient.id,
      supplierId: item.supplier?.id,
      plannedQuantity: item.quantity.minus(item.purchasedQuantity),
      unitId: item.unit.id,
      notes: item.notes ?? undefined,
    }))
    .filter((item) => item.plannedQuantity.gt(0));
}

export const shoppingService = {
  async listShoppingLists(query: InventoryListQuery) {
    const lists = await shoppingRepository.listShoppingLists(query);
    return lists.map(mapShoppingList);
  },

  async createShoppingList(input: CreateShoppingListInput, user: AuthenticatedUser) {
    const list = await shoppingRepository.createShoppingList({
      plannedDate: parseDate(input.plannedDate),
      notes: input.notes,
      createdById: user.id,
    });

    return mapShoppingList(list);
  },

  async updateShoppingList(id: string, input: UpdateShoppingListInput) {
    await getRequiredShoppingList(id);
    const list = await shoppingRepository.updateShoppingList(id, {
      plannedDate: parseDate(input.plannedDate),
      notes: input.notes,
      status: input.status,
    });

    return mapShoppingList(list);
  },

  async createShoppingListItem(shoppingListId: string, input: CreateShoppingListItemInput) {
    const shoppingList = await getRequiredShoppingList(shoppingListId);

    if (shoppingList.status === "CANCELLED" || shoppingList.status === "PURCHASED") {
      throw new AppError({
        code: "SHOPPING_LIST_CLOSED",
        message: "Nao e possivel alterar uma lista de compras encerrada.",
        statusCode: 409,
      });
    }

    const unit = await validateUnitForIngredient({
      ingredientId: input.ingredientId,
      unitCode: input.unitCode,
      quantity: input.quantity,
    });

    if (input.supplierId) {
      await suppliersService.getRequiredSupplier(input.supplierId);
    }

    return mapShoppingListItem(
      await shoppingRepository.createShoppingListItem({
        shoppingListId,
        ingredientId: input.ingredientId,
        supplierId: input.supplierId,
        quantity: decimal(input.quantity),
        unitId: unit.id,
        notes: input.notes,
      }),
    );
  },

  async updateShoppingListItem(id: string, input: UpdateShoppingListItemInput) {
    const existingItem = await shoppingRepository.findShoppingListItemById(id);

    if (!existingItem) {
      throw new AppError({
        code: "SHOPPING_LIST_ITEM_NOT_FOUND",
        message: "Item da lista de compras nao encontrado.",
        statusCode: 404,
      });
    }

    if (input.supplierId) {
      await suppliersService.getRequiredSupplier(input.supplierId);
    }

    let unitId: string | undefined;

    if (input.unitCode) {
      const unit = await validateUnitForIngredient({
        ingredientId: existingItem.ingredientId,
        unitCode: input.unitCode,
        quantity: input.quantity ?? toNumber(existingItem.quantity) ?? 1,
      });
      unitId = unit.id;
    }

    return mapShoppingListItem(
      await shoppingRepository.updateShoppingListItem(id, {
        supplierId: input.supplierId,
        quantity: input.quantity === undefined ? undefined : decimal(input.quantity),
        unitId,
        notes: input.notes,
        status: input.status,
      }),
    );
  },

  async listShoppingTrips(query: InventoryListQuery) {
    const trips = await shoppingRepository.listShoppingTrips(query);
    return trips.map(mapShoppingTrip);
  },

  async createShoppingTrip(input: CreateShoppingTripInput, user: AuthenticatedUser) {
    if (input.shoppingListId) {
      await getRequiredShoppingList(input.shoppingListId);
    }

    const items = await prepareTripItems(input);

    if (items.length === 0) {
      throw new AppError({
        code: "SHOPPING_TRIP_WITHOUT_ITEMS",
        message: "A ida ao mercado precisa ter ao menos um item pendente.",
        statusCode: 400,
      });
    }

    return mapShoppingTrip(
      await shoppingRepository.createShoppingTrip({
        shoppingListId: input.shoppingListId,
        scheduledAt: parseDate(input.scheduledAt),
        notes: input.notes,
        responsibleUserId: user.id,
        items,
      }),
    );
  },

  async completeShoppingTrip(id: string, input: CompleteShoppingTripInput, user: AuthenticatedUser) {
    if (input.items.length === 0) {
      throw new AppError({
        code: "SHOPPING_TRIP_COMPLETION_WITHOUT_ITEMS",
        message: "Informe os itens comprados.",
        statusCode: 400,
      });
    }

    for (const item of input.items) {
      if (item.supplierId) {
        await suppliersService.getRequiredSupplier(item.supplierId);
      }
    }

    const completedTrip = await inventoryRepository.transaction(async (tx) => {
      await tx.$queryRaw<{ id: string }[]>(
        Prisma.sql`SELECT "id" FROM "shopping_trips" WHERE "id" = ${id}::uuid FOR UPDATE`,
      );

      const trip = await shoppingRepository.findShoppingTripByIdInTransaction(tx, id);

      if (!trip) {
        throw new AppError({
          code: "SHOPPING_TRIP_NOT_FOUND",
          message: "Ida ao mercado nao encontrada.",
          statusCode: 404,
        });
      }

      if (trip.status !== "PLANNED") {
        throw new AppError({
          code: "SHOPPING_TRIP_ALREADY_CLOSED",
          message: "A ida ao mercado ja foi encerrada.",
          statusCode: 409,
        });
      }

      const tripItemsById = new Map(trip.items.map((item) => [item.id, item]));
      const purchasedByListItemId = new Map<string, Prisma.Decimal>();

      for (const itemInput of input.items) {
        const tripItem = tripItemsById.get(itemInput.tripItemId);

        if (!tripItem) {
          throw new AppError({
            code: "SHOPPING_TRIP_ITEM_NOT_FOUND",
            message: "Item da ida ao mercado nao encontrado.",
            statusCode: 404,
          });
        }

        const purchasedQuantity = decimal(itemInput.purchasedQuantity);

        if (purchasedQuantity.gt(tripItem.plannedQuantity)) {
          throw new AppError({
            code: "PURCHASED_QUANTITY_ABOVE_PLANNED",
            message: "Quantidade comprada maior que a planejada.",
            statusCode: 409,
          });
        }

        let batchId: string | undefined;

        if (purchasedQuantity.gt(0)) {
          const stockResult = await addStockInTransaction({
            tx,
            ingredientId: tripItem.ingredient.id,
            quantity: itemInput.purchasedQuantity,
            unitCode: tripItem.unit.code,
            type: "PURCHASE",
            reason: "Compra registrada em ida ao mercado.",
            supplierId: itemInput.supplierId ?? tripItem.supplier?.id ?? undefined,
            expiresAt: itemInput.expiresAt,
            lotNumber: itemInput.lotNumber,
            storageLocation: itemInput.storageLocation,
            userId: user.id,
            shoppingTripId: trip.id,
          });
          batchId = stockResult.batch.id;
        }

        await shoppingRepository.updateShoppingTripItem(tx, tripItem.id, {
          purchasedQuantity,
          unitPrice: itemInput.unitPrice === undefined ? undefined : decimal(itemInput.unitPrice),
          supplierId: itemInput.supplierId ?? undefined,
          batchId,
        });

        if (tripItem.shoppingListItem) {
          const currentPurchased =
            purchasedByListItemId.get(tripItem.shoppingListItem.id) ??
            tripItem.shoppingListItem.purchasedQuantity;
          const newPurchased = currentPurchased.plus(purchasedQuantity);

          if (newPurchased.gt(tripItem.shoppingListItem.quantity)) {
            throw new AppError({
              code: "PURCHASED_QUANTITY_ABOVE_LIST_ITEM",
              message: "Quantidade comprada maior que a pendente na lista.",
              statusCode: 409,
            });
          }

          purchasedByListItemId.set(tripItem.shoppingListItem.id, newPurchased);

          await shoppingRepository.updateShoppingListItemInTransaction(tx, tripItem.shoppingListItem.id, {
            purchasedQuantity: newPurchased,
            status: getItemStatus({
              quantity: tripItem.shoppingListItem.quantity,
              purchasedQuantity: newPurchased,
            }),
          });
        }
      }

      if (trip.shoppingList?.id) {
        const listItems = await tx.shoppingListItem.findMany({
          where: {
            shoppingListId: trip.shoppingList.id,
          },
        });

        await shoppingRepository.updateShoppingListStatusInTransaction(
          tx,
          trip.shoppingList.id,
          getListStatus(listItems),
        );
      }

      const completedTrip = await shoppingRepository.updateShoppingTrip(tx, trip.id, {
        status: "COMPLETED",
        completedAt: parseDate(input.completedAt) ?? new Date(),
      });

      return mapShoppingTrip(completedTrip);
    });

    await ordersService.reprocessPending(user);
    return completedTrip;
  },
};
