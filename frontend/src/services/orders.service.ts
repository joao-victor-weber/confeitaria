import { api } from "./api";
import {
  orderListResponseSchema,
  orderResponseSchema,
  orderSimulationResponseSchema,
  reprocessResponseSchema,
  type Order,
  type OrderSimulation,
} from "../validators/orders.schema";

type OrderItemInput = {
  productId: string;
  quantity: number;
  unitPrice?: number;
  customDescription?: string;
};

export async function simulateOrder(input: {
  requestedDeliveryAt?: string;
  items: OrderItemInput[];
}): Promise<OrderSimulation> {
  const response = await api.post<unknown>("/orders/availability", input);
  return orderSimulationResponseSchema.parse(response.data).data;
}

export async function listOrders(): Promise<Order[]> {
  const response = await api.get<unknown>("/orders");
  return orderListResponseSchema.parse(response.data).data;
}

export async function createOrder(input: {
  requestedDeliveryAt?: string;
  items: OrderItemInput[];
  notes?: string;
}): Promise<Order> {
  const response = await api.post<unknown>("/orders", input);
  return orderResponseSchema.parse(response.data).data;
}

export async function confirmOrder(orderId: string): Promise<Order> {
  const response = await api.post<unknown>(`/orders/${orderId}/confirm`, {});
  return orderResponseSchema.parse(response.data).data;
}

export async function cancelOrder(input: { orderId: string; reason: string }): Promise<Order> {
  const response = await api.post<unknown>(`/orders/${input.orderId}/cancel`, {
    reason: input.reason,
  });
  return orderResponseSchema.parse(response.data).data;
}

export async function changeOrderStatus(input: {
  orderId: string;
  status: "AWAITING_PRODUCTION" | "IN_PRODUCTION" | "READY";
  reason?: string;
}): Promise<Order> {
  const response = await api.post<unknown>(`/orders/${input.orderId}/status`, {
    status: input.status,
    reason: input.reason,
  });
  return orderResponseSchema.parse(response.data).data;
}

export async function reprocessPendingOrders(): Promise<number> {
  const response = await api.post<unknown>("/orders/reprocess-pending", {});
  return reprocessResponseSchema.parse(response.data).data.count;
}
