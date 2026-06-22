import { NavLink } from "react-router-dom";
import type { ReactNode } from "react";

import { useAuth } from "../contexts/AuthContext";

const navItems = [
  { to: "/", label: "Inicio" },
  { to: "/customers", label: "Clientes" },
  { to: "/orders", label: "Pedidos" },
  { to: "/ingredients", label: "Ingredientes" },
  { to: "/inventory", label: "Estoque" },
  { to: "/suppliers", label: "Fornecedores" },
  { to: "/shopping", label: "Compras" },
  { to: "/recipes", label: "Receitas" },
  { to: "/products", label: "Produtos" },
] as const;

export function AppShell({ children }: { children: ReactNode }): JSX.Element {
  const { user, logout } = useAuth();

  return (
    <main className="min-h-screen bg-[#FFF8FB] text-confectionery-graphite">
      <header className="border-b border-[#E9D4DE] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-medium uppercase text-confectionery-muted">
              Amor e biscoito
            </p>
            <p className="text-lg font-semibold">Gestao operacional</p>
          </div>
          <nav className="flex flex-wrap gap-2">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                className={({ isActive }) =>
                  [
                    "rounded-md border px-3 py-2 text-sm font-medium transition",
                    isActive
                      ? "border-confectionery-pink bg-[#FCE4EF] text-confectionery-graphite"
                      : "border-[#E9D4DE] bg-white text-confectionery-muted hover:border-confectionery-pink",
                  ].join(" ")
                }
                to={item.to}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <span className="text-sm text-confectionery-muted">{user?.email}</span>
            <button
              className="rounded-md border border-[#D8C7CF] bg-white px-3 py-2 text-sm font-semibold"
              type="button"
              onClick={() => {
                void logout();
              }}
            >
              Sair
            </button>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-6 py-6">{children}</div>
    </main>
  );
}
