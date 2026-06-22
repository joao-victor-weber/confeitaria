import { Prisma } from "@prisma/client";

import { AppError } from "../errors/app-error";
import {
  ordersRepository,
  type DeliveryDateStatusValue,
  type OrdersTransactionClient,
  type OrderStatusValue,
  type ReservationStatusValue,
} from "../repositories/orders.repository";
import { toNumber } from "../utils/decimal";
import type { AuthenticatedUser } from "../types/auth";
import type {
  AvailableDatesQuery,
  CancelOrderInput,
  ChangeOrderStatusInput,
  ConfirmOrderInput,
  CreateOrderInput,
  OrderItemInput,
  OrdersListQuery,
  SimulateOrderInput,
  UpdateOrderInput,
} from "../validators/orders.validators";
import { unitsService } from "./units.service";

const fallbackDailyCapacityMinutes = 480;
const maxScheduleSearchDays = 120;
const productionStartHourUtc = 8;

type DecimalInput = Prisma.Decimal | number | string;

type UnitRecord = {
  id: string;
  code: string;
  name: string;
  symbol: string;
  dimension: string;
};

type ProductForCalculation = Awaited<
  ReturnType<typeof ordersRepository.findProductsForCalculation>
>[number];

type OrderRecord = Awaited<ReturnType<typeof ordersRepository.findById>>;

type CalculatedOrderItem = {
  productId: string;
  recipeVersionId?: string;
  productName: string;
  quantity: Prisma.Decimal;
  unitPrice: Prisma.Decimal;
  totalPrice: Prisma.Decimal;
  customDescription?: string;
  recipeSnapshot?: Prisma.InputJsonValue;
};

type RequiredIngredientLine = {
  ingredientId: string;
  ingredientName: string;
  unit: UnitRecord;
  requiredQuantity: Prisma.Decimal;
  physicalQuantity: Prisma.Decimal;
  reservedQuantity: Prisma.Decimal;
  expiredQuantity: Prisma.Decimal;
  availableQuantity: Prisma.Decimal;
  reservedNowQuantity: Prisma.Decimal;
  missingQuantity: Prisma.Decimal;
};

type ProductionPlanItem = {
  scheduledDate: Date;
  startAt: Date;
  endAt: Date;
  reservedMinutes: number;
};

type DeliveryCalculation = {
  status: DeliveryDateStatusValue;
  minimumDeliveryAt: Date | null;
  predictedDeliveryAt: Date | null;
  nextShoppingTripAt: Date | null;
  productionPlan: ProductionPlanItem[];
  reasons: string[];
};

type OrderCalculation = {
  items: CalculatedOrderItem[];
  ingredients: RequiredIngredientLine[];
  totalAmount: Prisma.Decimal;
  productionMinutes: number;
  delivery: DeliveryCalculation;
};

type CapacityDay = {
  dayOfWeek: number;
  availableMinutes: number;
  isOpen: boolean;
};

type IngredientWithBatches = {
  inventoryBatches: Array<{
    expiresAt: Date | null;
    currentQuantity: Prisma.Decimal;
  }>;
};

function decimal(value: DecimalInput): Prisma.Decimal {
  return value instanceof Prisma.Decimal ? value : new Prisma.Decimal(value);
}

function decimalToNumber(value: Prisma.Decimal | null | undefined): number {
  return toNumber(value) ?? 0;
}

function positiveOrZero(value: Prisma.Decimal): Prisma.Decimal {
  return value.lt(0) ? new Prisma.Decimal(0) : value;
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

function parseDateTime(value: string | undefined): Date | undefined {
  return value ? new Date(value) : undefined;
}

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

function startOfProductionDay(date: Date, usedMinutes: number): Date {
  const result = startOfUtcDay(date);
  result.setUTCHours(productionStartHourUtc, usedMinutes, 0, 0);
  return result;
}

function compareDates(left: Date, right: Date): number {
  return left.getTime() - right.getTime();
}

export function calculateIngredientAvailability(input: {
  physicalQuantity: DecimalInput;
  reservedQuantity: DecimalInput;
  expiredQuantity: DecimalInput;
}): Prisma.Decimal {
  return positiveOrZero(
    decimal(input.physicalQuantity).minus(input.reservedQuantity).minus(input.expiredQuantity),
  );
}

function getReservationStatus(input: {
  reservedQuantity: Prisma.Decimal;
  missingQuantity: Prisma.Decimal;
}): ReservationStatusValue {
  if (input.reservedQuantity.lte(0)) {
    return "MISSING";
  }

  if (input.missingQuantity.gt(0)) {
    return "PARTIAL";
  }

  return "RESERVED";
}

function hasMissingIngredients(ingredients: RequiredIngredientLine[]): boolean {
  return ingredients.some((ingredient) => ingredient.missingQuantity.gt(0));
}

function getExpiredQuantity(productIngredient: IngredientWithBatches): Prisma.Decimal {
  const today = startOfUtcDay(new Date());

  return productIngredient.inventoryBatches.reduce((total, batch) => {
    if (!batch.expiresAt || batch.currentQuantity.lte(0)) {
      return total;
    }

    return batch.expiresAt < today ? total.plus(batch.currentQuantity) : total;
  }, new Prisma.Decimal(0));
}

async function convertIngredientQuantity(input: {
  ingredientId: string;
  quantity: Prisma.Decimal;
  fromUnitCode: string;
  toUnitCode: string;
}): Promise<Prisma.Decimal> {
  const conversion = await unitsService.convert({
    quantity: decimalToNumber(input.quantity),
    fromUnitCode: input.fromUnitCode,
    toUnitCode: input.toUnitCode,
    ingredientId: input.ingredientId,
  });

  return decimal(conversion.convertedQuantity);
}

function getProductMap(products: ProductForCalculation[]): Map<string, ProductForCalculation> {
  return new Map(products.map((product) => [product.id, product]));
}

async function calculateItemsAndIngredients(
  inputItems: OrderItemInput[],
  products: ProductForCalculation[],
): Promise<Omit<OrderCalculation, "delivery">> {
  const productById = getProductMap(products);
  const calculatedItems: CalculatedOrderItem[] = [];
  const ingredientById = new Map<string, RequiredIngredientLine>();
  let totalAmount = new Prisma.Decimal(0);
  let productionMinutes = 0;

  for (const inputItem of inputItems) {
    const product = productById.get(inputItem.productId);

    if (!product) {
      throw new AppError({
        code: "PRODUCT_NOT_FOUND",
        message: "Produto ativo nao encontrado para o item do pedido.",
        statusCode: 404,
      });
    }

    if (product.recipes.length === 0) {
      throw new AppError({
        code: "PRODUCT_WITHOUT_RECIPE",
        message: "Produto sem receita vinculada.",
        statusCode: 400,
      });
    }

    const quantity = decimal(inputItem.quantity);
    const unitPrice = decimal(inputItem.unitPrice ?? decimalToNumber(product.basePrice));
    const totalPrice = unitPrice.mul(quantity);
    const firstRecipeVersion = product.recipes[0]?.recipe.currentVersion;

    productionMinutes += Math.ceil(product.productionTimeMinutes * decimalToNumber(quantity));
    totalAmount = totalAmount.plus(totalPrice);

    calculatedItems.push({
      productId: product.id,
      recipeVersionId: firstRecipeVersion?.id,
      productName: product.name,
      quantity,
      unitPrice,
      totalPrice,
      customDescription: inputItem.customDescription,
      recipeSnapshot: {
        productName: product.name,
        recipes: product.recipes.map((productRecipe) => ({
          recipeId: productRecipe.recipe.id,
          recipeName: productRecipe.recipe.name,
          recipeVersionId: productRecipe.recipe.currentVersion?.id ?? null,
          version: productRecipe.recipe.currentVersion?.version ?? null,
          quantityFactor: decimalToNumber(productRecipe.quantityFactor),
        })),
      },
    });

    for (const productRecipe of product.recipes) {
      const recipeVersion = productRecipe.recipe.currentVersion;

      if (!recipeVersion) {
        throw new AppError({
          code: "RECIPE_WITHOUT_CURRENT_VERSION",
          message: "Receita sem versao atual.",
          statusCode: 400,
        });
      }

      for (const recipeIngredient of recipeVersion.ingredients) {
        const ingredient = recipeIngredient.ingredient;
        if (recipeVersion.yieldQuantity.lte(0)) {
          throw new AppError({
            code: "INVALID_RECIPE_YIELD",
            message: "A receita precisa ter rendimento positivo para calcular o pedido.",
            statusCode: 400,
          });
        }

        const scaledQuantity = recipeIngredient.quantity
          .mul(productRecipe.quantityFactor)
          .mul(quantity)
          .div(recipeVersion.yieldQuantity);
        const requiredQuantity = await convertIngredientQuantity({
          ingredientId: ingredient.id,
          quantity: scaledQuantity,
          fromUnitCode: recipeIngredient.unit.code,
          toUnitCode: ingredient.defaultUnit.code,
        });
        const existingLine = ingredientById.get(ingredient.id);

        if (existingLine) {
          existingLine.requiredQuantity = existingLine.requiredQuantity.plus(requiredQuantity);
          continue;
        }

        const expiredQuantity = getExpiredQuantity(ingredient);
        const availableQuantity = calculateIngredientAvailability({
          physicalQuantity: ingredient.physicalQuantity,
          reservedQuantity: ingredient.reservedQuantity,
          expiredQuantity,
        });

        ingredientById.set(ingredient.id, {
          ingredientId: ingredient.id,
          ingredientName: ingredient.name,
          unit: ingredient.defaultUnit,
          requiredQuantity,
          physicalQuantity: ingredient.physicalQuantity,
          reservedQuantity: ingredient.reservedQuantity,
          expiredQuantity,
          availableQuantity,
          reservedNowQuantity: new Prisma.Decimal(0),
          missingQuantity: new Prisma.Decimal(0),
        });
      }
    }
  }

  for (const ingredient of ingredientById.values()) {
    ingredient.reservedNowQuantity = Prisma.Decimal.min(
      ingredient.requiredQuantity,
      ingredient.availableQuantity,
    );
    ingredient.missingQuantity = positiveOrZero(
      ingredient.requiredQuantity.minus(ingredient.reservedNowQuantity),
    );
  }

  return {
    items: calculatedItems,
    ingredients: Array.from(ingredientById.values()).sort((left, right) =>
      left.ingredientName.localeCompare(right.ingredientName),
    ),
    totalAmount,
    productionMinutes,
  };
}

async function getProductsForInputItems(
  inputItems: OrderItemInput[],
  tx?: OrdersTransactionClient,
): Promise<ProductForCalculation[]> {
  const productIds = Array.from(new Set(inputItems.map((item) => item.productId)));
  const products = tx
    ? await ordersRepository.findProductsForCalculationInTransaction(tx, productIds)
    : await ordersRepository.findProductsForCalculation(productIds);

  if (products.length !== productIds.length) {
    throw new AppError({
      code: "PRODUCT_NOT_FOUND",
      message: "Um ou mais produtos ativos do pedido nao foram encontrados.",
      statusCode: 404,
    });
  }

  return products;
}

async function getCapacityMap(tx?: OrdersTransactionClient): Promise<Map<number, CapacityDay>> {
  const capacityDays = tx
    ? await ordersRepository.getCapacityDaysInTransaction(tx)
    : await ordersRepository.getCapacityDays();

  if (capacityDays.length === 0) {
    return new Map(
      [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => [
        dayOfWeek,
        {
          dayOfWeek,
          availableMinutes: dayOfWeek === 0 ? 0 : fallbackDailyCapacityMinutes,
          isOpen: dayOfWeek !== 0,
        },
      ]),
    );
  }

  return new Map(
    capacityDays.map((day) => [
      day.dayOfWeek,
      {
        dayOfWeek: day.dayOfWeek,
        availableMinutes: day.availableMinutes,
        isOpen: day.isOpen,
      },
    ]),
  );
}

async function getReservedMinutes(date: Date, tx?: OrdersTransactionClient): Promise<number> {
  const aggregate = tx
    ? await ordersRepository.getReservedMinutesByDateInTransaction(tx, date)
    : await ordersRepository.getReservedMinutesByDate(date);

  return aggregate._sum.reservedMinutes ?? 0;
}

async function calculateProductionPlan(input: {
  productionMinutes: number;
  earliestStartAt: Date;
  tx?: OrdersTransactionClient;
}): Promise<ProductionPlanItem[] | null> {
  if (input.productionMinutes <= 0) {
    return [];
  }

  const capacityByDay = await getCapacityMap(input.tx);
  let remainingMinutes = input.productionMinutes;
  let cursor = startOfUtcDay(input.earliestStartAt);
  const plan: ProductionPlanItem[] = [];

  for (let dayOffset = 0; dayOffset <= maxScheduleSearchDays; dayOffset += 1) {
    const dayOfWeek = cursor.getUTCDay();
    const capacityDay = capacityByDay.get(dayOfWeek) ?? {
      dayOfWeek,
      availableMinutes: dayOfWeek === 0 ? 0 : fallbackDailyCapacityMinutes,
      isOpen: dayOfWeek !== 0,
    };

    if (capacityDay.isOpen && capacityDay.availableMinutes > 0) {
      const alreadyReservedMinutes = await getReservedMinutes(cursor, input.tx);
      const availableMinutes = Math.max(capacityDay.availableMinutes - alreadyReservedMinutes, 0);

      if (availableMinutes > 0) {
        const reservedMinutes = Math.min(availableMinutes, remainingMinutes);
        const startAt = startOfProductionDay(cursor, alreadyReservedMinutes);
        const endAt = addMinutes(startAt, reservedMinutes);

        plan.push({
          scheduledDate: new Date(cursor),
          startAt,
          endAt,
          reservedMinutes,
        });

        remainingMinutes -= reservedMinutes;

        if (remainingMinutes <= 0) {
          return plan;
        }
      }
    }

    cursor = addDays(cursor, 1);
  }

  return null;
}

async function calculateDelivery(input: {
  ingredients: RequiredIngredientLine[];
  productionMinutes: number;
  requestedDeliveryAt?: Date;
  tx?: OrdersTransactionClient;
}): Promise<DeliveryCalculation> {
  const now = new Date();
  const missingIngredients = hasMissingIngredients(input.ingredients);
  let earliestStartAt = now;
  let nextShoppingTripAt: Date | null = null;
  const reasons: string[] = [];

  if (missingIngredients) {
    const nextShoppingTrip = await ordersRepository.findNextPlannedShoppingTrip(now);
    nextShoppingTripAt = nextShoppingTrip?.scheduledAt ?? null;

    if (!nextShoppingTripAt) {
      return {
        status: "UNAVAILABLE",
        minimumDeliveryAt: null,
        predictedDeliveryAt: null,
        nextShoppingTripAt: null,
        productionPlan: [],
        reasons: ["Ha ingredientes faltantes e nenhuma compra agendada."],
      };
    }

    earliestStartAt = addDays(nextShoppingTripAt, 1);
    reasons.push("Data prevista depende da proxima compra agendada.");
  }

  const plan = await calculateProductionPlan({
    productionMinutes: input.productionMinutes,
    earliestStartAt,
    tx: input.tx,
  });

  if (!plan) {
    return {
      status: "UNAVAILABLE",
      minimumDeliveryAt: null,
      predictedDeliveryAt: null,
      nextShoppingTripAt,
      productionPlan: [],
      reasons: ["Nao ha capacidade de producao disponivel no horizonte pesquisado."],
    };
  }

  const lastPlanItem = plan[plan.length - 1];
  const minimumDeliveryAt = lastPlanItem?.endAt ?? earliestStartAt;
  const requestedDeliveryAt = input.requestedDeliveryAt;
  const predictedDeliveryAt =
    requestedDeliveryAt && compareDates(requestedDeliveryAt, minimumDeliveryAt) >= 0
      ? requestedDeliveryAt
      : minimumDeliveryAt;

  return {
    status: missingIngredients ? "CONDITIONED_TO_PURCHASE" : "CALCULATED",
    minimumDeliveryAt,
    predictedDeliveryAt,
    nextShoppingTripAt,
    productionPlan: plan,
    reasons,
  };
}

async function calculateOrder(input: {
  items: OrderItemInput[];
  requestedDeliveryAt?: Date;
  tx?: OrdersTransactionClient;
}): Promise<OrderCalculation> {
  const products = await getProductsForInputItems(input.items, input.tx);
  const calculated = await calculateItemsAndIngredients(input.items, products);
  const delivery = await calculateDelivery({
    ingredients: calculated.ingredients,
    productionMinutes: calculated.productionMinutes,
    requestedDeliveryAt: input.requestedDeliveryAt,
    tx: input.tx,
  });

  return {
    ...calculated,
    delivery,
  };
}

function mapIngredientLine(ingredient: RequiredIngredientLine) {
  return {
    ingredientId: ingredient.ingredientId,
    ingredientName: ingredient.ingredientName,
    unit: mapUnit(ingredient.unit),
    requiredQuantity: decimalToNumber(ingredient.requiredQuantity),
    physicalQuantity: decimalToNumber(ingredient.physicalQuantity),
    reservedQuantity: decimalToNumber(ingredient.reservedQuantity),
    expiredQuantity: decimalToNumber(ingredient.expiredQuantity),
    availableQuantity: decimalToNumber(ingredient.availableQuantity),
    reservedNowQuantity: decimalToNumber(ingredient.reservedNowQuantity),
    missingQuantity: decimalToNumber(ingredient.missingQuantity),
  };
}

function mapCalculation(calculation: OrderCalculation) {
  return {
    totalAmount: decimalToNumber(calculation.totalAmount),
    productionMinutes: calculation.productionMinutes,
    ingredients: calculation.ingredients.map(mapIngredientLine),
    delivery: {
      status: calculation.delivery.status,
      minimumDeliveryAt: calculation.delivery.minimumDeliveryAt?.toISOString() ?? null,
      predictedDeliveryAt: calculation.delivery.predictedDeliveryAt?.toISOString() ?? null,
      nextShoppingTripAt: calculation.delivery.nextShoppingTripAt?.toISOString() ?? null,
      reasons: calculation.delivery.reasons,
      productionPlan: calculation.delivery.productionPlan.map((item) => ({
        scheduledDate: item.scheduledDate.toISOString().slice(0, 10),
        startAt: item.startAt.toISOString(),
        endAt: item.endAt.toISOString(),
        reservedMinutes: item.reservedMinutes,
      })),
    },
  };
}

function mapOrder(order: NonNullable<OrderRecord>) {
  return {
    id: order.id,
    number: order.number,
    status: order.status,
    paymentStatus: order.paymentStatus,
    requestedDeliveryAt: order.requestedDeliveryAt?.toISOString() ?? null,
    minimumDeliveryAt: order.minimumDeliveryAt?.toISOString() ?? null,
    predictedDeliveryAt: order.predictedDeliveryAt?.toISOString() ?? null,
    confirmedDeliveryAt: order.confirmedDeliveryAt?.toISOString() ?? null,
    deliveryDateStatus: order.deliveryDateStatus,
    totalAmount: decimalToNumber(order.totalAmount),
    productionMinutes: order.productionMinutes,
    notes: order.notes,
    customer: order.customer
      ? {
          id: order.customer.id,
          name: order.customer.name,
          phone: order.customer.phone,
          email: order.customer.email,
        }
      : null,
    responsibleUser: order.responsibleUser,
    items: order.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.productName,
      recipeVersionId: item.recipeVersionId,
      quantity: decimalToNumber(item.quantity),
      unitPrice: decimalToNumber(item.unitPrice),
      totalPrice: decimalToNumber(item.totalPrice),
      customDescription: item.customDescription,
    })),
    reservations: order.reservations.map((reservation) => ({
      id: reservation.id,
      ingredientId: reservation.ingredientId,
      ingredientName: reservation.ingredient.name,
      requiredQuantity: decimalToNumber(reservation.requiredQuantity),
      reservedQuantity: decimalToNumber(reservation.reservedQuantity),
      missingQuantity: decimalToNumber(reservation.missingQuantity),
      unit: mapUnit(reservation.unit),
      status: reservation.status,
    })),
    productionSchedules: order.productionSchedules.map((schedule) => ({
      id: schedule.id,
      scheduledDate: schedule.scheduledDate.toISOString().slice(0, 10),
      startAt: schedule.startAt?.toISOString() ?? null,
      endAt: schedule.endAt?.toISOString() ?? null,
      reservedMinutes: schedule.reservedMinutes,
      status: schedule.status,
    })),
    shoppingLinks: order.shoppingLinks.map((link) => ({
      id: link.id,
      shoppingListItemId: link.shoppingListItemId,
      ingredientName: link.shoppingListItem.ingredient.name,
      quantity: decimalToNumber(link.quantity),
      unit: mapUnit(link.unit),
    })),
    statusHistory: order.statusHistory.map((history) => ({
      id: history.id,
      fromStatus: history.fromStatus,
      toStatus: history.toStatus,
      reason: history.reason,
      changedBy: history.changedBy,
      createdAt: history.createdAt.toISOString(),
    })),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

async function createAutomaticShoppingItems(input: {
  tx: OrdersTransactionClient;
  orderId: string;
  ingredients: RequiredIngredientLine[];
}): Promise<void> {
  const missingIngredients = input.ingredients.filter((ingredient) =>
    ingredient.missingQuantity.gt(0),
  );

  if (missingIngredients.length === 0) {
    return;
  }

  let shoppingList = await input.tx.shoppingList.findFirst({
    where: {
      status: "OPEN",
      notes: "Faltas automaticas de pedidos",
    },
  });

  if (!shoppingList) {
    shoppingList = await input.tx.shoppingList.create({
      data: {
        notes: "Faltas automaticas de pedidos",
      },
    });
  }

  for (const ingredient of missingIngredients) {
    const existingShoppingItem = await input.tx.shoppingListItem.findFirst({
      where: {
        shoppingListId: shoppingList.id,
        ingredientId: ingredient.ingredientId,
        unitId: ingredient.unit.id,
        isManual: false,
        status: {
          in: ["PENDING", "PARTIAL"],
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    const shoppingItem = existingShoppingItem
      ? await input.tx.shoppingListItem.update({
          where: { id: existingShoppingItem.id },
          data: {
            quantity: {
              increment: ingredient.missingQuantity,
            },
          },
        })
      : await input.tx.shoppingListItem.create({
          data: {
            shoppingListId: shoppingList.id,
            ingredientId: ingredient.ingredientId,
            quantity: ingredient.missingQuantity,
            unitId: ingredient.unit.id,
            isManual: false,
            notes: `Falta gerada automaticamente pelo pedido ${input.orderId}.`,
          },
        });

    await input.tx.shoppingItemOrder.create({
      data: {
        shoppingListItemId: shoppingItem.id,
        orderId: input.orderId,
        quantity: ingredient.missingQuantity,
        unitId: ingredient.unit.id,
      },
    });
  }
}

async function createReservations(input: {
  tx: OrdersTransactionClient;
  orderId: string;
  ingredients: RequiredIngredientLine[];
}): Promise<void> {
  for (const ingredient of input.ingredients) {
    const status = getReservationStatus({
      reservedQuantity: ingredient.reservedNowQuantity,
      missingQuantity: ingredient.missingQuantity,
    });

    await input.tx.inventoryReservation.create({
      data: {
        orderId: input.orderId,
        ingredientId: ingredient.ingredientId,
        requiredQuantity: ingredient.requiredQuantity,
        reservedQuantity: ingredient.reservedNowQuantity,
        missingQuantity: ingredient.missingQuantity,
        unitId: ingredient.unit.id,
        status,
      },
    });

    if (ingredient.reservedNowQuantity.gt(0)) {
      await input.tx.ingredient.update({
        where: { id: ingredient.ingredientId },
        data: {
          reservedQuantity: {
            increment: ingredient.reservedNowQuantity,
          },
        },
      });
    }
  }
}

async function reserveProductionCapacity(input: {
  tx: OrdersTransactionClient;
  orderId: string;
  userId: string;
  plan: ProductionPlanItem[];
}): Promise<void> {
  for (const item of input.plan) {
    await input.tx.productionSchedule.create({
      data: {
        orderId: input.orderId,
        scheduledDate: item.scheduledDate,
        startAt: item.startAt,
        endAt: item.endAt,
        reservedMinutes: item.reservedMinutes,
        responsibleUserId: input.userId,
      },
    });
  }
}

async function releaseOrderReservations(input: {
  tx: OrdersTransactionClient;
  orderId: string;
}): Promise<void> {
  const reservations = await input.tx.inventoryReservation.findMany({
    where: {
      orderId: input.orderId,
      status: { in: ["RESERVED", "PARTIAL", "MISSING"] },
    },
  });
  const ingredientIds = Array.from(new Set(reservations.map((reservation) => reservation.ingredientId)));

  await ordersRepository.lockIngredients(input.tx, ingredientIds);

  for (const reservation of reservations) {
    if (reservation.reservedQuantity.gt(0)) {
      await input.tx.ingredient.update({
        where: { id: reservation.ingredientId },
        data: {
          reservedQuantity: {
            decrement: reservation.reservedQuantity,
          },
        },
      });
    }

    await input.tx.inventoryReservation.update({
      where: { id: reservation.id },
      data: {
        status: "RELEASED",
      },
    });
  }
}

async function releaseShoppingLinks(input: {
  tx: OrdersTransactionClient;
  orderId: string;
}): Promise<void> {
  const links = await input.tx.shoppingItemOrder.findMany({
    where: { orderId: input.orderId },
    include: {
      shoppingListItem: true,
    },
  });

  for (const link of links) {
    const currentQuantity = link.shoppingListItem.quantity;
    const purchasedQuantity = link.shoppingListItem.purchasedQuantity;
    const reducedQuantity = currentQuantity.minus(link.quantity);

    await input.tx.shoppingListItem.update({
      where: { id: link.shoppingListItemId },
      data: {
        quantity: reducedQuantity.gt(purchasedQuantity) ? reducedQuantity : currentQuantity,
        status:
          purchasedQuantity.lte(0) && reducedQuantity.lte(0)
            ? "CANCELLED"
            : link.shoppingListItem.status,
      },
    });
  }

  await input.tx.shoppingItemOrder.deleteMany({
    where: { orderId: input.orderId },
  });
}

function getBatchStatus(
  currentQuantity: Prisma.Decimal,
  expiresAt: Date | null,
): "ACTIVE" | "EXPIRED" | "DEPLETED" {
  if (currentQuantity.lte(0)) {
    return "DEPLETED";
  }

  if (expiresAt && expiresAt < startOfUtcDay(new Date())) {
    return "EXPIRED";
  }

  return "ACTIVE";
}

async function lockBatch(tx: OrdersTransactionClient, batchId: string): Promise<void> {
  await tx.$queryRaw<{ id: string }[]>(
    Prisma.sql`SELECT "id" FROM "inventory_batches" WHERE "id" = ${batchId}::uuid FOR UPDATE`,
  );
}

async function reduceBatchesForConsumption(input: {
  tx: OrdersTransactionClient;
  ingredientId: string;
  quantity: Prisma.Decimal;
}): Promise<string | undefined> {
  const today = startOfUtcDay(new Date());
  const batches = await input.tx.inventoryBatch.findMany({
    where: {
      ingredientId: input.ingredientId,
      currentQuantity: { gt: new Prisma.Decimal(0) },
      OR: [{ expiresAt: null }, { expiresAt: { gte: today } }],
    },
    orderBy: [{ expiresAt: "asc" }, { createdAt: "asc" }],
  });
  const touchedBatchIds: string[] = [];
  let remaining = input.quantity;

  for (const batch of batches) {
    if (remaining.lte(0)) {
      break;
    }

    await lockBatch(input.tx, batch.id);
    const currentBatch = await input.tx.inventoryBatch.findUnique({
      where: { id: batch.id },
    });

    if (!currentBatch || currentBatch.currentQuantity.lte(0)) {
      continue;
    }

    const quantityToConsume = Prisma.Decimal.min(currentBatch.currentQuantity, remaining);
    const newBatchQuantity = currentBatch.currentQuantity.minus(quantityToConsume);

    await input.tx.inventoryBatch.update({
      where: { id: currentBatch.id },
      data: {
        currentQuantity: newBatchQuantity,
        status: getBatchStatus(newBatchQuantity, currentBatch.expiresAt),
      },
    });

    touchedBatchIds.push(currentBatch.id);
    remaining = remaining.minus(quantityToConsume);
  }

  if (remaining.gt(0)) {
    throw new AppError({
      code: "INSUFFICIENT_BATCH_QUANTITY",
      message: "Nao ha lotes validos suficientes para consumir a reserva.",
      statusCode: 409,
    });
  }

  return touchedBatchIds.length === 1 ? touchedBatchIds[0] : undefined;
}

function ensureOrderHasCompleteReservations(order: NonNullable<OrderRecord>): void {
  const hasMissingReservation = order.reservations.some(
    (reservation) =>
      reservation.status === "MISSING" ||
      reservation.status === "PARTIAL" ||
      reservation.missingQuantity.gt(0),
  );

  if (hasMissingReservation) {
    throw new AppError({
      code: "ORDER_HAS_MISSING_RESERVATIONS",
      message: "Pedido ainda possui ingredientes faltantes e nao pode iniciar producao.",
      statusCode: 409,
    });
  }
}

async function consumeOrderReservations(input: {
  tx: OrdersTransactionClient;
  orderId: string;
  userId: string;
}): Promise<void> {
  const reservations = await input.tx.inventoryReservation.findMany({
    where: {
      orderId: input.orderId,
      status: "RESERVED",
    },
  });

  if (reservations.length === 0) {
    throw new AppError({
      code: "ORDER_WITHOUT_RESERVATIONS",
      message: "Pedido nao possui reservas ativas para consumir.",
      statusCode: 409,
    });
  }

  await ordersRepository.lockIngredients(
    input.tx,
    reservations.map((reservation) => reservation.ingredientId),
  );

  for (const reservation of reservations) {
    if (reservation.reservedQuantity.lte(0)) {
      await input.tx.inventoryReservation.update({
        where: { id: reservation.id },
        data: { status: "CONSUMED" },
      });
      continue;
    }

    const ingredient = await input.tx.ingredient.findUniqueOrThrow({
      where: { id: reservation.ingredientId },
      include: {
        defaultUnit: true,
      },
    });
    const previousPhysicalQuantity = ingredient.physicalQuantity;
    const previousReservedQuantity = ingredient.reservedQuantity;

    if (previousReservedQuantity.lt(reservation.reservedQuantity)) {
      throw new AppError({
        code: "RESERVATION_INCONSISTENT_WITH_STOCK",
        message: "Reserva inconsistente com o saldo reservado do ingrediente.",
        statusCode: 409,
      });
    }

    const newPhysicalQuantity = previousPhysicalQuantity.minus(reservation.reservedQuantity);
    const newReservedQuantity = previousReservedQuantity.minus(reservation.reservedQuantity);

    if (newPhysicalQuantity.lt(0) || newPhysicalQuantity.lt(newReservedQuantity)) {
      throw new AppError({
        code: "NEGATIVE_AVAILABLE_STOCK",
        message: "O consumo da reserva deixaria o estoque disponivel negativo.",
        statusCode: 409,
      });
    }

    const batchId = await reduceBatchesForConsumption({
      tx: input.tx,
      ingredientId: reservation.ingredientId,
      quantity: reservation.reservedQuantity,
    });

    await input.tx.ingredient.update({
      where: { id: reservation.ingredientId },
      data: {
        physicalQuantity: newPhysicalQuantity,
        reservedQuantity: newReservedQuantity,
      },
    });

    await input.tx.inventoryMovement.create({
      data: {
        ingredientId: reservation.ingredientId,
        batchId,
        orderId: input.orderId,
        type: "CONSUMPTION",
        quantity: reservation.reservedQuantity,
        convertedQuantity: reservation.reservedQuantity,
        unitId: ingredient.defaultUnit.id,
        previousPhysicalQuantity,
        newPhysicalQuantity,
        previousReservedQuantity,
        newReservedQuantity,
        reason: `Consumo da reserva do pedido ${input.orderId}.`,
        userId: input.userId,
      },
    });

    await input.tx.inventoryReservation.update({
      where: { id: reservation.id },
      data: {
        status: "CONSUMED",
      },
    });
  }
}

async function getRequiredOrder(id: string) {
  const order = await ordersRepository.findById(id);

  if (!order) {
    throw new AppError({
      code: "ORDER_NOT_FOUND",
      message: "Pedido nao encontrado.",
      statusCode: 404,
    });
  }

  return order;
}

function buildOrderItemsFromOrder(order: NonNullable<OrderRecord>): OrderItemInput[] {
  return order.items.map((item) => {
    if (!item.productId) {
      throw new AppError({
        code: "ORDER_ITEM_WITHOUT_PRODUCT",
        message: "Item do pedido sem produto vinculado.",
        statusCode: 400,
      });
    }

    return {
      productId: item.productId,
      quantity: decimalToNumber(item.quantity),
      unitPrice: decimalToNumber(item.unitPrice),
      customDescription: item.customDescription ?? undefined,
    };
  });
}

export const ordersService = {
  async simulate(input: SimulateOrderInput) {
    const calculation = await calculateOrder({
      items: input.items,
      requestedDeliveryAt: parseDateTime(input.requestedDeliveryAt),
    });

    return mapCalculation(calculation);
  },

  async calculateDeliveryDate(input: SimulateOrderInput) {
    const calculation = await calculateOrder({
      items: input.items,
      requestedDeliveryAt: parseDateTime(input.requestedDeliveryAt),
    });

    return mapCalculation(calculation).delivery;
  },

  async listAvailableDates(query: AvailableDatesQuery) {
    const from = query.from ? startOfUtcDay(new Date(query.from)) : startOfUtcDay(new Date());
    const capacityByDay = await getCapacityMap();
    const dates: Array<{
      date: string;
      availableMinutes: number;
      status: "AVAILABLE" | "UNAVAILABLE";
    }> = [];

    for (let index = 0; index < query.days; index += 1) {
      const date = addDays(from, index);
      const day = capacityByDay.get(date.getUTCDay());
      const capacity = day?.isOpen ? day.availableMinutes : 0;
      const reserved = await getReservedMinutes(date);
      const availableMinutes = Math.max(capacity - reserved, 0);

      dates.push({
        date: date.toISOString().slice(0, 10),
        availableMinutes,
        status: availableMinutes > 0 ? "AVAILABLE" : "UNAVAILABLE",
      });
    }

    return dates;
  },

  async listProductionSchedule() {
    const schedules = await ordersRepository.listProductionSchedule();

    return schedules.map((schedule) => ({
      id: schedule.id,
      orderId: schedule.orderId,
      orderNumber: schedule.order.number,
      orderStatus: schedule.order.status,
      customerName: schedule.order.customer?.name ?? null,
      productNames: schedule.order.items.map((item) => item.productName),
      scheduledDate: schedule.scheduledDate.toISOString().slice(0, 10),
      startAt: schedule.startAt?.toISOString() ?? null,
      endAt: schedule.endAt?.toISOString() ?? null,
      reservedMinutes: schedule.reservedMinutes,
      status: schedule.status,
      responsibleUser: schedule.responsibleUser,
    }));
  },

  async list(query: OrdersListQuery) {
    const orders = await ordersRepository.list(query);
    return orders.map(mapOrder);
  },

  async getById(id: string) {
    return mapOrder(await getRequiredOrder(id));
  },

  async getReservations(id: string) {
    const order = await getRequiredOrder(id);
    return mapOrder(order).reservations;
  },

  async create(input: CreateOrderInput, user: AuthenticatedUser) {
    const requestedDeliveryAt = parseDateTime(input.requestedDeliveryAt);
    const calculation = await calculateOrder({
      items: input.items,
      requestedDeliveryAt,
    });

    return ordersRepository.transaction(async (tx) => {
      const order = await ordersRepository.createOrder(tx, {
        customerId: input.customerId,
        responsibleUserId: user.id,
        requestedDeliveryAt,
        minimumDeliveryAt: calculation.delivery.minimumDeliveryAt ?? undefined,
        predictedDeliveryAt: calculation.delivery.predictedDeliveryAt ?? undefined,
        deliveryDateStatus: calculation.delivery.status,
        paymentStatus: input.paymentStatus,
        totalAmount: calculation.totalAmount,
        productionMinutes: calculation.productionMinutes,
        notes: input.notes,
        items: calculation.items,
      });

      await ordersRepository.createStatusHistory(tx, {
        orderId: order.id,
        toStatus: order.status,
        changedById: user.id,
        reason: "Pedido criado.",
      });

      return mapOrder(order);
    });
  },

  async update(id: string, input: UpdateOrderInput, user: AuthenticatedUser) {
    return ordersRepository.transaction(async (tx) => {
      await ordersRepository.lockOrder(tx, id);
      const order = await ordersRepository.findByIdInTransaction(tx, id);

      if (!order) {
        throw new AppError({
          code: "ORDER_NOT_FOUND",
          message: "Pedido nao encontrado.",
          statusCode: 404,
        });
      }

      if (order.status !== "QUOTE" && order.status !== "AWAITING_CONFIRMATION") {
        throw new AppError({
          code: "ORDER_CANNOT_BE_EDITED",
          message: "Pedido nao pode ser editado apos confirmacao.",
          statusCode: 409,
        });
      }

      const nextItems = input.items ?? buildOrderItemsFromOrder(order);
      const requestedDeliveryAt =
        parseDateTime(input.requestedDeliveryAt) ?? order.requestedDeliveryAt ?? undefined;
      const calculation = await calculateOrder({
        items: nextItems,
        requestedDeliveryAt,
        tx,
      });

      if (input.items) {
        await ordersRepository.replaceOrderItems(tx, order.id, calculation.items);
      }

      const updatedOrder = await ordersRepository.updateOrder(tx, order.id, {
        customerId: input.customerId,
        requestedDeliveryAt,
        minimumDeliveryAt: calculation.delivery.minimumDeliveryAt ?? undefined,
        predictedDeliveryAt: calculation.delivery.predictedDeliveryAt ?? undefined,
        deliveryDateStatus: calculation.delivery.status,
        paymentStatus: input.paymentStatus,
        totalAmount: calculation.totalAmount,
        productionMinutes: calculation.productionMinutes,
        notes: input.notes,
      });

      await ordersRepository.createStatusHistory(tx, {
        orderId: order.id,
        fromStatus: order.status,
        toStatus: order.status,
        changedById: user.id,
        reason: "Pedido atualizado.",
      });

      return mapOrder(updatedOrder);
    });
  },

  async confirm(id: string, input: ConfirmOrderInput, user: AuthenticatedUser) {
    return ordersRepository.transaction(async (tx) => {
      await ordersRepository.lockOrder(tx, id);
      const order = await ordersRepository.findByIdInTransaction(tx, id);

      if (!order) {
        throw new AppError({
          code: "ORDER_NOT_FOUND",
          message: "Pedido nao encontrado.",
          statusCode: 404,
        });
      }

      if (order.status !== "QUOTE" && order.status !== "AWAITING_CONFIRMATION") {
        throw new AppError({
          code: "ORDER_ALREADY_CONFIRMED",
          message: "Pedido ja foi confirmado ou encerrado.",
          statusCode: 409,
        });
      }

      const requestedDeliveryAt =
        parseDateTime(input.requestedDeliveryAt) ?? order.requestedDeliveryAt ?? undefined;
      const orderItems = buildOrderItemsFromOrder(order);
      const firstCalculation = await calculateOrder({
        items: orderItems,
        requestedDeliveryAt,
        tx,
      });
      const ingredientIds = firstCalculation.ingredients.map((ingredient) => ingredient.ingredientId);

      await ordersRepository.lockIngredients(tx, ingredientIds);

      const calculation = await calculateOrder({
        items: orderItems,
        requestedDeliveryAt,
        tx,
      });

      if (calculation.delivery.status === "UNAVAILABLE") {
        throw new AppError({
          code: "ORDER_UNAVAILABLE",
          message: "Pedido sem ingredientes ou capacidade para confirmacao.",
          statusCode: 409,
          details: calculation.delivery.reasons,
        });
      }

      await createReservations({
        tx,
        orderId: order.id,
        ingredients: calculation.ingredients,
      });
      await createAutomaticShoppingItems({
        tx,
        orderId: order.id,
        ingredients: calculation.ingredients,
      });
      await reserveProductionCapacity({
        tx,
        orderId: order.id,
        userId: user.id,
        plan: calculation.delivery.productionPlan,
      });

      const nextStatus: OrderStatusValue = "CONFIRMED";
      const nextDeliveryStatus: DeliveryDateStatusValue = hasMissingIngredients(calculation.ingredients)
        ? "CONDITIONED_TO_PURCHASE"
        : "CONFIRMED";
      const updatedOrder = await ordersRepository.updateOrder(tx, order.id, {
        status: nextStatus,
        requestedDeliveryAt,
        minimumDeliveryAt: calculation.delivery.minimumDeliveryAt ?? undefined,
        predictedDeliveryAt: calculation.delivery.predictedDeliveryAt ?? undefined,
        confirmedDeliveryAt:
          nextDeliveryStatus === "CONFIRMED"
            ? (calculation.delivery.predictedDeliveryAt ?? undefined)
            : undefined,
        deliveryDateStatus: nextDeliveryStatus,
        totalAmount: calculation.totalAmount,
        productionMinutes: calculation.productionMinutes,
      });

      await ordersRepository.createStatusHistory(tx, {
        orderId: order.id,
        fromStatus: order.status,
        toStatus: nextStatus,
        changedById: user.id,
        reason: "Pedido confirmado com reserva de ingredientes e capacidade.",
      });

      return mapOrder(updatedOrder);
    });
  },

  async cancel(id: string, input: CancelOrderInput, user: AuthenticatedUser) {
    return ordersRepository.transaction(async (tx) => {
      await ordersRepository.lockOrder(tx, id);
      const order = await ordersRepository.findByIdInTransaction(tx, id);

      if (!order) {
        throw new AppError({
          code: "ORDER_NOT_FOUND",
          message: "Pedido nao encontrado.",
          statusCode: 404,
        });
      }

      if (
        order.status === "IN_PRODUCTION" ||
        order.status === "READY" ||
        order.status === "OUT_FOR_DELIVERY" ||
        order.status === "DELIVERED"
      ) {
        throw new AppError({
          code: "ORDER_CANNOT_BE_CANCELLED",
          message: "Pedido nao pode ser cancelado apos inicio da producao.",
          statusCode: 409,
        });
      }

      await releaseOrderReservations({ tx, orderId: order.id });
      await releaseShoppingLinks({ tx, orderId: order.id });
      await tx.productionSchedule.updateMany({
        where: {
          orderId: order.id,
          status: "RESERVED",
        },
        data: {
          status: "RELEASED",
        },
      });

      const updatedOrder = await ordersRepository.updateOrder(tx, order.id, {
        status: "CANCELLED",
      });

      await ordersRepository.createStatusHistory(tx, {
        orderId: order.id,
        fromStatus: order.status,
        toStatus: "CANCELLED",
        changedById: user.id,
        reason: input.reason,
      });

      return mapOrder(updatedOrder);
    });
  },

  async releaseReservations(id: string, input: CancelOrderInput, user: AuthenticatedUser) {
    return ordersRepository.transaction(async (tx) => {
      await ordersRepository.lockOrder(tx, id);
      const order = await ordersRepository.findByIdInTransaction(tx, id);

      if (!order) {
        throw new AppError({
          code: "ORDER_NOT_FOUND",
          message: "Pedido nao encontrado.",
          statusCode: 404,
        });
      }

      if (order.status !== "CONFIRMED") {
        throw new AppError({
          code: "ORDER_RESERVATIONS_CANNOT_BE_RELEASED",
          message: "Apenas pedidos confirmados podem liberar reservas manualmente.",
          statusCode: 409,
        });
      }

      await releaseOrderReservations({ tx, orderId: order.id });
      await releaseShoppingLinks({ tx, orderId: order.id });
      await tx.productionSchedule.updateMany({
        where: {
          orderId: order.id,
          status: "RESERVED",
        },
        data: {
          status: "RELEASED",
        },
      });

      const updatedOrder = await ordersRepository.updateOrder(tx, order.id, {
        status: "AWAITING_CONFIRMATION",
        deliveryDateStatus: "CALCULATED",
        confirmedDeliveryAt: null,
      });

      await ordersRepository.createStatusHistory(tx, {
        orderId: order.id,
        fromStatus: order.status,
        toStatus: "AWAITING_CONFIRMATION",
        changedById: user.id,
        reason: input.reason,
      });

      return mapOrder(updatedOrder);
    });
  },

  async changeStatus(id: string, input: ChangeOrderStatusInput, user: AuthenticatedUser) {
    const allowedTransitions = new Map<OrderStatusValue, OrderStatusValue[]>([
      ["CONFIRMED", ["AWAITING_PRODUCTION"]],
      ["AWAITING_PRODUCTION", ["IN_PRODUCTION"]],
      ["IN_PRODUCTION", ["READY"]],
      ["READY", ["OUT_FOR_DELIVERY"]],
      ["OUT_FOR_DELIVERY", ["DELIVERED"]],
    ]);

    return ordersRepository.transaction(async (tx) => {
      await ordersRepository.lockOrder(tx, id);
      const order = await ordersRepository.findByIdInTransaction(tx, id);

      if (!order) {
        throw new AppError({
          code: "ORDER_NOT_FOUND",
          message: "Pedido nao encontrado.",
          statusCode: 404,
        });
      }

      const allowedNextStatuses = allowedTransitions.get(order.status);

      if (!allowedNextStatuses?.includes(input.status)) {
        throw new AppError({
          code: "INVALID_ORDER_STATUS_TRANSITION",
          message: "Transicao de status invalida.",
          statusCode: 409,
        });
      }

      if (input.status === "AWAITING_PRODUCTION" || input.status === "IN_PRODUCTION") {
        ensureOrderHasCompleteReservations(order);
      }

      if (input.status === "IN_PRODUCTION") {
        await consumeOrderReservations({
          tx,
          orderId: order.id,
          userId: user.id,
        });
      }

      const updatedOrder = await ordersRepository.updateOrder(tx, order.id, {
        status: input.status,
      });

      await ordersRepository.createStatusHistory(tx, {
        orderId: order.id,
        fromStatus: order.status,
        toStatus: input.status,
        changedById: user.id,
        reason: input.reason,
      });

      return mapOrder(updatedOrder);
    });
  },

  async recalculateReservations(id: string, user: AuthenticatedUser) {
    return ordersRepository.transaction(async (tx) => {
      await ordersRepository.lockOrder(tx, id);
      const order = await ordersRepository.findByIdInTransaction(tx, id);

      if (!order) {
        throw new AppError({
          code: "ORDER_NOT_FOUND",
          message: "Pedido nao encontrado.",
          statusCode: 404,
        });
      }

      if (order.status !== "CONFIRMED") {
        throw new AppError({
          code: "ORDER_RESERVATIONS_CANNOT_BE_RECALCULATED",
          message: "Apenas pedidos confirmados podem ter reservas recalculadas.",
          statusCode: 409,
        });
      }

      await releaseOrderReservations({ tx, orderId: order.id });
      await releaseShoppingLinks({ tx, orderId: order.id });
      await tx.productionSchedule.updateMany({
        where: {
          orderId: order.id,
          status: "RESERVED",
        },
        data: {
          status: "RELEASED",
        },
      });

      const orderItems = buildOrderItemsFromOrder(order);
      const firstCalculation = await calculateOrder({
        items: orderItems,
        requestedDeliveryAt: order.requestedDeliveryAt ?? undefined,
        tx,
      });

      await ordersRepository.lockIngredients(
        tx,
        firstCalculation.ingredients.map((ingredient) => ingredient.ingredientId),
      );

      const calculation = await calculateOrder({
        items: orderItems,
        requestedDeliveryAt: order.requestedDeliveryAt ?? undefined,
        tx,
      });

      if (calculation.delivery.status === "UNAVAILABLE") {
        throw new AppError({
          code: "ORDER_UNAVAILABLE",
          message: "Pedido sem ingredientes ou capacidade para recalcular reservas.",
          statusCode: 409,
          details: calculation.delivery.reasons,
        });
      }

      await createReservations({
        tx,
        orderId: order.id,
        ingredients: calculation.ingredients,
      });
      await createAutomaticShoppingItems({
        tx,
        orderId: order.id,
        ingredients: calculation.ingredients,
      });
      await reserveProductionCapacity({
        tx,
        orderId: order.id,
        userId: user.id,
        plan: calculation.delivery.productionPlan,
      });

      const deliveryDateStatus: DeliveryDateStatusValue = hasMissingIngredients(
        calculation.ingredients,
      )
        ? "CONDITIONED_TO_PURCHASE"
        : "CONFIRMED";
      const updatedOrder = await ordersRepository.updateOrder(tx, order.id, {
        deliveryDateStatus,
        minimumDeliveryAt: calculation.delivery.minimumDeliveryAt ?? undefined,
        predictedDeliveryAt: calculation.delivery.predictedDeliveryAt ?? undefined,
        confirmedDeliveryAt:
          deliveryDateStatus === "CONFIRMED"
            ? (calculation.delivery.predictedDeliveryAt ?? undefined)
            : undefined,
        totalAmount: calculation.totalAmount,
        productionMinutes: calculation.productionMinutes,
      });

      await ordersRepository.createStatusHistory(tx, {
        orderId: order.id,
        fromStatus: order.status,
        toStatus: order.status,
        changedById: user.id,
        reason: "Reservas recalculadas.",
      });

      return mapOrder(updatedOrder);
    });
  },

  async reprocessPending(user: AuthenticatedUser) {
    const orders = await ordersRepository.list({
      status: "CONFIRMED",
    });
    const reprocessed: string[] = [];

    for (const order of orders) {
      const hasPendingReservation = order.reservations.some(
        (reservation) =>
          (reservation.status === "PARTIAL" || reservation.status === "MISSING") &&
          reservation.missingQuantity.gt(0),
      );

      if (!hasPendingReservation) {
        continue;
      }

      await ordersRepository.transaction(async (tx) => {
        await ordersRepository.lockOrder(tx, order.id);
        const currentOrder = await ordersRepository.findByIdInTransaction(tx, order.id);

        if (!currentOrder) {
          return;
        }

        const pendingReservations = currentOrder.reservations.filter(
          (reservation) =>
            (reservation.status === "PARTIAL" || reservation.status === "MISSING") &&
            reservation.missingQuantity.gt(0),
        );

        await ordersRepository.lockIngredients(
          tx,
          pendingReservations.map((reservation) => reservation.ingredientId),
        );

        for (const reservation of pendingReservations) {
          const ingredient = await tx.ingredient.findUniqueOrThrow({
            where: { id: reservation.ingredientId },
            include: {
              inventoryBatches: true,
            },
          });
          const expiredQuantity = ingredient.inventoryBatches.reduce((total, batch) => {
            if (!batch.expiresAt || batch.currentQuantity.lte(0)) {
              return total;
            }

            return batch.expiresAt < startOfUtcDay(new Date())
              ? total.plus(batch.currentQuantity)
              : total;
          }, new Prisma.Decimal(0));
          const availableQuantity = calculateIngredientAvailability({
            physicalQuantity: ingredient.physicalQuantity,
            reservedQuantity: ingredient.reservedQuantity,
            expiredQuantity,
          });
          const quantityToReserve = Prisma.Decimal.min(
            availableQuantity,
            reservation.missingQuantity,
          );

          if (quantityToReserve.lte(0)) {
            continue;
          }

          const reservedQuantity = reservation.reservedQuantity.plus(quantityToReserve);
          const missingQuantity = positiveOrZero(
            reservation.requiredQuantity.minus(reservedQuantity),
          );

          await tx.ingredient.update({
            where: { id: ingredient.id },
            data: {
              reservedQuantity: {
                increment: quantityToReserve,
              },
            },
          });
          await tx.inventoryReservation.update({
            where: { id: reservation.id },
            data: {
              reservedQuantity,
              missingQuantity,
              status: getReservationStatus({ reservedQuantity, missingQuantity }),
            },
          });
        }

        const remainingMissingReservations = await tx.inventoryReservation.count({
          where: {
            orderId: currentOrder.id,
            status: { in: ["PARTIAL", "MISSING"] },
            missingQuantity: { gt: new Prisma.Decimal(0) },
          },
        });

        if (remainingMissingReservations === 0 && currentOrder.deliveryDateStatus === "CONDITIONED_TO_PURCHASE") {
          await ordersRepository.updateOrder(tx, currentOrder.id, {
            deliveryDateStatus: "CONFIRMED",
            confirmedDeliveryAt: currentOrder.predictedDeliveryAt ?? undefined,
          });
        }

        await ordersRepository.createStatusHistory(tx, {
          orderId: currentOrder.id,
          fromStatus: currentOrder.status,
          toStatus: currentOrder.status,
          changedById: user.id,
          reason: "Reservas reprocessadas apos alteracao de estoque ou compra.",
        });
      });

      reprocessed.push(order.id);
    }

    return {
      reprocessedOrderIds: reprocessed,
      count: reprocessed.length,
    };
  },
};
