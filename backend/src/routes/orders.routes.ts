import { Router } from "express";

import {
  calculateOrderDeliveryDate,
  cancelOrder,
  changeOrderStatus,
  confirmOrder,
  createOrder,
  getOrder,
  listAvailableDates,
  listOrderReservations,
  listOrders,
  listProductionSchedule,
  recalculateOrderReservations,
  releaseOrderReservations,
  reprocessPendingOrders,
  simulateOrderAvailability,
  updateOrder,
} from "../controllers/orders.controller";
import { authenticate, authorizePermissions } from "../middlewares/auth.middleware";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middlewares/validate-request.middleware";
import {
  availableDatesQuerySchema,
  cancelOrderSchema,
  changeOrderStatusSchema,
  confirmOrderSchema,
  createOrderSchema,
  orderIdParamSchema,
  ordersListQuerySchema,
  simulateOrderSchema,
  updateOrderSchema,
} from "../validators/orders.validators";

export const ordersRoutes = Router();

ordersRoutes.use(authenticate);

ordersRoutes.post(
  "/orders/availability",
  authorizePermissions(["orders:manage"]),
  validateBody(simulateOrderSchema),
  simulateOrderAvailability,
);
ordersRoutes.post(
  "/orders/delivery-date/calculate",
  authorizePermissions(["orders:manage"]),
  validateBody(simulateOrderSchema),
  calculateOrderDeliveryDate,
);
ordersRoutes.get(
  "/orders/available-dates",
  authorizePermissions(["orders:read"]),
  validateQuery(availableDatesQuerySchema),
  listAvailableDates,
);
ordersRoutes.get(
  "/production-schedule",
  authorizePermissions(["schedule:read"]),
  listProductionSchedule,
);
ordersRoutes.post(
  "/orders/reprocess-pending",
  authorizePermissions(["orders:confirm"]),
  reprocessPendingOrders,
);
ordersRoutes.get(
  "/orders",
  authorizePermissions(["orders:read"]),
  validateQuery(ordersListQuerySchema),
  listOrders,
);
ordersRoutes.post(
  "/orders",
  authorizePermissions(["orders:manage"]),
  validateBody(createOrderSchema),
  createOrder,
);
ordersRoutes.get(
  "/orders/:id",
  authorizePermissions(["orders:read"]),
  validateParams(orderIdParamSchema),
  getOrder,
);
ordersRoutes.patch(
  "/orders/:id",
  authorizePermissions(["orders:manage"]),
  validateParams(orderIdParamSchema),
  validateBody(updateOrderSchema),
  updateOrder,
);
ordersRoutes.post(
  "/orders/:id/confirm",
  authorizePermissions(["orders:confirm"]),
  validateParams(orderIdParamSchema),
  validateBody(confirmOrderSchema),
  confirmOrder,
);
ordersRoutes.post(
  "/orders/:id/cancel",
  authorizePermissions(["orders:manage"]),
  validateParams(orderIdParamSchema),
  validateBody(cancelOrderSchema),
  cancelOrder,
);
ordersRoutes.post(
  "/orders/:id/status",
  authorizePermissions(["orders:production:manage"]),
  validateParams(orderIdParamSchema),
  validateBody(changeOrderStatusSchema),
  changeOrderStatus,
);
ordersRoutes.get(
  "/orders/:id/reservations",
  authorizePermissions(["orders:read"]),
  validateParams(orderIdParamSchema),
  listOrderReservations,
);
ordersRoutes.post(
  "/orders/:id/reservations",
  authorizePermissions(["orders:confirm"]),
  validateParams(orderIdParamSchema),
  recalculateOrderReservations,
);
ordersRoutes.delete(
  "/orders/:id/reservations",
  authorizePermissions(["orders:confirm"]),
  validateParams(orderIdParamSchema),
  validateBody(cancelOrderSchema),
  releaseOrderReservations,
);
