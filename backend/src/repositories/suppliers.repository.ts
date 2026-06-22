import { Prisma } from "@prisma/client";

import { prisma } from "../database/prisma";
import type { InventoryListQuery } from "../validators/inventory.validators";

const supplierInclude = {
  _count: {
    select: {
      preferredIngredients: true,
      inventoryBatches: true,
      shoppingListItems: true,
    },
  },
} satisfies Prisma.SupplierInclude;

function buildWhere(query: InventoryListQuery): Prisma.SupplierWhereInput {
  return {
    deletedAt: null,
    status: query.status === "ACTIVE" || query.status === "INACTIVE" ? query.status : undefined,
    OR: query.search
      ? [
          { name: { contains: query.search, mode: "insensitive" } },
          { email: { contains: query.search, mode: "insensitive" } },
          { phone: { contains: query.search, mode: "insensitive" } },
        ]
      : undefined,
  };
}

export const suppliersRepository = {
  list(query: InventoryListQuery) {
    return prisma.supplier.findMany({
      where: buildWhere(query),
      include: supplierInclude,
      orderBy: { name: "asc" },
    });
  },

  findById(id: string) {
    return prisma.supplier.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include: supplierInclude,
    });
  },

  create(data: {
    name: string;
    phone?: string;
    email?: string;
    notes?: string;
  }) {
    return prisma.supplier.create({
      data,
      include: supplierInclude,
    });
  },

  update(
    id: string,
    data: Partial<{
      name: string;
      phone?: string;
      email?: string;
      notes?: string;
      status: "ACTIVE" | "INACTIVE";
    }>,
  ) {
    return prisma.supplier.update({
      where: { id },
      data,
      include: supplierInclude,
    });
  },

  deactivate(id: string) {
    return prisma.supplier.update({
      where: { id },
      data: {
        status: "INACTIVE",
        deletedAt: new Date(),
      },
      include: supplierInclude,
    });
  },
};
