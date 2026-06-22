import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { AppShell } from "../components/AppShell";
import {
  convertUnits,
  createIngredient,
  listIngredients,
  listUnits,
} from "../services/catalog.service";

export function IngredientsPage(): JSX.Element {
  const queryClient = useQueryClient();
  const unitsQuery = useQuery({ queryKey: ["units"], queryFn: listUnits });
  const ingredientsQuery = useQuery({ queryKey: ["ingredients"], queryFn: listIngredients });
  const [form, setForm] = useState({
    name: "",
    category: "",
    defaultUnitCode: "G",
    minimumQuantity: "0",
  });
  const [conversion, setConversion] = useState({
    quantity: "1",
    fromUnitCode: "KG",
    toUnitCode: "G",
  });
  const [convertedQuantity, setConvertedQuantity] = useState<number | null>(null);

  const createMutation = useMutation({
    mutationFn: createIngredient,
    onSuccess() {
      setForm({ name: "", category: "", defaultUnitCode: "G", minimumQuantity: "0" });
      void queryClient.invalidateQueries({ queryKey: ["ingredients"] });
    },
  });

  const conversionMutation = useMutation({
    mutationFn: convertUnits,
    onSuccess(value) {
      setConvertedQuantity(value);
    },
  });

  return (
    <AppShell>
      <section className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <div className="space-y-6">
          <form
            className="rounded-lg border border-[#E9D4DE] bg-white p-5"
            onSubmit={(event) => {
              event.preventDefault();
              createMutation.mutate({
                name: form.name,
                category: form.category || undefined,
                defaultUnitCode: form.defaultUnitCode,
                minimumQuantity: Number(form.minimumQuantity),
              });
            }}
          >
            <h1 className="text-xl font-semibold">Ingredientes</h1>
            <label className="mt-4 block text-sm font-medium text-confectionery-muted">
              Nome
              <input
                className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                required
              />
            </label>
            <label className="mt-3 block text-sm font-medium text-confectionery-muted">
              Unidade padrao
              <select
                className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
                value={form.defaultUnitCode}
                onChange={(event) => setForm({ ...form, defaultUnitCode: event.target.value })}
              >
                {(unitsQuery.data ?? []).map((unit) => (
                  <option key={unit.id} value={unit.code}>
                    {unit.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="mt-3 block text-sm font-medium text-confectionery-muted">
              Quantidade minima
              <input
                className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
                value={form.minimumQuantity}
                type="number"
                min="0"
                onChange={(event) => setForm({ ...form, minimumQuantity: event.target.value })}
              />
            </label>
            <button
              className="mt-5 w-full rounded-md bg-confectionery-pink px-4 py-2 text-sm font-semibold text-white"
              type="submit"
            >
              Salvar ingrediente
            </button>
          </form>

          <form
            className="rounded-lg border border-[#E9D4DE] bg-white p-5"
            onSubmit={(event) => {
              event.preventDefault();
              conversionMutation.mutate({
                quantity: Number(conversion.quantity),
                fromUnitCode: conversion.fromUnitCode,
                toUnitCode: conversion.toUnitCode,
              });
            }}
          >
            <h2 className="text-lg font-semibold">Conversao</h2>
            <input
              className="mt-3 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
              value={conversion.quantity}
              type="number"
              min="0"
              onChange={(event) => setConversion({ ...conversion, quantity: event.target.value })}
            />
            <div className="mt-3 grid grid-cols-2 gap-3">
              <select
                className="rounded-md border border-[#D8C7CF] px-3 py-2"
                value={conversion.fromUnitCode}
                onChange={(event) =>
                  setConversion({ ...conversion, fromUnitCode: event.target.value })
                }
              >
                {(unitsQuery.data ?? []).map((unit) => (
                  <option key={unit.id} value={unit.code}>
                    {unit.symbol}
                  </option>
                ))}
              </select>
              <select
                className="rounded-md border border-[#D8C7CF] px-3 py-2"
                value={conversion.toUnitCode}
                onChange={(event) =>
                  setConversion({ ...conversion, toUnitCode: event.target.value })
                }
              >
                {(unitsQuery.data ?? []).map((unit) => (
                  <option key={unit.id} value={unit.code}>
                    {unit.symbol}
                  </option>
                ))}
              </select>
            </div>
            <button className="mt-4 rounded-md border px-4 py-2 text-sm font-semibold" type="submit">
              Converter
            </button>
            {convertedQuantity !== null ? (
              <p className="mt-3 text-sm font-medium">Resultado: {convertedQuantity}</p>
            ) : null}
          </form>
        </div>

        <div className="rounded-lg border border-[#E9D4DE] bg-white p-5">
          <h2 className="text-lg font-semibold">Lista</h2>
          <div className="mt-4 divide-y divide-[#F0E1E8]">
            {(ingredientsQuery.data ?? []).map((ingredient) => (
              <div className="py-3" key={ingredient.id}>
                <p className="font-medium">{ingredient.name}</p>
                <p className="text-sm text-confectionery-muted">
                  {ingredient.defaultUnit.name} - minimo {ingredient.minimumQuantity ?? 0}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </AppShell>
  );
}
