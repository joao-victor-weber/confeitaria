import { z } from "zod";

const unitSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  symbol: z.string(),
  dimension: z.string(),
});

const reservationSchema = z.object({
  id: z.string().uuid(),
  ingredientId: z.string().uuid(),
  ingredientName: z.string(),
  requiredQuantity: z.number(),
  reservedQuantity: z.number(),
  missingQuantity: z.number(),
  unit: unitSchema,
  status: z.string(),
});

const productionScheduleSchema = z.object({
  id: z.string().uuid(),
  scheduledDate: z.string(),
  startAt: z.string().nullable(),
  endAt: z.string().nullable(),
  reservedMinutes: z.number(),
  status: z.string(),
});

export const orderSchema = z.object({
  id: z.string().uuid(),
  number: z.number(),
  status: z.string(),
  paymentStatus: z.string(),
  requestedDeliveryAt: z.string().nullable(),
  minimumDeliveryAt: z.string().nullable(),
  predictedDeliveryAt: z.string().nullable(),
  confirmedDeliveryAt: z.string().nullable(),
  deliveryDateStatus: z.string(),
  totalAmount: z.number(),
  productionMinutes: z.number(),
  notes: z.string().nullable(),
  customer: z
    .object({
      id: z.string().uuid(),
      name: z.string(),
      phone: z.string(),
      email: z.string().nullable(),
    })
    .nullable(),
  items: z.array(
    z.object({
      id: z.string().uuid(),
      productId: z.string().uuid().nullable(),
      productName: z.string(),
      recipeVersionId: z.string().uuid().nullable(),
      quantity: z.number(),
      unitPrice: z.number(),
      totalPrice: z.number(),
      customDescription: z.string().nullable(),
    }),
  ),
  reservations: z.array(reservationSchema),
  productionSchedules: z.array(productionScheduleSchema),
});

export const orderSimulationSchema = z.object({
  totalAmount: z.number(),
  productionMinutes: z.number(),
  ingredients: z.array(
    z.object({
      ingredientId: z.string().uuid(),
      ingredientName: z.string(),
      unit: unitSchema,
      requiredQuantity: z.number(),
      physicalQuantity: z.number(),
      reservedQuantity: z.number(),
      expiredQuantity: z.number(),
      availableQuantity: z.number(),
      reservedNowQuantity: z.number(),
      missingQuantity: z.number(),
    }),
  ),
  delivery: z.object({
    status: z.string(),
    minimumDeliveryAt: z.string().nullable(),
    predictedDeliveryAt: z.string().nullable(),
    nextShoppingTripAt: z.string().nullable(),
    reasons: z.array(z.string()),
    productionPlan: z.array(
      z.object({
        scheduledDate: z.string(),
        startAt: z.string(),
        endAt: z.string(),
        reservedMinutes: z.number(),
      }),
    ),
  }),
});

const listResponse = <TItem extends z.ZodTypeAny>(itemSchema: TItem) =>
  z.object({
    data: z.array(itemSchema),
    message: z.string(),
  });

const itemResponse = <TItem extends z.ZodTypeAny>(itemSchema: TItem) =>
  z.object({
    data: itemSchema,
    message: z.string(),
  });

export const orderListResponseSchema = listResponse(orderSchema);
export const orderResponseSchema = itemResponse(orderSchema);
export const orderSimulationResponseSchema = itemResponse(orderSimulationSchema);
export const reservationsResponseSchema = listResponse(reservationSchema);
export const reprocessResponseSchema = z.object({
  data: z.object({
    reprocessedOrderIds: z.array(z.string().uuid()),
    count: z.number(),
  }),
  message: z.string(),
});

export type Order = z.infer<typeof orderSchema>;
export type OrderSimulation = z.infer<typeof orderSimulationSchema>;
