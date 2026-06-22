import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { AppShell } from "../components/AppShell";
import {
  createRecipe,
  createRecipeVersion,
  listIngredients,
  listRecipes,
  listUnits,
} from "../services/catalog.service";

export function RecipesPage(): JSX.Element {
  const queryClient = useQueryClient();
  const unitsQuery = useQuery({ queryKey: ["units"], queryFn: listUnits });
  const ingredientsQuery = useQuery({ queryKey: ["ingredients"], queryFn: listIngredients });
  const recipesQuery = useQuery({ queryKey: ["recipes"], queryFn: listRecipes });
  const [form, setForm] = useState({
    name: "",
    category: "",
    yieldQuantity: "1",
    yieldUnitCode: "UNIT",
    preparationTimeMinutes: "0",
    ingredientId: "",
    ingredientQuantity: "1",
    ingredientUnitCode: "G",
  });

  const createMutation = useMutation({
    mutationFn: createRecipe,
    onSuccess() {
      setForm({
        name: "",
        category: "",
        yieldQuantity: "1",
        yieldUnitCode: "UNIT",
        preparationTimeMinutes: "0",
        ingredientId: "",
        ingredientQuantity: "1",
        ingredientUnitCode: "G",
      });
      void queryClient.invalidateQueries({ queryKey: ["recipes"] });
    },
  });

  const versionMutation = useMutation({
    mutationFn: createRecipeVersion,
    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: ["recipes"] });
    },
  });

  return (
    <AppShell>
      <section className="grid gap-6 lg:grid-cols-[400px_1fr]">
        <form
          className="rounded-lg border border-[#E9D4DE] bg-white p-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (!form.ingredientId) {
              return;
            }
            createMutation.mutate({
              name: form.name,
              category: form.category,
              version: {
                yieldQuantity: Number(form.yieldQuantity),
                yieldUnitCode: form.yieldUnitCode,
                preparationTimeMinutes: Number(form.preparationTimeMinutes),
                ingredients: [
                  {
                    ingredientId: form.ingredientId,
                    quantity: Number(form.ingredientQuantity),
                    unitCode: form.ingredientUnitCode,
                  },
                ],
              },
            });
          }}
        >
          <h1 className="text-xl font-semibold">Receitas</h1>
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
            Categoria
            <input
              className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
              value={form.category}
              onChange={(event) => setForm({ ...form, category: event.target.value })}
              required
            />
          </label>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="text-sm font-medium text-confectionery-muted">
              Rendimento
              <input
                className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
                value={form.yieldQuantity}
                type="number"
                min="1"
                onChange={(event) => setForm({ ...form, yieldQuantity: event.target.value })}
              />
            </label>
            <label className="text-sm font-medium text-confectionery-muted">
              Unidade
              <select
                className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
                value={form.yieldUnitCode}
                onChange={(event) => setForm({ ...form, yieldUnitCode: event.target.value })}
              >
                {(unitsQuery.data ?? []).map((unit) => (
                  <option key={unit.id} value={unit.code}>
                    {unit.symbol}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="mt-3 block text-sm font-medium text-confectionery-muted">
            Ingrediente
            <select
              className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
              value={form.ingredientId}
              onChange={(event) => setForm({ ...form, ingredientId: event.target.value })}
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
          <div className="mt-3 grid grid-cols-2 gap-3">
            <input
              className="rounded-md border border-[#D8C7CF] px-3 py-2"
              value={form.ingredientQuantity}
              type="number"
              min="1"
              onChange={(event) =>
                setForm({ ...form, ingredientQuantity: event.target.value })
              }
            />
            <select
              className="rounded-md border border-[#D8C7CF] px-3 py-2"
              value={form.ingredientUnitCode}
              onChange={(event) =>
                setForm({ ...form, ingredientUnitCode: event.target.value })
              }
            >
              {(unitsQuery.data ?? []).map((unit) => (
                <option key={unit.id} value={unit.code}>
                  {unit.symbol}
                </option>
              ))}
            </select>
          </div>
          <button
            className="mt-5 w-full rounded-md bg-confectionery-pink px-4 py-2 text-sm font-semibold text-white"
            type="submit"
          >
            Salvar receita
          </button>
        </form>

        <div className="rounded-lg border border-[#E9D4DE] bg-white p-5">
          <h2 className="text-lg font-semibold">Lista</h2>
          <div className="mt-4 divide-y divide-[#F0E1E8]">
            {(recipesQuery.data ?? []).map((recipe) => (
              <div className="py-3" key={recipe.id}>
                <p className="font-medium">{recipe.name}</p>
                <p className="text-sm text-confectionery-muted">
                  {recipe.category} - versao {recipe.currentVersion?.version ?? "-"}
                </p>
                {recipe.currentVersion?.ingredients[0] ? (
                  <button
                    className="mt-2 rounded-md border border-[#D8C7CF] px-3 py-1.5 text-sm font-semibold"
                    type="button"
                    onClick={() => {
                      const firstIngredient = recipe.currentVersion?.ingredients[0];
                      if (!firstIngredient) {
                        return;
                      }
                      versionMutation.mutate({
                        recipeId: recipe.id,
                        yieldQuantity: recipe.currentVersion?.yieldQuantity ?? 1,
                        yieldUnitCode: recipe.currentVersion?.yieldUnit.code ?? "UNIT",
                        preparationTimeMinutes: 0,
                        ingredientId: firstIngredient.ingredientId,
                        quantity: firstIngredient.quantity ?? 1,
                        unitCode: firstIngredient.unit.code,
                      });
                    }}
                  >
                    Criar nova versao
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </section>
    </AppShell>
  );
}
