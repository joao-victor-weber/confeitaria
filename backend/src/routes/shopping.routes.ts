import { Router } from "express";

import {
  completeShoppingTrip,
  createShoppingList,
  createShoppingListItem,
  createShoppingTrip,
  listShoppingLists,
  listShoppingTrips,
  updateShoppingList,
  updateShoppingListItem,
} from "../controllers/shopping.controller";
import { authenticate, authorizePermissions } from "../middlewares/auth.middleware";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middlewares/validate-request.middleware";
import {
  completeShoppingTripSchema,
  createShoppingListItemSchema,
  createShoppingListSchema,
  createShoppingTripSchema,
  inventoryIdParamSchema,
  inventoryListQuerySchema,
  updateShoppingListItemSchema,
  updateShoppingListSchema,
} from "../validators/inventory.validators";

export const shoppingRoutes = Router();

shoppingRoutes.use(authenticate);

shoppingRoutes.get(
  "/shopping-lists",
  authorizePermissions(["shopping:read"]),
  validateQuery(inventoryListQuerySchema),
  listShoppingLists,
);
shoppingRoutes.post(
  "/shopping-lists",
  authorizePermissions(["shopping:manage"]),
  validateBody(createShoppingListSchema),
  createShoppingList,
);
shoppingRoutes.patch(
  "/shopping-lists/:id",
  authorizePermissions(["shopping:manage"]),
  validateParams(inventoryIdParamSchema),
  validateBody(updateShoppingListSchema),
  updateShoppingList,
);
shoppingRoutes.post(
  "/shopping-lists/:id/items",
  authorizePermissions(["shopping:manage"]),
  validateParams(inventoryIdParamSchema),
  validateBody(createShoppingListItemSchema),
  createShoppingListItem,
);
shoppingRoutes.patch(
  "/shopping-list-items/:id",
  authorizePermissions(["shopping:manage"]),
  validateParams(inventoryIdParamSchema),
  validateBody(updateShoppingListItemSchema),
  updateShoppingListItem,
);
shoppingRoutes.get(
  "/shopping-trips",
  authorizePermissions(["shopping:read"]),
  validateQuery(inventoryListQuerySchema),
  listShoppingTrips,
);
shoppingRoutes.post(
  "/shopping-trips",
  authorizePermissions(["shopping:manage"]),
  validateBody(createShoppingTripSchema),
  createShoppingTrip,
);
shoppingRoutes.post(
  "/shopping-trips/:id/complete",
  authorizePermissions(["shopping:manage"]),
  validateParams(inventoryIdParamSchema),
  validateBody(completeShoppingTripSchema),
  completeShoppingTrip,
);
