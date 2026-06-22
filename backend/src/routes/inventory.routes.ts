import { Router } from "express";

import {
  createInventoryAdjustment,
  createInventoryEntry,
  createInventoryLoss,
  listInventory,
  listInventoryAlerts,
  listInventoryBatches,
  listInventoryMovements,
} from "../controllers/inventory.controller";
import { authenticate, authorizePermissions } from "../middlewares/auth.middleware";
import {
  validateBody,
  validateQuery,
} from "../middlewares/validate-request.middleware";
import {
  createInventoryAdjustmentSchema,
  createInventoryEntrySchema,
  createInventoryLossSchema,
  inventoryListQuerySchema,
  inventoryMovementQuerySchema,
} from "../validators/inventory.validators";

export const inventoryRoutes = Router();

inventoryRoutes.use(authenticate);

inventoryRoutes.get(
  "/inventory",
  authorizePermissions(["inventory:read"]),
  validateQuery(inventoryListQuerySchema),
  listInventory,
);
inventoryRoutes.get(
  "/inventory/alerts",
  authorizePermissions(["inventory:read"]),
  listInventoryAlerts,
);
inventoryRoutes.get(
  "/inventory/batches",
  authorizePermissions(["inventory:read"]),
  validateQuery(inventoryListQuerySchema),
  listInventoryBatches,
);
inventoryRoutes.get(
  "/inventory/movements",
  authorizePermissions(["inventory:read"]),
  validateQuery(inventoryMovementQuerySchema),
  listInventoryMovements,
);
inventoryRoutes.post(
  "/inventory/entries",
  authorizePermissions(["inventory:manage"]),
  validateBody(createInventoryEntrySchema),
  createInventoryEntry,
);
inventoryRoutes.post(
  "/inventory/adjustments",
  authorizePermissions(["inventory:manage"]),
  validateBody(createInventoryAdjustmentSchema),
  createInventoryAdjustment,
);
inventoryRoutes.post(
  "/inventory/losses",
  authorizePermissions(["inventory:consume"]),
  validateBody(createInventoryLossSchema),
  createInventoryLoss,
);
