import { Router } from "express";

import { authRoutes } from "./auth.routes";
import { customersRoutes } from "./customers.routes";
import { healthRoutes } from "./health.routes";
import { ingredientsRoutes } from "./ingredients.routes";
import { inventoryRoutes } from "./inventory.routes";
import { ordersRoutes } from "./orders.routes";
import { productsRoutes } from "./products.routes";
import { recipesRoutes } from "./recipes.routes";
import { shoppingRoutes } from "./shopping.routes";
import { suppliersRoutes } from "./suppliers.routes";
import { unitsRoutes } from "./units.routes";

export const apiRoutes = Router();

apiRoutes.use(healthRoutes);
apiRoutes.use(authRoutes);
apiRoutes.use(customersRoutes);
apiRoutes.use(unitsRoutes);
apiRoutes.use(ingredientsRoutes);
apiRoutes.use(productsRoutes);
apiRoutes.use(recipesRoutes);
apiRoutes.use(suppliersRoutes);
apiRoutes.use(inventoryRoutes);
apiRoutes.use(shoppingRoutes);
apiRoutes.use(ordersRoutes);
