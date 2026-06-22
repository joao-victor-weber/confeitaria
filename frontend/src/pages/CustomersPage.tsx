import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { AppShell } from "../components/AppShell";
import { createCustomer, listCustomers } from "../services/catalog.service";

export function CustomersPage(): JSX.Element {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ name: "", phone: "", email: "" });
  const customersQuery = useQuery({ queryKey: ["customers"], queryFn: listCustomers });
  const createMutation = useMutation({
    mutationFn: createCustomer,
    onSuccess() {
      setForm({ name: "", phone: "", email: "" });
      void queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
  });

  return (
    <AppShell>
      <section className="grid gap-6 md:grid-cols-[360px_1fr]">
        <form
          className="rounded-lg border border-[#E9D4DE] bg-white p-5"
          onSubmit={(event) => {
            event.preventDefault();
            createMutation.mutate({
              name: form.name,
              phone: form.phone,
              email: form.email || undefined,
            });
          }}
        >
          <h1 className="text-xl font-semibold">Clientes</h1>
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
              required
            />
          </label>
          <label className="mt-3 block text-sm font-medium text-confectionery-muted">
            E-mail
            <input
              className="mt-1 w-full rounded-md border border-[#D8C7CF] px-3 py-2"
              value={form.email}
              type="email"
              onChange={(event) => setForm({ ...form, email: event.target.value })}
            />
          </label>
          <button
            className="mt-5 w-full rounded-md bg-confectionery-pink px-4 py-2 text-sm font-semibold text-white"
            type="submit"
            disabled={createMutation.isPending}
          >
            Salvar cliente
          </button>
        </form>

        <div className="rounded-lg border border-[#E9D4DE] bg-white p-5">
          <h2 className="text-lg font-semibold">Lista</h2>
          <div className="mt-4 divide-y divide-[#F0E1E8]">
            {(customersQuery.data ?? []).map((customer) => (
              <div className="py-3" key={customer.id}>
                <p className="font-medium">{customer.name}</p>
                <p className="text-sm text-confectionery-muted">
                  {customer.phone} {customer.email ? `- ${customer.email}` : ""}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </AppShell>
  );
}
