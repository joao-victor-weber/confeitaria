import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { AppShell } from "../components/AppShell";
import { createSupplier, listSuppliers } from "../services/inventory.service";

export function SuppliersPage(): JSX.Element {
  const queryClient = useQueryClient();
  const suppliersQuery = useQuery({ queryKey: ["suppliers"], queryFn: listSuppliers });
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    notes: "",
  });

  const createMutation = useMutation({
    mutationFn: createSupplier,
    onSuccess() {
      setForm({ name: "", phone: "", email: "", notes: "" });
      void queryClient.invalidateQueries({ queryKey: ["suppliers"] });
    },
  });

  return (
    <AppShell>
      <section className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <form
          className="rounded-lg border border-[#E9D4DE] bg-white p-5"
          onSubmit={(event) => {
            event.preventDefault();
            createMutation.mutate({
              name: form.name,
              phone: form.phone || undefined,
              email: form.email || undefined,
              notes: form.notes || undefined,
            });
          }}
        >
          <h1 className="text-xl font-semibold">Fornecedores</h1>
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
            Telefone
            <input
              className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
              value={form.phone}
              onChange={(event) => setForm({ ...form, phone: event.target.value })}
            />
          </label>
          <label className="mt-3 block text-sm font-medium text-confectionery-muted">
            E-mail
            <input
              className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
            />
          </label>
          <label className="mt-3 block text-sm font-medium text-confectionery-muted">
            Observacoes
            <textarea
              className="mt-1 min-h-24 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
              value={form.notes}
              onChange={(event) => setForm({ ...form, notes: event.target.value })}
            />
          </label>
          <button
            className="mt-5 w-full rounded-md bg-confectionery-pink px-4 py-2 text-sm font-semibold text-white"
            type="submit"
            disabled={createMutation.isPending}
          >
            Salvar fornecedor
          </button>
        </form>

        <div className="rounded-lg border border-[#E9D4DE] bg-white p-5">
          <h2 className="text-lg font-semibold">Lista</h2>
          <div className="mt-4 divide-y divide-[#F0E1E8]">
            {(suppliersQuery.data ?? []).map((supplier) => (
              <div className="grid gap-1 py-3 md:grid-cols-[1fr_auto]" key={supplier.id}>
                <div>
                  <p className="font-medium">{supplier.name}</p>
                  <p className="text-sm text-confectionery-muted">
                    {[supplier.phone, supplier.email].filter(Boolean).join(" - ") || "Sem contato"}
                  </p>
                </div>
                <p className="text-sm text-confectionery-muted">{supplier.status}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </AppShell>
  );
}
