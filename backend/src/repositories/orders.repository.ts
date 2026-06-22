import { Prisma } from "@prisma/client";

import { prisma } from "../database/prisma";
import type { OrdersListQuery } from "../validators/orders.validators";

export type OrdersTransactionClient = Prisma.TransactionClient;

export type OrderStatusValue =
  | "QUOTE"
  | "AWAITING_CONFIRMATION"
  | "CONFIRMED"
  | "AWAITING_PRODUCTION"
  | "IN_PRODUCTION"
  | "READY"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED";

export type DeliveryDateStatusValue =
  | "CALCULATED"
  | "CONDITIONED_TO_PURCHASE"
  | "CONFIRMED"
  | "UNAVAILABLE";

export type ReservationStatusValue = "RESERVED" | "PARTIAL" | "MISSING" | "RELEASED" | "CONSUMED";

const orderInclude = {
  customer: true,
  responsibleUser: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
  items: {
    include: {
      product: true,
      recipeVersion: true,
    },
    orderBy: {
      createdAt: "asc",
    },
  },
  reservations: {
    include: {
      ingredient: {
        include: {
          defaultUnit: true,
        },
      },
      unit: true,
    },
    orderBy: {
      createdAt: "asc",
    },
  },
  productionSchedules: {
    orderBy: {
      scheduledDate: "asc",
    },
  },
  statusHistory: {
    include: {
      changedBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: {
      createdAt: "asc",
    },
  },
  shoppingLinks: {
    include: {
      unit: true,
      shoppingListItem: {
        include: {
          ingredient: true,
          unit: true,
        },
      },
    },
  },
} satisfies Prisma.OrderInclude;

const productCalculationInclude = {
  recipes: {
    include: {
      recipe: {
        include: {
          currentVersion: {
            include: {
              yieldUnit: true,
              ingredients: {
                include: {
                  ingredient: {
                    include: {
                      defaultUnit: true,
                      inventoryBatches: true,
                    },
                  },
                  unit: true,
                },
              },
            },
          },
        },
      },
    },
    orderBy: {
      createdAt: "asc",
    },
  },
} satisfies Prisma.ProductInclude;

function buildWhere(query: OrdersListQuery): Prisma.OrderWhereInput {
  return {
    deletedAt: null,
    status: query.status,
    OR: query.search
      ? [
          { customer: { name: { contains: query.search, mode: "insensitive" } } },
          { items: { some: { productName: { contains: query.search, mode: "insensitive" } } } },
        ]
      : undefined,
  };
}

export const ordersRepository = {
  async transaction<T>(operation: (tx: OrdersTransactionClient) => Promise<T>): Promise<T> {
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

    throw new Error("Falha inesperada ao executar transacao de pedido.");
  },

  async lockOrder(tx: OrdersTransactionClient, orderId: string): Promise<void> {
    await tx.$queryRaw<{ id: string }[]>(
      Prisma.sql`SELECT "id" FROM "orders" WHERE "id" = ${orderId}::uuid FOR UPDATE`,
    );
  },

  async lockIngredients(tx: OrdersTransactionClient, ingredientIds: string[]): Promise<void> {
    if (ingredientIds.length === 0) {
      return;
    }

    const ids = ingredientIds
      .sort((left, right) => left.localeCompare(right))
      .map((id) => Prisma.sql`${id}::uuid`);

    await tx.$queryRaw<{ id: string }[]>(
      Prisma.sql`SELECT "id" FROM "ingredients" WHERE "id" IN (${Prisma.join(ids)}) ORDER BY "id" FOR UPDATE`,
    );
  },

  list(query: OrdersListQuery) {
    return prisma.order.findMany({
      where: buildWhere(query),
      include: orderInclude,
      orderBy: { createdAt: "desc" },
    });
  },

  findById(id: string) {
    return prisma.order.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include: orderInclude,
    });
  },

  findByIdInTransaction(tx: OrdersTransactionClient, id: string) {
    return tx.order.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include: orderInclude,
    });
  },

  findProductsForCalculation(productIds: string[]) {
    return prisma.product.findMany({
      where: {
        id: { in: productIds },
        deletedAt: null,
        status: "ACTIVE",
      },
      include: productCalculationInclude,
    });
  },

  findProductsForCalculationInTransaction(tx: OrdersTransactionClient, productIds: string[]) {
    return tx.product.findMany({
      where: {
        id: { in: productIds },
        deletedAt: null,
        status: "ACTIVE",
      },
      include: productCalculationInclude,
    });
  },

  getCapacityDays() {
    return prisma.productionCapacityDay.findMany({
      orderBy: { dayOfWeek: "asc" },
    });
  },

  listProductionSchedule() {
    return prisma.productionSchedule.findMany({
      include: {
        order: {
          include: {
            customer: true,
            items: true,
          },
        },
        responsibleUser: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: [{ scheduledDate: "asc" }, { startAt: "asc" }],
    });
  },

  getCapacityDaysInTransaction(tx: OrdersTransactionClient) {
    return tx.productionCapacityDay.findMany({
      orderBy: { dayOfWeek: "asc" },
    });
  },

  getReservedMinutesByDate(date: Date) {
    return prisma.productionSchedule.aggregate({
      where: {
        scheduledDate: date,
        status: "RESERVED",
      },
      _sum: {
        reservedMinutes: true,
      },
    });
  },

  getReservedMinutesByDateInTransaction(tx: OrdersTransactionClient, date: Date) {
    return tx.productionSchedule.aggregate({
      where: {
        scheduledDate: date,
        status: "RESERVED",
      },
      _sum: {
        reservedMinutes: true,
      },
    });
  },

  findNextPlannedShoppingTrip(from: Date) {
    return prisma.shoppingTrip.findFirst({
      where: {
        status: "PLANNED",
        scheduledAt: {
          gte: from,
        },
      },
      orderBy: {
        scheduledAt: "asc",
      },
    });
  },

  createOrder(
    tx: OrdersTransactionClient,
    data: {
      customerId?: string;
      responsibleUserId?: string;
      requestedDeliveryAt?: Date;
      minimumDeliveryAt?: Date;
      predictedDeliveryAt?: Date;
      confirmedDeliveryAt?: Date;
      deliveryDateStatus: DeliveryDateStatusValue;
      paymentStatus: "NOT_PAID" | "PARTIAL" | "PAID";
      totalAmount: Prisma.Decimal;
      productionMinutes: number;
      notes?: string;
      items: Array<{
        productId: string;
        recipeVersionId?: string;
        productName: string;
        quantity: Prisma.Decimal;
        unitPrice: Prisma.Decimal;
        totalPrice: Prisma.Decimal;
        customDescription?: string;
        recipeSnapshot?: Prisma.InputJsonValue;
      }>;
    },
  ) {
    return tx.order.create({
      data: {
        customerId: data.customerId,
        responsibleUserId: data.responsibleUserId,
        requestedDeliveryAt: data.requestedDeliveryAt,
        minimumDeliveryAt: data.minimumDeliveryAt,
        predictedDeliveryAt: data.predictedDeliveryAt,
        confirmedDeliveryAt: data.confirmedDeliveryAt,
        deliveryDateStatus: data.deliveryDateStatus,
        paymentStatus: data.paymentStatus,
        totalAmount: data.totalAmount,
        productionMinutes: data.productionMinutes,
        notes: data.notes,
        items: {
          create: data.items,
        },
      },
      include: orderInclude,
    });
  },

  updateOrder(
    tx: OrdersTransactionClient,
    id: string,
    data: Partial<{
      customerId?: string;
      requestedDeliveryAt?: Date | null;
      minimumDeliveryAt?: Date | null;
      predictedDeliveryAt?: Date | null;
      confirmedDeliveryAt?: Date | null;
      deliveryDateStatus: DeliveryDateStatusValue;
      paymentStatus: "NOT_PAID" | "PARTIAL" | "PAID";
      totalAmount: Prisma.Decimal;
      productionMinutes: number;
      notes?: string;
      status: OrderStatusValue;
    }>,
  ) {
    return tx.order.update({
      where: { id },
      data,
      include: orderInclude,
    });
  },

  async replaceOrderItems(
    tx: OrdersTransactionClient,
    orderId: string,
    items: Array<{
      productId: string;
      recipeVersionId?: string;
      productName: string;
      quantity: Prisma.Decimal;
      unitPrice: Prisma.Decimal;
      totalPrice: Prisma.Decimal;
      customDescription?: string;
      recipeSnapshot?: Prisma.InputJsonValue;
    }>,
  ) {
    await tx.orderItem.deleteMany({
      where: { orderId },
    });

    await tx.orderItem.createMany({
      data: items.map((item) => ({
        ...item,
        orderId,
      })),
    });
  },

  createStatusHistory(
    tx: OrdersTransactionClient,
    data: {
      orderId: string;
      fromStatus?: OrderStatusValue;
      toStatus: OrderStatusValue;
      changedById?: string;
      reason?: string;
    },
  ) {
    return tx.orderStatusHistory.create({
      data,
    });
  },
};
