import { z } from "zod";

const uuidSchema = z.string().uuid();
const positiveDecimalInputSchema = z.coerce.number().finite().positive();
const nonnegativeDecimalInputSchema = z.coerce.number().finite().nonnegative();
const optionalTextSchema = z.string().trim().min(1).optional();
const dateTimeSchema = z.string().datetime().optional();

export const orderIdParamSchema = z.object({
  id: uuidSchema,
});

export const ordersListQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z
    .enum([
      "QUOTE",
      "AWAITING_CONFIRMATION",
      "CONFIRMED",
      "AWAITING_PRODUCTION",
      "IN_PRODUCTION",
      "READY",
      "OUT_FOR_DELIVERY",
      "DELIVERED",
      "CANCELLED",
    ])
    .optional(),
});

export const availableDatesQuerySchema = z.object({
  from: z.string().date().optional(),
  days: z.coerce.number().int().min(1).max(60).default(14),
});

export const orderItemInputSchema = z.object({
  productId: uuidSchema,
  quantity: positiveDecimalInputSchema,
  unitPrice: nonnegativeDecimalInputSchema.optional(),
  customDescription: optionalTextSchema,
});

export const simulateOrderSchema = z.object({
  customerId: uuidSchema.optional(),
  requestedDeliveryAt: dateTimeSchema,
  notes: optionalTextSchema,
  items: z.array(orderItemInputSchema).min(1),
});

export const createOrderSchema = simulateOrderSchema.extend({
  paymentStatus: z.enum(["NOT_PAID", "PARTIAL", "PAID"]).default("NOT_PAID"),
});

export const updateOrderSchema = z.object({
  customerId: uuidSchema.optional(),
  requestedDeliveryAt: dateTimeSchema,
  notes: optionalTextSchema,
  paymentStatus: z.enum(["NOT_PAID", "PARTIAL", "PAID"]).optional(),
  items: z.array(orderItemInputSchema).min(1).optional(),
});

export const confirmOrderSchema = z.object({
  requestedDeliveryAt: dateTimeSchema,
});

export const cancelOrderSchema = z.object({
  reason: z.string().trim().min(3).max(500),
});

export const changeOrderStatusSchema = z.object({
  status: z.enum([
    "AWAITING_PRODUCTION",
    "IN_PRODUCTION",
    "READY",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
  ]),
  reason: optionalTextSchema,
});

export type OrdersListQuery = z.infer<typeof ordersListQuerySchema>;
export type AvailableDatesQuery = z.infer<typeof availableDatesQuerySchema>;
export type OrderItemInput = z.infer<typeof orderItemInputSchema>;
export type SimulateOrderInput = z.infer<typeof simulateOrderSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderInput = z.infer<typeof updateOrderSchema>;
export type ConfirmOrderInput = z.infer<typeof confirmOrderSchema>;
export type CancelOrderInput = z.infer<typeof cancelOrderSchema>;
export type ChangeOrderStatusInput = z.infer<typeof changeOrderStatusSchema>;
