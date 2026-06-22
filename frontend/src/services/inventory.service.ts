import { api } from "./api";
import {
  inventoryAlertListResponseSchema,
  inventoryBatchListResponseSchema,
  inventoryListResponseSchema,
  inventoryMovementListResponseSchema,
  inventoryOperationResponseSchema,
  shoppingListItemResponseSchema,
  shoppingListListResponseSchema,
  shoppingListResponseSchema,
  shoppingTripListResponseSchema,
  shoppingTripResponseSchema,
  supplierListResponseSchema,
  supplierResponseSchema,
  type InventoryAlert,
  type InventoryBatch,
  type InventoryItem,
  type InventoryMovement,
  type ShoppingList,
  type ShoppingTrip,
  type Supplier,
} from "../validators/inventory.schema";

export async function listSuppliers(): Promise<Supplier[]> {
  const response = await api.get<unknown>("/suppliers");
  return supplierListResponseSchema.parse(response.data).data;
}

export async function createSupplier(input: {
  name: string;
  phone?: string;
  email?: string;
  notes?: string;
}): Promise<Supplier> {
  const response = await api.post<unknown>("/suppliers", input);
  return supplierResponseSchema.parse(response.data).data;
}

export async function listInventory(): Promise<InventoryItem[]> {
  const response = await api.get<unknown>("/inventory");
  return inventoryListResponseSchema.parse(response.data).data;
}

export async function listInventoryAlerts(): Promise<InventoryAlert[]> {
  const response = await api.get<unknown>("/inventory/alerts");
  return inventoryAlertListResponseSchema.parse(response.data).data;
}

export async function listInventoryBatches(): Promise<InventoryBatch[]> {
  const response = await api.get<unknown>("/inventory/batches");
  return inventoryBatchListResponseSchema.parse(response.data).data;
}

export async function listInventoryMovements(): Promise<InventoryMovement[]> {
  const response = await api.get<unknown>("/inventory/movements");
  return inventoryMovementListResponseSchema.parse(response.data).data;
}

export async function createInventoryEntry(input: {
  ingredientId: string;
  quantity: number;
  unitCode: string;
  supplierId?: string;
  expiresAt?: string;
  lotNumber?: string;
  storageLocation?: string;
  reason?: string;
}): Promise<InventoryItem> {
  const response = await api.post<unknown>("/inventory/entries", input);
  return inventoryOperationResponseSchema.parse(response.data).data.inventoryItem;
}

export async function createInventoryAdjustment(input: {
  ingredientId: string;
  newPhysicalQuantity: number;
  unitCode: string;
  reason: string;
}): Promise<InventoryItem> {
  const response = await api.post<unknown>("/inventory/adjustments", input);
  return inventoryOperationResponseSchema.parse(response.data).data.inventoryItem;
}

export async function createInventoryLoss(input: {
  ingredientId: string;
  batchId?: string;
  quantity: number;
  unitCode: string;
  reason: string;
}): Promise<InventoryItem> {
  const response = await api.post<unknown>("/inventory/losses", input);
  return inventoryOperationResponseSchema.parse(response.data).data.inventoryItem;
}

export async function listShoppingLists(): Promise<ShoppingList[]> {
  const response = await api.get<unknown>("/shopping-lists");
  return shoppingListListResponseSchema.parse(response.data).data;
}

export async function createShoppingList(input: {
  plannedDate?: string;
  notes?: string;
}): Promise<ShoppingList> {
  const response = await api.post<unknown>("/shopping-lists", input);
  return shoppingListResponseSchema.parse(response.data).data;
}

export async function createShoppingListItem(input: {
  shoppingListId: string;
  ingredientId: string;
  supplierId?: string;
  quantity: number;
  unitCode: string;
  notes?: string;
}): Promise<void> {
  const response = await api.post<unknown>(`/shopping-lists/${input.shoppingListId}/items`, {
    ingredientId: input.ingredientId,
    supplierId: input.supplierId,
    quantity: input.quantity,
    unitCode: input.unitCode,
    notes: input.notes,
  });
  shoppingListItemResponseSchema.parse(response.data);
}

export async function listShoppingTrips(): Promise<ShoppingTrip[]> {
  const response = await api.get<unknown>("/shopping-trips");
  return shoppingTripListResponseSchema.parse(response.data).data;
}

export async function createShoppingTrip(input: {
  shoppingListId?: string;
  scheduledAt?: string;
  notes?: string;
}): Promise<ShoppingTrip> {
  const response = await api.post<unknown>("/shopping-trips", input);
  return shoppingTripResponseSchema.parse(response.data).data;
}

export async function completeShoppingTrip(input: {
  shoppingTripId: string;
  completedAt?: string;
  items: Array<{
    tripItemId: string;
    purchasedQuantity: number;
    unitPrice?: number;
    supplierId?: string;
    expiresAt?: string;
    lotNumber?: string;
    storageLocation?: string;
  }>;
}): Promise<ShoppingTrip> {
  const response = await api.post<unknown>(`/shopping-trips/${input.shoppingTripId}/complete`, {
    completedAt: input.completedAt,
    items: input.items,
  });
  return shoppingTripResponseSchema.parse(response.data).data;
}
