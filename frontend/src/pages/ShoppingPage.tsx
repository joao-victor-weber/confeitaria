import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { AppShell } from "../components/AppShell";
import { listIngredients, listUnits } from "../services/catalog.service";
import {
  completeShoppingTrip,
  createShoppingList,
  createShoppingListItem,
  createShoppingTrip,
  listShoppingLists,
  listShoppingTrips,
  listSuppliers,
} from "../services/inventory.service";

export function ShoppingPage(): JSX.Element {
  const queryClient = useQueryClient();
  const ingredientsQuery = useQuery({ queryKey: ["ingredients"], queryFn: listIngredients });
  const unitsQuery = useQuery({ queryKey: ["units"], queryFn: listUnits });
  const suppliersQuery = useQuery({ queryKey: ["suppliers"], queryFn: listSuppliers });
  const listsQuery = useQuery({ queryKey: ["shopping-lists"], queryFn: listShoppingLists });
  const tripsQuery = useQuery({ queryKey: ["shopping-trips"], queryFn: listShoppingTrips });

  const [listForm, setListForm] = useState({ plannedDate: "", notes: "" });
  const [itemForm, setItemForm] = useState({
    shoppingListId: "",
    ingredientId: "",
    supplierId: "",
    quantity: "1",
    unitCode: "G",
    notes: "",
  });
  const [tripForm, setTripForm] = useState({
    shoppingListId: "",
    scheduledAt: "",
  });
  const [completionForm, setCompletionForm] = useState({
    shoppingTripId: "",
    lotNumberPrefix: "",
  });
  const [purchasedQuantities, setPurchasedQuantities] = useState<Record<string, string>>({});
  const [unitPrices, setUnitPrices] = useState<Record<string, string>>({});

  const selectedTrip = useMemo(
    () => (tripsQuery.data ?? []).find((trip) => trip.id === completionForm.shoppingTripId),
    [completionForm.shoppingTripId, tripsQuery.data],
  );

  const invalidateShopping = (): void => {
    void queryClient.invalidateQueries({ queryKey: ["shopping-lists"] });
    void queryClient.invalidateQueries({ queryKey: ["shopping-trips"] });
    void queryClient.invalidateQueries({ queryKey: ["inventory"] });
    void queryClient.invalidateQueries({ queryKey: ["inventory-batches"] });
    void queryClient.invalidateQueries({ queryKey: ["inventory-movements"] });
  };

  const createListMutation = useMutation({
    mutationFn: createShoppingList,
    onSuccess(list) {
      setListForm({ plannedDate: "", notes: "" });
      setItemForm((current) => ({ ...current, shoppingListId: list.id }));
      setTripForm((current) => ({ ...current, shoppingListId: list.id }));
      void queryClient.invalidateQueries({ queryKey: ["shopping-lists"] });
    },
  });

  const createItemMutation = useMutation({
    mutationFn: createShoppingListItem,
    onSuccess() {
      setItemForm((current) => ({
        ...current,
        ingredientId: "",
        supplierId: "",
        quantity: "1",
        notes: "",
      }));
      void queryClient.invalidateQueries({ queryKey: ["shopping-lists"] });
    },
  });

  const createTripMutation = useMutation({
    mutationFn: createShoppingTrip,
    onSuccess(trip) {
      setTripForm({ shoppingListId: "", scheduledAt: "" });
      setCompletionForm({ shoppingTripId: trip.id, lotNumberPrefix: "" });
      invalidateShopping();
    },
  });

  const completeTripMutation = useMutation({
    mutationFn: completeShoppingTrip,
    onSuccess() {
      setPurchasedQuantities({});
      setUnitPrices({});
      setCompletionForm({ shoppingTripId: "", lotNumberPrefix: "" });
      invalidateShopping();
    },
  });

  return (
    <AppShell>
      <section className="space-y-6">
        <div className="grid gap-6 xl:grid-cols-3">
          <form
            className="rounded-lg border border-[#E9D4DE] bg-white p-5"
            onSubmit={(event) => {
              event.preventDefault();
              createListMutation.mutate({
                plannedDate: listForm.plannedDate || undefined,
                notes: listForm.notes || undefined,
              });
            }}
          >
            <h1 className="text-xl font-semibold">Lista de compras</h1>
            <label className="mt-4 block text-sm font-medium text-confectionery-muted">
              Data planejada
              <input
                className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
                type="date"
                value={listForm.plannedDate}
                onChange={(event) => setListForm({ ...listForm, plannedDate: event.target.value })}
              />
            </label>
            <textarea
              className="mt-3 min-h-24 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
              placeholder="Observacoes"
              value={listForm.notes}
              onChange={(event) => setListForm({ ...listForm, notes: event.target.value })}
            />
            <button
              className="mt-5 w-full rounded-md bg-confectionery-pink px-4 py-2 text-sm font-semibold text-white"
              type="submit"
            >
              Criar lista
            </button>
          </form>

          <form
            className="rounded-lg border border-[#E9D4DE] bg-white p-5"
            onSubmit={(event) => {
              event.preventDefault();
              createItemMutation.mutate({
                shoppingListId: itemForm.shoppingListId,
                ingredientId: itemForm.ingredientId,
                supplierId: itemForm.supplierId || undefined,
                quantity: Number(itemForm.quantity),
                unitCode: itemForm.unitCode,
                notes: itemForm.notes || undefined,
              });
            }}
          >
            <h2 className="text-xl font-semibold">Item manual</h2>
            <ShoppingListSelect
              value={itemForm.shoppingListId}
              lists={listsQuery.data ?? []}
              onChange={(shoppingListId) => setItemForm({ ...itemForm, shoppingListId })}
            />
            <label className="mt-3 block text-sm font-medium text-confectionery-muted">
              Ingrediente
              <select
                className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
                value={itemForm.ingredientId}
                onChange={(event) => setItemForm({ ...itemForm, ingredientId: event.target.value })}
                required
              >
                <option value="">Selecione</option>
                {(ingredientsQuery.data ?? []).map((ingredient) => (
                  <option key={ingredient.id} value={ingredient.id}>
                    {ingredient.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="mt-3 grid grid-cols-[1fr_120px] gap-3">
              <input
                className="rounded-md border border-[#D8C7CF] px-3 py-2"
                min="0"
                step="0.001"
                type="number"
                value={itemForm.quantity}
                onChange={(event) => setItemForm({ ...itemForm, quantity: event.target.value })}
                required
              />
              <select
                className="rounded-md border border-[#D8C7CF] px-3 py-2"
                value={itemForm.unitCode}
                onChange={(event) => setItemForm({ ...itemForm, unitCode: event.target.value })}
              >
                {(unitsQuery.data ?? []).map((unit) => (
                  <option key={unit.id} value={unit.code}>
                    {unit.symbol}
                  </option>
                ))}
              </select>
            </div>
            <SupplierSelect
              value={itemForm.supplierId}
              suppliers={suppliersQuery.data ?? []}
              onChange={(supplierId) => setItemForm({ ...itemForm, supplierId })}
            />
            <input
              className="mt-3 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
              placeholder="Observacoes"
              value={itemForm.notes}
              onChange={(event) => setItemForm({ ...itemForm, notes: event.target.value })}
            />
            <button className="mt-5 w-full rounded-md border px-4 py-2 text-sm font-semibold" type="submit">
              Adicionar item
            </button>
          </form>

          <form
            className="rounded-lg border border-[#E9D4DE] bg-white p-5"
            onSubmit={(event) => {
              event.preventDefault();
              createTripMutation.mutate({
                shoppingListId: tripForm.shoppingListId,
                scheduledAt: tripForm.scheduledAt
                  ? new Date(tripForm.scheduledAt).toISOString()
                  : undefined,
              });
            }}
          >
            <h2 className="text-xl font-semibold">Ida ao mercado</h2>
            <ShoppingListSelect
              value={tripForm.shoppingListId}
              lists={listsQuery.data ?? []}
              onChange={(shoppingListId) => setTripForm({ ...tripForm, shoppingListId })}
            />
            <label className="mt-3 block text-sm font-medium text-confectionery-muted">
              Agendamento
              <input
                className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
                type="datetime-local"
                value={tripForm.scheduledAt}
                onChange={(event) => setTripForm({ ...tripForm, scheduledAt: event.target.value })}
              />
            </label>
            <button
              className="mt-5 w-full rounded-md bg-confectionery-pink px-4 py-2 text-sm font-semibold text-white"
              type="submit"
            >
              Agendar ida
            </button>
          </form>
        </div>

        <form
          className="rounded-lg border border-[#E9D4DE] bg-white p-5"
          onSubmit={(event) => {
            event.preventDefault();

            if (!selectedTrip) {
              return;
            }

            completeTripMutation.mutate({
              shoppingTripId: selectedTrip.id,
              completedAt: new Date().toISOString(),
              items: selectedTrip.items.map((item, index) => ({
                tripItemId: item.id,
                purchasedQuantity: Number(purchasedQuantities[item.id] ?? 0),
                unitPrice: unitPrices[item.id] ? Number(unitPrices[item.id]) : undefined,
                lotNumber: completionForm.lotNumberPrefix
                  ? `${completionForm.lotNumberPrefix}-${index + 1}`
                  : undefined,
              })),
            });
          }}
        >
          <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
            <div>
              <h2 className="text-xl font-semibold">Registrar compra</h2>
              <label className="mt-4 block text-sm font-medium text-confectionery-muted">
                Ida planejada
                <select
                  className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
                  value={completionForm.shoppingTripId}
                  onChange={(event) =>
                    setCompletionForm({ ...completionForm, shoppingTripId: event.target.value })
                  }
                  required
                >
                  <option value="">Selecione</option>
                  {(tripsQuery.data ?? [])
                    .filter((trip) => trip.status === "PLANNED")
                    .map((trip) => (
                      <option key={trip.id} value={trip.id}>
                        {trip.scheduledAt ? new Date(trip.scheduledAt).toLocaleString() : trip.id}
                      </option>
                    ))}
                </select>
              </label>
              <input
                className="mt-3 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
                placeholder="Prefixo de lote"
                value={completionForm.lotNumberPrefix}
                onChange={(event) =>
                  setCompletionForm({ ...completionForm, lotNumberPrefix: event.target.value })
                }
              />
            </div>
            <div className="divide-y divide-[#F0E1E8]">
              {(selectedTrip?.items ?? []).map((item) => (
                <div className="grid gap-3 py-3 md:grid-cols-[1fr_140px_140px]" key={item.id}>
                  <div>
                    <p className="font-medium">{item.ingredient.name}</p>
                    <p className="text-sm text-confectionery-muted">
                      Planejado {item.plannedQuantity ?? 0} {item.unit.symbol}
                    </p>
                  </div>
                  <input
                    className="rounded-md border border-[#D8C7CF] px-3 py-2"
                    min="0"
                    step="0.001"
                    type="number"
                    placeholder="Comprado"
                    value={purchasedQuantities[item.id] ?? ""}
                    onChange={(event) =>
                      setPurchasedQuantities({
                        ...purchasedQuantities,
                        [item.id]: event.target.value,
                      })
                    }
                  />
                  <input
                    className="rounded-md border border-[#D8C7CF] px-3 py-2"
                    min="0"
                    step="0.01"
                    type="number"
                    placeholder="Preco"
                    value={unitPrices[item.id] ?? ""}
                    onChange={(event) =>
                      setUnitPrices({
                        ...unitPrices,
                        [item.id]: event.target.value,
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </div>
          <button className="mt-5 rounded-md border px-4 py-2 text-sm font-semibold" type="submit">
            Concluir compra
          </button>
        </form>

        <div className="grid gap-6 xl:grid-cols-2">
          <div className="rounded-lg border border-[#E9D4DE] bg-white p-5">
            <h2 className="text-lg font-semibold">Listas</h2>
            <div className="mt-4 divide-y divide-[#F0E1E8]">
              {(listsQuery.data ?? []).map((list) => (
                <div className="py-3" key={list.id}>
                  <p className="font-medium">
                    {list.plannedDate ?? "Sem data"} - {list.status}
                  </p>
                  <div className="mt-2 space-y-1">
                    {list.items.map((item) => (
                      <p className="text-sm text-confectionery-muted" key={item.id}>
                        {item.ingredient.name}: {item.purchasedQuantity ?? 0}/{item.quantity ?? 0}{" "}
                        {item.unit.symbol}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-[#E9D4DE] bg-white p-5">
            <h2 className="text-lg font-semibold">Idas</h2>
            <div className="mt-4 divide-y divide-[#F0E1E8]">
              {(tripsQuery.data ?? []).map((trip) => (
                <div className="py-3" key={trip.id}>
                  <p className="font-medium">
                    {trip.scheduledAt ? new Date(trip.scheduledAt).toLocaleString() : "Sem data"} -{" "}
                    {trip.status}
                  </p>
                  <p className="text-sm text-confectionery-muted">{trip.items.length} itens</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  );
}

type ShoppingListOption = {
  id: string;
  status: string;
  plannedDate: string | null;
};

function ShoppingListSelect({
  value,
  lists,
  onChange,
}: {
  value: string;
  lists: ShoppingListOption[];
  onChange: (value: string) => void;
}): JSX.Element {
  return (
    <label className="mt-4 block text-sm font-medium text-confectionery-muted">
      Lista
      <select
        className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required
      >
        <option value="">Selecione</option>
        {lists
          .filter((list) => list.status !== "CANCELLED" && list.status !== "PURCHASED")
          .map((list) => (
            <option key={list.id} value={list.id}>
              {list.plannedDate ?? "Sem data"} - {list.status}
            </option>
          ))}
      </select>
    </label>
  );
}

type SupplierOption = {
  id: string;
  name: string;
};

function SupplierSelect({
  value,
  suppliers,
  onChange,
}: {
  value: string;
  suppliers: SupplierOption[];
  onChange: (value: string) => void;
}): JSX.Element {
  return (
    <label className="mt-3 block text-sm font-medium text-confectionery-muted">
      Fornecedor
      <select
        className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Sem fornecedor</option>
        {suppliers.map((supplier) => (
          <option key={supplier.id} value={supplier.id}>
            {supplier.name}
          </option>
        ))}
      </select>
    </label>
  );
}
