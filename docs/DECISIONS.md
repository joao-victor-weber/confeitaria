# Decisoes Tecnicas

Este documento registra decisoes tomadas para manter a implementacao alinhada ao `README.md`. Requisitos principais nao devem ser alterados sem novo registro aqui.

## Decisoes da Fase 1

### 1. Estrutura do repositorio

- Decisao: usar monorepo simples com `backend/`, `frontend/` e `docker-compose.yml` na raiz.
- Justificativa: o README ja recomenda essa organizacao e ela e clara para uma equipe iniciante.
- Consequencia: cada aplicacao tem seus proprios scripts, configuracoes e `.env.example`, enquanto a raiz concentra Docker Compose e scripts agregadores.

### 2. Backend em camadas desde o inicio

- Decisao: criar pastas de `routes`, `controllers`, `services`, `repositories`, `validators`, `middlewares`, `config`, `database`, `errors`, `utils`, `types` e `jobs`.
- Justificativa: preserva a separacao entre HTTP, regras de negocio e acesso a dados exigida no README.
- Consequencia: mesmo o health check inicial ja segue rota, controller e service.

### 3. Prisma configurado sem tabelas de dominio na Fase 1

- Decisao: configurar Prisma e PostgreSQL, mas nao criar modelos de clientes, pedidos, receitas, estoque ou autenticacao nesta fase.
- Justificativa: a primeira tarefa pede explicitamente para nao implementar esses modulos ainda.
- Consequencia: migracoes reais de dominio comecam na fase seguinte. A pasta de migracoes fica preparada e o seed inicial e um no-op documentado.

### 4. Health check sem dependencia obrigatoria de banco

- Decisao: `GET /api/health` valida a disponibilidade do processo da API, sem consultar PostgreSQL.
- Justificativa: nesta fase ainda nao ha modelo de banco e o health check deve continuar util para diagnosticar API e CORS.
- Consequencia: o PostgreSQL possui health check proprio no Docker Compose. Um health check profundo de banco pode ser adicionado quando houver uso real do Prisma nas regras de negocio.

### 5. Stack frontend inicial

- Decisao: usar React, Vite, TypeScript, React Router, Axios, TanStack Query, React Hook Form, Zod, FullCalendar e Tailwind CSS.
- Justificativa: segue a recomendacao do README para o MVP e deixa as dependencias principais prontas sem criar telas ficticias.
- Consequencia: a primeira tela apenas consulta a saude da API; os fluxos operacionais serao adicionados em fases posteriores.

### 6. Validacao com Zod desde a configuracao

- Decisao: validar variaveis de ambiente do backend com Zod.
- Justificativa: antecipa o padrao obrigatorio de validacao sem criar validadores de dominio prematuros.
- Consequencia: falhas de configuracao aparecem na inicializacao da API.

### 7. Segredos e ambientes

- Decisao: versionar apenas `.env.example` com valores de desenvolvimento e placeholders.
- Justificativa: o README proibe gravar senhas, tokens ou segredos reais no repositorio.
- Consequencia: `.env` fica ignorado pelo Git e deve ser criado localmente a partir dos exemplos.

## Decisoes de Produto Assumidas para o MVP

Estas decisoes sao adotadas como base ate que a equipe confirme outro caminho:

- O MVP atende uma unica confeitaria.
- O MVP considera uma unica filial e um unico estoque.
- As unidades iniciais seguem o README: grama, quilograma, mililitro, litro, unidade, caixa, pacote e duzia.
- Conversoes automaticas iniciais ficam restritas a `kg <-> g`, `l <-> ml` e `duzia <-> unidade`; caixa e pacote exigirao regra por ingrediente.
- A reserva de ingredientes acontece na confirmacao do pedido.
- O consumo de ingredientes acontece ao iniciar a producao.
- A capacidade inicial sera modelada em minutos disponiveis por dia.
- Pedidos condicionados a compra poderao ser previstos, mas a confirmacao devera registrar claramente a dependencia e as permissoes ainda serao detalhadas.
- Pagamentos no MVP serao controle basico vinculado ao pedido, nao financeiro completo.

## Decisoes Pendentes

- Capacidade diaria inicial e dias/horarios reais de funcionamento.
- Politica de aprovacao para datas de risco.
- Obrigatoriedade de entrada financeira para confirmar pedido.
- Regras para substituicao de ingredientes e receitas modificadas por pedido.
- Processo de cancelamento apos inicio da producao e permissoes detalhadas.

## Decisoes da Fase 2

### 1. Sessao com cookies HTTP-only

- Decisao: armazenar `access_token` e `refresh_token` em cookies HTTP-only, `SameSite=Lax`, com `Secure` em producao.
- Justificativa: reduz exposicao a XSS porque o frontend nao acessa nem persiste JWT em `localStorage` ou `sessionStorage`.
- Consequencia: o frontend usa `withCredentials` nas chamadas HTTP e guarda apenas o usuario autenticado em cache de memoria via TanStack Query.

### 2. Refresh token rotativo com sessao persistida

- Decisao: criar tabela `auth_sessions` com hash bcrypt do refresh token e revogar a sessao antiga a cada renovacao.
- Justificativa: permite invalidar sessoes e reduz impacto de vazamento de refresh token.
- Consequencia: login cria uma sessao, refresh rotaciona a sessao e logout revoga a sessao atual quando possivel.

### 3. Perfis e permissoes como dados de banco

- Decisao: modelar `roles`, `permissions`, `user_roles` e `role_permissions`.
- Justificativa: o README pede perfis basicos agora e uma matriz de permissoes que crescera com os modulos futuros.
- Consequencia: os endpoints atuais usam autenticacao e o middleware de autorizacao por perfil; permissoes ficam disponiveis para as proximas fases.

### 4. Seed de desenvolvimento

- Decisao: seed cria perfis, permissoes e um administrador de desenvolvimento configuravel por `DEV_ADMIN_EMAIL`, `DEV_ADMIN_PASSWORD` e `DEV_ADMIN_NAME`.
- Justificativa: permite validar login local sem inserir usuario manualmente.
- Consequencia: os valores padrao sao placeholders de desenvolvimento e devem ser alterados em ambientes reais.

## Decisoes da Fase 3

### 1. Cadastros base sem estoque operacional

- Decisao: ingredientes possuem unidade padrao e limites de referencia, mas nao possuem saldo fisico, reservado ou disponivel nesta fase.
- Justificativa: o pedido atual proibiu implementar reserva de estoque, confirmacao de pedidos e calculo de data minima.
- Consequencia: movimentacoes, lotes, disponibilidade e reservas entram apenas na fase de estoque/pedidos.

### 2. Clientes com soft delete

- Decisao: desativacao de clientes usa `status = INACTIVE` e `deleted_at`, sem apagar fisicamente.
- Justificativa: o README exige preservar historico para dados ligados a pedidos futuros.
- Consequencia: listagens padrao ignoram registros com `deleted_at`.

### 3. Versionamento basico de receitas

- Decisao: `recipes` aponta para `current_version_id`, e cada alteracao de composicao cria uma nova linha em `recipe_versions`.
- Justificativa: receitas usadas historicamente nao devem ser alteradas de forma que modifique o passado.
- Consequencia: pedidos futuros poderao referenciar a versao especifica da receita quando o modulo de pedidos for implementado.

### 4. Conversoes de unidade

- Decisao: conversoes globais ficam em `unit_conversions`; caixa e pacote exigem regra por ingrediente em `ingredient_unit_conversions`.
- Justificativa: `kg/g`, `l/ml` e `duzia/unidade` sao universais, mas caixa e pacote variam por ingrediente.
- Consequencia: a API rejeita conversoes sem regra cadastrada com `INCOMPATIBLE_UNITS`.

## Decisoes da Fase 4

### 1. Quantidade reservada somente leitura

- Decisao: criar `reserved_quantity` em `ingredients`, mas nao criar endpoints de reserva nesta fase.
- Justificativa: o escopo atual proibe pedidos, confirmacao e reserva real de ingredientes.
- Consequencia: `availableQuantity = physicalQuantity - reservedQuantity` ja e calculado e protegido, mas `reservedQuantity` permanece `0` salvo cenarios de teste ate o modulo de pedidos.

### 2. Saldo fisico agregado no ingrediente

- Decisao: manter `physical_quantity` em `ingredients` como saldo agregado em unidade padrao do ingrediente, atualizado junto com lotes e movimentacoes.
- Justificativa: consultas de disponibilidade precisam ser simples e rapidas, enquanto os lotes preservam rastreabilidade e validade.
- Consequencia: entrada, perda, ajuste e compra usam transacao para manter agregado, lote e historico consistentes.

### 3. Compras manuais antes de compras automaticas

- Decisao: implementar listas de compras manuais, idas ao mercado e conclusao de compras, sem gerar listas automaticamente a partir de pedidos.
- Justificativa: pedidos, faltas calculadas e data minima ainda nao fazem parte desta fase.
- Consequencia: compras parciais ja atualizam estoque e pendencias, e a geracao automatica fica para a fase de pedidos/reservas.

## Decisoes da Fase 5

### 1. Formula inicial de ingredientes do pedido

- Decisao: calcular ingredientes como `(quantidade do item / rendimento da receita) * fator do produto na receita * quantidade do ingrediente na receita`, convertendo para a unidade padrao do ingrediente.
- Justificativa: os produtos ja possuem `quantityFactor` e receitas versionadas; isso permite rastrear a versao usada sem criar personalizacoes de receita nesta fase.
- Consequencia: customizacoes finas de receita por pedido ficam para fase futura, mas o pedido grava `recipeVersionId` e snapshot basico.

### 2. Confirmacao com reserva parcial condicionada a compra

- Decisao: permitir confirmar pedido com ingredientes faltantes quando houver compra planejada; o sistema reserva o que existe, registra a falta e cria item automatico de compra.
- Justificativa: o README diferencia data confirmada e data prevista condicionada a compra.
- Consequencia: pedidos condicionados ficam com `deliveryDateStatus = CONDITIONED_TO_PURCHASE` ate o reprocessamento conseguir completar as reservas.

### 3. Capacidade diaria inicial

- Decisao: criar `production_capacity_days` com 480 minutos de segunda a sabado e domingo fechado.
- Justificativa: a capacidade real ainda esta pendente; o README exige considerar capacidade diaria e horarios de funcionamento.
- Consequencia: a data minima usa esse calendario padrao ate que a confeitaria informe a capacidade real.

### 4. Reprocessamento apos estoque e compras

- Decisao: reprocessar pedidos confirmados com reservas parciais apos entradas, ajustes, perdas e conclusao de compras, alem do endpoint manual.
- Justificativa: compras e alteracoes de estoque devem atualizar pedidos dependentes.
- Consequencia: novas quantidades disponiveis podem completar reservas pendentes e promover a data de condicionada para confirmada.

### 5. Consumo ao iniciar producao

- Decisao: ao mudar pedido de `AWAITING_PRODUCTION` para `IN_PRODUCTION`, consumir todas as reservas completas em transacao serializavel.
- Justificativa: o README define que confirmar pedido reserva ingredientes, mas o estoque fisico deve sair somente quando a producao iniciar.
- Consequencia: o consumo reduz `physical_quantity` e `reserved_quantity`, baixa lotes validos por ordem de validade/criacao, marca reservas como `CONSUMED` e registra movimentacao `CONSUMPTION` vinculada ao pedido.
