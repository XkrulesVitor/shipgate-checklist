<div align="center">

<a href="https://xkrulesvitor.github.io/shipgate-checklist/">
  <img src="https://readme-typing-svg.demolab.com?font=Space+Grotesk&weight=700&size=32&duration=3200&pause=900&color=2563EB&center=true&vCenter=true&multiline=false&repeat=true&width=720&height=60&lines=ShipGate+%C2%B7+Checklist+de+Entrega;Etapas+Configur%C3%A1veis+%2B+Progresso;Exporta%C3%A7%C3%A3o+Pronta+em+Texto+%26+Markdown" alt="ShipGate — Gerenciador de Checklist de Entrega" />
</a>

<p align="center">
  <strong>Gerenciador web de checklist de entrega com etapas configuráveis, barra de progresso em tempo real, indicador de prontidão (<em>Bloqueado / Em andamento / Pronto para Publicar</em>) e exportação pronta em Texto Plano, Markdown e JSON.</strong>
</p>

<p align="center">
  <a href="https://github.com/XkrulesVitor/shipgate-checklist/actions/workflows/deploy.yml">
    <img src="https://github.com/XkrulesVitor/shipgate-checklist/actions/workflows/deploy.yml/badge.svg" alt="CI & Deploy GitHub Pages" />
  </a>
  <a href="https://xkrulesvitor.github.io/shipgate-checklist/">
    <img src="https://img.shields.io/badge/Live_Demo-GitHub_Pages-2563EB?style=flat&logo=githubpages&logoColor=white" alt="Live Demo no GitHub Pages" />
  </a>
  <img src="https://img.shields.io/badge/React-19-20232A?style=flat&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat&logo=typescript&logoColor=white" alt="TypeScript 5.7" />
  <img src="https://img.shields.io/badge/Vitest-11%2F11_Passing-16A34A?style=flat&logo=vitest&logoColor=white" alt="Vitest 11/11 Passing" />
</p>

<h3>
  <a href="https://xkrulesvitor.github.io/shipgate-checklist/">🌐 Acessar ShipGate Online (GitHub Pages) →</a>
</h3>

</div>

---

## O que o ShipGate faz

O **ShipGate** foi construído como projeto final da trilha de **Vibe Coding** para organizar revisões antes de qualquer entrega ou publicação:

- **Etapas configuráveis:** adicione, edite inline, categorize (*Qualidade, Segurança, Interface, Documentação, Publicação, Geral*), marque como **Crítica**, reordene com `↑ / ↓`, filtre por status/busca e exclua com **Desfazer (Undo)**.
- **Barra de progresso & Status do Gate:** acompanha o percentual exato (`X / Y etapas`) e sinaliza automaticamente **Bloqueado** (críticas pendentes), **Em andamento** ou **Pronto para Publicar (100%)**.
- **Múltiplas entregas e modelos prontos:** 3 templates prontos (*Projeto Web*, *Deploy Prod*, *Feature*) + criação em branco, duplicação e persistência automática no `localStorage`.
- **Exportação em texto:** prévia ao vivo em **Texto Plano (`.txt`)**, **Markdown (`.md`)** e **Backup JSON (`.json`)** com opções de notas/barra ASCII/horário, cópia em um clique, download e importação de JSON.
- **Tema Editorial Claro & Modo Escuro:** validado em desktop (`1440px`) e celular (`390px`) sem quebra de layout.

### Ferramenta de IA utilizada
- Desenvolvido com **Google Antigravity**, guiado pelas regras do projeto em [`AGENTS.md`](./AGENTS.md) na raiz do repositório.

---

## Demonstração

<div align="center">
  <img src="./docs/assets/demo.gif" alt="Demonstração interativa do ShipGate" width="900" />
</div>

<table>
  <tr>
    <td width="50%">
      <img src="./docs/assets/01-editorial-light.png" alt="ShipGate em modo Editorial Claro (50% Bloqueado)" />
      <p align="center"><sub><strong>Editorial Claro</strong> — Progresso ao vivo e etapas configuráveis.</sub></p>
    </td>
    <td width="50%">
      <img src="./docs/assets/03-export-text-modal.png" alt="Modal de exportação em texto pronto para copiar" />
      <p align="center"><sub><strong>Exportação em Texto</strong> — Texto Plano, Markdown e JSON prontos para copiar ou baixar.</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="./docs/assets/04-dark-mode.png" alt="ShipGate em Modo Escuro (100% Pronto para Publicar)" />
      <p align="center"><sub><strong>Modo Escuro (100%)</strong> — Selo Pronto para Publicar e toggle persistido.</sub></p>
    </td>
    <td width="50%" align="center">
      <img src="./docs/assets/05-mobile-responsive.png" alt="ShipGate responsivo no celular 390px" width="230" />
      <p align="center"><sub><strong>Mobile (390px)</strong> — Layout responsivo sem overflow horizontal.</sub></p>
    </td>
  </tr>
</table>

---

## Como executar localmente

```bash
git clone https://github.com/XkrulesVitor/shipgate-checklist.git
cd shipgate-checklist
npm install
npm run dev
```

| Comando | Descrição |
| :--- | :--- |
| `npm run dev` | Inicia o servidor local de desenvolvimento (Vite). |
| `npm run typecheck` | Valida tipagem estrita TypeScript (`tsc --noEmit`). |
| `npm test` | Executa os 11 testes automatizados (Vitest + Testing Library). |
| `npm run build` | Compila a versão de produção em `dist/`. |

## Segurança & Revisão
- **Zero segredos:** aplicação 100% client-side, sem `.env`, tokens ou chaves privadas no repositório (`.gitignore` bloqueia `.env*`, `*.pem` e `*.key`).
- **Regras de IA:** padrões de código, acessibilidade e revisão documentados em [`AGENTS.md`](./AGENTS.md).
- **CI/CD:** workflow [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) executa `typecheck`, `test` e `build` antes de publicar no GitHub Pages.
