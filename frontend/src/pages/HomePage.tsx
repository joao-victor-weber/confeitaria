import { useQuery } from "@tanstack/react-query";

import { AppShell } from "../components/AppShell";
import { getHealthStatus } from "../services/health.service";

function formatTimestamp(value: string | undefined): string {
  if (!value) {
    return "Aguardando resposta";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "medium",
  }).format(new Date(value));
}

export function HomePage(): JSX.Element {
  const healthQuery = useQuery({
    queryKey: ["health"],
    queryFn: getHealthStatus,
    refetchInterval: 30_000,
  });

  const isOnline = healthQuery.data?.status === "ok";

  return (
    <AppShell>
      <section className="grid items-center gap-6 py-6 md:grid-cols-[1fr_360px]">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-semibold sm:text-4xl">Amor e biscoito</h1>
            <p className="text-base leading-7 text-confectionery-muted">
              Cadastros base, pedidos, simulacao, reservas, estoque operacional, fornecedores e
              compras manuais ja estao disponiveis. Producao em andamento e entregas completas
              entram nas proximas fases operacionais.
            </p>
          </div>

          <aside className="rounded-lg border border-[#E9D4DE] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-semibold">API</h2>
              <span
                className={
                  isOnline
                    ? "rounded-full bg-[#EAF6F0] px-3 py-1 text-sm font-semibold text-confectionery-success"
                    : "rounded-full bg-[#FBEAEA] px-3 py-1 text-sm font-semibold text-[#A63B31]"
                }
              >
                {healthQuery.isLoading ? "Verificando" : isOnline ? "Online" : "Indisponivel"}
              </span>
            </div>

            <dl className="mt-5 space-y-4 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-confectionery-muted">Servico</dt>
                <dd className="font-medium">{healthQuery.data?.service ?? "Nao conectado"}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-confectionery-muted">Ambiente</dt>
                <dd className="font-medium">{healthQuery.data?.environment ?? "-"}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-confectionery-muted">Atualizado</dt>
                <dd className="font-medium">{formatTimestamp(healthQuery.data?.timestamp)}</dd>
              </div>
            </dl>

            {healthQuery.isError ? (
              <p className="mt-5 rounded-md border border-[#F0B7AF] bg-[#FFF5F3] px-3 py-2 text-sm text-[#8A2F27]">
                Nao foi possivel consultar o endpoint de saude.
              </p>
            ) : null}
          </aside>
      </section>
    </AppShell>
  );
}
