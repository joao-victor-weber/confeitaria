# Plano de Implementacao

Este plano foi criado apos leitura completa do `README.md`. A primeira execucao fica restrita a preparacao estrutural, sem implementar clientes, pedidos, receitas, estoque ou autenticacao.

## Requisitos do MVP Identificados

- Autenticacao com JWT, bcrypt, perfis basicos e protecao de rotas.
- Cadastros operacionais: clientes, produtos, receitas e ingredientes.
- Controle de estoque com quantidade fisica, quantidade reservada e quantidade disponivel.
- Pedidos com simulacao de disponibilidade, reserva de ingredientes, agenda de producao e agenda de entrega.
- Calculo de data minima considerando ingredientes, compras, capacidade diaria, agenda e horarios de funcionamento.
- Lista automatica de compras, agenda de idas ao mercado e registro de compras.
- Alertas de estoque baixo, vencimento, capacidade, compras e pedidos.
- Docker Compose com PostgreSQL, backend, frontend, migracoes, seeds e testes essenciais.

## Dependencias Entre Modulos

1. Base tecnica: monorepo, TypeScript, lint, formatacao, Docker, PostgreSQL, Prisma e health check.
2. Seguranca: usuarios, perfis, autenticacao, autorizacao e auditoria basica.
3. Cadastros de suporte: clientes, produtos, receitas, ingredientes e unidades.
4. Estoque: lotes, movimentacoes, ajustes, perdas e regras de disponibilidade.
5. Pedidos: orcamentos, itens, status, pagamentos basicos e historico.
6. Reservas e concorrencia: confirmacao transacional, reservas, liberacoes e consumo.
7. Compras e agenda: listas de compras, idas ao mercado, capacidade e agendas.
8. Calculo de disponibilidade: simulacao, data minima e datas condicionadas a compra.
9. Frontend operacional: telas dos fluxos principais, estados de erro, filtros e alertas.
10. Testes criticos: regras de estoque, reserva, concorrencia, data minima e fluxos de API.

## Fases de Implementacao

### Fase 1 - Preparacao estrutural

- [x] Ler completamente o `README.md`.
- [x] Criar `docs/IMPLEMENTATION_PLAN.md`.
- [x] Criar `docs/DECISIONS.md`.
- [x] Criar estrutura `backend/` e `frontend/`.
- [x] Configurar TypeScript estrito.
- [x] Configurar ESLint e Prettier.
- [x] Configurar Docker e Docker Compose com `postgres`, `backend` e `frontend`.
- [x] Configurar PostgreSQL e Prisma.
- [x] Criar `.env.example`.
- [x] Configurar Vitest e Supertest.
- [x] Criar `GET /api/health`.
- [x] Criar pagina inicial que consulta a saude da API.
- [x] Atualizar instrucoes do README sem apagar o planejamento original.
- [x] Executar validacoes disponiveis.

Validacoes realizadas nesta fase:

- `node --version`: disponivel.
- `docker --version`: disponivel, com aviso local de permissao ao ler `C:\Users\colac\.docker\config.json`.
- `docker compose config`: configuracao valida.
- `package.json`, `backend/package.json` e `frontend/package.json`: JSON valido.
- `node --check` em `frontend/eslint.config.js`, `frontend/tailwind.config.js`, `frontend/postcss.config.js` e `backend/eslint.config.mjs`: sintaxe valida.

Validacoes bloqueadas:

- `npm install`, `npm test`, `npm run typecheck`, `npm run lint` e `prisma generate` nao foram concluidos porque o acesso ao registry npm ficou indisponivel/time-out nesta execucao. O comando `npm ping` travou em `https://registry.npmjs.org/`.

### Fase 2 - Autenticacao e usuarios

- [x] Modelar usuarios, perfis e relacionamento usuario-perfil.
- [x] Criar migracoes e seed de perfis.
- [x] Criar usuario administrador inicial por seed.
- [x] Implementar login com bcrypt e JWT.
- [x] Implementar refresh token conforme decisao de armazenamento.
- [x] Implementar middlewares de autenticacao e autorizacao.
- [ ] Executar testes de login, usuario inativo, token expirado e permissao insuficiente.

Escopo implementado:

- Modelos Prisma: `User`, `Role`, `Permission`, `UserRole`, `RolePermission` e `AuthSession`.
- Migração SQL inicial de autenticação.
- Seed de perfis, permissoes e administrador de desenvolvimento.
- Endpoints: `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout` e `GET /api/auth/me`.
- Senhas e refresh tokens armazenados com hash bcrypt.
- JWT em cookies HTTP-only, sem persistencia de token no frontend.
- Middleware `authenticate` e `authorizeRoles`.
- Tela de login e rotas privadas no frontend.
- Testes unitarios do servico de autenticacao e JWT.
- Testes de integracao de login, `/auth/me`, usuario inativo e autorizacao por perfil.

Validacoes bloqueadas nesta execucao:

- `npm install` excedeu 240s sem gerar `node_modules` ou `package-lock.json`.
- `npm install --offline` falhou com `ENOTCACHED` porque o cache local nao possui as dependencias.
- `npm ping` para `https://registry.npmjs.org/` excedeu 60s mesmo com permissao elevada.
- `tsc` nao esta instalado globalmente.
- Docker daemon nao estava ativo, impedindo subir PostgreSQL e aplicar a migracao localmente.
- `npm test` falhou porque `vitest` nao esta instalado.
- `npm run typecheck` falhou porque `tsc` nao esta instalado.
- `npm run lint` falhou porque `eslint` nao esta instalado.
- Por esses bloqueios, `prisma generate`, migracao, seed e validacao completa do login ainda precisam ser executados.

### Fase 3 - Cadastros base

- [ ] Clientes com soft delete e busca por nome, telefone e e-mail.
- [ ] Produtos ativos/inativos e produtos personalizados em pedido.
- [ ] Ingredientes, unidades e conversoes basicas.
- [ ] Receitas versionadas e relacionamento com produtos.
- [ ] Testes de validacao, permissoes e integridade.

Implementacao criada nesta execucao, pendente de validacao em ambiente executavel:

- Modelos Prisma, migracao SQL e seed para clientes, produtos, receitas, versoes de receitas, ingredientes, unidades e conversoes.
- Repositories, services, controllers, rotas e validators Zod para os cadastros base.
- Permissoes novas: `customers:read`, `units:read` e `units:manage`.
- Testes unitarios de conversao de unidades.
- Teste de integracao cobrindo cliente, ingrediente, conversao, receita versionada e produto.
- Telas privadas para clientes, ingredientes/conversao, receitas/versionamento e produtos.

Validacoes bloqueadas nesta execucao:

- `npm install` excedeu 120s sem gerar `node_modules` ou `package-lock.json`.
- Docker daemon nao estava ativo, impedindo subir PostgreSQL e aplicar as migracoes.
- `npm test` falhou porque `vitest` nao esta instalado.
- `npm run typecheck` falhou porque `tsc` nao esta instalado.
- `npm run lint` falhou porque `eslint` nao esta instalado.

### Fase 4 - Estoque

- [x] Modelar estoque fisico, reservado e disponivel.
- [x] Implementar movimentacoes de entrada, ajuste, perda e compras.
- [x] Bloquear disponibilidade negativa.
- [x] Registrar auditoria em ajustes manuais.
- [x] Criar alertas de estoque baixo e validade.
- [x] Testar regras de disponibilidade e movimentacoes.

Implementacao criada nesta execucao, pendente de validacao em ambiente executavel:

- Modelos Prisma, migracao SQL e constraints para lotes, movimentacoes, fornecedores, listas de compras, itens e idas ao mercado.
- Saldo fisico e reservado em `ingredients`, com disponivel calculado pela API.
- Endpoints de estoque: consulta, alertas, lotes, movimentacoes, entrada, ajuste e perda.
- Transacoes com bloqueio de linha de ingrediente nas operacoes criticas.
- Testes unitarios e de integracao para disponibilidade, ajuste, perda, compra parcial e concorrencia.

### Fase 5 - Pedidos, reservas e concorrencia

- [x] Criar pedidos, itens, status e historico.
- [x] Implementar simulacao sem efeitos permanentes.
- [x] Implementar confirmacao transacional de pedido.
- [x] Evitar dupla reserva com transacao e bloqueio de linhas criticas.
- [x] Liberar reservas no cancelamento antes da producao.
- [x] Consumir reservas ao iniciar producao.
- [x] Testar concorrencia, cancelamento e reservas.

Implementacao criada nesta execucao, pendente de validacao em ambiente executavel:

- Modelos Prisma, migracao SQL e constraints para pedidos, itens, historico, reservas, capacidade e agenda de producao.
- Calculo de ingredientes a partir de produto, receita atual, rendimento, versao da receita e conversoes de unidade.
- Simulacao sem escrita permanente em pedido, estoque, reservas, agenda ou compras.
- Confirmacao transacional com bloqueio de pedido e ingredientes, reserva parcial/completa, faltas e lista automatica de compra.
- Cancelamento com liberacao de reservas, capacidade e vinculos automaticos de compra.
- Inicio de producao consome reservas, reduz saldo fisico/reservado e cria movimentacao `CONSUMPTION`.
- Reprocessamento automatico apos compras/alteracoes de estoque e endpoint manual.

### Fase 6 - Compras, capacidade e data minima

- [x] Gerar e atualizar listas de compras por faltas.
- [x] Agendar idas ao mercado e registrar compras manuais.
- [x] Reservar capacidade de producao.
- [x] Calcular data minima e diferenciar calculada, condicionada, confirmada e indisponivel.
- [x] Testar compras parciais, capacidade esgotada e data condicionada.

Observacao de auditoria: compras automaticas por pedido ja existem para faltas confirmadas; ainda faltam endpoints especificos de `shopping-requirements` e alertas de compra atrasada.

### Fase 7 - Frontend operacional

- [x] Login e layout autenticado.
- [ ] Dashboard operacional.
- [x] Telas de clientes, produtos, receitas, ingredientes, estoque, fornecedores e compras manuais.
- [x] Fluxo de novo pedido com simulacao.
- [ ] Agenda de producao, entregas e compras.
- [ ] Alertas, estados vazios, carregamento e erros.
- [ ] Testes de componentes e fluxos principais.

## Auditoria de 2026-06-22

Achados corrigidos nesta auditoria:

- Calculo de ingredientes agora considera `yieldQuantity` da versao da receita.
- Transicao para `IN_PRODUCTION` consome reservas em transacao, reduz estoque fisico/reservado, atualiza lotes e registra movimentacao de consumo vinculada ao pedido.
- Pedidos com reservas parciais ou faltantes nao podem ser liberados para producao.
- Itens automaticos de compra passam a atualizar item automatico aberto compativel em vez de duplicar linhas desnecessarias.
- Frontend de pedidos ganhou acoes para liberar producao, iniciar producao e marcar pronto.

Pendencias confirmadas:

- Pagamentos ainda nao foram implementados.
- Tarefas detalhadas de producao (`production_tasks`) ainda nao foram implementadas.
- Endpoints `GET /api/customers/:id/orders`, `POST /api/orders/:id/shopping-requirements`, `POST /api/reservations/:id/consume` e `POST /api/reservations/:id/release` ainda nao existem.
- Cancelamento apos inicio da producao segue bloqueado; a regra administrativa para esse caso ainda precisa ser detalhada.
- Testes de frontend ainda cobrem schemas, mas nao fluxos renderizados ou acessibilidade automatizada.
- Validacao executavel completa segue pendente enquanto dependencias npm e Docker local nao estiverem disponiveis.

## Pendencias e Ambiguidades

- Confirmar se o MVP sera apenas para uma confeitaria, sem multiplas filiais ou estoques.
- Definir politica final de refresh token e armazenamento no frontend.
- Definir capacidade diaria inicial e calendario de funcionamento.
- Definir regras de conversao para caixa e pacote por ingrediente.
- Definir se entrada financeira sera obrigatoria para confirmar pedido.
- Definir quem pode aprovar datas de risco ou pedidos condicionados a compra.
