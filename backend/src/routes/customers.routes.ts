import { Router } from "express";

import {
  createCustomer,
  deactivateCustomer,
  getCustomer,
  listCustomers,
  updateCustomer,
} from "../controllers/customers.controller";
import { authenticate, authorizePermissions } from "../middlewares/auth.middleware";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middlewares/validate-request.middleware";
import {
  createCustomerSchema,
  idParamSchema,
  listQuerySchema,
  updateCustomerSchema,
} from "../validators/catalog.validators";

export const customersRoutes = Router();

customersRoutes.use(authenticate);

customersRoutes.get(
  "/customers",
  authorizePermissions(["customers:read"]),
  validateQuery(listQuerySchema),
  listCustomers,
);
customersRoutes.post(
  "/customers",
  authorizePermissions(["customers:manage"]),
  validateBody(createCustomerSchema),
  createCustomer,
);
customersRoutes.get(
  "/customers/:id",
  authorizePermissions(["customers:read"]),
  validateParams(idParamSchema),
  getCustomer,
);
customersRoutes.patch(
  "/customers/:id",
  authorizePermissions(["customers:manage"]),
  validateParams(idParamSchema),
  validateBody(updateCustomerSchema),
  updateCustomer,
);
customersRoutes.patch(
  "/customers/:id/deactivate",
  authorizePermissions(["customers:manage"]),
  validateParams(idParamSchema),
  deactivateCustomer,
);
