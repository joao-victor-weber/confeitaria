import { Router } from "express";

import {
  createProduct,
  deactivateProduct,
  getProduct,
  listProducts,
  updateProduct,
} from "../controllers/products.controller";
import { authenticate, authorizePermissions } from "../middlewares/auth.middleware";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middlewares/validate-request.middleware";
import {
  createProductSchema,
  idParamSchema,
  listQuerySchema,
  updateProductSchema,
} from "../validators/catalog.validators";

export const productsRoutes = Router();

productsRoutes.use(authenticate);

productsRoutes.get(
  "/products",
  authorizePermissions(["products:read"]),
  validateQuery(listQuerySchema),
  listProducts,
);
productsRoutes.post(
  "/products",
  authorizePermissions(["products:manage"]),
  validateBody(createProductSchema),
  createProduct,
);
productsRoutes.get(
  "/products/:id",
  authorizePermissions(["products:read"]),
  validateParams(idParamSchema),
  getProduct,
);
productsRoutes.patch(
  "/products/:id",
  authorizePermissions(["products:manage"]),
  validateParams(idParamSchema),
  validateBody(updateProductSchema),
  updateProduct,
);
productsRoutes.patch(
  "/products/:id/deactivate",
  authorizePermissions(["products:manage"]),
  validateParams(idParamSchema),
  deactivateProduct,
);
