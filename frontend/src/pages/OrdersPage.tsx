import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { AppShell } from "../components/AppShell";
import { listProducts } from "../services/catalog.service";
import {
  cancelOrder,
  changeOrderStatus,
  confirmOrder,
  createOrder,
  listOrders,
  reprocessPendingOrders,
  simulateOrder,
} from "../services/orders.service";
import type { OrderSimulation } from "../validators/orders.schema";

function toDateTimeLocal(value: Date): string {
  const offset = value.getTimezoneOffset();
  const localDate = new Date(value.getTime() - offset * 60_000);
  return localDate.toISOString().slice(0, 16);
}

function formatDateTime(value: string | null): string {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

export function OrdersPage(): JSX.Element {
  const queryClient = useQueryClient();
  const productsQuery = useQuery({ queryKey: ["products"], queryFn: listProducts });
  const ordersQuery = useQuery({ queryKey: ["orders"], queryFn: listOrders });
  const defaultDeliveryDate = useMemo(() => {
    const date = new Date();
    date.setDate(date.getDate() + 7);
    date.setHours(12, 0, 0, 0);
    return toDateTimeLocal(date);
  }, []);
  const [form, setForm] = useState({
    productId: "",
    quantity: "1",
    requestedDeliveryAt: defaultDeliveryDate,
    notes: "",
  });
  const [simulation, setSimulation] = useState<OrderSimulation | null>(null);

  const orderPayload = () => ({
    requestedDeliveryAt: form.requestedDeliveryAt
      ? new Date(form.requestedDeliveryAt).toISOString()
      : undefined,
    notes: form.notes || undefined,
    items: [
      {
        productId: form.productId,
        quantity: Number(form.quantity),
      },
    ],
  });

  const invalidateOrders = (): void => {
    void queryClient.invalidateQueries({ queryKey: ["orders"] });
    void queryClient.invalidateQueries({ queryKey: ["inventory"] });
    void queryClient.invalidateQueries({ queryKey: ["shopping-lists"] });
  };

  const simulateMutation = useMutation({
    mutationFn: simulateOrder,
    onSuccess(data) {
      setSimulation(data);
    },
  });

  const createMutation = useMutation({
    mutationFn: createOrder,
    onSuccess() {
      setSimulation(null);
      invalidateOrders();
    },
  });

  const confirmMutation = useMutation({
    mutationFn: confirmOrder,
    onSuccess() {
      invalidateOrders();
    },
  });

  const cancelMutation = useMutation({
    mutationFn: cancelOrder,
    onSuccess() {
      invalidateOrders();
    },
  });

  const statusMutation = useMutation({
    mutationFn: changeOrderStatus,
    onSuccess() {
      invalidateOrders();
    },
  });

  const reprocessMutation = useMutation({
    mutationFn: reprocessPendingOrders,
    onSuccess() {
      invalidateOrders();
    },
  });

  return (
    <AppShell>
      <section className="grid gap-6 xl:grid-cols-[380px_1fr]">
        <form
          className="rounded-lg border border-[#E9D4DE] bg-white p-5"
          onSubmit={(event) => {
            event.preventDefault();
            createMutation.mutate(orderPayload());
          }}
        >
          <h1 className="text-xl font-semibold">Pedidos</h1>
          <label className="mt-4 block text-sm font-medium text-confectionery-muted">
            Produto
            <select
              className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
              value={form.productId}
              onChange={(event) => setForm({ ...form, productId: event.target.value })}
              required
            >
              <option value="">Selecione</option>
              {(productsQuery.data ?? []).map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
          </label>
          <label className="mt-3 block text-sm font-medium text-confectionery-muted">
            Quantidade
            <input
              className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
              min="1"
              step="0.001"
              type="number"
              value={form.quantity}
              onChange={(event) => setForm({ ...form, quantity: event.target.value })}
            />
          </label>
          <label className="mt-3 block text-sm font-medium text-confectionery-muted">
            Entrega solicitada
            <input
              className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
              type="datetime-local"
              value={form.requestedDeliveryAt}
              onChange={(event) =>
                setForm({ ...form, requestedDeliveryAt: event.target.value })
              }
            />
          </label>
          <textarea
            className="mt-3 min-h-24 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
            placeholder="Observacoes"
            value={form.notes}
            onChange={(event) => setForm({ ...form, notes: event.target.value })}
          />
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              className="rounded-md border px-4 py-2 text-sm font-semibold"
              type="button"
              onClick={() => simulateMutation.mutate(orderPayload())}
            >
              Simular
            </button>
            <button
              className="rounded-md bg-confectionery-pink px-4 py-2 text-sm font-semibold text-white"
              type="submit"
            >
              Criar pedido
            </button>
          </div>

          {simulation ? (
            <div className="mt-5 rounded-md border border-[#F0E1E8] p-3">
              <p className="text-sm font-semibold">Simulacao</p>
              <p className="text-sm text-confectionery-muted">
                {simulation.delivery.status} - entrega prevista{" "}
                {formatDateTime(simulation.delivery.predictedDeliveryAt)}
              </p>
              <div className="mt-3 space-y-2">
                {simulation.ingredients.map((ingredient) => (
                  <p className="text-sm" key={ingredient.ingredientId}>
                    {ingredient.ingredientName}: precisa {ingredient.requiredQuantity}{" "}
                    {ingredient.unit.symbol}, falta {ingredient.missingQuantity}
                  </p>
                ))}
              </div>
            </div>
          ) : null}
        </form>

        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              className="rounded-md border px-4 py-2 text-sm font-semibold"
              type="button"
              onClick={() => reprocessMutation.mutate()}
            >
              Reprocessar pendencias
            </button>
          </div>

          <div className="rounded-lg border border-[#E9D4DE] bg-white p-5">
            <h2 className="text-lg font-semibold">Lista</h2>
            <div className="mt-4 divide-y divide-[#F0E1E8]">
              {(ordersQuery.data ?? []).map((order) => (
                <div className="grid gap-3 py-4 xl:grid-cols-[1fr_auto]" key={order.id}>
                  <div>
                    <p className="font-medium">
                      Pedido #{order.number} - {order.status}
                    </p>
                    <p className="text-sm text-confectionery-muted">
                      {order.items.map((item) => item.productName).join(", ")} - R${" "}
                      {order.totalAmount.toFixed(2)}
                    </p>
                    <p className="text-sm text-confectionery-muted">
                      Data {order.deliveryDateStatus}: {formatDateTime(order.predictedDeliveryAt)}
                    </p>
                    {order.reservations.length > 0 ? (
                      <p className="mt-1 text-sm text-confectionery-muted">
                        Reservas:{" "}
                        {order.reservations
                          .map(
                            (reservation) =>
                              `${reservation.ingredientName} ${reservation.reservedQuantity}/${reservation.requiredQuantity}`,
                          )
                          .join("; ")}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-start gap-2">
                    {order.status === "AWAITING_CONFIRMATION" || order.status === "QUOTE" ? (
                      <button
                        className="rounded-md bg-confectionery-pink px-3 py-2 text-sm font-semibold text-white"
                        type="button"
                        onClick={() => confirmMutation.mutate(order.id)}
                      >
                        Confirmar
                      </button>
                    ) : null}
                    {order.status === "CONFIRMED" ? (
                      <button
                        className="rounded-md border px-3 py-2 text-sm font-semibold"
                        type="button"
                        onClick={() =>
                          statusMutation.mutate({
                            orderId: order.id,
                            status: "AWAITING_PRODUCTION",
                            reason: "Pedido liberado para producao.",
                          })
                        }
                      >
                        Liberar producao
                      </button>
                    ) : null}
                    {order.status === "AWAITING_PRODUCTION" ? (
                      <button
                        className="rounded-md border px-3 py-2 text-sm font-semibold"
                        type="button"
                        onClick={() =>
                          statusMutation.mutate({
                            orderId: order.id,
                            status: "IN_PRODUCTION",
                            reason: "Producao iniciada pela tela operacional.",
                          })
                        }
                      >
                        Iniciar producao
                      </button>
                    ) : null}
                    {order.status === "IN_PRODUCTION" ? (
                      <button
                        className="rounded-md border px-3 py-2 text-sm font-semibold"
                        type="button"
                        onClick={() =>
                          statusMutation.mutate({
                            orderId: order.id,
                            status: "READY",
                            reason: "Producao concluida.",
                          })
                        }
                      >
                        Marcar pronto
                      </button>
                    ) : null}
                    {order.status !== "CANCELLED" && order.status !== "DELIVERED" ? (
                      <button
                        className="rounded-md border px-3 py-2 text-sm font-semibold"
                        type="button"
                        onClick={() =>
                          cancelMutation.mutate({
                            orderId: order.id,
                            reason: "Cancelado pela tela operacional.",
                          })
                        }
                      >
                        Cancelar
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
