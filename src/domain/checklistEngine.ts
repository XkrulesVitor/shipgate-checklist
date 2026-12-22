/**
 * Motor puro de domínio do ShipGate — Gerenciador de Checklist de Entrega.
 * Contém templates, cálculo de progresso/status do Gate, reordenação,
 * filtros, exportação multi-formato (Texto Plano, Markdown, JSON) e
 * sanitização segura de persistência e importação.
 */

export const STEP_CATEGORIES = [
  'Qualidade',
  'Segurança',
  'Interface',
  'Documentação',
  'Publicação',
  'Geral',
] as const;

export type StepCategory = (typeof STEP_CATEGORIES)[number];
export type StepPriority = 'critical' | 'normal';
export type GateStatus = 'empty' | 'blocked' | 'in_progress' | 'ready';
export type StepStatusFilter = 'all' | 'pending' | 'done' | 'critical';
export type ExportFormat = 'plain' | 'markdown' | 'json';
export type TemplateId = 'web-final' | 'prod-deploy' | 'feature-release' | 'blank';

export interface ChecklistStep {
  id: string;
  title: string;
  category: StepCategory;
  priority: StepPriority;
  done: boolean;
  completedAt: string | null;
  note: string;
}

export interface DeliveryChecklist {
  id: string;
  title: string;
  version: string;
  owner: string;
  dueDate: string;
  templateOrigin: TemplateId;
  createdAt: string;
  updatedAt: string;
  steps: ChecklistStep[];
}

export interface ShipGateState {
  activeChecklistId: string;
  checklists: DeliveryChecklist[];
}

export interface GateMetrics {
  total: number;
  completed: number;
  pending: number;
  percent: number;
  criticalTotal: number;
  criticalCompleted: number;
  criticalPending: number;
  status: GateStatus;
  statusLabel: string;
  statusHint: string;
}

export interface StepFilterOptions {
  status?: StepStatusFilter;
  category?: StepCategory | 'all';
  query?: string;
}

export interface ExportOptions {
  includeNotes?: boolean;
  includeTimestamps?: boolean;
  includeAsciiBar?: boolean;
}

export interface NewStepInput {
  title: string;
  category?: StepCategory;
  priority?: StepPriority;
  note?: string;
}

export interface TemplateDefinition {
  id: TemplateId;
  name: string;
  shortName: string;
  description: string;
  defaultTitle: string;
  defaultVersion: string;
  steps: ReadonlyArray<{
    title: string;
    category: StepCategory;
    priority: StepPriority;
    note: string;
    done?: boolean;
  }>;
}

const VALID_CATEGORIES = new Set<string>(STEP_CATEGORIES);
const VALID_TEMPLATES = new Set<string>(['web-final', 'prod-deploy', 'feature-release', 'blank']);
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

let idCounter = 0;

function generateId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}`;
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function sanitizeShortString(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.trim().slice(0, maxLen);
}

/** Templates prontos de entrega configuráveis pelo usuário. */
export const DELIVERY_TEMPLATES: readonly TemplateDefinition[] = [
  {
    id: 'web-final',
    name: 'Entrega Web / Projeto Final',
    shortName: 'Projeto Web',
    description: 'Checklist completo para revisar qualidade, segurança, README e publicação online.',
    defaultTitle: 'Entrega do Projeto Final Web',
    defaultVersion: 'v1.0.0',
    steps: [
      {
        title: 'Incluir arquivo de regras de IA na raiz (AGENTS.md)',
        category: 'Documentação',
        priority: 'critical',
        note: 'Define padrões técnicos, acessibilidade e segurança para qualquer assistente.',
        done: true,
      },
      {
        title: 'Validar layout responsivo no desktop (1440px) e celular (390px)',
        category: 'Interface',
        priority: 'critical',
        note: 'Confirmar ausência de overflow horizontal e legibilidade de botões/inputs.',
        done: true,
      },
      {
        title: 'Confirmar zero arquivos .env ou chaves privadas no repositório',
        category: 'Segurança',
        priority: 'critical',
        note: 'Revisar .gitignore e histórico antes de publicar o repositório público.',
        done: true,
      },
      {
        title: 'Executar verificação de tipos, testes automatizados e build limpo',
        category: 'Qualidade',
        priority: 'critical',
        note: 'Rodar typecheck, Vitest e Vite build com saída 0.',
        done: false,
      },
      {
        title: 'Escrever README objetivo com demonstração e ferramenta de IA usada',
        category: 'Documentação',
        priority: 'normal',
        note: 'Incluir link online, resumo do app e comandos locais.',
        done: false,
      },
      {
        title: 'Publicar online gratuitamente e validar a URL em produção',
        category: 'Publicação',
        priority: 'critical',
        note: 'Confirmar GitHub Pages / Vercel respondendo HTTP 200 sem erros no console.',
        done: false,
      },
    ],
  },
  {
    id: 'prod-deploy',
    name: 'Deploy em Produção (SaaS)',
    shortName: 'Deploy Prod',
    description: 'Etapas essenciais de release seguro: PR, testes, variáveis, rollback e smoke test.',
    defaultTitle: 'Release de Produção',
    defaultVersion: 'v2.4.0',
    steps: [
      {
        title: 'Pull Request revisado e aprovado por outro integrante',
        category: 'Qualidade',
        priority: 'critical',
        note: 'Zero comentários bloqueantes pendentes.',
      },
      {
        title: 'Variáveis de ambiente configuradas no painel de produção',
        category: 'Segurança',
        priority: 'critical',
        note: 'Nunca armazenar segredos em código ou commits.',
      },
      {
        title: 'Suíte de testes automatizados e lint verdes no CI',
        category: 'Qualidade',
        priority: 'critical',
        note: 'Verificar pipeline completo sem warnings críticos.',
      },
      {
        title: 'Plano de rollback documentado e tag de versão criada',
        category: 'Publicação',
        priority: 'critical',
        note: 'Garantir retorno rápido caso apareça regressão.',
      },
      {
        title: 'Smoke test dos fluxos críticos após publicação',
        category: 'Publicação',
        priority: 'critical',
        note: 'Testar login, ação principal e logs sem erros 5xx.',
      },
      {
        title: 'Atualizar changelog e comunicar entrega ao time',
        category: 'Documentação',
        priority: 'normal',
        note: 'Exportar resumo da entrega e enviar no canal da squad.',
      },
    ],
  },
  {
    id: 'feature-release',
    name: 'Lançamento de Feature / Sprint',
    shortName: 'Feature',
    description: 'Validação de critérios de aceite, acessibilidade, performance e demo da sprint.',
    defaultTitle: 'Lançamento da Feature',
    defaultVersion: 'sprint-12',
    steps: [
      {
        title: 'Todos os critérios de aceite da história atendidos',
        category: 'Qualidade',
        priority: 'critical',
        note: 'Validar cenários felizes e casos de erro/estado vazio.',
      },
      {
        title: 'Revisão de contraste WCAG AA e navegação por teclado',
        category: 'Interface',
        priority: 'critical',
        note: 'Testar foco visível, labels e fechamento com Escape.',
      },
      {
        title: 'Performance e carregamento validados sem travamentos',
        category: 'Qualidade',
        priority: 'normal',
        note: 'Conferir tamanho do bundle e ausência de erros no console.',
      },
      {
        title: 'Documentação de uso atualizada para o time',
        category: 'Documentação',
        priority: 'normal',
        note: 'Atualizar prints ou guia curto caso o fluxo tenha mudado.',
      },
      {
        title: 'Preparar roteiro curto para demonstração da sprint',
        category: 'Geral',
        priority: 'normal',
        note: 'Exportar resumo em texto para compartilhar na review.',
      },
    ],
  },
  {
    id: 'blank',
    name: 'Checklist em Branco',
    shortName: 'Em branco',
    description: 'Comece do zero com suas próprias etapas, categorias e prioridades.',
    defaultTitle: 'Nova Entrega',
    defaultVersion: 'v1.0.0',
    steps: [],
  },
];

/** Cria uma nova entrega a partir de um template pré-definido. */
export function createChecklistFromTemplate(
  templateId: TemplateId,
  customTitle?: string,
  nowIso = new Date().toISOString(),
): DeliveryChecklist {
  const tpl = DELIVERY_TEMPLATES.find((t) => t.id === templateId) ?? DELIVERY_TEMPLATES[0];
  const title = sanitizeShortString(customTitle, 100) || tpl.defaultTitle;

  const steps: ChecklistStep[] = tpl.steps.map((s) => ({
    id: generateId('step'),
    title: s.title,
    category: s.category,
    priority: s.priority,
    done: Boolean(s.done),
    completedAt: s.done ? nowIso : null,
    note: s.note,
  }));

  return {
    id: generateId('del'),
    title,
    version: tpl.defaultVersion,
    owner: 'Squad / Responsável',
    dueDate: nowIso.slice(0, 10),
    templateOrigin: tpl.id,
    createdAt: nowIso,
    updatedAt: nowIso,
    steps,
  };
}

/** Cria o estado inicial com 3 entregas de exemplo prontas para explorar. */
export function createInitialState(nowIso = new Date().toISOString()): ShipGateState {
  const webFinal = createChecklistFromTemplate('web-final', undefined, nowIso);
  const prodDeploy = createChecklistFromTemplate('prod-deploy', undefined, nowIso);
  const feature = createChecklistFromTemplate('feature-release', undefined, nowIso);

  return {
    activeChecklistId: webFinal.id,
    checklists: [webFinal, prodDeploy, feature],
  };
}

/** Duplica uma entrega preservando etapas (opcionalmente reiniciando marcações). */
export function duplicateChecklist(
  source: DeliveryChecklist,
  nowIso = new Date().toISOString(),
): DeliveryChecklist {
  return {
    ...source,
    id: generateId('del'),
    title: sanitizeShortString(`${source.title} (Cópia)`, 100),
    createdAt: nowIso,
    updatedAt: nowIso,
    steps: source.steps.map((step) => ({
      ...step,
      id: generateId('step'),
    })),
  };
}

/** Calcula métricas, percentual exato e status de prontidão do Ship Gate. */
export function computeGateMetrics(steps: readonly ChecklistStep[]): GateMetrics {
  const total = steps.length;
  let completed = 0;
  let criticalTotal = 0;
  let criticalCompleted = 0;

  for (const step of steps) {
    if (step.done) completed += 1;
    if (step.priority === 'critical') {
      criticalTotal += 1;
      if (step.done) criticalCompleted += 1;
    }
  }

  const pending = total - completed;
  const criticalPending = criticalTotal - criticalCompleted;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  if (total === 0) {
    return {
      total,
      completed,
      pending,
      percent,
      criticalTotal,
      criticalCompleted,
      criticalPending,
      status: 'empty',
      statusLabel: 'Sem etapas',
      statusHint: 'Adicione etapas para liberar a avaliação da entrega.',
    };
  }

  if (completed === total) {
    return {
      total,
      completed,
      pending,
      percent: 100,
      criticalTotal,
      criticalCompleted,
      criticalPending,
      status: 'ready',
      statusLabel: 'Pronto para Publicar',
      statusHint: 'Todas as etapas foram concluídas. Entrega liberada!',
    };
  }

  if (criticalPending > 0) {
    return {
      total,
      completed,
      pending,
      percent,
      criticalTotal,
      criticalCompleted,
      criticalPending,
      status: 'blocked',
      statusLabel: 'Bloqueado',
      statusHint:
        criticalPending === 1
          ? 'Falta 1 etapa crítica antes de publicar.'
          : `Faltam ${criticalPending} etapas críticas antes de publicar.`,
    };
  }

  return {
    total,
    completed,
    pending,
    percent,
    criticalTotal,
    criticalCompleted,
    criticalPending,
    status: 'in_progress',
    statusLabel: 'Em andamento',
    statusHint:
      pending === 1
        ? 'Críticas concluídas. Falta apenas 1 etapa normal.'
        : `Críticas concluídas. Faltam ${pending} etapas normais.`,
  };
}

/** Adiciona uma nova etapa ao final do checklist (ignora títulos vazios). */
export function addStep(
  checklist: DeliveryChecklist,
  input: NewStepInput,
  nowIso = new Date().toISOString(),
): DeliveryChecklist {
  const title = sanitizeShortString(input.title, 140);
  if (!title) return checklist;

  const category: StepCategory =
    input.category && VALID_CATEGORIES.has(input.category) ? input.category : 'Geral';
  const priority: StepPriority = input.priority === 'critical' ? 'critical' : 'normal';
  const note = sanitizeShortString(input.note, 280);

  const newStep: ChecklistStep = {
    id: generateId('step'),
    title,
    category,
    priority,
    done: false,
    completedAt: null,
    note,
  };

  return {
    ...checklist,
    updatedAt: nowIso,
    steps: [...checklist.steps, newStep],
  };
}

/** Atualiza título, categoria, prioridade ou observação de uma etapa existente. */
export function updateStep(
  checklist: DeliveryChecklist,
  stepId: string,
  patch: Partial<Pick<ChecklistStep, 'title' | 'category' | 'priority' | 'note'>>,
  nowIso = new Date().toISOString(),
): DeliveryChecklist {
  let changed = false;
  const steps = checklist.steps.map((step) => {
    if (step.id !== stepId) return step;
    const nextTitle =
      patch.title !== undefined ? sanitizeShortString(patch.title, 140) || step.title : step.title;
    const nextCategory =
      patch.category !== undefined && VALID_CATEGORIES.has(patch.category)
        ? patch.category
        : step.category;
    const nextPriority: StepPriority =
      patch.priority === 'critical' || patch.priority === 'normal' ? patch.priority : step.priority;
    const nextNote = patch.note !== undefined ? sanitizeShortString(patch.note, 280) : step.note;

    changed = true;
    return {
      ...step,
      title: nextTitle,
      category: nextCategory,
      priority: nextPriority,
      note: nextNote,
    };
  });

  if (!changed) return checklist;
  return { ...checklist, updatedAt: nowIso, steps };
}

/** Alterna conclusão de uma etapa gravando ou limpando o carimbo de horário. */
export function toggleStep(
  checklist: DeliveryChecklist,
  stepId: string,
  nowIso = new Date().toISOString(),
): DeliveryChecklist {
  let changed = false;
  const steps = checklist.steps.map((step) => {
    if (step.id !== stepId) return step;
    changed = true;
    const nextDone = !step.done;
    return {
      ...step,
      done: nextDone,
      completedAt: nextDone ? nowIso : null,
    };
  });

  if (!changed) return checklist;
  return { ...checklist, updatedAt: nowIso, steps };
}

/** Remove uma etapa retornando o novo checklist, a etapa removida e o índice original. */
export function removeStep(
  checklist: DeliveryChecklist,
  stepId: string,
  nowIso = new Date().toISOString(),
): { checklist: DeliveryChecklist; removed: ChecklistStep | null; index: number } {
  const index = checklist.steps.findIndex((s) => s.id === stepId);
  if (index === -1) {
    return { checklist, removed: null, index: -1 };
  }
  const removed = checklist.steps[index];
  const steps = checklist.steps.filter((s) => s.id !== stepId);
  return {
    checklist: { ...checklist, updatedAt: nowIso, steps },
    removed,
    index,
  };
}

/** Restaura uma etapa removida em sua posição original (ação Desfazer). */
export function restoreStep(
  checklist: DeliveryChecklist,
  step: ChecklistStep,
  index: number,
  nowIso = new Date().toISOString(),
): DeliveryChecklist {
  if (checklist.steps.some((s) => s.id === step.id)) {
    return checklist;
  }
  const safeIndex = Math.max(0, Math.min(index, checklist.steps.length));
  const steps = [...checklist.steps];
  steps.splice(safeIndex, 0, step);
  return { ...checklist, updatedAt: nowIso, steps };
}

/** Move uma etapa uma posição para cima ou para baixo sem mutar o array original. */
export function moveStep(
  checklist: DeliveryChecklist,
  stepId: string,
  direction: 'up' | 'down',
  nowIso = new Date().toISOString(),
): DeliveryChecklist {
  const index = checklist.steps.findIndex((s) => s.id === stepId);
  if (index === -1) return checklist;

  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= checklist.steps.length) {
    return checklist;
  }

  const steps = [...checklist.steps];
  const [item] = steps.splice(index, 1);
  steps.splice(targetIndex, 0, item);
  return { ...checklist, updatedAt: nowIso, steps };
}

/** Marca ou desmarca todas as etapas da entrega. */
export function setAllStepsDone(
  checklist: DeliveryChecklist,
  done: boolean,
  nowIso = new Date().toISOString(),
): DeliveryChecklist {
  return {
    ...checklist,
    updatedAt: nowIso,
    steps: checklist.steps.map((step) => ({
      ...step,
      done,
      completedAt: done ? step.completedAt ?? nowIso : null,
    })),
  };
}

/** Filtra etapas por status, categoria e busca textual sem acentos. */
export function filterSteps(
  steps: readonly ChecklistStep[],
  options: StepFilterOptions = {},
): ChecklistStep[] {
  const status = options.status ?? 'all';
  const category = options.category ?? 'all';
  const queryNorm = normalizeText(options.query ?? '');

  return steps.filter((step) => {
    if (status === 'pending' && step.done) return false;
    if (status === 'done' && !step.done) return false;
    if (status === 'critical' && step.priority !== 'critical') return false;
    if (category !== 'all' && step.category !== category) return false;

    if (!queryNorm) return true;
    return (
      normalizeText(step.title).includes(queryNorm) ||
      normalizeText(step.note).includes(queryNorm) ||
      normalizeText(step.category).includes(queryNorm)
    );
  });
}

function buildAsciiProgressBar(percent: number, width = 12): string {
  const safePercent = Math.max(0, Math.min(100, Math.round(percent)));
  const filled = Math.round((safePercent / 100) * width);
  return `[${'█'.repeat(filled)}${'░'.repeat(width - filled)}] ${safePercent}%`;
}

function formatShortTimestamp(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

/** Exporta a entrega em Texto Plano, Markdown (GitHub) ou JSON de backup. */
export function exportChecklist(
  checklist: DeliveryChecklist,
  format: ExportFormat,
  options: ExportOptions = {},
): string {
  const includeNotes = options.includeNotes ?? true;
  const includeTimestamps = options.includeTimestamps ?? false;
  const includeAsciiBar = options.includeAsciiBar ?? true;
  const metrics = computeGateMetrics(checklist.steps);

  if (format === 'json') {
    return JSON.stringify(
      {
        schema: 'shipgate-checklist/v1',
        exportedAt: new Date().toISOString(),
        checklist,
      },
      null,
      2,
    );
  }

  if (format === 'markdown') {
    const lines: string[] = [];
    lines.push(`# ${checklist.title}${checklist.version ? ` (${checklist.version})` : ''}`);
    lines.push('');
    lines.push('| Campo | Valor |');
    lines.push('| :--- | :--- |');
    lines.push(`| **Status** | ${metrics.statusLabel} |`);
    lines.push(`| **Progresso** | ${metrics.completed}/${metrics.total} (${metrics.percent}%) |`);
    lines.push(
      `| **Etapas Críticas** | ${metrics.criticalCompleted}/${metrics.criticalTotal} concluídas |`,
    );
    if (checklist.owner) lines.push(`| **Responsável** | ${checklist.owner} |`);
    if (checklist.dueDate) lines.push(`| **Previsão** | ${checklist.dueDate} |`);
    lines.push('');
    if (includeAsciiBar) {
      lines.push(`\`${buildAsciiProgressBar(metrics.percent)}\``);
      lines.push('');
    }
    lines.push('## Etapas da Entrega');
    lines.push('');
    if (checklist.steps.length === 0) {
      lines.push('_Nenhuma etapa cadastrada._');
    } else {
      for (const step of checklist.steps) {
        const mark = step.done ? 'x' : ' ';
        const priorityTag = step.priority === 'critical' ? ' **[CRÍTICA]**' : '';
        const timeStr =
          includeTimestamps && step.completedAt
            ? ` _(${formatShortTimestamp(step.completedAt)})_`
            : '';
        lines.push(`- [${mark}] **${step.title}** \`${step.category}\`${priorityTag}${timeStr}`);
        if (includeNotes && step.note) {
          lines.push(`  > ${step.note}`);
        }
      }
    }
    lines.push('');
    lines.push('---');
    lines.push('_Gerado com ShipGate — Checklist de Entrega_');
    return lines.join('\n');
  }

  // Formato Texto Plano (WhatsApp, Slack, E-mail)
  const lines: string[] = [];
  lines.push(`CHECKLIST DE ENTREGA: ${checklist.title}${checklist.version ? ` (${checklist.version})` : ''}`);
  lines.push(`Status: ${metrics.statusLabel.toUpperCase()} — ${metrics.completed}/${metrics.total} etapas (${metrics.percent}%)`);
  if (includeAsciiBar) {
    lines.push(`Progresso: ${buildAsciiProgressBar(metrics.percent)} | Críticas: ${metrics.criticalCompleted}/${metrics.criticalTotal}`);
  }
  const metaParts: string[] = [];
  if (checklist.owner) metaParts.push(`Responsável: ${checklist.owner}`);
  if (checklist.dueDate) metaParts.push(`Prazo: ${checklist.dueDate}`);
  if (metaParts.length > 0) lines.push(metaParts.join(' | '));
  lines.push('----------------------------------------');

  if (checklist.steps.length === 0) {
    lines.push('(Nenhuma etapa cadastrada)');
  } else {
    checklist.steps.forEach((step, idx) => {
      const box = step.done ? '[x]' : '[ ]';
      const crit = step.priority === 'critical' ? ' [CRÍTICA]' : '';
      const timeStr =
        includeTimestamps && step.completedAt
          ? ` (${formatShortTimestamp(step.completedAt)})`
          : '';
      lines.push(`${idx + 1}. ${box} ${step.title} (${step.category})${crit}${timeStr}`);
      if (includeNotes && step.note) {
        lines.push(`   Nota: ${step.note}`);
      }
    });
  }

  lines.push('----------------------------------------');
  lines.push(`Veredito: ${metrics.statusHint}`);
  return lines.join('\n');
}

function sanitizeStep(raw: unknown): ChecklistStep | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const title = sanitizeShortString(obj.title, 140);
  if (!title) return null;

  const id = sanitizeShortString(obj.id, 64) || generateId('step');
  const category: StepCategory =
    typeof obj.category === 'string' && VALID_CATEGORIES.has(obj.category)
      ? (obj.category as StepCategory)
      : 'Geral';
  const priority: StepPriority = obj.priority === 'critical' ? 'critical' : 'normal';
  const done = Boolean(obj.done);
  const completedAt =
    done && typeof obj.completedAt === 'string' && !Number.isNaN(Date.parse(obj.completedAt))
      ? obj.completedAt
      : null;
  const note = sanitizeShortString(obj.note, 280);

  return { id, title, category, priority, done, completedAt, note };
}

function sanitizeChecklist(raw: unknown): DeliveryChecklist | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const title = sanitizeShortString(obj.title, 100);
  if (!title) return null;

  const rawId = sanitizeShortString(obj.id, 64);
  const id = rawId && !FORBIDDEN_KEYS.has(rawId) ? rawId : generateId('del');
  const version = sanitizeShortString(obj.version, 32);
  const owner = sanitizeShortString(obj.owner, 60);
  const dueDate =
    typeof obj.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.dueDate.trim())
      ? obj.dueDate.trim()
      : '';
  const templateOrigin: TemplateId =
    typeof obj.templateOrigin === 'string' && VALID_TEMPLATES.has(obj.templateOrigin)
      ? (obj.templateOrigin as TemplateId)
      : 'blank';

  const fallbackIso = new Date().toISOString();
  const createdAt =
    typeof obj.createdAt === 'string' && !Number.isNaN(Date.parse(obj.createdAt))
      ? obj.createdAt
      : fallbackIso;
  const updatedAt =
    typeof obj.updatedAt === 'string' && !Number.isNaN(Date.parse(obj.updatedAt))
      ? obj.updatedAt
      : fallbackIso;

  const rawSteps = Array.isArray(obj.steps) ? obj.steps : [];
  const seenStepIds = new Set<string>();
  const steps: ChecklistStep[] = [];
  for (const item of rawSteps) {
    const clean = sanitizeStep(item);
    if (!clean) continue;
    const uniqueId = seenStepIds.has(clean.id) ? generateId('step') : clean.id;
    seenStepIds.add(uniqueId);
    steps.push({ ...clean, id: uniqueId });
  }

  return { id, title, version, owner, dueDate, templateOrigin, createdAt, updatedAt, steps };
}

/** Sanitiza estado persistido no localStorage contra JSON inválido ou poluição de protótipo. */
export function sanitizePersistedState(raw: unknown): ShipGateState | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.checklists)) return null;

  const seenIds = new Set<string>();
  const checklists: DeliveryChecklist[] = [];
  for (const item of obj.checklists) {
    const clean = sanitizeChecklist(item);
    if (!clean) continue;
    const uniqueId = seenIds.has(clean.id) ? generateId('del') : clean.id;
    seenIds.add(uniqueId);
    checklists.push({ ...clean, id: uniqueId });
  }

  if (checklists.length === 0) return null;

  const activeIdRaw = typeof obj.activeChecklistId === 'string' ? obj.activeChecklistId : '';
  const activeChecklistId = checklists.some((c) => c.id === activeIdRaw)
    ? activeIdRaw
    : checklists[0].id;

  return { activeChecklistId, checklists };
}

/** Valida e importa um backup JSON exportado pelo ShipGate. */
export function parseImportedChecklistJson(jsonText: string): DeliveryChecklist | null {
  try {
    const parsed: unknown = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    const obj = parsed as Record<string, unknown>;
    const candidate = Object.hasOwn(obj, 'checklist') ? obj.checklist : obj;
    const clean = sanitizeChecklist(candidate);
    if (!clean) return null;
    // Gera novo ID para nunca colidir com entregas já existentes
    return {
      ...clean,
      id: generateId('del'),
      updatedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
