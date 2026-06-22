import { Prisma } from "@prisma/client";

import { prisma } from "../database/prisma";
import type { InventoryListQuery } from "../validators/inventory.validators";
import type { InventoryTransactionClient } from "./inventory.repository";

const shoppingListInclude = {
  createdBy: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
  items: {
    include: {
      ingredient: {
        include: {
          defaultUnit: true,
        },
      },
      supplier: true,
      unit: true,
    },
    orderBy: { createdAt: "asc" },
  },
  trips: {
    orderBy: { scheduledAt: "asc" },
  },
} satisfies Prisma.ShoppingListInclude;

const shoppingTripInclude = {
  shoppingList: true,
  responsibleUser: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
  items: {
    include: {
      shoppingListItem: true,
      ingredient: {
        include: {
          defaultUnit: true,
        },
      },
      supplier: true,
      unit: true,
      batch: true,
    },
    orderBy: { createdAt: "asc" },
  },
} satisfies Prisma.ShoppingTripInclude;

type ShoppingListStatusValue = "OPEN" | "PARTIALLY_PURCHASED" | "PURCHASED" | "CANCELLED";
type ShoppingTripStatusValue = "PLANNED" | "COMPLETED" | "CANCELLED";

function parseListStatus(status: string | undefined): ShoppingListStatusValue | undefined {
  if (
    status === "OPEN" ||
    status === "PARTIALLY_PURCHASED" ||
    status === "PURCHASED" ||
    status === "CANCELLED"
  ) {
    return status;
  }

  return undefined;
}

function parseTripStatus(status: string | undefined): ShoppingTripStatusValue | undefined {
  if (status === "PLANNED" || status === "COMPLETED" || status === "CANCELLED") {
    return status;
  }

  return undefined;
}

export const shoppingRepository = {
  listShoppingLists(query: InventoryListQuery) {
    return prisma.shoppingList.findMany({
      where: {
        status: parseListStatus(query.status),
        OR: query.search
          ? [
              { notes: { contains: query.search, mode: "insensitive" } },
              { items: { some: { ingredient: { name: { contains: query.search, mode: "insensitive" } } } } },
            ]
          : undefined,
      },
      include: shoppingListInclude,
      orderBy: [{ plannedDate: "asc" }, { createdAt: "desc" }],
    });
  },

  findShoppingListById(id: string) {
    return prisma.shoppingList.findUnique({
      where: { id },
      include: shoppingListInclude,
    });
  },

  findShoppingListByIdInTransaction(tx: InventoryTransactionClient, id: string) {
    return tx.shoppingList.findUnique({
      where: { id },
      include: shoppingListInclude,
    });
  },

  createShoppingList(data: {
    plannedDate?: Date;
    createdById?: string;
    notes?: string;
  }) {
    return prisma.shoppingList.create({
      data,
      include: shoppingListInclude,
    });
  },

  updateShoppingList(
    id: string,
    data: Partial<{
      plannedDate?: Date;
      notes?: string;
      status: "OPEN" | "PARTIALLY_PURCHASED" | "PURCHASED" | "CANCELLED";
    }>,
  ) {
    return prisma.shoppingList.update({
      where: { id },
      data,
      include: shoppingListInclude,
    });
  },

  createShoppingListItem(data: {
    shoppingListId: string;
    ingredientId: string;
    supplierId?: string;
    quantity: Prisma.Decimal;
    unitId: string;
    notes?: string;
  }) {
    return prisma.shoppingListItem.create({
      data,
      include: {
        ingredient: {
          include: {
            defaultUnit: true,
          },
        },
        supplier: true,
        unit: true,
      },
    });
  },

  findShoppingListItemById(id: string) {
    return prisma.shoppingListItem.findUnique({
      where: { id },
      include: {
        ingredient: {
          include: {
            defaultUnit: true,
          },
        },
        supplier: true,
        unit: true,
      },
    });
  },

  updateShoppingListItem(
    id: string,
    data: Partial<{
      supplierId?: string;
      quantity: Prisma.Decimal;
      unitId: string;
      notes?: string;
      status: "PENDING" | "PARTIAL" | "PURCHASED" | "CANCELLED";
      purchasedQuantity: Prisma.Decimal;
    }>,
  ) {
    return prisma.shoppingListItem.update({
      where: { id },
      data,
      include: {
        ingredient: {
          include: {
            defaultUnit: true,
          },
        },
        supplier: true,
        unit: true,
      },
    });
  },

  listShoppingTrips(query: InventoryListQuery) {
    return prisma.shoppingTrip.findMany({
      where: {
        status: parseTripStatus(query.status),
        OR: query.search
          ? [
              { notes: { contains: query.search, mode: "insensitive" } },
              { items: { some: { ingredient: { name: { contains: query.search, mode: "insensitive" } } } } },
            ]
          : undefined,
      },
      include: shoppingTripInclude,
      orderBy: [{ scheduledAt: "asc" }, { createdAt: "desc" }],
    });
  },

  findShoppingTripById(id: string) {
    return prisma.shoppingTrip.findUnique({
      where: { id },
      include: shoppingTripInclude,
    });
  },

  findShoppingTripByIdInTransaction(tx: InventoryTransactionClient, id: string) {
    return tx.shoppingTrip.findUnique({
      where: { id },
      include: shoppingTripInclude,
    });
  },

  createShoppingTrip(data: {
    shoppingListId?: string;
    scheduledAt?: Date;
    responsibleUserId?: string;
    notes?: string;
    items: Array<{
      shoppingListItemId?: string;
      ingredientId: string;
      supplierId?: string;
      plannedQuantity: Prisma.Decimal;
      unitId: string;
      notes?: string;
    }>;
  }) {
    return prisma.shoppingTrip.create({
      data: {
        shoppingListId: data.shoppingListId,
        scheduledAt: data.scheduledAt,
        responsibleUserId: data.responsibleUserId,
        notes: data.notes,
        items: {
          create: data.items,
        },
      },
      include: shoppingTripInclude,
    });
  },

  updateShoppingTrip(
    tx: InventoryTransactionClient,
    id: string,
    data: Partial<{
      completedAt: Date;
      status: "PLANNED" | "COMPLETED" | "CANCELLED";
    }>,
  ) {
    return tx.shoppingTrip.update({
      where: { id },
      data,
      include: shoppingTripInclude,
    });
  },

  updateShoppingTripItem(
    tx: InventoryTransactionClient,
    id: string,
    data: Partial<{
      purchasedQuantity: Prisma.Decimal;
      unitPrice: Prisma.Decimal;
      supplierId?: string;
      batchId?: string;
      notes?: string;
    }>,
  ) {
    return tx.shoppingTripItem.update({
      where: { id },
      data,
      include: {
        shoppingListItem: true,
        ingredient: {
          include: {
            defaultUnit: true,
          },
        },
        supplier: true,
        unit: true,
        batch: true,
      },
    });
  },

  updateShoppingListItemInTransaction(
    tx: InventoryTransactionClient,
    id: string,
    data: {
      purchasedQuantity: Prisma.Decimal;
      status: "PENDING" | "PARTIAL" | "PURCHASED" | "CANCELLED";
    },
  ) {
    return tx.shoppingListItem.update({
      where: { id },
      data,
    });
  },

  updateShoppingListStatusInTransaction(
    tx: InventoryTransactionClient,
    id: string,
    status: "OPEN" | "PARTIALLY_PURCHASED" | "PURCHASED" | "CANCELLED",
  ) {
    return tx.shoppingList.update({
      where: { id },
      data: { status },
    });
  },
};
