import { z } from "zod";

const uuidSchema = z.string().uuid();
const positiveDecimalInputSchema = z.coerce.number().finite().positive();
const nonnegativeDecimalInputSchema = z.coerce.number().finite().nonnegative();
const optionalTextSchema = z.string().trim().min(1).optional();
const dateSchema = z.string().date().optional();
const dateTimeSchema = z.string().datetime().optional();

export const inventoryIdParamSchema = z.object({
  id: uuidSchema,
});

export const inventoryListQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.string().trim().optional(),
});

export const inventoryMovementQuerySchema = z.object({
  ingredientId: uuidSchema.optional(),
  type: z.enum(["ENTRY", "ADJUSTMENT", "LOSS", "PURCHASE", "CONSUMPTION"]).optional(),
});

export const createSupplierSchema = z.object({
  name: z.string().trim().min(2).max(160),
  phone: z.string().trim().min(6).max(40).optional(),
  email: z.string().trim().email().optional().or(z.literal("").transform(() => undefined)),
  notes: optionalTextSchema,
});

export const updateSupplierSchema = createSupplierSchema.partial().extend({
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
});

export const createInventoryEntrySchema = z.object({
  ingredientId: uuidSchema,
  quantity: positiveDecimalInputSchema,
  unitCode: z.string().trim().min(1).max(20).transform((value) => value.toUpperCase()),
  supplierId: uuidSchema.optional(),
  expiresAt: dateSchema,
  lotNumber: optionalTextSchema,
  storageLocation: optionalTextSchema,
  reason: optionalTextSchema,
});

export const createInventoryAdjustmentSchema = z.object({
  ingredientId: uuidSchema,
  newPhysicalQuantity: nonnegativeDecimalInputSchema,
  unitCode: z.string().trim().min(1).max(20).transform((value) => value.toUpperCase()),
  reason: z.string().trim().min(3).max(500),
});

export const createInventoryLossSchema = z.object({
  ingredientId: uuidSchema,
  batchId: uuidSchema.optional(),
  quantity: positiveDecimalInputSchema,
  unitCode: z.string().trim().min(1).max(20).transform((value) => value.toUpperCase()),
  reason: z.string().trim().min(3).max(500),
});

export const createShoppingListSchema = z.object({
  plannedDate: dateSchema,
  notes: optionalTextSchema,
});

export const updateShoppingListSchema = z.object({
  plannedDate: dateSchema,
  notes: optionalTextSchema,
  status: z.enum(["OPEN", "PARTIALLY_PURCHASED", "PURCHASED", "CANCELLED"]).optional(),
});

export const createShoppingListItemSchema = z.object({
  ingredientId: uuidSchema,
  supplierId: uuidSchema.optional(),
  quantity: positiveDecimalInputSchema,
  unitCode: z.string().trim().min(1).max(20).transform((value) => value.toUpperCase()),
  notes: optionalTextSchema,
});

export const updateShoppingListItemSchema = z.object({
  supplierId: uuidSchema.optional(),
  quantity: positiveDecimalInputSchema.optional(),
  unitCode: z.string().trim().min(1).max(20).transform((value) => value.toUpperCase()).optional(),
  notes: optionalTextSchema,
  status: z.enum(["PENDING", "PARTIAL", "PURCHASED", "CANCELLED"]).optional(),
});

export const createShoppingTripSchema = z.object({
  shoppingListId: uuidSchema.optional(),
  scheduledAt: dateTimeSchema,
  notes: optionalTextSchema,
  items: z
    .array(
      z.object({
        shoppingListItemId: uuidSchema.optional(),
        ingredientId: uuidSchema,
        supplierId: uuidSchema.optional(),
        plannedQuantity: positiveDecimalInputSchema,
        unitCode: z.string().trim().min(1).max(20).transform((value) => value.toUpperCase()),
        notes: optionalTextSchema,
      }),
    )
    .default([]),
});

export const completeShoppingTripSchema = z.object({
  completedAt: dateTimeSchema,
  items: z.array(
    z.object({
      tripItemId: uuidSchema,
      purchasedQuantity: nonnegativeDecimalInputSchema,
      unitPrice: nonnegativeDecimalInputSchema.optional(),
      supplierId: uuidSchema.optional(),
      expiresAt: dateSchema,
      lotNumber: optionalTextSchema,
      storageLocation: optionalTextSchema,
    }),
  ),
});

export type InventoryListQuery = z.infer<typeof inventoryListQuerySchema>;
export type InventoryMovementQuery = z.infer<typeof inventoryMovementQuerySchema>;
export type CreateSupplierInput = z.infer<typeof createSupplierSchema>;
export type UpdateSupplierInput = z.infer<typeof updateSupplierSchema>;
export type CreateInventoryEntryInput = z.infer<typeof createInventoryEntrySchema>;
export type CreateInventoryAdjustmentInput = z.infer<typeof createInventoryAdjustmentSchema>;
export type CreateInventoryLossInput = z.infer<typeof createInventoryLossSchema>;
export type CreateShoppingListInput = z.infer<typeof createShoppingListSchema>;
export type UpdateShoppingListInput = z.infer<typeof updateShoppingListSchema>;
export type CreateShoppingListItemInput = z.infer<typeof createShoppingListItemSchema>;
export type UpdateShoppingListItemInput = z.infer<typeof updateShoppingListItemSchema>;
export type CreateShoppingTripInput = z.infer<typeof createShoppingTripSchema>;
export type CompleteShoppingTripInput = z.infer<typeof completeShoppingTripSchema>;
