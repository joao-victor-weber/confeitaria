# Amor e biscoito - Sistema Web de Gestão de Confeitaria

Documentação inicial para o planejamento do sistema web da confeitaria **Amor e biscoito**.

Este README descreve a visão do produto, regras de negócio, arquitetura, banco de dados, API REST, telas, segurança, testes, Docker e etapas de desenvolvimento. A linguagem foi pensada para ajudar uma equipe com desenvolvedores iniciantes a entender o projeto e começar a implementação com segurança.

## Sumário

- [1. Visão geral](#1-visão-geral)
- [2. Objetivos](#2-objetivos)
- [3. Escopo do produto](#3-escopo-do-produto)
- [4. Tecnologias](#4-tecnologias)
- [5. Identidade visual](#5-identidade-visual)
- [6. Perfis de usuário](#6-perfis-de-usuário)
- [7. Autenticação e acesso](#7-autenticação-e-acesso)
- [8. Arquitetura da aplicação](#8-arquitetura-da-aplicação)
- [9. Regras de negócio](#9-regras-de-negócio)
- [10. Banco de dados](#10-banco-de-dados)
- [11. API REST](#11-api-rest)
- [12. Frontend](#12-frontend)
- [13. Estrutura de pastas](#13-estrutura-de-pastas)
- [14. Docker e ambiente](#14-docker-e-ambiente)
- [15. Variáveis de ambiente](#15-variáveis-de-ambiente)
- [16. Segurança](#16-segurança)
- [17. Logs e auditoria](#17-logs-e-auditoria)
- [18. Testes](#18-testes)
- [19. Requisitos não funcionais](#19-requisitos-não-funcionais)
- [20. Roadmap](#20-roadmap)
- [21. Instruções de execução](#21-instruções-de-execução)
- [22. Decisões pendentes](#22-decisões-pendentes)
- [23. Checklist de desenvolvimento](#23-checklist-de-desenvolvimento)

## 1. Visão geral

O sistema da **Amor e biscoito** será usado para administrar a rotina operacional de uma confeitaria. Ele deve centralizar informações que hoje poderiam ficar espalhadas em cadernos, planilhas, mensagens e agendas.

O sistema deverá apoiar a gestão de:

- Clientes.
- Pedidos.
- Agenda de produção.
- Agenda de entregas.
- Produtos.
- Receitas.
- Ingredientes.
- Estoque.
- Reservas de ingredientes.
- Listas de compras.
- Idas ao mercado.
- Pagamentos.
- Alertas.
- Usuários.
- Notificações.
- Capacidade de produção.

O objetivo principal é permitir que a confeitaria organize pedidos, controle ingredientes, calcule automaticamente o que precisa ser comprado e determine a primeira data possível para produzir e entregar cada pedido.

## 2. Objetivos

O sistema deverá permitir:

- Cadastrar, consultar, editar e desativar clientes.
- Cadastrar produtos vendidos e produtos personalizados.
- Cadastrar receitas e relacioná-las com produtos.
- Cadastrar ingredientes e controlar unidades de medida.
- Controlar entradas, saídas, perdas, ajustes e consumo do estoque.
- Cadastrar pedidos com produtos, quantidades, datas, pagamento e observações.
- Simular disponibilidade antes de confirmar um pedido.
- Calcular ingredientes necessários para cada pedido.
- Reservar ingredientes para pedidos confirmados.
- Identificar ingredientes faltantes.
- Gerar listas de compras automaticamente.
- Agendar idas ao mercado.
- Atualizar estoque após compras.
- Organizar agenda de produção e entrega.
- Evitar conflitos de capacidade de produção.
- Calcular a data mínima possível para entrega.
- Informar quando uma entrega depende de uma compra futura.
- Controlar pagamentos básicos.
- Exibir alertas e indicadores em um dashboard.

## 3. Escopo do produto

### 3.1 MVP

A primeira versão deverá priorizar o fluxo central da confeitaria:

- Login.
- Perfis básicos de acesso.
- Clientes.
- Produtos.
- Receitas.
- Ingredientes.
- Estoque.
- Pedidos.
- Simulação de disponibilidade.
- Reserva de ingredientes.
- Cálculo de data mínima.
- Agenda de produção.
- Agenda de entrega.
- Lista automática de compras.
- Agenda de idas ao mercado.
- Registro de compras.
- Alertas de estoque baixo.
- Docker Compose.
- Migrações.
- Seeds.
- Testes essenciais.

### 3.2 Fora do MVP

Estas funcionalidades são importantes, mas não precisam entrar na primeira entrega:

- Portal do cliente.
- Pedidos online.
- Integração com WhatsApp.
- Aplicativo móvel.
- Relatórios financeiros avançados.
- Integração com nota fiscal.
- Roteirização de entregas.
- Inteligência para sugestão de compras.
- Múltiplas filiais.
- Múltiplos estoques.

### 3.3 Sugestões futuras

Sugestões devem ser tratadas como evolução, não como requisito obrigatório inicial:

- Redis para filas, cache e controle de tarefas.
- Envio de notificações por e-mail, WhatsApp ou push.
- Integração com Google Calendar.
- Comparação de preços por fornecedor.
- Previsão de consumo com base no histórico.
- Cálculo de margem de lucro por produto.

## 4. Tecnologias

### 4.1 Frontend

Stack obrigatória:

- React.
- Vite.
- TypeScript.
- React Router.
- Axios ou Fetch API.
- Biblioteca para formulários.
- Biblioteca para validação.
- Biblioteca ou componente de calendário.
- Solução de estilos justificada.

Bibliotecas recomendadas:

| Necessidade | Recomendação | Motivo |
| --- | --- | --- |
| Formulários | React Hook Form | Leve, performático e comum no ecossistema React |
| Validação | Zod | Permite reaproveitar schemas no frontend e backend |
| HTTP | Axios | Interceptadores facilitam autenticação e tratamento de erro |
| Estado do servidor | TanStack Query | Cache, loading, retry e invalidação de dados |
| Estado local global | Zustand | Simples para preferências, sessão e filtros globais |
| Calendário | FullCalendar ou React Big Calendar | Bons recursos para visualizações diária, semanal e mensal |
| Notificações | Sonner ou React Toastify | Feedback rápido para ações do usuário |
| Componentes | Radix UI ou shadcn/ui | Acessibilidade e boa base de componentes |
| Testes | Vitest, Testing Library e Playwright | Testes unitários, de componentes e ponta a ponta |
| Estilos | Tailwind CSS ou CSS Modules | Tailwind acelera UI consistente; CSS Modules reduz dependências |

Recomendação para o MVP: **React + Vite + TypeScript + React Router + Axios + TanStack Query + React Hook Form + Zod + Tailwind CSS**.

### 4.2 Backend

Stack obrigatória:

- Node.js.
- Express.
- TypeScript.
- API REST.
- JWT para autenticação.
- bcrypt para hash de senhas.
- Validação das requisições.
- Tratamento centralizado de erros.
- Organização em camadas.

Camadas recomendadas:

- **Routes:** definem os caminhos da API.
- **Controllers:** recebem requisições e retornam respostas.
- **Services:** concentram regras de negócio.
- **Repositories:** acessam o banco de dados.
- **Validators:** validam entradas com Zod.
- **Middlewares:** autenticação, permissões, erros e logs.
- **Config:** variáveis e configurações da aplicação.
- **Utils:** funções auxiliares reutilizáveis.

Bibliotecas recomendadas:

| Necessidade | Recomendação |
| --- | --- |
| Servidor HTTP | Express |
| ORM | Prisma |
| Validação | Zod |
| Hash de senha | bcrypt |
| JWT | jsonwebtoken |
| Segurança HTTP | Helmet |
| Rate limiting | express-rate-limit |
| Logs | Pino ou Winston |
| Testes unitários | Vitest |
| Testes de integração | Supertest |

### 4.3 Banco de dados

Stack obrigatória:

- PostgreSQL.
- PostgreSQL executado em Docker.
- Docker Compose.
- Volumes para persistência.
- Migrações.
- Seeds.
- Variáveis de ambiente.

Ferramentas recomendadas:

- **Prisma ORM:** facilita modelagem, migrações e consultas tipadas.
- **PostgreSQL:** robusto para transações, integridade e concorrência.
- **Docker Compose:** padroniza ambiente local.

### 4.4 Alternativas possíveis

| Alternativa | Quando considerar | Diferença principal |
| --- | --- | --- |
| Fastify no lugar de Express | API com foco maior em performance | Mais rápido, porém menos familiar para iniciantes |
| TypeORM no lugar de Prisma | Equipe já conhece Active Record/Data Mapper | Mais flexível em alguns casos, menos simples no início |
| CSS Modules no lugar de Tailwind | Projeto com design mais controlado por CSS tradicional | Menos classes no HTML, mais arquivos de estilo |

## 5. Identidade visual

A interface da **Amor e biscoito** deverá transmitir:

- Elegância.
- Delicadeza.
- Organização.
- Aparência artesanal.
- Profissionalismo.
- Facilidade de uso.

### 5.1 Paleta inicial

| Uso | Cor | Hex |
| --- | --- | --- |
| Rosa principal | Rosa confeitaria | `#D94F8A` |
| Rosa claro | Rosa suave | `#FCE4EF` |
| Dourado principal | Dourado elegante | `#C99A2E` |
| Dourado escuro | Dourado para contraste | `#8A6718` |
| Branco | Branco puro | `#FFFFFF` |
| Fundo | Fundo quente discreto | `#FFF8FB` |
| Texto principal | Grafite | `#2B2528` |
| Texto secundário | Cinza rosado | `#6F5F66` |
| Sucesso | Verde | `#2E7D5B` |
| Aviso | Âmbar | `#B7791F` |
| Erro | Vermelho | `#C0392B` |
| Informação | Azul | `#2F6FA3` |

### 5.2 Diretrizes visuais

- Usar dourado com moderação, principalmente em detalhes, ícones, bordas finas e estados especiais.
- Garantir contraste suficiente entre texto e fundo.
- Evitar texto dourado sobre fundo branco quando o contraste ficar baixo.
- Usar estados de foco visíveis para teclado.
- Priorizar componentes claros, limpos e previsíveis.
- Em telas operacionais, preferir densidade organizada em vez de áreas decorativas grandes.
- Garantir boa experiência em computador, tablet e celular.

## 6. Perfis de usuário

### 6.1 Administrador

Pode:

- Gerenciar usuários.
- Alterar configurações.
- Visualizar todas as informações.
- Criar, editar e excluir ou desativar registros.
- Aprovar pedidos.
- Alterar estoque.
- Gerenciar receitas.
- Gerenciar compras.
- Visualizar informações financeiras.
- Visualizar logs e auditoria.

Limitações:

- Deve informar motivo em ajustes manuais de estoque.
- Não deve apagar dados históricos importantes; deve usar desativação ou cancelamento.

### 6.2 Confeiteiro

Pode:

- Visualizar pedidos confirmados.
- Visualizar agenda de produção.
- Atualizar status de produção.
- Consultar receitas.
- Consultar ingredientes.
- Registrar consumo de ingredientes.
- Informar perdas.
- Confirmar conclusão da produção.
- Visualizar alertas relacionados ao estoque.

Limitações:

- Não deve alterar valores financeiros.
- Não deve gerenciar usuários.
- Não deve confirmar pedidos sem permissão específica.
- Não deve editar dados comerciais do cliente, salvo observações operacionais permitidas.

### 6.3 Atendente

Pode:

- Cadastrar clientes.
- Criar pedidos.
- Editar pedidos antes da produção.
- Consultar datas disponíveis.
- Consultar a data mínima de entrega.
- Registrar pagamentos.
- Visualizar agenda de entregas.
- Consultar status dos pedidos.

Limitações:

- Não deve alterar receitas.
- Não deve fazer ajuste manual de estoque.
- Não deve modificar pedidos após início da produção, exceto observações permitidas.
- Não deve acessar logs técnicos ou configurações administrativas.

### 6.4 Matriz resumida de permissões

| Módulo | Administrador | Confeiteiro | Atendente |
| --- | --- | --- | --- |
| Usuários | Total | Sem acesso | Sem acesso |
| Clientes | Total | Consulta limitada | Criar, editar e consultar |
| Produtos | Total | Consultar | Consultar |
| Receitas | Total | Consultar | Consultar limitada |
| Ingredientes | Total | Consultar e registrar consumo/perda | Consulta limitada |
| Estoque | Total | Consumo e perda | Consulta limitada |
| Pedidos | Total | Produção | Criar e acompanhar |
| Compras | Total | Consulta | Criar sugestão ou consulta |
| Pagamentos | Total | Sem acesso | Registrar e consultar |
| Dashboard | Total | Operacional | Atendimento |
| Logs | Total | Sem acesso | Sem acesso |

## 7. Autenticação e acesso

O sistema deverá possuir:

- Cadastro de usuários.
- Login.
- Logout.
- JWT.
- Proteção de rotas.
- Controle de acesso por perfil.
- Hash seguro de senhas.
- Expiração de sessão.
- Refresh token, recomendado para manter sessão sem expor senha.
- Recuperação de senha como funcionalidade futura.
- Registro de último acesso.
- Bloqueio temporário após várias tentativas inválidas.

### 7.1 Fluxo recomendado

1. Usuário envia e-mail e senha.
2. Backend valida os dados.
3. Backend busca usuário ativo.
4. Backend compara senha usando bcrypt.
5. Backend gera access token curto e refresh token.
6. Frontend salva token de forma segura conforme estratégia definida.
7. Rotas protegidas exigem token válido.
8. Middlewares validam perfil antes de chamar o controller.

### 7.2 Regras de acesso

- Usuário inativo não pode acessar o sistema.
- Senha nunca deve ser retornada pela API.
- Tokens expirados devem retornar erro `401`.
- Usuário sem permissão deve receber erro `403`.
- Tentativas inválidas devem ser registradas.
- Após muitas tentativas inválidas, a conta pode ser bloqueada temporariamente.

## 8. Arquitetura da aplicação

### 8.1 Visão geral

Arquitetura recomendada para o MVP:

```text
frontend React
  -> API REST Express
      -> controllers
      -> services
      -> repositories
      -> Prisma ORM
          -> PostgreSQL
```

O frontend conversa apenas com a API. O backend concentra regras de negócio e controla o acesso ao banco.

### 8.2 Organização em camadas

```text
Requisição HTTP
  -> Route
  -> Middleware de autenticação/permissão
  -> Validator
  -> Controller
  -> Service
  -> Repository
  -> Banco de dados
  -> Resposta HTTP
```

Responsabilidades:

- **Controller:** transforma HTTP em chamada de serviço.
- **Service:** aplica regras de negócio, transações e validações complexas.
- **Repository:** executa consultas no banco.
- **Validator:** valida formato da entrada.
- **Middleware:** autenticação, autorização, logs e erros.

### 8.3 Módulos principais

- Auth.
- Users.
- Customers.
- Products.
- Recipes.
- Ingredients.
- Inventory.
- Orders.
- Reservations.
- Production Schedule.
- Shopping Lists.
- Shopping Trips.
- Payments.
- Notifications.
- Dashboard.
- Audit Logs.

## 9. Regras de negócio

### 9.1 Clientes

Cada cliente poderá possuir:

- Identificador.
- Nome.
- Telefone.
- E-mail.
- CPF opcional.
- Data de nascimento opcional.
- Endereço.
- Complemento.
- Cidade.
- Estado.
- CEP.
- Observações.
- Preferências.
- Restrições alimentares.
- Histórico de pedidos.
- Data de criação.
- Data da última atualização.

O sistema deverá permitir:

- Criar cliente.
- Editar cliente.
- Consultar cliente.
- Pesquisar cliente por nome, telefone ou e-mail.
- Visualizar histórico de pedidos.
- Desativar cliente.
- Identificar clientes recorrentes.

Regras:

- Telefone deve ser obrigatório para contato.
- CPF deve ser opcional.
- Cliente com pedidos antigos não deve ser apagado fisicamente.
- Cliente desativado não deve aparecer como opção principal em novos pedidos.

### 9.2 Produtos

Cada produto vendido poderá possuir:

- Nome.
- Categoria.
- Descrição.
- Tamanho.
- Peso.
- Sabor.
- Tipo de massa.
- Tipo de recheio.
- Tipo de cobertura.
- Número de porções.
- Preço base.
- Receita principal.
- Receitas complementares.
- Tempo estimado de produção.
- Nível de complexidade.
- Imagem.
- Status ativo ou inativo.

O sistema deverá permitir produtos personalizados.

Um pedido poderá conter:

- Produtos cadastrados.
- Produtos personalizados.
- Variações de tamanho.
- Sabores diferentes.
- Recheios diferentes.
- Decorações especiais.
- Mensagens personalizadas.
- Restrições alimentares.

Regras:

- Produto inativo não deve ser oferecido em novos pedidos.
- Produto personalizado deve guardar descrição detalhada no item do pedido.
- O preço final pode ser diferente do preço base quando houver personalização.
- Produtos relacionados a pedidos antigos não devem ser apagados fisicamente.

### 9.3 Pedidos

Cada pedido deverá possuir:

- Número identificador.
- Cliente.
- Produtos.
- Quantidade.
- Data de criação.
- Data solicitada pelo cliente.
- Data mínima calculada.
- Data prevista.
- Data confirmada.
- Data de início da produção.
- Data de conclusão da produção.
- Data e horário da entrega.
- Tipo de entrega.
- Endereço de entrega.
- Forma de retirada.
- Responsável.
- Valor total.
- Valor da entrada.
- Saldo restante.
- Forma de pagamento.
- Status do pagamento.
- Status do pedido.
- Prioridade.
- Observações.
- Detalhes de decoração.
- Restrições alimentares.
- Receitas relacionadas.
- Tempo estimado de produção.
- Dependência de compra.
- Capacidade de produção reservada.
- Ingredientes reservados.
- Ingredientes faltantes.

Status previstos:

- Orçamento.
- Aguardando confirmação.
- Confirmado.
- Aguardando compra.
- Aguardando produção.
- Em produção.
- Em finalização.
- Pronto.
- Saiu para entrega.
- Entregue.
- Cancelado.

### 9.4 Mudança de status do pedido

| Status atual | Próximo status comum | Quem pode alterar | Observação |
| --- | --- | --- | --- |
| Orçamento | Aguardando confirmação | Atendente, Administrador | Sem reservar estoque definitivamente |
| Aguardando confirmação | Confirmado | Administrador, Atendente autorizado | Cria reservas e agenda capacidade |
| Confirmado | Aguardando compra | Sistema, Administrador | Quando há faltas dependentes de compra |
| Confirmado | Aguardando produção | Sistema, Administrador | Quando há ingredientes e capacidade |
| Aguardando compra | Aguardando produção | Sistema, Administrador | Após compra suficiente |
| Aguardando produção | Em produção | Confeiteiro, Administrador | Pode consumir reservas |
| Em produção | Em finalização | Confeiteiro, Administrador | Etapa opcional |
| Em finalização | Pronto | Confeiteiro, Administrador | Produção concluída |
| Pronto | Saiu para entrega | Atendente, Administrador | Para entrega própria |
| Saiu para entrega | Entregue | Atendente, Administrador | Finaliza pedido |
| Qualquer antes de produção | Cancelado | Atendente, Administrador | Libera reservas |
| Em produção ou depois | Cancelado | Administrador | Deve registrar motivo e tratar consumo/perdas |

### 9.5 Bloqueios após início da produção

Depois que o pedido entrar em produção, o sistema deve bloquear:

- Alteração de produtos.
- Alteração de quantidades.
- Alteração de receitas relacionadas.
- Alteração de data que impacte produção sem aprovação.
- Cancelamento simples sem motivo.
- Liberação automática de ingredientes já consumidos.

Ainda poderá permitir:

- Observações internas.
- Atualização de status.
- Registro de perdas.
- Ajustes financeiros autorizados.
- Alteração de entrega com aprovação administrativa.

### 9.6 Cancelamento de pedidos

Pedido cancelado antes da produção:

- Libera reservas de ingredientes.
- Libera capacidade de produção.
- Recalcula lista de compras.
- Mantém histórico.
- Pode gerar reembolso se houver pagamento.

Pedido cancelado durante ou após produção:

- Não deve liberar ingredientes já consumidos.
- Deve registrar motivo.
- Deve registrar perdas, sobras ou descarte.
- Deve exigir permissão de administrador.
- Deve manter auditoria completa.

### 9.7 Agenda de produção e entrega

A agenda deverá permitir:

- Visualização diária.
- Visualização semanal.
- Visualização mensal.
- Filtro por status.
- Filtro por responsável.
- Filtro por tipo de atividade.
- Visualização de produção.
- Visualização de entrega.
- Visualização de compras.
- Identificação de conflitos.
- Identificação de atrasos.
- Identificação de pedidos prioritários.
- Alertas de entregas próximas.
- Alertas de produção atrasada.
- Cadastro de tarefas.
- Definição de responsáveis.

O sistema deverá diferenciar:

- Data de início da produção.
- Data em que ingredientes precisam estar disponíveis.
- Data prevista de conclusão.
- Data de entrega.
- Horário de entrega.
- Horário de retirada.

### 9.8 Capacidade de produção

Mesmo com ingredientes suficientes, o sistema não deve permitir uma data de entrega se a capacidade de produção estiver esgotada.

Fatores possíveis:

- Horas de trabalho disponíveis por dia.
- Quantidade máxima de pedidos por dia.
- Tempo estimado de cada receita.
- Complexidade dos produtos.
- Número de funcionários.
- Funcionários disponíveis.
- Equipamentos necessários.
- Capacidade dos equipamentos.
- Tempo de forno.
- Tempo de refrigeração.
- Tempo de descanso.
- Tempo de decoração.
- Horário de funcionamento.
- Dias de folga.
- Feriados.
- Pedidos já confirmados.

Regra simples para o MVP:

```text
capacidade disponível do dia =
  horas de produção configuradas para o dia
  - horas já reservadas por pedidos confirmados
```

Um pedido só pode ser confirmado em uma data se:

```text
tempo estimado do pedido <= capacidade disponível no período necessário
```

Exemplo:

```text
Capacidade diária: 8 horas
Pedidos já confirmados: 5 horas
Capacidade restante: 3 horas
Novo pedido: 4 horas
Resultado: não cabe neste dia
```

Forma avançada para versões futuras:

- Separar capacidade por pessoa.
- Separar capacidade por equipamento.
- Considerar etapas paralelas.
- Considerar forno, geladeira, bancada e decoração.
- Considerar habilidades dos funcionários.
- Considerar prioridade e encaixes.

### 9.9 Receitas

Cada receita deverá possuir:

- Identificador.
- Nome.
- Categoria.
- Descrição.
- Ingredientes.
- Quantidade de cada ingrediente.
- Unidade de medida.
- Etapas do preparo.
- Tempo de preparo.
- Tempo de forno.
- Tempo de refrigeração.
- Tempo de descanso.
- Rendimento.
- Unidade do rendimento.
- Custo aproximado.
- Imagem opcional.
- Observações.
- Versão.
- Autor.
- Data de criação.
- Data da última atualização.
- Status ativo ou inativo.

O sistema deverá permitir:

- Criar receita.
- Visualizar receita.
- Editar receita.
- Duplicar receita.
- Arquivar receita.
- Pesquisar receita.
- Filtrar por categoria.
- Ajustar ingredientes pelo rendimento.
- Calcular custo.
- Relacionar receita com produtos.
- Manter histórico básico.
- Restaurar versões anteriores futuramente.

Regra importante:

Receitas usadas em pedidos antigos não devem ser alteradas de forma que modifiquem o histórico do pedido.

Estratégia recomendada:

- Manter tabela `recipes` com dados principais.
- Manter tabela `recipe_versions` para cada versão relevante.
- Ao confirmar um pedido, gravar o `recipeVersionId` usado.
- Para dados críticos, guardar também um snapshot dos ingredientes no item do pedido ou em tabela própria.

### 9.10 Ingredientes e unidades

Cada ingrediente deverá possuir:

- Identificador.
- Nome.
- Categoria.
- Unidade padrão.
- Quantidade atual.
- Quantidade reservada.
- Quantidade disponível.
- Quantidade mínima.
- Quantidade ideal.
- Preço médio.
- Último preço pago.
- Fornecedor preferencial.
- Local de armazenamento.
- Data de validade.
- Número do lote.
- Status.
- Data de criação.
- Data da última atualização.

Unidades permitidas inicialmente:

- Grama.
- Quilograma.
- Mililitro.
- Litro.
- Unidade.
- Caixa.
- Pacote.
- Dúzia.

Conversões compatíveis:

```text
1 kg = 1000 g
1 l = 1000 ml
1 dúzia = 12 unidades
```

Regras:

- O sistema não deve converter unidades incompatíveis automaticamente.
- Grama e quilograma são compatíveis.
- Mililitro e litro são compatíveis.
- Unidade, caixa e pacote só devem ser convertidos se houver regra cadastrada para o ingrediente.
- Toda conversão usada em pedido ou estoque deve ser registrada de forma rastreável.

### 9.11 Estoque

O estoque deverá registrar:

- Entrada.
- Saída.
- Reserva.
- Liberação de reserva.
- Consumo.
- Ajuste.
- Perda.
- Vencimento.
- Devolução.
- Compra.
- Correção manual.

Cada movimentação deverá registrar:

- Ingrediente.
- Tipo.
- Quantidade.
- Unidade.
- Usuário responsável.
- Data e horário.
- Pedido relacionado.
- Compra relacionada.
- Motivo.
- Quantidade anterior.
- Quantidade posterior.
- Observações.

Quantidade disponível:

```text
quantidade disponível = quantidade física - quantidade reservada
```

Regras:

- O sistema não deve permitir quantidade disponível negativa.
- Ajustes manuais devem exigir motivo.
- Ajustes manuais devem gerar auditoria.
- Ingrediente vencido não deve ser usado em novos pedidos.
- Ingrediente próximo do vencimento deve gerar alerta.
- Estoque baixo deve gerar alerta.

### 9.12 Reserva de ingredientes

Quando um pedido for confirmado, o sistema deverá reservar os ingredientes disponíveis.

A reserva impede que os mesmos ingredientes sejam considerados disponíveis para outros pedidos.

Status de reserva:

- Pendente.
- Parcial.
- Completa.
- Aguardando compra.
- Consumida.
- Cancelada.
- Liberada.

Cada reserva deverá registrar:

- Pedido.
- Ingrediente.
- Quantidade necessária.
- Quantidade reservada.
- Quantidade faltante.
- Unidade.
- Status.
- Data de criação.
- Data de atualização.
- Data de consumo.
- Data de liberação.

Fluxo recomendado:

```text
pedido confirmado
  -> calcular ingredientes necessários
  -> abrir transação
  -> bloquear linhas de estoque envolvidas
  -> verificar quantidade disponível
  -> criar reservas completas ou parciais
  -> atualizar quantidade reservada
  -> atualizar lista de compras se houver falta
  -> reservar capacidade de produção
  -> registrar histórico
  -> confirmar transação
```

### 9.13 Quando descontar estoque

Regra recomendada:

- Ao confirmar pedido: reservar.
- Ao iniciar produção: consumir ou iniciar consumo.
- Ao cancelar antes da produção: liberar.
- Ao registrar perdas: criar movimentação específica.

Por que não descontar ao confirmar?

- O ingrediente ainda está fisicamente no estoque.
- O pedido pode ser cancelado antes da produção.
- A reserva já impede que outro pedido use a mesma quantidade.

Por que consumir ao iniciar produção?

- Representa melhor o momento em que o ingrediente sai do estoque físico.
- Permite registrar perdas reais durante a execução.
- Mantém o estoque mais fiel à operação.

### 9.14 Integração entre pedidos, receitas e estoque

Regras:

1. Cada produto deve estar relacionado a uma ou mais receitas.
2. Cada receita deve informar os ingredientes necessários.
3. A quantidade do pedido altera proporcionalmente os ingredientes.
4. O rendimento da receita deve ser considerado.
5. O sistema calcula a quantidade total necessária.
6. O sistema desconta o que já está reservado.
7. O sistema identifica o que está disponível.
8. O sistema identifica o que está faltando.
9. O sistema mostra ingredientes faltantes.
10. Os ingredientes faltantes podem ser enviados para uma lista de compras.
11. A confirmação do pedido cria reservas.
12. O início ou conclusão da produção consome as reservas.

Exemplo de cálculo:

```text
Receita rende: 10 unidades
Pedido solicita: 25 unidades
Fator de escala: 25 / 10 = 2,5

Receita usa 200 g de chocolate
Pedido precisa 200 g * 2,5 = 500 g de chocolate
```

### 9.15 Simulação de pedido

Enquanto o atendente estiver cadastrando o pedido, o sistema deve apenas simular a disponibilidade.

A simulação calcula:

- Ingredientes necessários.
- Ingredientes disponíveis.
- Ingredientes reservados.
- Ingredientes faltantes.
- Quantidade a comprar.
- Próxima compra.
- Capacidade de produção.
- Data mínima.
- Datas alternativas.
- Dependências.
- Alertas.

A simulação não deve:

- Reservar ingredientes definitivamente.
- Descontar estoque.
- Criar pedido confirmado.
- Bloquear a agenda.
- Criar movimentação definitiva.
- Alterar a lista de compras definitivamente.

Dados temporários podem ser usados, desde que tenham expiração e não sejam tratados como reserva real.

### 9.16 Cálculo inteligente da data mínima de entrega

Durante o cadastro do pedido, o sistema deverá calcular automaticamente a primeira data possível para produção e entrega.

O cálculo deverá considerar:

- Produtos solicitados.
- Quantidades.
- Receitas relacionadas.
- Rendimento das receitas.
- Ingredientes necessários.
- Quantidade física do estoque.
- Quantidade já reservada.
- Quantidade disponível.
- Ingredientes faltantes.
- Próximas compras.
- Data de entrada prevista dos ingredientes.
- Tempo de produção.
- Tempo de forno.
- Tempo de descanso.
- Tempo de refrigeração.
- Tempo de decoração.
- Capacidade diária.
- Pedidos já confirmados.
- Horário de funcionamento.
- Dias sem funcionamento.
- Feriados.
- Disponibilidade dos funcionários.
- Prazo de entrega ou retirada.

Fluxo esperado:

```text
produtos do pedido
  -> receitas relacionadas
  -> ingredientes necessários
  -> estoque disponível
  -> ingredientes faltantes
  -> próxima compra
  -> capacidade de produção
  -> data de início da produção
  -> data de conclusão
  -> data mínima de entrega
```

Algoritmo simplificado para o MVP:

```text
1. Calcular ingredientes do pedido.
2. Verificar estoque disponível.
3. Se houver falta, encontrar a primeira compra prevista que cubra a falta.
4. Definir a primeira data em que todos os ingredientes estarão disponíveis.
5. Calcular horas totais de produção.
6. Procurar na agenda o primeiro conjunto de dias com capacidade suficiente.
7. Somar prazos de descanso, refrigeração, finalização e entrega.
8. Retornar a data mínima e os motivos.
```

### 9.17 Pedido com ingredientes disponíveis

Quando todos os ingredientes estiverem disponíveis, o sistema deverá:

1. Calcular ingredientes necessários.
2. Consultar quantidade disponível.
3. Verificar agenda.
4. Verificar capacidade de produção.
5. Calcular tempo total.
6. Identificar a primeira data possível.
7. Informar a data mínima.
8. Bloquear datas anteriores.
9. Permitir escolha de data posterior.
10. Reservar ingredientes apenas após confirmação.
11. Reservar capacidade de produção após confirmação.

Exemplo:

```text
Data atual: 10 de julho
Ingredientes disponíveis: sim
Tempo estimado de produção: 2 dias
Primeira data com capacidade: 12 de julho

Data mínima de entrega: 12 de julho
Status da data: disponível para confirmação
```

### 9.18 Pedido sem ingredientes suficientes

Quando não houver ingredientes suficientes, o sistema deverá:

1. Identificar cada ingrediente faltante.
2. Calcular a quantidade faltante.
3. Consultar a próxima compra agendada.
4. Verificar se essa compra ocorre antes da produção.
5. Associar os ingredientes à lista de compras.
6. Calcular a primeira data possível após entrada dos ingredientes.
7. Verificar capacidade de produção após a compra.
8. Informar que a data depende da compra.

Exemplo:

```text
Data atual: 10 de julho
Ingrediente faltante: chocolate
Quantidade faltante: 2,5 kg
Próxima compra: 14 de julho
Tempo de produção: 2 dias
Primeira capacidade após compra: 15 de julho

Data mínima de entrega: 16 de julho
Status da data: condicionada à compra
```

Mensagem sugerida para o atendente:

```text
A primeira data prevista para entrega é 16 de julho.

Motivos:
- Faltam 2,5 kg de chocolate.
- A próxima compra está agendada para 14 de julho.
- O pedido necessita de 2 dias de produção.
- A agenda possui capacidade a partir de 15 de julho.

A data ainda depende da conclusão da compra.
```

### 9.19 Compras e idas ao mercado

O sistema deverá permitir:

- Gerar lista de compras a partir de ingredientes faltantes.
- Agrupar faltas de vários pedidos.
- Informar quantidade necessária.
- Informar quantidade já prevista em compra.
- Agendar ida ao mercado.
- Registrar compra concluída.
- Atualizar estoque após compra.
- Recalcular pedidos dependentes.

Regras:

- Uma lista de compras pode atender vários pedidos.
- Um item de compra pode estar associado a vários pedidos.
- Compra parcial deve manter pendência do restante.
- Compra atrasada deve gerar alerta em pedidos dependentes.
- Concluir compra deve criar movimentações de entrada no estoque.

### 9.20 Alertas e notificações

O sistema deverá alertar sobre:

- Estoque abaixo do mínimo.
- Estoque abaixo da quantidade ideal.
- Ingrediente próximo do vencimento.
- Ingrediente vencido.
- Pedido sem ingredientes suficientes.
- Reserva incompleta.
- Compra insuficiente.
- Compra atrasada.
- Produção atrasada.
- Entrega próxima.
- Falta de capacidade.
- Pagamento pendente.

No MVP, as notificações podem ser exibidas dentro do sistema. Futuramente, considerar e-mail, WhatsApp, push e integração com calendário.

### 9.21 Pagamentos

Cada pedido poderá possuir:

- Valor total.
- Desconto.
- Entrada.
- Parcelas.
- Saldo.
- Forma de pagamento.
- Data de pagamento.
- Status.
- Comprovante.
- Observações.

Status possíveis:

- Pendente.
- Parcial.
- Pago.
- Atrasado.
- Cancelado.
- Reembolsado.

Regras:

- Pedido pode ser confirmado com pagamento parcial, se a confeitaria permitir.
- Reembolso deve gerar registro no histórico.
- Alterações financeiras devem exigir permissão adequada.
- Comprovantes podem ser funcionalidade futura se houver upload de arquivos.

## 10. Banco de dados

### 10.1 Convenções

- Chaves primárias: `id`.
- Datas: `created_at`, `updated_at`, `deleted_at`.
- Soft delete para dados com histórico.
- Valores monetários em `Decimal`, nunca `Float`.
- Quantidades com precisão decimal.
- Enums para status principais.
- Índices em chaves estrangeiras e campos usados em busca.
- Transações em confirmação de pedido, reserva, consumo e compra.

### 10.2 Diagrama textual simplificado

```text
users
  -> user_roles
      -> roles

customers
  -> addresses
  -> orders
      -> order_items
          -> products
              -> product_recipes
                  -> recipes
                      -> recipe_versions
                          -> recipe_ingredients
                              -> ingredients
      -> order_status_history
      -> inventory_reservations
      -> production_schedule
      -> payments

ingredients
  -> inventory_batches
  -> inventory_movements
  -> inventory_reservations
  -> shopping_list_items

shopping_lists
  -> shopping_list_items
      -> shopping_item_orders
  -> shopping_trips
      -> shopping_trip_items

production_capacity
  -> production_schedule
      -> production_tasks

notifications
audit_logs
```

### 10.3 Tabelas iniciais

| Tabela | Finalidade | Principais colunas | PK | FKs | Índices e restrições |
| --- | --- | --- | --- | --- | --- |
| `users` | Usuários do sistema | `name`, `email`, `password_hash`, `status`, `last_login_at` | `id` | - | `email` único; índice por `status` |
| `roles` | Perfis de acesso | `name`, `description` | `id` | - | `name` único |
| `user_roles` | Relação usuário-perfil | `user_id`, `role_id` | `id` | `user_id`, `role_id` | único por `user_id` + `role_id` |
| `customers` | Clientes | `name`, `phone`, `email`, `cpf`, `birth_date`, `notes`, `status` | `id` | - | índice por `name`, `phone`, `email`; CPF único quando informado |
| `addresses` | Endereços de clientes e entregas | `customer_id`, `street`, `number`, `city`, `state`, `zip_code` | `id` | `customer_id` | índice por `customer_id` |
| `orders` | Pedidos | `number`, `customer_id`, `status`, `payment_status`, `requested_delivery_at`, `minimum_delivery_at`, `confirmed_delivery_at`, `total_amount` | `id` | `customer_id`, `responsible_user_id` | `number` único; índices por status e datas |
| `order_items` | Itens do pedido | `order_id`, `product_id`, `quantity`, `unit_price`, `total_price`, `custom_description`, `recipe_snapshot` | `id` | `order_id`, `product_id` | índice por `order_id` |
| `order_status_history` | Histórico de status | `order_id`, `from_status`, `to_status`, `changed_by`, `reason` | `id` | `order_id`, `changed_by` | índice por `order_id` e `created_at` |
| `products` | Produtos vendidos | `name`, `category`, `description`, `base_price`, `production_time_minutes`, `complexity`, `status` | `id` | - | índice por `name`, `category`, `status` |
| `product_recipes` | Relação produto-receita | `product_id`, `recipe_id`, `recipe_role`, `quantity_factor` | `id` | `product_id`, `recipe_id` | único por produto, receita e papel |
| `recipes` | Receitas principais | `name`, `category`, `description`, `current_version_id`, `status` | `id` | `current_version_id` | índice por `name`, `category`, `status` |
| `recipe_versions` | Versões de receitas | `recipe_id`, `version`, `instructions`, `yield_quantity`, `yield_unit`, `cost_amount`, `created_by` | `id` | `recipe_id`, `created_by` | único por `recipe_id` + `version` |
| `recipe_ingredients` | Ingredientes da versão da receita | `recipe_version_id`, `ingredient_id`, `quantity`, `unit` | `id` | `recipe_version_id`, `ingredient_id` | índice por receita e ingrediente |
| `ingredients` | Cadastro de ingredientes | `name`, `category`, `default_unit`, `current_quantity`, `reserved_quantity`, `minimum_quantity`, `ideal_quantity`, `average_price`, `status` | `id` | `preferred_supplier_id` | índice por `name`, `category`, `status` |
| `ingredient_units` | Conversões específicas | `ingredient_id`, `from_unit`, `to_unit`, `factor` | `id` | `ingredient_id` | único por ingrediente e conversão |
| `inventory_batches` | Lotes e validade | `ingredient_id`, `quantity`, `unit`, `expires_at`, `lot_number`, `storage_location` | `id` | `ingredient_id` | índice por validade e ingrediente |
| `inventory_movements` | Movimentações do estoque | `ingredient_id`, `type`, `quantity`, `unit`, `previous_quantity`, `new_quantity`, `reason`, `user_id`, `order_id`, `shopping_trip_id` | `id` | `ingredient_id`, `user_id`, `order_id`, `shopping_trip_id` | índice por ingrediente, tipo e data |
| `inventory_reservations` | Reservas de ingredientes | `order_id`, `ingredient_id`, `required_quantity`, `reserved_quantity`, `missing_quantity`, `unit`, `status` | `id` | `order_id`, `ingredient_id` | índice por pedido, ingrediente e status |
| `suppliers` | Fornecedores | `name`, `phone`, `email`, `notes`, `status` | `id` | - | índice por nome |
| `shopping_lists` | Listas de compras | `status`, `planned_date`, `created_by`, `notes` | `id` | `created_by` | índice por status e data |
| `shopping_list_items` | Itens da lista | `shopping_list_id`, `ingredient_id`, `quantity`, `unit`, `status` | `id` | `shopping_list_id`, `ingredient_id` | índice por lista e ingrediente |
| `shopping_item_orders` | Associação compra-pedido | `shopping_list_item_id`, `order_id`, `quantity` | `id` | `shopping_list_item_id`, `order_id` | evita duplicidade por item e pedido |
| `shopping_trips` | Idas ao mercado | `shopping_list_id`, `scheduled_at`, `completed_at`, `status`, `responsible_user_id` | `id` | `shopping_list_id`, `responsible_user_id` | índice por data e status |
| `shopping_trip_items` | Itens comprados | `shopping_trip_id`, `ingredient_id`, `planned_quantity`, `purchased_quantity`, `unit`, `unit_price` | `id` | `shopping_trip_id`, `ingredient_id` | índice por compra |
| `production_capacity` | Capacidade diária | `date`, `available_minutes`, `reserved_minutes`, `notes` | `id` | - | `date` único |
| `production_schedule` | Agenda de produção | `order_id`, `scheduled_date`, `start_at`, `end_at`, `reserved_minutes`, `status`, `responsible_user_id` | `id` | `order_id`, `responsible_user_id` | índice por data e status |
| `production_tasks` | Tarefas de produção | `schedule_id`, `title`, `status`, `start_at`, `end_at`, `responsible_user_id` | `id` | `schedule_id`, `responsible_user_id` | índice por agenda e responsável |
| `payments` | Pagamentos | `order_id`, `amount`, `method`, `status`, `paid_at`, `notes` | `id` | `order_id` | índice por pedido e status |
| `notifications` | Notificações internas | `user_id`, `type`, `title`, `message`, `read_at`, `entity_type`, `entity_id` | `id` | `user_id` | índice por usuário e leitura |
| `audit_logs` | Auditoria | `user_id`, `action`, `entity`, `entity_id`, `old_data`, `new_data`, `ip_address` | `id` | `user_id` | índice por entidade, usuário e data |

### 10.4 Regras de integridade

- Usar chaves estrangeiras para manter relacionamentos consistentes.
- Criar campos únicos para e-mail de usuário, número do pedido e nomes de perfis.
- Criar índices para buscas frequentes.
- Usar soft delete em clientes, produtos, receitas e usuários.
- Não apagar pedidos finalizados.
- Registrar `created_at` e `updated_at` em todas as tabelas principais.
- Usar transações para operações que alteram pedido, estoque, reserva, compra e agenda.
- Evitar estoque negativo com validação no service e, quando possível, constraints no banco.
- Evitar dupla reserva usando transação e bloqueio de linha.
- Registrar auditoria para operações sensíveis.

### 10.5 Concorrência e dupla reserva

Problema:

```text
Duas pessoas tentam confirmar pedidos ao mesmo tempo usando o mesmo ingrediente.
```

Solução recomendada:

1. Abrir transação.
2. Buscar ingredientes envolvidos com bloqueio de linha.
3. Recalcular disponibilidade dentro da transação.
4. Criar reservas.
5. Atualizar quantidade reservada.
6. Confirmar transação.

Com Prisma, pode ser necessário usar transações interativas e, em casos críticos, SQL bruto controlado para bloqueio específico no PostgreSQL.

### 10.6 Transação de confirmação de pedido

A confirmação de pedido deverá incluir, quando aplicável:

- Criação ou atualização do pedido.
- Reserva dos ingredientes.
- Reserva da capacidade.
- Atualização da lista de compras.
- Criação de histórico.
- Criação de notificações.

Se qualquer etapa falhar, a transação deve ser revertida.

## 11. API REST

### 11.1 Padrão de resposta

Resposta de sucesso:

```json
{
  "data": {},
  "message": "Operação realizada com sucesso."
}
```

Resposta de erro:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dados inválidos.",
    "details": []
  }
}
```

Principais códigos:

- `400`: erro de validação ou regra de negócio.
- `401`: não autenticado.
- `403`: sem permissão.
- `404`: recurso não encontrado.
- `409`: conflito de concorrência ou duplicidade.
- `500`: erro interno.

### 11.2 Autenticação

| Método | Caminho | Finalidade | Perfil | Entrada | Resposta | Erros |
| --- | --- | --- | --- | --- | --- | --- |
| `POST` | `/api/auth/login` | Login | Público | E-mail e senha | Tokens e usuário | `401` |
| `POST` | `/api/auth/logout` | Logout | Autenticado | Refresh token | Confirmação | `401` |
| `POST` | `/api/auth/refresh` | Renovar token | Autenticado | Refresh token | Novo access token | `401` |
| `GET` | `/api/auth/me` | Perfil atual | Autenticado | - | Usuário atual | `401` |

### 11.3 Usuários

| Método | Caminho | Finalidade | Perfil autorizado |
| --- | --- | --- | --- |
| `GET` | `/api/users` | Listar usuários | Administrador |
| `POST` | `/api/users` | Criar usuário | Administrador |
| `GET` | `/api/users/:id` | Consultar usuário | Administrador |
| `PATCH` | `/api/users/:id` | Atualizar usuário | Administrador |
| `PATCH` | `/api/users/:id/deactivate` | Desativar usuário | Administrador |
| `PUT` | `/api/users/:id/roles` | Atualizar permissões | Administrador |

### 11.4 Clientes

| Método | Caminho | Finalidade | Perfil autorizado |
| --- | --- | --- | --- |
| `GET` | `/api/customers` | Listar e pesquisar clientes | Administrador, Atendente |
| `POST` | `/api/customers` | Criar cliente | Administrador, Atendente |
| `GET` | `/api/customers/:id` | Consultar cliente | Administrador, Atendente |
| `PATCH` | `/api/customers/:id` | Atualizar cliente | Administrador, Atendente |
| `GET` | `/api/customers/:id/orders` | Histórico do cliente | Administrador, Atendente |
| `PATCH` | `/api/customers/:id/deactivate` | Desativar cliente | Administrador |

### 11.5 Produtos

| Método | Caminho | Finalidade | Perfil autorizado |
| --- | --- | --- | --- |
| `GET` | `/api/products` | Listar produtos | Todos autenticados |
| `POST` | `/api/products` | Criar produto | Administrador |
| `GET` | `/api/products/:id` | Consultar produto | Todos autenticados |
| `PATCH` | `/api/products/:id` | Atualizar produto | Administrador |
| `PATCH` | `/api/products/:id/deactivate` | Desativar produto | Administrador |

### 11.6 Receitas

| Método | Caminho | Finalidade | Perfil autorizado |
| --- | --- | --- | --- |
| `GET` | `/api/recipes` | Listar receitas | Administrador, Confeiteiro |
| `POST` | `/api/recipes` | Criar receita | Administrador |
| `GET` | `/api/recipes/:id` | Consultar receita | Administrador, Confeiteiro |
| `PATCH` | `/api/recipes/:id` | Criar nova versão ou editar metadados | Administrador |
| `POST` | `/api/recipes/:id/duplicate` | Duplicar receita | Administrador |
| `POST` | `/api/recipes/:id/scale` | Calcular rendimento | Administrador, Confeiteiro |
| `GET` | `/api/recipes/:id/versions` | Histórico de versões | Administrador |

### 11.7 Ingredientes

| Método | Caminho | Finalidade | Perfil autorizado |
| --- | --- | --- | --- |
| `GET` | `/api/ingredients` | Listar ingredientes | Todos autenticados |
| `POST` | `/api/ingredients` | Criar ingrediente | Administrador |
| `GET` | `/api/ingredients/:id` | Consultar ingrediente | Todos autenticados |
| `PATCH` | `/api/ingredients/:id` | Atualizar ingrediente | Administrador |
| `POST` | `/api/ingredients/:id/convert` | Converter unidade compatível | Administrador, Confeiteiro |

### 11.8 Estoque

| Método | Caminho | Finalidade | Perfil autorizado |
| --- | --- | --- | --- |
| `GET` | `/api/inventory` | Consultar estoque | Todos autenticados |
| `GET` | `/api/inventory/alerts` | Alertas de estoque | Todos autenticados |
| `POST` | `/api/inventory/movements` | Registrar movimentação | Administrador, Confeiteiro limitado |
| `POST` | `/api/inventory/adjustments` | Ajuste manual | Administrador |
| `POST` | `/api/inventory/losses` | Registrar perda | Administrador, Confeiteiro |
| `GET` | `/api/inventory/batches` | Listar lotes | Administrador, Confeiteiro |
| `POST` | `/api/inventory/batches` | Criar lote | Administrador |

### 11.9 Pedidos

| Método | Caminho | Finalidade | Perfil autorizado |
| --- | --- | --- | --- |
| `POST` | `/api/orders/availability` | Simular disponibilidade | Administrador, Atendente |
| `POST` | `/api/orders/delivery-date/calculate` | Calcular data mínima | Administrador, Atendente |
| `GET` | `/api/orders/available-dates` | Consultar datas disponíveis | Administrador, Atendente |
| `GET` | `/api/orders` | Listar pedidos | Todos autenticados com filtro por perfil |
| `POST` | `/api/orders` | Criar pedido/orçamento | Administrador, Atendente |
| `GET` | `/api/orders/:id` | Consultar pedido | Todos autenticados com permissão |
| `PATCH` | `/api/orders/:id` | Atualizar pedido | Administrador, Atendente antes da produção |
| `POST` | `/api/orders/:id/confirm` | Confirmar pedido | Administrador, Atendente autorizado |
| `POST` | `/api/orders/:id/cancel` | Cancelar pedido | Administrador, Atendente antes da produção |
| `POST` | `/api/orders/:id/status` | Alterar status | Conforme matriz de status |

O endpoint de simulação não deve alterar definitivamente:

- Estoque.
- Reservas.
- Agenda.
- Pedido.
- Lista de compras.

### 11.10 Reservas

| Método | Caminho | Finalidade | Perfil autorizado |
| --- | --- | --- | --- |
| `GET` | `/api/orders/:id/reservations` | Consultar reservas do pedido | Todos autenticados com permissão |
| `POST` | `/api/orders/:id/reservations` | Criar ou recalcular reservas | Administrador |
| `DELETE` | `/api/orders/:id/reservations` | Liberar reservas | Administrador |
| `POST` | `/api/reservations/:id/consume` | Consumir reserva | Administrador, Confeiteiro |
| `POST` | `/api/reservations/:id/release` | Liberar reserva | Administrador |

### 11.11 Agenda

| Método | Caminho | Finalidade | Perfil autorizado |
| --- | --- | --- | --- |
| `GET` | `/api/schedule/production` | Agenda de produção | Todos autenticados |
| `GET` | `/api/schedule/deliveries` | Agenda de entregas | Administrador, Atendente |
| `GET` | `/api/schedule/capacity` | Capacidade por data | Administrador, Atendente |
| `POST` | `/api/schedule/tasks` | Criar tarefa | Administrador, Confeiteiro |
| `PATCH` | `/api/schedule/tasks/:id` | Atualizar tarefa | Administrador, Confeiteiro responsável |

### 11.12 Compras

| Método | Caminho | Finalidade | Perfil autorizado |
| --- | --- | --- | --- |
| `GET` | `/api/shopping-lists` | Listar compras | Administrador, Atendente |
| `POST` | `/api/shopping-lists` | Criar lista | Administrador, Atendente |
| `POST` | `/api/orders/:id/shopping-requirements` | Gerar necessidades do pedido | Administrador, Atendente |
| `GET` | `/api/shopping-trips` | Listar idas ao mercado | Administrador, Atendente |
| `POST` | `/api/shopping-trips` | Agendar ida | Administrador |
| `POST` | `/api/shopping-trips/:id/complete` | Concluir compra e atualizar estoque | Administrador |

### 11.13 Pagamentos

| Método | Caminho | Finalidade | Perfil autorizado |
| --- | --- | --- | --- |
| `GET` | `/api/orders/:id/payments` | Listar pagamentos do pedido | Administrador, Atendente |
| `POST` | `/api/orders/:id/payments` | Registrar pagamento | Administrador, Atendente |
| `PATCH` | `/api/payments/:id` | Atualizar pagamento | Administrador |
| `POST` | `/api/payments/:id/refund` | Registrar reembolso | Administrador |

### 11.14 Dashboard e notificações

| Método | Caminho | Finalidade | Perfil autorizado |
| --- | --- | --- | --- |
| `GET` | `/api/dashboard` | Resumo geral | Todos autenticados com dados por perfil |
| `GET` | `/api/notifications` | Listar notificações | Autenticado |
| `PATCH` | `/api/notifications/:id/read` | Marcar como lida | Autenticado |

### 11.15 Exemplo de resposta da simulação

```json
{
  "available": false,
  "requestedDeliveryDate": "2026-07-12",
  "minimumDeliveryDate": "2026-07-16",
  "dateStatus": "CONDITIONAL",
  "productionTimeHours": 12,
  "ingredients": {
    "available": [
      {
        "ingredientId": 1,
        "name": "Farinha",
        "required": 2000,
        "available": 5000,
        "unit": "g"
      }
    ],
    "missing": [
      {
        "ingredientId": 2,
        "name": "Chocolate",
        "required": 3000,
        "available": 500,
        "missing": 2500,
        "unit": "g"
      }
    ]
  },
  "nextShoppingTrip": {
    "date": "2026-07-14",
    "status": "PLANNED"
  },
  "warnings": [
    "A data depende da compra de 2,5 kg de chocolate.",
    "A entrega ainda não está garantida."
  ]
}
```

## 12. Frontend

### 12.1 Telas planejadas

| Tela | Finalidade | Informações e ações principais | Permissões | Estados |
| --- | --- | --- | --- | --- |
| Login | Acessar o sistema | E-mail, senha, entrar, erro de credenciais | Público | Carregando, erro, bloqueado |
| Dashboard | Resumo operacional | Pedidos do dia, alertas, estoque baixo, entregas próximas | Todos com visão por perfil | Carregando, vazio, erro |
| Agenda | Visão unificada | Produção, entrega, compras, filtros | Todos com restrição | Carregando, sem eventos, erro |
| Calendário de produção | Planejar produção | Tarefas, responsáveis, status | Admin, Confeiteiro | Conflito, atraso, vazio |
| Calendário de entregas | Planejar entregas | Horários, endereços, status | Admin, Atendente | Entrega próxima, atraso |
| Calendário de compras | Planejar mercado | Compras previstas, itens, responsáveis | Admin, Atendente | Compra atrasada, vazio |
| Lista de clientes | Encontrar clientes | Busca, filtros, criar, editar | Admin, Atendente | Sem resultados |
| Cadastro de cliente | Criar/editar cliente | Dados pessoais, endereço, preferências | Admin, Atendente | Validação, salvando |
| Histórico do cliente | Ver relacionamento | Pedidos anteriores, valores, observações | Admin, Atendente | Sem histórico |
| Lista de pedidos | Acompanhar pedidos | Status, datas, cliente, pagamento | Todos com filtros por perfil | Sem pedidos, erro |
| Novo pedido | Criar orçamento ou pedido | Cliente, produtos, data, pagamento | Admin, Atendente | Simulando, validação |
| Simulação de pedido | Ver disponibilidade | Ingredientes, faltas, data mínima, alertas | Admin, Atendente | Sem disponibilidade |
| Detalhes do pedido | Acompanhar pedido | Itens, status, reservas, pagamentos, histórico | Todos com permissão | Carregando, erro |
| Edição do pedido | Ajustar antes da produção | Produtos, datas, observações | Admin, Atendente antes da produção | Bloqueado após produção |
| Produtos | Gerenciar catálogo | Nome, categoria, preço, receita | Admin edita; demais consultam | Sem produtos |
| Receitas | Gerenciar receitas | Ingredientes, preparo, versões | Admin edita; confeiteiro consulta | Sem receitas |
| Cadastro de receita | Criar versão | Ingredientes, rendimento, etapas | Admin | Validação |
| Histórico de receitas | Consultar versões | Versões, autor, data | Admin | Sem versões |
| Ingredientes | Gerenciar ingredientes | Unidade, mínimo, ideal, fornecedor | Admin edita; demais consultam | Estoque baixo |
| Estoque | Ver saldo | Físico, reservado, disponível | Todos com restrição | Alertas |
| Lotes | Controlar validade | Lote, validade, local | Admin, Confeiteiro | Vencido, próximo |
| Movimentações | Auditar estoque | Entradas, saídas, perdas, ajustes | Admin | Sem movimentações |
| Reservas | Ver reservas | Pedido, ingrediente, status | Admin, Confeiteiro | Reserva incompleta |
| Alertas | Central de avisos | Estoque, validade, compras, atrasos | Todos com restrição | Sem alertas |
| Lista de compras | Comprar faltas | Itens, quantidades, pedidos relacionados | Admin, Atendente | Compra parcial |
| Idas ao mercado | Planejar compras | Data, responsável, conclusão | Admin | Atrasada |
| Pagamentos | Controlar recebimentos | Entrada, saldo, status | Admin, Atendente | Pendente, atrasado |
| Usuários | Gerenciar acessos | Nome, e-mail, perfil, status | Admin | Sem usuários |
| Configurações | Ajustar regras | Capacidade, horários, feriados | Admin | Salvando, erro |

### 12.2 Interface de cadastro do pedido

Durante o cadastro, a interface deverá exibir:

- Cliente.
- Produtos.
- Quantidades.
- Receitas relacionadas.
- Data solicitada.
- Data mínima.
- Datas alternativas.
- Tempo de produção.
- Capacidade disponível.
- Ingredientes necessários.
- Ingredientes disponíveis.
- Ingredientes reservados.
- Ingredientes faltantes.
- Quantidade a comprar.
- Próxima compra.
- Dependências.
- Alertas.
- Valor.
- Status da data.

A interface deverá permitir:

- Simular novamente.
- Alterar quantidade.
- Alterar produto.
- Alterar data.
- Criar uma nova compra.
- Adicionar faltas à lista.
- Confirmar pedido.
- Salvar como orçamento.
- Cancelar cadastro.

### 12.3 Componentes reutilizáveis

- `AppHeader`.
- `Sidebar`.
- `CalendarView`.
- `CustomerForm`.
- `OrderForm`.
- `ProductSelector`.
- `RecipeSelector`.
- `IngredientsTable`.
- `InventorySummary`.
- `AvailabilityIndicator`.
- `StatusBadge`.
- `AlertCard`.
- `ConfirmModal`.
- `ShoppingList`.
- `OrderTimeline`.
- `CapacityIndicator`.
- `FinancialSummary`.
- `PaginatedTable`.
- `FiltersBar`.
- `SearchInput`.
- `ToastProvider`.

### 12.4 Acessibilidade e responsividade

- Todos os campos devem ter label.
- Estados de erro devem ser claros.
- Botões devem ter foco visível.
- Cores não devem ser a única forma de transmitir status.
- Tabelas grandes devem ter alternativa responsiva.
- Calendários devem ser utilizáveis em telas menores.
- Fluxos críticos devem pedir confirmação.

## 13. Estrutura de pastas

### 13.1 Backend

```text
backend/
├── src/
│   ├── config/
│   ├── controllers/
│   ├── services/
│   ├── repositories/
│   ├── routes/
│   ├── middlewares/
│   ├── validators/
│   ├── database/
│   ├── utils/
│   ├── errors/
│   ├── types/
│   ├── jobs/
│   ├── app.ts
│   └── server.ts
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── tests/
├── Dockerfile
├── package.json
├── tsconfig.json
└── .env.example
```

Responsabilidades:

| Pasta | Responsabilidade |
| --- | --- |
| `config` | Configurações de ambiente, banco, JWT e CORS |
| `controllers` | Entrada HTTP e saída da API |
| `services` | Regras de negócio |
| `repositories` | Acesso ao banco |
| `routes` | Declaração de rotas |
| `middlewares` | Autenticação, autorização, erros e logs |
| `validators` | Schemas Zod |
| `database` | Cliente Prisma e utilitários de banco |
| `utils` | Funções auxiliares |
| `errors` | Classes de erro |
| `types` | Tipos TypeScript compartilhados |
| `jobs` | Tarefas assíncronas futuras |
| `prisma` | Schema, migrações e seed |
| `tests` | Testes unitários e integração |

### 13.2 Frontend

```text
frontend/
├── src/
│   ├── assets/
│   ├── components/
│   ├── pages/
│   ├── layouts/
│   ├── routes/
│   ├── services/
│   ├── hooks/
│   ├── contexts/
│   ├── stores/
│   ├── types/
│   ├── utils/
│   ├── styles/
│   ├── validators/
│   ├── tests/
│   ├── App.tsx
│   └── main.tsx
├── public/
├── Dockerfile
├── package.json
├── tsconfig.json
├── vite.config.ts
└── .env.example
```

Responsabilidades:

| Pasta | Responsabilidade |
| --- | --- |
| `assets` | Imagens, ícones e arquivos estáticos |
| `components` | Componentes reutilizáveis |
| `pages` | Telas completas |
| `layouts` | Estruturas de página autenticada e pública |
| `routes` | Configuração de rotas |
| `services` | Cliente HTTP e chamadas de API |
| `hooks` | Hooks reutilizáveis |
| `contexts` | Contextos React, se necessários |
| `stores` | Estados globais com Zustand |
| `types` | Tipos TypeScript |
| `utils` | Formatadores e helpers |
| `styles` | Estilos globais e tokens |
| `validators` | Schemas de validação |
| `tests` | Testes de frontend |

## 14. Docker e ambiente

### 14.1 Serviços planejados

O `docker-compose.yml` deverá planejar:

- `postgres`.
- `backend`.
- `frontend`.

Futuramente:

- `redis`.
- Serviço de tarefas.
- Proxy reverso.
- Nginx.

### 14.2 Exemplo de Dockerfile do backend

```dockerfile
FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

RUN npx prisma generate
RUN npm run build

EXPOSE 3000

CMD ["npm", "run", "start"]
```

### 14.3 Exemplo de Dockerfile do frontend

```dockerfile
FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 5173

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
```

### 14.4 Exemplo de Docker Compose

```yaml
services:
  postgres:
    image: postgres:16-alpine
    container_name: amor-e-biscoito-postgres
    restart: unless-stopped
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: confeitaria
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres -d confeitaria"]
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    build:
      context: ./backend
    container_name: amor-e-biscoito-backend
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
    environment:
      NODE_ENV: development
      PORT: 3000
      DATABASE_URL: postgresql://postgres:postgres@postgres:5432/confeitaria
      JWT_SECRET: change_me
      CORS_ORIGIN: http://localhost:5173
    ports:
      - "3000:3000"

  frontend:
    build:
      context: ./frontend
    container_name: amor-e-biscoito-frontend
    restart: unless-stopped
    depends_on:
      - backend
    environment:
      VITE_API_BASE_URL: http://localhost:3000/api
    ports:
      - "5173:5173"

volumes:
  postgres_data:
```

### 14.5 Migrações e seeds

Migrações:

```bash
cd backend
npx prisma migrate dev
```

Seeds:

```bash
cd backend
npx prisma db seed
```

Em ambiente Docker, as migrações podem ser executadas manualmente no container do backend ou em um job específico.

## 15. Variáveis de ambiente

Exemplo de `.env.example` sem credenciais reais:

```env
NODE_ENV=development
PORT=3000

DATABASE_URL=postgresql://postgres:postgres@postgres:5432/confeitaria

JWT_SECRET=change_me
JWT_EXPIRES_IN=1h
REFRESH_TOKEN_SECRET=change_me
REFRESH_TOKEN_EXPIRES_IN=7d

CORS_ORIGIN=http://localhost:5173

VITE_API_BASE_URL=http://localhost:3000/api
```

Regras:

- Segredos reais não devem ser enviados ao Git.
- Cada ambiente deve ter seus próprios valores.
- `JWT_SECRET` e `REFRESH_TOKEN_SECRET` devem ser fortes em produção.
- `.env` deve ficar no `.gitignore`.

## 16. Segurança

Recomendações obrigatórias:

- Usar bcrypt para hash de senhas.
- Usar JWT com expiração curta.
- Usar refresh token se a experiência exigir sessão persistente.
- Proteger rotas por autenticação.
- Controlar ações por perfil.
- Validar entradas com Zod.
- Sanitizar dados quando necessário.
- Usar Prisma com consultas parametrizadas.
- Proteger contra SQL Injection.
- Proteger contra XSS no frontend.
- Configurar CORS.
- Usar Helmet.
- Usar rate limiting em login e rotas sensíveis.
- Registrar logs de ações importantes.
- Centralizar tratamento de erros.
- Nunca expor segredos.
- Usar cookies seguros se tokens forem armazenados em cookies.
- Registrar auditoria em operações sensíveis.
- Usar transações em operações críticas.
- Tratar concorrência em estoque e reservas.
- Planejar backups.
- Considerar LGPD.

Evitar retornar:

- Senhas.
- Hashes de senha.
- Tokens em logs.
- Segredos.
- Informações internas desnecessárias.
- Stack traces em produção.

### 16.1 LGPD

O sistema armazenará dados pessoais de clientes. Portanto:

- Coletar apenas dados necessários.
- Restringir acesso por perfil.
- Permitir correção de dados.
- Evitar exposição em logs.
- Proteger backups.
- Definir política de retenção.
- Ter cuidado especial com CPF, endereço e telefone.

## 17. Logs e auditoria

O sistema deverá registrar ações importantes:

- Login.
- Tentativa de login inválida.
- Criação de pedido.
- Confirmação de pedido.
- Cancelamento.
- Alteração de data.
- Alteração de receita.
- Ajuste de estoque.
- Perda.
- Reserva.
- Liberação.
- Compra concluída.
- Alteração de pagamento.
- Mudança de permissão.

Cada log poderá possuir:

- Usuário.
- Ação.
- Entidade.
- Identificador.
- Data.
- Dados anteriores.
- Dados novos.
- Endereço IP.
- Observação.

Regras:

- Logs não devem conter senha, token ou segredo.
- Auditoria deve ser consultável apenas por administrador.
- Alterações manuais de estoque sempre exigem motivo.

## 18. Testes

### 18.1 Testes unitários

Testar:

- Cálculo de ingredientes.
- Conversão de unidades.
- Cálculo de reservas.
- Cálculo de faltas.
- Cálculo de quantidade a comprar.
- Cálculo de capacidade.
- Cálculo da data mínima.
- Regras de cancelamento.
- Regras de estoque.
- Mudança de status de pedido.

### 18.2 Testes de integração

Testar:

- Autenticação.
- Clientes.
- Pedidos.
- Receitas.
- Estoque.
- Reservas.
- Compras.
- Pagamentos.
- Permissões.

Casos importantes:

- Dois pedidos tentando reservar o mesmo ingrediente.
- Pedido alterado após confirmação.
- Compra parcial.
- Ingrediente vencido.
- Cancelamento antes da produção.
- Cancelamento após início da produção.
- Falta de capacidade.
- Data dependente de compra.
- Compra atrasada.
- Estoque ajustado manualmente.

### 18.3 Testes do frontend

Testar:

- Formulários.
- Validação.
- Simulação.
- Calendário.
- Alertas.
- Estados de carregamento.
- Estados vazios.
- Mensagens de erro.
- Permissões por perfil.

Ferramentas:

- Vitest para funções e componentes.
- Testing Library para comportamento de UI.
- Playwright para fluxos principais.

## 19. Requisitos não funcionais

| Requisito | Diretriz |
| --- | --- |
| Responsividade | Funcionar bem em computador, tablet e celular |
| Acessibilidade | Labels, foco visível, contraste e navegação por teclado |
| Desempenho | Consultas paginadas e índices no banco |
| Segurança | Autenticação, autorização, validação e logs |
| Escalabilidade | Separação por módulos e serviços bem definidos |
| Manutenibilidade | TypeScript, camadas, testes e padrões claros |
| Disponibilidade | Health checks e tratamento de falhas |
| Backup | Rotina de backup do PostgreSQL |
| Recuperação | Documentar restauração de banco |
| Observabilidade | Logs estruturados e auditoria |
| Compatibilidade | Navegadores modernos |
| Facilidade de uso | Fluxos claros para atendente, confeiteiro e administrador |

## 20. Roadmap

### 20.1 MVP

- Login.
- Perfis básicos.
- Clientes.
- Produtos.
- Pedidos.
- Receitas.
- Ingredientes.
- Estoque.
- Reserva de ingredientes.
- Simulação de disponibilidade.
- Cálculo da data mínima.
- Agenda de produção.
- Agenda de entrega.
- Alertas de estoque baixo.
- Lista automática de compras.
- Agenda de idas ao mercado.
- Registro de compras.
- Docker Compose.
- Migrações.
- Seeds.
- Testes essenciais.

### 20.2 Segunda fase

- Lotes.
- Validade.
- Compras parciais.
- Fornecedores.
- Pagamentos.
- Dashboard financeiro.
- Histórico avançado de receitas.
- Notificações.
- Controle avançado de capacidade.
- Relatórios.
- Auditoria detalhada.

### 20.3 Terceira fase

- Portal do cliente.
- Pedidos online.
- Integração com WhatsApp.
- Integração com Google Calendar.
- Aplicativo móvel.
- Previsão de consumo.
- Sugestão inteligente de compras.
- Comparação de preços.
- Integração com fornecedores.
- Cálculo de margem de lucro.
- Relatórios avançados.
- Múltiplas filiais.
- Múltiplos estoques.

## 21. Instruções de execução

As instruções abaixo consideram que a aplicação será organizada com `backend/`, `frontend/` e `docker-compose.yml`.

### 21.1 Clonar o repositório

```bash
git clone <url-do-repositorio>
```

### 21.2 Entrar na pasta

```bash
cd confeitaria
```

### 21.3 Criar arquivos `.env`

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

No Windows PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

### 21.4 Subir serviços com Docker Compose

```bash
docker compose up -d
```

### 21.5 Verificar containers

```bash
docker compose ps
```

### 21.6 Executar migrações

```bash
docker compose exec backend npx prisma migrate dev
```

### 21.7 Executar seeds

```bash
docker compose exec backend npx prisma db seed
```

### 21.8 Acessar frontend

```text
http://localhost:5173
```

### 21.9 Acessar API

```text
http://localhost:3000/api
```

### 21.10 Executar testes

Backend:

```bash
cd backend
npm test
```

Frontend:

```bash
cd frontend
npm test
```

### 21.11 Visualizar logs

```bash
docker compose logs -f
```

Logs de um serviço:

```bash
docker compose logs -f backend
```

### 21.12 Parar serviços

```bash
docker compose stop
```

### 21.13 Reiniciar serviços

```bash
docker compose restart
```

### 21.14 Remover containers

```bash
docker compose down
```

### 21.15 Limpar volumes de desenvolvimento

Atenção: este comando apaga dados locais do banco.

```bash
docker compose down -v
```

### 21.16 Estado atual da implementação

Nesta fase estrutural, o projeto já possui:

- Monorepo com `backend/` e `frontend/`.
- Backend Node.js, Express e TypeScript.
- Frontend React, Vite e TypeScript.
- PostgreSQL configurado no Docker Compose.
- Prisma configurado no backend.
- Validação de ambiente com Zod.
- Endpoint `GET /api/health`.
- Página inicial consultando o endpoint de saúde.
- Vitest configurado no backend e no frontend.
- Supertest configurado no backend.
- Modelos iniciais de autenticação: usuários, perfis, permissões e sessões.
- Login com bcrypt, JWT e cookies HTTP-only.
- Rotas protegidas e endpoint `GET /api/auth/me`.
- Tela de login no frontend.

Também já existem módulos operacionais de estoque, compras, pedidos, reservas, agenda de produção e cálculo inicial de data mínima. A confirmação de pedido reserva ingredientes e capacidade em transação; ao iniciar a produção, as reservas completas são consumidas e registradas como movimentações de estoque.

### 21.16.1 Autenticação atual

Endpoints disponíveis:

```text
POST /api/auth/login
POST /api/auth/refresh
POST /api/auth/logout
GET  /api/auth/me
```

A sessão usa cookies HTTP-only. O frontend não armazena JWT em `localStorage` ou `sessionStorage`.

O seed cria um administrador de desenvolvimento com os valores configurados em:

```env
DEV_ADMIN_NAME=Administrador
DEV_ADMIN_EMAIL=admin@amorebiscoito.local
DEV_ADMIN_PASSWORD=change_me_admin_password
```

Esses valores são apenas placeholders locais e devem ser alterados antes de qualquer ambiente real.

### 21.16.2 Cadastros base atuais

Implementação preparada nesta fase:

- Clientes.
- Produtos.
- Receitas.
- Versionamento básico de receitas.
- Ingredientes.
- Unidades de medida.
- Conversões globais entre `kg/g`, `l/ml` e `dúzia/unidade`.
- Conversões específicas por ingrediente para casos como caixa e pacote.

Endpoints principais:

```text
GET    /api/customers
POST   /api/customers
GET    /api/customers/:id
PATCH  /api/customers/:id
PATCH  /api/customers/:id/deactivate

GET    /api/units
POST   /api/units
POST   /api/units/convert

GET    /api/ingredients
POST   /api/ingredients
GET    /api/ingredients/:id
PATCH  /api/ingredients/:id
PATCH  /api/ingredients/:id/deactivate
POST   /api/ingredients/:id/unit-conversions

GET    /api/recipes
POST   /api/recipes
GET    /api/recipes/:id
PATCH  /api/recipes/:id
GET    /api/recipes/:id/versions
POST   /api/recipes/:id/versions
PATCH  /api/recipes/:id/deactivate

GET    /api/products
POST   /api/products
GET    /api/products/:id
PATCH  /api/products/:id
PATCH  /api/products/:id/deactivate
```

Endpoints de estoque, compras e pedidos ja implementados:

```text
GET    /api/inventory
GET    /api/inventory/alerts
GET    /api/inventory/movements
GET    /api/inventory/batches
POST   /api/inventory/entries
POST   /api/inventory/adjustments
POST   /api/inventory/losses

GET    /api/suppliers
POST   /api/suppliers
GET    /api/suppliers/:id
PATCH  /api/suppliers/:id
PATCH  /api/suppliers/:id/deactivate

GET    /api/shopping-lists
POST   /api/shopping-lists
PATCH  /api/shopping-lists/:id
POST   /api/shopping-lists/:id/items
PATCH  /api/shopping-list-items/:id
GET    /api/shopping-trips
POST   /api/shopping-trips
POST   /api/shopping-trips/:id/complete

POST   /api/orders/availability
POST   /api/orders/delivery-date/calculate
GET    /api/orders/available-dates
GET    /api/production-schedule
POST   /api/orders/reprocess-pending
GET    /api/orders
POST   /api/orders
GET    /api/orders/:id
PATCH  /api/orders/:id
POST   /api/orders/:id/confirm
POST   /api/orders/:id/cancel
POST   /api/orders/:id/status
GET    /api/orders/:id/reservations
POST   /api/orders/:id/reservations
DELETE /api/orders/:id/reservations
```

Depois dos cadastros base, foram adicionados estoque/compras e pedidos. Ainda faltam pagamentos, dashboard, tarefas detalhadas de produção, histórico de pedidos por cliente, endpoints individuais de consumo/liberação de reserva e regras administrativas para cancelamento após início da produção.

### 21.17 Instalar dependências

Na raiz do projeto:

```bash
npm install
```

### 21.18 Executar com Docker Compose

Crie os arquivos de ambiente:

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

No Windows PowerShell:

```powershell
Copy-Item .env.example .env
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

Suba os serviços:

```bash
docker compose up --build
```

Acesse:

```text
Frontend: http://localhost:5173
API: http://localhost:3000/api
Health check: http://localhost:3000/api/health
```

### 21.19 Executar em desenvolvimento local

Com o PostgreSQL disponível, execute em terminais separados:

```bash
npm run dev:backend
npm run dev:frontend
```

### 21.20 Prisma, migrações e seed

Gerar o Prisma Client:

```bash
npm --workspace backend run prisma:generate
```

Executar migrações em desenvolvimento:

```bash
npm --workspace backend run prisma:migrate
```

Executar seed:

```bash
npm --workspace backend run prisma:seed
```

Com Docker Compose:

```bash
docker compose exec backend npm run prisma:migrate
docker compose exec backend npm run prisma:seed
```

Observação: nesta fase estrutural, o Prisma ainda não possui tabelas de domínio porque os módulos de clientes, pedidos, receitas, estoque e autenticação serão implementados em fases posteriores.

### 21.21 Testes e qualidade

Executar todos os testes:

```bash
npm test
```

Executar testes por aplicação:

```bash
npm --workspace backend test
npm --workspace frontend test
```

Verificar TypeScript:

```bash
npm run typecheck
```

Executar lint:

```bash
npm run lint
```

## 22. Decisões pendentes

Antes da implementação, a equipe deve responder:

- O sistema será usado apenas pela **Amor e biscoito** ou poderá atender várias confeitarias?
- Haverá várias filiais?
- Haverá mais de um estoque?
- Quais unidades serão aceitas no MVP?
- Como serão feitas conversões de caixa, pacote e unidade?
- Quando a reserva será criada?
- Quando o ingrediente será consumido?
- Um pedido condicionado a uma compra poderá ser confirmado?
- Quem poderá aprovar datas de risco?
- Qual será a capacidade diária inicial da confeitaria?
- A capacidade será por horas, por quantidade de pedidos ou pelos dois?
- Como calcular produtos personalizados?
- Como tratar substituição de ingredientes?
- Como tratar receitas modificadas para um pedido específico?
- Como tratar desperdícios?
- Como tratar compras não realizadas?
- O sistema controlará apenas pagamentos ou toda a parte financeira?
- Haverá integração com WhatsApp?
- Haverá emissão de nota fiscal?
- Haverá entrega própria?
- Haverá cálculo de rota?
- Haverá mais de um fornecedor por ingrediente?
- Quais dados de cliente serão obrigatórios?
- A entrada financeira será obrigatória para confirmar pedido?
- Quem pode cancelar pedido após início da produção?

## 23. Checklist de desenvolvimento

### 23.1 Preparação

- [ ] Criar repositório.
- [ ] Definir padrão de commits.
- [ ] Configurar monorepo ou pastas `backend/` e `frontend/`.
- [ ] Configurar TypeScript no backend.
- [ ] Configurar TypeScript no frontend.
- [ ] Configurar ESLint e Prettier.
- [ ] Configurar Docker Compose.
- [ ] Criar PostgreSQL em Docker.
- [ ] Criar arquivos `.env.example`.

### 23.2 Banco de dados

- [ ] Configurar Prisma.
- [ ] Criar schema inicial.
- [ ] Criar migrações.
- [ ] Criar seeds de perfis.
- [ ] Criar usuário administrador inicial.
- [ ] Criar tabelas de clientes.
- [ ] Criar tabelas de produtos e receitas.
- [ ] Criar tabelas de ingredientes e estoque.
- [ ] Criar tabelas de pedidos.
- [ ] Criar tabelas de reservas.
- [ ] Criar tabelas de compras.
- [ ] Criar tabelas de agenda.
- [ ] Criar tabelas de pagamentos.
- [ ] Criar auditoria.

### 23.3 Backend

- [ ] Criar estrutura de pastas.
- [ ] Criar tratamento centralizado de erros.
- [ ] Criar autenticação.
- [ ] Criar controle de permissões.
- [ ] Criar módulo de usuários.
- [ ] Criar módulo de clientes.
- [ ] Criar módulo de produtos.
- [ ] Criar módulo de receitas.
- [ ] Criar módulo de ingredientes.
- [ ] Criar módulo de estoque.
- [ ] Criar módulo de pedidos.
- [ ] Criar cálculo de disponibilidade.
- [ ] Criar reserva de ingredientes.
- [ ] Criar cálculo da data mínima.
- [ ] Criar lista automática de compras.
- [ ] Criar agenda de compras.
- [ ] Criar agenda de produção.
- [ ] Criar agenda de entrega.
- [ ] Criar módulo de pagamentos.
- [ ] Criar notificações internas.
- [ ] Criar logs de auditoria.

### 23.4 Frontend

- [ ] Criar projeto React com Vite.
- [ ] Configurar rotas.
- [ ] Criar layout autenticado.
- [ ] Criar tela de login.
- [ ] Criar dashboard.
- [ ] Criar telas de clientes.
- [ ] Criar telas de produtos.
- [ ] Criar telas de receitas.
- [ ] Criar telas de ingredientes.
- [ ] Criar telas de estoque.
- [ ] Criar telas de pedidos.
- [ ] Criar interface de simulação.
- [ ] Criar calendário de produção.
- [ ] Criar calendário de entregas.
- [ ] Criar lista de compras.
- [ ] Criar agenda de compras.
- [ ] Criar telas de pagamentos.
- [ ] Criar central de alertas.
- [ ] Criar controle visual por permissões.

### 23.5 Testes e qualidade

- [ ] Criar testes unitários de cálculo de ingredientes.
- [ ] Criar testes unitários de conversão de unidades.
- [ ] Criar testes unitários de reserva.
- [ ] Criar testes unitários de data mínima.
- [ ] Criar testes de integração de autenticação.
- [ ] Criar testes de integração de pedidos.
- [ ] Criar testes de integração de estoque.
- [ ] Criar testes de concorrência em reserva.
- [ ] Criar testes de frontend para formulários.
- [ ] Criar testes de frontend para simulação.
- [ ] Criar testes ponta a ponta do fluxo de pedido.
- [ ] Configurar pipeline de CI futuramente.

### 23.6 Documentação

- [ ] Atualizar README conforme decisões reais.
- [ ] Documentar endpoints.
- [ ] Documentar regras de status.
- [ ] Documentar cálculo de data mínima.
- [ ] Documentar política de estoque.
- [ ] Documentar variáveis de ambiente.
- [ ] Documentar rotina de backup.
- [ ] Documentar processo de deploy futuramente.
