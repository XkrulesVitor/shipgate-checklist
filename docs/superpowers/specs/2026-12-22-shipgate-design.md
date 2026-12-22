# Especificação de Design — ShipGate (Gerenciador de Checklist de Entrega)

**Data:** 2026-12-22  
**Repositório:** `XkrulesVitor/shipgate-checklist`  
**URL de Produção:** `https://xkrulesvitor.github.io/shipgate-checklist/`

## 1. Visão Geral
O **ShipGate** permite planejar, acompanhar e validar entregas de software ou projetos por meio de checklists configuráveis, com feedback instantâneo de progresso/prontidão e exportação pronta em texto para compartilhar em chats, PRs ou relatórios.

## 2. Modelo de Domínio (`src/domain/checklistEngine.ts`)
- **Entrega (`DeliveryChecklist`):** `id`, `title`, `version`, `owner`, `dueDate`, `templateOrigin`, `createdAt`, `updatedAt`, `steps: ChecklistStep[]`.
- **Etapa (`ChecklistStep`):** `id`, `title`, `category` (`Qualidade` | `Segurança` | `Interface` | `Documentação` | `Publicação` | `Geral`), `priority` (`critical` | `normal`), `done`, `completedAt`, `note`.
- **Status do Gate (`computeGateMetrics`):**
  - `empty`: 0 etapas.
  - `ready`: todas as etapas concluídas (`100%`).
  - `blocked`: existe ao menos 1 etapa `critical` pendente.
  - `in_progress`: todas as etapas `critical` concluídas, restando etapas `normal`.
- **Operações puras:** criar entrega (em branco ou a partir de 3 templates), duplicar, atualizar metadados, adicionar/editar/remover/alternar etapa, mover etapa (`up`/`down`), marcar/desmarcar todas, filtrar por status/categoria/busca, exportar em **Texto Plano**, **Markdown** e **JSON**, importar backup JSON com sanitização estrita.

## 3. Estética & UX
- **Tema Editorial Claro (padrão):** papel marfim `#FAF8F5`, superfícies brancas `#FFFFFF`, borda técnica `#E4E0D8`, tinta carvão `#18181B`, acento Azul Cobalto `#2563EB`.
- **Modo Escuro opcional:** toggle persistido no cabeçalho (`#0E1015` / `#151821`).
- **Segurança:** persistência 100% client-side em `localStorage` (`shipgate:state:v1`), zero backend/chaves/segredos, validação estrita contra JSON inválido e poluição de protótipo.

## 4. Critérios de Aceite
- Todas as operações de checklist, barra de progresso, reordenação, undo de exclusão e exportação em texto funcionando sem erros.
- `npm run typecheck`, `npm test` e `npm run build` passando com `exit 0`.
- Validação visual no Chrome em `1440×900` (claro e escuro) e `390×844` (mobile) com `overflowX: false` e `0` erros de console.
- Publicado online no GitHub Pages via GitHub Actions.
