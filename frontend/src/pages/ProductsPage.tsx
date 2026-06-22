import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { AppShell } from "../components/AppShell";
import { createProduct, listProducts, listRecipes } from "../services/catalog.service";

export function ProductsPage(): JSX.Element {
  const queryClient = useQueryClient();
  const productsQuery = useQuery({ queryKey: ["products"], queryFn: listProducts });
  const recipesQuery = useQuery({ queryKey: ["recipes"], queryFn: listRecipes });
  const [form, setForm] = useState({
    name: "",
    category: "",
    basePrice: "0",
    productionTimeMinutes: "0",
    recipeId: "",
  });

  const createMutation = useMutation({
    mutationFn: createProduct,
    onSuccess() {
      setForm({
        name: "",
        category: "",
        basePrice: "0",
        productionTimeMinutes: "0",
        recipeId: "",
      });
      void queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });

  return (
    <AppShell>
      <section className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <form
          className="rounded-lg border border-[#E9D4DE] bg-white p-5"
          onSubmit={(event) => {
            event.preventDefault();
            createMutation.mutate({
              name: form.name,
              category: form.category,
              basePrice: Number(form.basePrice),
              productionTimeMinutes: Number(form.productionTimeMinutes),
              recipeId: form.recipeId || undefined,
            });
          }}
        >
          <h1 className="text-xl font-semibold">Produtos</h1>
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
          <label className="mt-3 block text-sm font-medium text-confectionery-muted">
            Preco base
            <input
              className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
              value={form.basePrice}
              type="number"
              min="0"
              onChange={(event) => setForm({ ...form, basePrice: event.target.value })}
            />
          </label>
          <label className="mt-3 block text-sm font-medium text-confectionery-muted">
            Receita principal
            <select
              className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
              value={form.recipeId}
              onChange={(event) => setForm({ ...form, recipeId: event.target.value })}
            >
              <option value="">Sem receita vinculada</option>
              {(recipesQuery.data ?? []).map((recipe) => (
                <option key={recipe.id} value={recipe.id}>
                  {recipe.name}
                </option>
              ))}
            </select>
          </label>
          <button
            className="mt-5 w-full rounded-md bg-confectionery-pink px-4 py-2 text-sm font-semibold text-white"
            type="submit"
          >
            Salvar produto
          </button>
        </form>

        <div className="rounded-lg border border-[#E9D4DE] bg-white p-5">
          <h2 className="text-lg font-semibold">Lista</h2>
          <div className="mt-4 divide-y divide-[#F0E1E8]">
            {(productsQuery.data ?? []).map((product) => (
              <div className="py-3" key={product.id}>
                <p className="font-medium">{product.name}</p>
                <p className="text-sm text-confectionery-muted">
                  {product.category} - R$ {product.basePrice ?? 0}
                </p>
                <p className="text-sm text-confectionery-muted">
                  Receita: {product.recipes[0]?.recipeName ?? "Nao vinculada"}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </AppShell>
  );
}
