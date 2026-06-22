import { Router } from "express";

import { convertUnit, createUnit, listUnits } from "../controllers/units.controller";
import { authenticate, authorizePermissions } from "../middlewares/auth.middleware";
import { validateBody } from "../middlewares/validate-request.middleware";
import { convertUnitSchema, createUnitSchema } from "../validators/catalog.validators";

export const unitsRoutes = Router();

unitsRoutes.use(authenticate);

unitsRoutes.get("/units", authorizePermissions(["units:read"]), listUnits);
unitsRoutes.post(
  "/units",
  authorizePermissions(["units:manage"]),
  validateBody(createUnitSchema),
  createUnit,
);
unitsRoutes.post(
  "/units/convert",
  authorizePermissions(["units:read"]),
  validateBody(convertUnitSchema),
  convertUnit,
);
