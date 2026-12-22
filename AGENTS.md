# AGENTS.md — Regras de IA do Projeto ShipGate

Este arquivo define as regras técnicas e de qualidade para agentes e assistentes de IA atuando no repositório **ShipGate** (`shipgate-checklist`).

## Objetivo do Projeto
O **ShipGate** é um gerenciador web de checklists de entrega com etapas configuráveis, cálculo de progresso em tempo real, avaliação de prontidão (*Bloqueado*, *Em andamento*, *Pronto para Publicar*) e exportação em texto (*Texto Plano*, *Markdown* e *JSON*).

## Stack e Arquitetura
- **Frontend:** React 19 + TypeScript (`strict: true`) + Vite 6 + CSS modular com Design Tokens (tema **Editorial Claro** padrão + **Modo Escuro**).
- **Separação de camadas:**
  - `src/domain/checklistEngine.ts`: funções puras de domínio (templates, cálculo de progresso/status do gate, reordenação, filtros, sanitização de persistência e exportação/importação de texto). Zero dependência de DOM ou React.
  - `src/components/`: componentes acessíveis e responsivos consumindo o domínio puro.
  - `src/styles/`: tokens semânticos (`tokens.css`) e estilos responsivos (`app.css`).
- **Testes:** Vitest + Testing Library em `tests/` cobrindo regras de negócio, casos de borda e fluxos de interface.

## Padrões Obrigatórios de Qualidade
1. **Idioma:** Interface, documentação, comentários de código e mensagens ao usuário em **Português (Brasil)**.
2. **Responsividade (Desktop & Celular):** Toda alteração visual deve funcionar sem overflow horizontal tanto em desktop (`1440px`) quanto em celular (`390px`).
3. **Acessibilidade (WCAG AA):**
   - Contraste mínimo `4.5:1` em texto normal nos modos claro e escuro.
   - Semântica HTML correta (`button`, `input`, `label`, `role="progressbar"`, `aria-pressed`, `aria-live="polite"`, `skip-link`).
   - Navegação por teclado completa (incluindo reordenação acessível `↑`/`↓` e fechamento de modal com `Escape`).
   - Preferir ícones SVG dedicados em `src/components/Icons.tsx`; evitar emojis soltos na interface.
4. **Segurança & Zero Segredos:**
   - **NUNCA** commitar arquivos `.env`, tokens, credenciais ou chaves privadas (`*.pem`, `*.key`).
   - Sanitizar rigorosamente qualquer JSON lido de `localStorage` ou importado pelo usuário (rejeitar `__proto__`/`constructor`/`prototype`, validar tipos e limites).
5. **Verificação antes de concluir:**
   - Executar `npm run typecheck`, `npm test` e `npm run build` com saída limpa (`exit 0`) antes de qualquer commit ou deploy.
