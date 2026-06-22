import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { AppShell } from "../components/AppShell";
import { listIngredients, listUnits } from "../services/catalog.service";
import {
  createInventoryAdjustment,
  createInventoryEntry,
  createInventoryLoss,
  listInventory,
  listInventoryAlerts,
  listInventoryBatches,
  listInventoryMovements,
  listSuppliers,
} from "../services/inventory.service";

function formatQuantity(value: number | null | undefined, symbol?: string): string {
  return `${value ?? 0}${symbol ? ` ${symbol}` : ""}`;
}

export function InventoryPage(): JSX.Element {
  const queryClient = useQueryClient();
  const inventoryQuery = useQuery({ queryKey: ["inventory"], queryFn: listInventory });
  const alertsQuery = useQuery({ queryKey: ["inventory-alerts"], queryFn: listInventoryAlerts });
  const batchesQuery = useQuery({ queryKey: ["inventory-batches"], queryFn: listInventoryBatches });
  const movementsQuery = useQuery({
    queryKey: ["inventory-movements"],
    queryFn: listInventoryMovements,
  });
  const ingredientsQuery = useQuery({ queryKey: ["ingredients"], queryFn: listIngredients });
  const unitsQuery = useQuery({ queryKey: ["units"], queryFn: listUnits });
  const suppliersQuery = useQuery({ queryKey: ["suppliers"], queryFn: listSuppliers });

  const defaultIngredientId = ingredientsQuery.data?.[0]?.id ?? "";
  const defaultUnitCode = unitsQuery.data?.[0]?.code ?? "G";
  const [entryForm, setEntryForm] = useState({
    ingredientId: "",
    quantity: "1",
    unitCode: "G",
    supplierId: "",
    expiresAt: "",
    lotNumber: "",
    storageLocation: "",
  });
  const [adjustmentForm, setAdjustmentForm] = useState({
    ingredientId: "",
    newPhysicalQuantity: "0",
    unitCode: "G",
    reason: "",
  });
  const [lossForm, setLossForm] = useState({
    ingredientId: "",
    batchId: "",
    quantity: "1",
    unitCode: "G",
    reason: "",
  });

  const invalidateInventory = (): void => {
    void queryClient.invalidateQueries({ queryKey: ["inventory"] });
    void queryClient.invalidateQueries({ queryKey: ["inventory-alerts"] });
    void queryClient.invalidateQueries({ queryKey: ["inventory-batches"] });
    void queryClient.invalidateQueries({ queryKey: ["inventory-movements"] });
  };

  const entryMutation = useMutation({
    mutationFn: createInventoryEntry,
    onSuccess() {
      setEntryForm({
        ingredientId: "",
        quantity: "1",
        unitCode: "G",
        supplierId: "",
        expiresAt: "",
        lotNumber: "",
        storageLocation: "",
      });
      invalidateInventory();
    },
  });

  const adjustmentMutation = useMutation({
    mutationFn: createInventoryAdjustment,
    onSuccess() {
      setAdjustmentForm({ ingredientId: "", newPhysicalQuantity: "0", unitCode: "G", reason: "" });
      invalidateInventory();
    },
  });

  const lossMutation = useMutation({
    mutationFn: createInventoryLoss,
    onSuccess() {
      setLossForm({ ingredientId: "", batchId: "", quantity: "1", unitCode: "G", reason: "" });
      invalidateInventory();
    },
  });

  const activeBatches = useMemo(
    () =>
      (batchesQuery.data ?? []).filter((batch) =>
        lossForm.ingredientId ? batch.ingredient?.id === lossForm.ingredientId : true,
      ),
    [batchesQuery.data, lossForm.ingredientId],
  );

  return (
    <AppShell>
      <section className="space-y-6">
        <div className="grid gap-6 xl:grid-cols-3">
          <form
            className="rounded-lg border border-[#E9D4DE] bg-white p-5"
            onSubmit={(event) => {
              event.preventDefault();
              entryMutation.mutate({
                ingredientId: entryForm.ingredientId || defaultIngredientId,
                quantity: Number(entryForm.quantity),
                unitCode: entryForm.unitCode || defaultUnitCode,
                supplierId: entryForm.supplierId || undefined,
                expiresAt: entryForm.expiresAt || undefined,
                lotNumber: entryForm.lotNumber || undefined,
                storageLocation: entryForm.storageLocation || undefined,
              });
            }}
          >
            <h1 className="text-xl font-semibold">Entrada</h1>
            <InventoryIngredientSelect
              value={entryForm.ingredientId}
              onChange={(ingredientId) => setEntryForm({ ...entryForm, ingredientId })}
              ingredients={ingredientsQuery.data ?? []}
            />
            <QuantityAndUnit
              quantity={entryForm.quantity}
              unitCode={entryForm.unitCode}
              units={unitsQuery.data ?? []}
              onQuantityChange={(quantity) => setEntryForm({ ...entryForm, quantity })}
              onUnitChange={(unitCode) => setEntryForm({ ...entryForm, unitCode })}
            />
            <label className="mt-3 block text-sm font-medium text-confectionery-muted">
              Fornecedor
              <select
                className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
                value={entryForm.supplierId}
                onChange={(event) => setEntryForm({ ...entryForm, supplierId: event.target.value })}
              >
                <option value="">Sem fornecedor</option>
                {(suppliersQuery.data ?? []).map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <input
                className="rounded-md border border-[#D8C7CF] px-3 py-2"
                type="date"
                value={entryForm.expiresAt}
                onChange={(event) => setEntryForm({ ...entryForm, expiresAt: event.target.value })}
              />
              <input
                className="rounded-md border border-[#D8C7CF] px-3 py-2"
                placeholder="Lote"
                value={entryForm.lotNumber}
                onChange={(event) => setEntryForm({ ...entryForm, lotNumber: event.target.value })}
              />
            </div>
            <input
              className="mt-3 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
              placeholder="Local de armazenamento"
              value={entryForm.storageLocation}
              onChange={(event) => setEntryForm({ ...entryForm, storageLocation: event.target.value })}
            />
            <button
              className="mt-5 w-full rounded-md bg-confectionery-pink px-4 py-2 text-sm font-semibold text-white"
              type="submit"
            >
              Registrar entrada
            </button>
          </form>

          <form
            className="rounded-lg border border-[#E9D4DE] bg-white p-5"
            onSubmit={(event) => {
              event.preventDefault();
              adjustmentMutation.mutate({
                ingredientId: adjustmentForm.ingredientId || defaultIngredientId,
                newPhysicalQuantity: Number(adjustmentForm.newPhysicalQuantity),
                unitCode: adjustmentForm.unitCode || defaultUnitCode,
                reason: adjustmentForm.reason,
              });
            }}
          >
            <h2 className="text-xl font-semibold">Ajuste</h2>
            <InventoryIngredientSelect
              value={adjustmentForm.ingredientId}
              onChange={(ingredientId) => setAdjustmentForm({ ...adjustmentForm, ingredientId })}
              ingredients={ingredientsQuery.data ?? []}
            />
            <QuantityAndUnit
              label="Nova quantidade fisica"
              quantity={adjustmentForm.newPhysicalQuantity}
              unitCode={adjustmentForm.unitCode}
              units={unitsQuery.data ?? []}
              onQuantityChange={(newPhysicalQuantity) =>
                setAdjustmentForm({ ...adjustmentForm, newPhysicalQuantity })
              }
              onUnitChange={(unitCode) => setAdjustmentForm({ ...adjustmentForm, unitCode })}
            />
            <textarea
              className="mt-3 min-h-24 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
              placeholder="Motivo"
              value={adjustmentForm.reason}
              onChange={(event) => setAdjustmentForm({ ...adjustmentForm, reason: event.target.value })}
              required
            />
            <button className="mt-5 w-full rounded-md border px-4 py-2 text-sm font-semibold" type="submit">
              Registrar ajuste
            </button>
          </form>

          <form
            className="rounded-lg border border-[#E9D4DE] bg-white p-5"
            onSubmit={(event) => {
              event.preventDefault();
              lossMutation.mutate({
                ingredientId: lossForm.ingredientId || defaultIngredientId,
                batchId: lossForm.batchId || undefined,
                quantity: Number(lossForm.quantity),
                unitCode: lossForm.unitCode || defaultUnitCode,
                reason: lossForm.reason,
              });
            }}
          >
            <h2 className="text-xl font-semibold">Perda</h2>
            <InventoryIngredientSelect
              value={lossForm.ingredientId}
              onChange={(ingredientId) => setLossForm({ ...lossForm, ingredientId, batchId: "" })}
              ingredients={ingredientsQuery.data ?? []}
            />
            <QuantityAndUnit
              quantity={lossForm.quantity}
              unitCode={lossForm.unitCode}
              units={unitsQuery.data ?? []}
              onQuantityChange={(quantity) => setLossForm({ ...lossForm, quantity })}
              onUnitChange={(unitCode) => setLossForm({ ...lossForm, unitCode })}
            />
            <label className="mt-3 block text-sm font-medium text-confectionery-muted">
              Lote
              <select
                className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
                value={lossForm.batchId}
                onChange={(event) => setLossForm({ ...lossForm, batchId: event.target.value })}
              >
                <option value="">FIFO automatico</option>
                {activeBatches.map((batch) => (
                  <option key={batch.id} value={batch.id}>
                    {batch.ingredient?.name} {batch.lotNumber ? `- ${batch.lotNumber}` : ""}
                  </option>
                ))}
              </select>
            </label>
            <textarea
              className="mt-3 min-h-24 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
              placeholder="Motivo"
              value={lossForm.reason}
              onChange={(event) => setLossForm({ ...lossForm, reason: event.target.value })}
              required
            />
            <button className="mt-5 w-full rounded-md border px-4 py-2 text-sm font-semibold" type="submit">
              Registrar perda
            </button>
          </form>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
          <div className="rounded-lg border border-[#E9D4DE] bg-white p-5">
            <h2 className="text-lg font-semibold">Saldos</h2>
            <div className="mt-4 divide-y divide-[#F0E1E8]">
              {(inventoryQuery.data ?? []).map((item) => (
                <div className="grid gap-2 py-3 md:grid-cols-[1fr_auto]" key={item.id}>
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-confectionery-muted">
                      Fisico {formatQuantity(item.physicalQuantity, item.defaultUnit.symbol)} -
                      reservado {formatQuantity(item.reservedQuantity, item.defaultUnit.symbol)}
                    </p>
                  </div>
                  <p className="text-sm font-semibold">
                    Disponivel {formatQuantity(item.availableQuantity, item.defaultUnit.symbol)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-[#E9D4DE] bg-white p-5">
            <h2 className="text-lg font-semibold">Alertas</h2>
            <div className="mt-4 space-y-3">
              {(alertsQuery.data ?? []).map((alert) => (
                <div className="rounded-md border border-[#F0E1E8] p-3" key={`${alert.type}-${alert.ingredientId}-${alert.batchId ?? ""}`}>
                  <p className="text-sm font-semibold">{alert.ingredientName}</p>
                  <p className="text-sm text-confectionery-muted">{alert.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <div className="rounded-lg border border-[#E9D4DE] bg-white p-5">
            <h2 className="text-lg font-semibold">Lotes</h2>
            <div className="mt-4 divide-y divide-[#F0E1E8]">
              {(batchesQuery.data ?? []).slice(0, 8).map((batch) => (
                <div className="py-3" key={batch.id}>
                  <p className="font-medium">{batch.ingredient?.name}</p>
                  <p className="text-sm text-confectionery-muted">
                    {batch.lotNumber ?? "Sem lote"} - {formatQuantity(batch.currentQuantity, batch.unit.symbol)}
                    {batch.expiresAt ? ` - vence ${batch.expiresAt}` : ""}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-[#E9D4DE] bg-white p-5">
            <h2 className="text-lg font-semibold">Movimentacoes</h2>
            <div className="mt-4 divide-y divide-[#F0E1E8]">
              {(movementsQuery.data ?? []).slice(0, 8).map((movement) => (
                <div className="py-3" key={movement.id}>
                  <p className="font-medium">
                    {movement.type} - {movement.ingredient.name}
                  </p>
                  <p className="text-sm text-confectionery-muted">
                    {formatQuantity(movement.quantity, movement.unit.symbol)} - saldo{" "}
                    {movement.previousPhysicalQuantity ?? 0} para {movement.newPhysicalQuantity ?? 0}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  );
}

type IngredientOption = {
  id: string;
  name: string;
};

function InventoryIngredientSelect({
  value,
  onChange,
  ingredients,
}: {
  value: string;
  onChange: (value: string) => void;
  ingredients: IngredientOption[];
}): JSX.Element {
  return (
    <label className="mt-4 block text-sm font-medium text-confectionery-muted">
      Ingrediente
      <select
        className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required
      >
        <option value="">Selecione</option>
        {ingredients.map((ingredient) => (
          <option key={ingredient.id} value={ingredient.id}>
            {ingredient.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function QuantityAndUnit({
  label = "Quantidade",
  quantity,
  unitCode,
  units,
  onQuantityChange,
  onUnitChange,
}: {
  label?: string;
  quantity: string;
  unitCode: string;
  units: Array<{ id: string; code: string; symbol: string; name: string }>;
  onQuantityChange: (value: string) => void;
  onUnitChange: (value: string) => void;
}): JSX.Element {
  return (
    <div className="mt-3 grid grid-cols-[1fr_120px] gap-3">
      <label className="block text-sm font-medium text-confectionery-muted">
        {label}
        <input
          className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
          min="0"
          step="0.001"
          type="number"
          value={quantity}
          onChange={(event) => onQuantityChange(event.target.value)}
          required
        />
      </label>
      <label className="block text-sm font-medium text-confectionery-muted">
        Unidade
        <select
          className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
          value={unitCode}
          onChange={(event) => onUnitChange(event.target.value)}
        >
          {units.map((unit) => (
            <option key={unit.id} value={unit.code}>
              {unit.symbol}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
