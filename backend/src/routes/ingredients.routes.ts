import { Router } from "express";

import {
  createIngredient,
  createIngredientConversion,
  deactivateIngredient,
  getIngredient,
  listIngredients,
  updateIngredient,
} from "../controllers/ingredients.controller";
import { authenticate, authorizePermissions } from "../middlewares/auth.middleware";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middlewares/validate-request.middleware";
import {
  createIngredientSchema,
  createIngredientUnitConversionSchema,
  idParamSchema,
  listQuerySchema,
  updateIngredientSchema,
} from "../validators/catalog.validators";

export const ingredientsRoutes = Router();

ingredientsRoutes.use(authenticate);

ingredientsRoutes.get(
  "/ingredients",
  authorizePermissions(["ingredients:read"]),
  validateQuery(listQuerySchema),
  listIngredients,
);
ingredientsRoutes.post(
  "/ingredients",
  authorizePermissions(["ingredients:manage"]),
  validateBody(createIngredientSchema),
  createIngredient,
);
ingredientsRoutes.get(
  "/ingredients/:id",
  authorizePermissions(["ingredients:read"]),
  validateParams(idParamSchema),
  getIngredient,
);
ingredientsRoutes.patch(
  "/ingredients/:id",
  authorizePermissions(["ingredients:manage"]),
  validateParams(idParamSchema),
  validateBody(updateIngredientSchema),
  updateIngredient,
);
ingredientsRoutes.patch(
  "/ingredients/:id/deactivate",
  authorizePermissions(["ingredients:manage"]),
  validateParams(idParamSchema),
  deactivateIngredient,
);
ingredientsRoutes.post(
  "/ingredients/:id/unit-conversions",
  authorizePermissions(["ingredients:manage", "units:manage"]),
  validateParams(idParamSchema),
  validateBody(createIngredientUnitConversionSchema),
  createIngredientConversion,
);
