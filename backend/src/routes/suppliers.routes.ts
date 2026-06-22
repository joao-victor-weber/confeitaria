import { Router } from "express";

import {
  createSupplier,
  deactivateSupplier,
  getSupplier,
  listSuppliers,
  updateSupplier,
} from "../controllers/suppliers.controller";
import { authenticate, authorizePermissions } from "../middlewares/auth.middleware";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middlewares/validate-request.middleware";
import {
  createSupplierSchema,
  inventoryIdParamSchema,
  inventoryListQuerySchema,
  updateSupplierSchema,
} from "../validators/inventory.validators";

export const suppliersRoutes = Router();

suppliersRoutes.use(authenticate);

suppliersRoutes.get(
  "/suppliers",
  authorizePermissions(["suppliers:read"]),
  validateQuery(inventoryListQuerySchema),
  listSuppliers,
);
suppliersRoutes.post(
  "/suppliers",
  authorizePermissions(["suppliers:manage"]),
  validateBody(createSupplierSchema),
  createSupplier,
);
suppliersRoutes.get(
  "/suppliers/:id",
  authorizePermissions(["suppliers:read"]),
  validateParams(inventoryIdParamSchema),
  getSupplier,
);
suppliersRoutes.patch(
  "/suppliers/:id",
  authorizePermissions(["suppliers:manage"]),
  validateParams(inventoryIdParamSchema),
  validateBody(updateSupplierSchema),
  updateSupplier,
);
suppliersRoutes.patch(
  "/suppliers/:id/deactivate",
  authorizePermissions(["suppliers:manage"]),
  validateParams(inventoryIdParamSchema),
  deactivateSupplier,
);
