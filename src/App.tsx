import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ExportModal } from './components/ExportModal';
import {
  CheckIcon,
  DuplicateIcon,
  FileTextIcon,
  MoonIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  ShieldAlertIcon,
  ShipGateLogo,
  SunIcon,
  TrashIcon,
} from './components/Icons';
import { StepRow } from './components/StepRow';
import {
  DELIVERY_TEMPLATES,
  STEP_CATEGORIES,
  addStep,
  computeGateMetrics,
  createChecklistFromTemplate,
  createInitialState,
  duplicateChecklist,
  filterSteps,
  moveStep,
  removeStep,
  restoreStep,
  sanitizePersistedState,
  setAllStepsDone,
  toggleStep,
  updateStep,
  type ChecklistStep,
  type DeliveryChecklist,
  type ShipGateState,
  type StepCategory,
  type StepPriority,
  type StepStatusFilter,
  type TemplateId,
} from './domain/checklistEngine';

const STATE_STORAGE_KEY = 'shipgate:state:v1';
const THEME_STORAGE_KEY = 'shipgate:theme:v1';

type ThemeMode = 'light' | 'dark';

interface UndoPayload {
  checklistId: string;
  step: ChecklistStep;
  index: number;
}

const STATUS_FILTERS: ReadonlyArray<{ id: StepStatusFilter; label: string }> = [
  { id: 'all', label: 'Todas' },
  { id: 'pending', label: 'Pendentes' },
  { id: 'done', label: 'Concluídas' },
  { id: 'critical', label: 'Críticas' },
];

function loadInitialState(): ShipGateState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createInitialState();
    }
    const raw = window.localStorage.getItem(STATE_STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed: unknown = JSON.parse(raw);
    return sanitizePersistedState(parsed) ?? createInitialState();
  } catch {
    return createInitialState();
  }
}

function loadInitialTheme(): ThemeMode {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'light';
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

/**
 * Aplicação principal do ShipGate — Gerenciador de Checklist de Entrega.
 */
export function App() {
  const [state, setState] = useState<ShipGateState>(() => loadInitialState());
  const [theme, setTheme] = useState<ThemeMode>(() => loadInitialTheme());

  // Estado do formulário de nova etapa
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<StepCategory>('Qualidade');
  const [newPriority, setNewPriority] = useState<StepPriority>('normal');
  const [newNote, setNewNote] = useState('');

  // Filtros da lista
  const [statusFilter, setStatusFilter] = useState<StepStatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<StepCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modais e feedback
  const [exportOpen, setExportOpen] = useState(false);
  const [undoPayload, setUndoPayload] = useState<UndoPayload | null>(null);

  const activeChecklist = useMemo(() => {
    return (
      state.checklists.find((c) => c.id === state.activeChecklistId) ?? state.checklists[0]
    );
  }, [state]);

  const metrics = useMemo(() => computeGateMetrics(activeChecklist.steps), [activeChecklist.steps]);

  const filteredSteps = useMemo(
    () =>
      filterSteps(activeChecklist.steps, {
        status: statusFilter,
        category: categoryFilter,
        query: searchQuery,
      }),
    [activeChecklist.steps, statusFilter, categoryFilter, searchQuery],
  );

  const isFiltered = statusFilter !== 'all' || categoryFilter !== 'all' || searchQuery.trim() !== '';

  // Sincroniza tema no atributo raiz do HTML
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignora ambiente sem permissão de escrita
    }
  }, [theme]);

  // Persiste estado das entregas
  useEffect(() => {
    try {
      window.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignora cota excedida ou storage indisponível
    }
  }, [state]);

  // Auto-oculta toast de Desfazer após 6 segundos
  useEffect(() => {
    if (!undoPayload) return;
    const timer = window.setTimeout(() => setUndoPayload(null), 6000);
    return () => window.clearTimeout(timer);
  }, [undoPayload]);

  const updateActiveChecklist = (updater: (current: DeliveryChecklist) => DeliveryChecklist) => {
    setState((prev) => ({
      ...prev,
      checklists: prev.checklists.map((cl) =>
        cl.id === activeChecklist.id ? updater(cl) : cl,
      ),
    }));
  };

  const handleSelectChecklist = (checklistId: string) => {
    setState((prev) => ({ ...prev, activeChecklistId: checklistId }));
    setStatusFilter('all');
    setCategoryFilter('all');
    setSearchQuery('');
  };

  const handleCreateFromTemplate = (templateId: TemplateId) => {
    const created = createChecklistFromTemplate(templateId);
    setState((prev) => ({
      activeChecklistId: created.id,
      checklists: [created, ...prev.checklists],
    }));
    setStatusFilter('all');
    setCategoryFilter('all');
    setSearchQuery('');
  };

  const handleDuplicateActive = () => {
    const copy = duplicateChecklist(activeChecklist);
    setState((prev) => ({
      activeChecklistId: copy.id,
      checklists: [copy, ...prev.checklists],
    }));
  };

  const handleDeleteActive = () => {
    if (state.checklists.length <= 1) return;
    setState((prev) => {
      const remaining = prev.checklists.filter((c) => c.id !== activeChecklist.id);
      return {
        activeChecklistId: remaining[0].id,
        checklists: remaining,
      };
    });
  };

  const handleImportChecklist = (imported: DeliveryChecklist) => {
    setState((prev) => ({
      activeChecklistId: imported.id,
      checklists: [imported, ...prev.checklists],
    }));
  };

  const handleAddStep = (event: FormEvent) => {
    event.preventDefault();
    if (!newTitle.trim()) return;
    updateActiveChecklist((cl) =>
      addStep(cl, {
        title: newTitle,
        category: newCategory,
        priority: newPriority,
        note: newNote,
      }),
    );
    setNewTitle('');
    setNewNote('');
    setNewPriority('normal');
  };

  const handleRemoveStep = (stepId: string) => {
    const { checklist, removed, index } = removeStep(activeChecklist, stepId);
    if (!removed) return;
    setState((prev) => ({
      ...prev,
      checklists: prev.checklists.map((cl) => (cl.id === activeChecklist.id ? checklist : cl)),
    }));
    setUndoPayload({ checklistId: activeChecklist.id, step: removed, index });
  };

  const handleUndoRemove = () => {
    if (!undoPayload) return;
    setState((prev) => ({
      ...prev,
      checklists: prev.checklists.map((cl) =>
        cl.id === undoPayload.checklistId
          ? restoreStep(cl, undoPayload.step, undoPayload.index)
          : cl,
      ),
    }));
    setUndoPayload(null);
  };

  const handleMetaChange = (
    field: 'title' | 'version' | 'owner' | 'dueDate',
    value: string,
  ) => {
    updateActiveChecklist((cl) => ({
      ...cl,
      [field]: value,
      updatedAt: new Date().toISOString(),
    }));
  };

  return (
    <>
      <a href="#conteudo-principal" className="skip-link">
        Pular para o checklist principal
      </a>

      <div className="app-shell">
        <header className="topbar">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <ShipGateLogo size={22} />
            </div>
            <div className="brand-copy">
              <div className="brand-title-row">
                <span className="brand-name">ShipGate</span>
                <span className="brand-tag">Checklist de Entrega</span>
              </div>
              <p className="brand-sub">Etapas configuráveis, progresso ao vivo e exportação em texto</p>
            </div>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn"
              onClick={() => handleCreateFromTemplate('blank')}
            >
              <PlusIcon size={15} />
              <span>Nova entrega</span>
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setExportOpen(true)}
            >
              <FileTextIcon size={15} />
              <span>Exportar texto</span>
            </button>
            <button
              type="button"
              className="btn btn-icon"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              aria-label={theme === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
              title={theme === 'light' ? 'Modo escuro' : 'Modo claro'}
            >
              {theme === 'light' ? <MoonIcon size={16} /> : <SunIcon size={16} />}
            </button>
          </div>
        </header>

        <div className="workspace-grid">
          <aside className="panel sidebar" aria-label="Entregas e modelos prontos">
            <div className="sidebar-section">
              <div className="section-kicker">
                <span>Minhas entregas</span>
                <span className="tabular">{state.checklists.length}</span>
              </div>

              <div className="delivery-list" role="group" aria-label="Lista de entregas">
                {state.checklists.map((cl) => {
                  const m = computeGateMetrics(cl.steps);
                  const isActive = cl.id === activeChecklist.id;
                  return (
                    <button
                      key={cl.id}
                      type="button"
                      className={`delivery-item${isActive ? ' is-active' : ''}`}
                      aria-pressed={isActive}
                      onClick={() => handleSelectChecklist(cl.id)}
                    >
                      <span className="delivery-item-top">
                        <span className="delivery-item-title">{cl.title || 'Sem título'}</span>
                        <span className="delivery-item-pct">{`${m.percent}%`}</span>
                      </span>
                      <span className="mini-progress" aria-hidden="true">
                        <span
                          className="mini-progress-fill"
                          data-status={m.status}
                          style={{ width: `${m.percent}%` }}
                        />
                      </span>
                      <span className="delivery-item-meta">
                        <span>{`${m.completed}/${m.total} etapas`}</span>
                        <span className="mono">{cl.version || '—'}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sidebar-section">
              <div className="section-kicker">
                <span>Criar a partir de modelo</span>
              </div>
              <div className="template-grid">
                {DELIVERY_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    className="template-btn"
                    title={tpl.description}
                    onClick={() => handleCreateFromTemplate(tpl.id)}
                  >
                    <PlusIcon size={13} />
                    <span>{tpl.shortName}</span>
                  </button>
                ))}
              </div>
            </div>
          </aside>

          <main id="conteudo-principal" className="main-column">
            {/* Cabeçalho da Entrega + Barra de Progresso */}
            <section className="panel gate-card" aria-label="Resumo e progresso da entrega">
              <div className="gate-top">
                <div className="gate-title-group">
                  <label htmlFor="delivery-title-input" className="sr-only">
                    Título da entrega
                  </label>
                  <input
                    id="delivery-title-input"
                    type="text"
                    className="gate-title-input"
                    value={activeChecklist.title}
                    onChange={(e) => handleMetaChange('title', e.target.value)}
                    placeholder="Nome da entrega..."
                    maxLength={100}
                  />

                  <div className="meta-fields">
                    <div className="meta-field">
                      <label htmlFor="meta-version">Versão / Tag</label>
                      <input
                        id="meta-version"
                        type="text"
                        className="meta-input mono"
                        value={activeChecklist.version}
                        onChange={(e) => handleMetaChange('version', e.target.value)}
                        placeholder="v1.0.0"
                        maxLength={32}
                      />
                    </div>
                    <div className="meta-field">
                      <label htmlFor="meta-owner">Responsável</label>
                      <input
                        id="meta-owner"
                        type="text"
                        className="meta-input"
                        value={activeChecklist.owner}
                        onChange={(e) => handleMetaChange('owner', e.target.value)}
                        placeholder="Nome ou squad"
                        maxLength={60}
                      />
                    </div>
                    <div className="meta-field">
                      <label htmlFor="meta-due">Data prevista</label>
                      <input
                        id="meta-due"
                        type="date"
                        className="meta-input mono"
                        value={activeChecklist.dueDate}
                        onChange={(e) => handleMetaChange('dueDate', e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div className="gate-status-box">
                  <span
                    className="status-pill"
                    data-status={metrics.status}
                    data-testid="gate-status-badge"
                    aria-live="polite"
                  >
                    {metrics.status === 'ready' ? (
                      <CheckIcon size={13} />
                    ) : (
                      <ShieldAlertIcon size={13} />
                    )}
                    <span>{metrics.statusLabel}</span>
                  </span>

                  <div className="gate-actions-row">
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={handleDuplicateActive}
                      title="Duplicar entrega atual"
                    >
                      <DuplicateIcon size={13} />
                      <span>Duplicar</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={state.checklists.length <= 1}
                      onClick={handleDeleteActive}
                      title="Excluir esta entrega"
                    >
                      <TrashIcon size={13} />
                      <span>Excluir</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="progress-panel">
                <div className="progress-header">
                  <div className="progress-figure">
                    <span className="progress-percent" data-testid="progress-percent">
                      {`${metrics.percent}%`}
                    </span>
                    <span className="progress-counts">
                      {`${metrics.completed} de ${metrics.total} etapas concluídas`}
                    </span>
                  </div>
                  <span className="progress-hint">{metrics.statusHint}</span>
                </div>

                <div
                  className="progress-track"
                  role="progressbar"
                  aria-valuenow={metrics.percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Progresso geral do checklist de entrega"
                >
                  <div
                    className="progress-fill"
                    data-status={metrics.status}
                    style={{ width: `${metrics.percent}%` }}
                  />
                </div>

                <div className="progress-stats-row">
                  <span>
                    {`Etapas críticas: ${metrics.criticalCompleted}/${metrics.criticalTotal}`}
                  </span>
                  <span>{`Pendentes: ${metrics.pending}`}</span>
                </div>
              </div>
            </section>

            {/* Formulário de Nova Etapa */}
            <section className="panel composer-card" aria-label="Adicionar nova etapa">
              <form onSubmit={handleAddStep} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div className="composer-row">
                  <input
                    type="text"
                    className="text-input"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Adicionar nova etapa configurável (ex.: Testar deploy no celular)..."
                    aria-label="Título da nova etapa"
                    maxLength={140}
                  />
                  <select
                    className="select-input"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as StepCategory)}
                    aria-label="Categoria da nova etapa"
                  >
                    {STEP_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="priority-toggle"
                    aria-pressed={newPriority === 'critical'}
                    onClick={() =>
                      setNewPriority((prev) => (prev === 'critical' ? 'normal' : 'critical'))
                    }
                    title="Marcar etapa como crítica (bloqueia publicação se pendente)"
                  >
                    <ShieldAlertIcon size={14} />
                    <span>Crítica</span>
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={!newTitle.trim()}>
                    <PlusIcon size={15} />
                    <span>Adicionar</span>
                  </button>
                </div>

                <div className="composer-note-row">
                  <input
                    type="text"
                    className="text-input"
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Nota opcional (critério de validação, link interno ou comando)..."
                    aria-label="Observação opcional da nova etapa"
                    maxLength={280}
                  />
                </div>
              </form>
            </section>

            {/* Filtros e Lista de Etapas */}
            <section className="panel checklist-card" aria-label="Etapas do checklist">
              <div className="filter-toolbar">
                <div className="filter-pills" role="group" aria-label="Filtrar por status">
                  {STATUS_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className="pill"
                      aria-pressed={statusFilter === f.id}
                      onClick={() => setStatusFilter(f.id)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="toolbar-right">
                  <select
                    className="select-input"
                    style={{ width: 'auto', height: '34px', fontSize: '0.8rem' }}
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value as StepCategory | 'all')}
                    aria-label="Filtrar por categoria"
                  >
                    <option value="all">Todas categorias</option>
                    {STEP_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  <div className="search-wrap">
                    <SearchIcon size={14} />
                    <input
                      type="search"
                      className="search-input"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar etapa..."
                      aria-label="Buscar etapa por título ou nota"
                    />
                  </div>

                  {activeChecklist.steps.length > 0 && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() =>
                        updateActiveChecklist((cl) =>
                          setAllStepsDone(cl, metrics.completed < metrics.total),
                        )
                      }
                    >
                      {metrics.completed < metrics.total ? 'Concluir todas' : 'Desmarcar todas'}
                    </button>
                  )}
                </div>
              </div>

              {filteredSteps.length === 0 ? (
                <div className="empty-box">
                  <strong>
                    {activeChecklist.steps.length === 0
                      ? 'Esta entrega ainda não tem etapas'
                      : 'Nenhuma etapa encontrada com os filtros atuais'}
                  </strong>
                  <p>
                    {activeChecklist.steps.length === 0
                      ? 'Use o formulário acima para adicionar suas etapas configuráveis ou escolha um modelo na barra lateral.'
                      : 'Tente limpar a busca ou voltar o filtro para "Todas".'}
                  </p>
                  {isFiltered && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        setStatusFilter('all');
                        setCategoryFilter('all');
                        setSearchQuery('');
                      }}
                    >
                      <RotateCcwIcon size={13} />
                      <span>Limpar filtros</span>
                    </button>
                  )}
                </div>
              ) : (
                <ul className="step-list">
                  {filteredSteps.map((step) => {
                    const realIndex = activeChecklist.steps.findIndex((s) => s.id === step.id);
                    return (
                      <StepRow
                        key={step.id}
                        step={step}
                        canMoveUp={!isFiltered && realIndex > 0}
                        canMoveDown={!isFiltered && realIndex < activeChecklist.steps.length - 1}
                        onToggle={(id) => updateActiveChecklist((cl) => toggleStep(cl, id))}
                        onUpdate={(id, patch) =>
                          updateActiveChecklist((cl) => updateStep(cl, id, patch))
                        }
                        onMove={(id, dir) => updateActiveChecklist((cl) => moveStep(cl, id, dir))}
                        onRemove={handleRemoveStep}
                      />
                    );
                  })}
                </ul>
              )}
            </section>
          </main>
        </div>

        <footer className="app-footer">
          <span>
            <strong>ShipGate</strong> · Persistência local no navegador (nenhum dado ou credencial
            sai do dispositivo)
          </span>
          <span className="mono">Vibe Coding · Projeto Final</span>
        </footer>
      </div>

      {undoPayload && (
        <div className="undo-toast" role="status" aria-live="polite">
          <span>{`Etapa removida: "${undoPayload.step.title}"`}</span>
          <button type="button" className="btn btn-sm" onClick={handleUndoRemove}>
            <RotateCcwIcon size={13} />
            <span>Desfazer</span>
          </button>
        </div>
      )}

      {exportOpen && (
        <ExportModal
          checklist={activeChecklist}
          onClose={() => setExportOpen(false)}
          onImportChecklist={handleImportChecklist}
        />
      )}
    </>
  );
}

export default App;
