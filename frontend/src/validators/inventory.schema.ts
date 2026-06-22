import { z } from "zod";

const unitSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  symbol: z.string(),
  dimension: z.string(),
});

const supplierSummarySchema = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
    phone: z.string().nullable(),
    email: z.string().nullable(),
  })
  .nullable();

export const supplierSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  notes: z.string().nullable(),
  status: z.string(),
  preferredIngredientsCount: z.number(),
  batchesCount: z.number(),
  shoppingItemsCount: z.number(),
});

export const inventoryItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  category: z.string().nullable(),
  status: z.string(),
  defaultUnit: unitSchema,
  preferredSupplier: supplierSummarySchema,
  physicalQuantity: z.number().nullable(),
  reservedQuantity: z.number().nullable(),
  availableQuantity: z.number(),
  minimumQuantity: z.number().nullable(),
  idealQuantity: z.number().nullable(),
  isBelowMinimum: z.boolean(),
  isBelowIdeal: z.boolean(),
});

export const inventoryAlertSchema = z.object({
  type: z.string(),
  severity: z.string(),
  ingredientId: z.string().uuid(),
  ingredientName: z.string(),
  message: z.string(),
  batchId: z.string().uuid().optional(),
  expiresAt: z.string().optional(),
});

export const inventoryBatchSchema = z.object({
  id: z.string().uuid(),
  ingredient: z
    .object({
      id: z.string().uuid(),
      name: z.string(),
      defaultUnit: unitSchema,
    })
    .optional(),
  supplier: supplierSummarySchema,
  initialQuantity: z.number().nullable(),
  currentQuantity: z.number().nullable(),
  unit: unitSchema,
  expiresAt: z.string().nullable(),
  lotNumber: z.string().nullable(),
  storageLocation: z.string().nullable(),
  status: z.string(),
});

export const inventoryMovementSchema = z.object({
  id: z.string().uuid(),
  type: z.string(),
  ingredient: z.object({
    id: z.string().uuid(),
    name: z.string(),
    defaultUnit: unitSchema,
  }),
  batch: z
    .object({
      id: z.string().uuid(),
      lotNumber: z.string().nullable(),
    })
    .nullable(),
  quantity: z.number().nullable(),
  convertedQuantity: z.number().nullable(),
  unit: unitSchema,
  previousPhysicalQuantity: z.number().nullable(),
  newPhysicalQuantity: z.number().nullable(),
  reason: z.string().nullable(),
  createdAt: z.string(),
});

const shoppingListItemSchema = z.object({
  id: z.string().uuid(),
  ingredient: z.object({
    id: z.string().uuid(),
    name: z.string(),
    defaultUnit: unitSchema,
  }),
  supplier: supplierSummarySchema,
  quantity: z.number().nullable(),
  purchasedQuantity: z.number().nullable(),
  remainingQuantity: z.number().nullable(),
  unit: unitSchema,
  status: z.string(),
  isManual: z.boolean(),
  notes: z.string().nullable(),
});

export const shoppingListSchema = z.object({
  id: z.string().uuid(),
  status: z.string(),
  plannedDate: z.string().nullable(),
  notes: z.string().nullable(),
  items: z.array(shoppingListItemSchema),
});

const shoppingTripItemSchema = z.object({
  id: z.string().uuid(),
  shoppingListItemId: z.string().uuid().nullable(),
  ingredient: z.object({
    id: z.string().uuid(),
    name: z.string(),
    defaultUnit: unitSchema,
  }),
  supplier: supplierSummarySchema,
  plannedQuantity: z.number().nullable(),
  purchasedQuantity: z.number().nullable(),
  unitPrice: z.number().nullable(),
  unit: unitSchema,
  batch: z
    .object({
      id: z.string().uuid(),
      lotNumber: z.string().nullable(),
    })
    .nullable(),
  notes: z.string().nullable(),
});

export const shoppingTripSchema = z.object({
  id: z.string().uuid(),
  status: z.string(),
  scheduledAt: z.string().nullable(),
  completedAt: z.string().nullable(),
  notes: z.string().nullable(),
  shoppingList: z
    .object({
      id: z.string().uuid(),
      status: z.string(),
    })
    .nullable(),
  items: z.array(shoppingTripItemSchema),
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

export const supplierListResponseSchema = listResponse(supplierSchema);
export const supplierResponseSchema = itemResponse(supplierSchema);
export const inventoryListResponseSchema = listResponse(inventoryItemSchema);
export const inventoryAlertListResponseSchema = listResponse(inventoryAlertSchema);
export const inventoryBatchListResponseSchema = listResponse(inventoryBatchSchema);
export const inventoryMovementListResponseSchema = listResponse(inventoryMovementSchema);
export const inventoryOperationResponseSchema = itemResponse(
  z.object({
    inventoryItem: inventoryItemSchema,
    batch: inventoryBatchSchema.optional(),
    movement: inventoryMovementSchema,
  }),
);
export const shoppingListListResponseSchema = listResponse(shoppingListSchema);
export const shoppingListResponseSchema = itemResponse(shoppingListSchema);
export const shoppingListItemResponseSchema = itemResponse(shoppingListItemSchema);
export const shoppingTripListResponseSchema = listResponse(shoppingTripSchema);
export const shoppingTripResponseSchema = itemResponse(shoppingTripSchema);

export type Supplier = z.infer<typeof supplierSchema>;
export type InventoryItem = z.infer<typeof inventoryItemSchema>;
export type InventoryAlert = z.infer<typeof inventoryAlertSchema>;
export type InventoryBatch = z.infer<typeof inventoryBatchSchema>;
export type InventoryMovement = z.infer<typeof inventoryMovementSchema>;
export type ShoppingList = z.infer<typeof shoppingListSchema>;
export type ShoppingTrip = z.infer<typeof shoppingTripSchema>;
