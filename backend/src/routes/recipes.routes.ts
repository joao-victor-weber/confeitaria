import { Router } from "express";

import {
  createRecipe,
  createRecipeVersion,
  deactivateRecipe,
  getRecipe,
  listRecipeVersions,
  listRecipes,
  updateRecipe,
} from "../controllers/recipes.controller";
import { authenticate, authorizePermissions } from "../middlewares/auth.middleware";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middlewares/validate-request.middleware";
import {
  createRecipeSchema,
  createRecipeVersionSchema,
  idParamSchema,
  listQuerySchema,
  updateRecipeSchema,
} from "../validators/catalog.validators";

export const recipesRoutes = Router();

recipesRoutes.use(authenticate);

recipesRoutes.get(
  "/recipes",
  authorizePermissions(["recipes:read"]),
  validateQuery(listQuerySchema),
  listRecipes,
);
recipesRoutes.post(
  "/recipes",
  authorizePermissions(["recipes:manage"]),
  validateBody(createRecipeSchema),
  createRecipe,
);
recipesRoutes.get(
  "/recipes/:id",
  authorizePermissions(["recipes:read"]),
  validateParams(idParamSchema),
  getRecipe,
);
recipesRoutes.patch(
  "/recipes/:id",
  authorizePermissions(["recipes:manage"]),
  validateParams(idParamSchema),
  validateBody(updateRecipeSchema),
  updateRecipe,
);
recipesRoutes.patch(
  "/recipes/:id/deactivate",
  authorizePermissions(["recipes:manage"]),
  validateParams(idParamSchema),
  deactivateRecipe,
);
recipesRoutes.get(
  "/recipes/:id/versions",
  authorizePermissions(["recipes:read"]),
  validateParams(idParamSchema),
  listRecipeVersions,
);
recipesRoutes.post(
  "/recipes/:id/versions",
  authorizePermissions(["recipes:manage"]),
  validateParams(idParamSchema),
  validateBody(createRecipeVersionSchema),
  createRecipeVersion,
);
