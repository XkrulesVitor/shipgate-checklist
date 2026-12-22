import { describe, expect, it } from 'vitest';
import {
  DELIVERY_TEMPLATES,
  addStep,
  computeGateMetrics,
  createChecklistFromTemplate,
  createInitialState,
  duplicateChecklist,
  exportChecklist,
  filterSteps,
  moveStep,
  parseImportedChecklistJson,
  removeStep,
  restoreStep,
  sanitizePersistedState,
  setAllStepsDone,
  toggleStep,
  updateStep,
} from '../src/domain/checklistEngine';

describe('ShipGate — checklistEngine', () => {
  it('cria estado inicial com 3 entregas prontas e primeira entrega ativa', () => {
    const state = createInitialState('2026-12-22T12:00:00.000Z');
    expect(state.checklists).toHaveLength(3);
    expect(state.activeChecklistId).toBe(state.checklists[0].id);
    expect(DELIVERY_TEMPLATES.map((t) => t.id)).toEqual([
      'web-final',
      'prod-deploy',
      'feature-release',
      'blank',
    ]);
  });

  it('calcula métricas e transições do Gate (empty -> blocked -> in_progress -> ready)', () => {
    const blank = createChecklistFromTemplate('blank', 'Teste Gate');
    expect(computeGateMetrics(blank.steps).status).toBe('empty');

    let cl = addStep(blank, { title: 'Etapa Crítica', priority: 'critical', category: 'Segurança' });
    cl = addStep(cl, { title: 'Etapa Normal', priority: 'normal', category: 'Documentação' });

    const m1 = computeGateMetrics(cl.steps);
    expect(m1.status).toBe('blocked');
    expect(m1.percent).toBe(0);
    expect(m1.criticalPending).toBe(1);

    // Conclui a crítica -> passa para in_progress
    cl = toggleStep(cl, cl.steps[0].id, '2026-12-22T13:30:00.000Z');
    const m2 = computeGateMetrics(cl.steps);
    expect(m2.status).toBe('in_progress');
    expect(m2.percent).toBe(50);
    expect(m2.criticalPending).toBe(0);

    // Conclui a normal -> Pronto para Publicar (100%)
    cl = toggleStep(cl, cl.steps[1].id, '2026-12-22T13:35:00.000Z');
    const m3 = computeGateMetrics(cl.steps);
    expect(m3.status).toBe('ready');
    expect(m3.percent).toBe(100);
    expect(m3.statusLabel).toBe('Pronto para Publicar');
  });

  it('adiciona, edita, reordena, remove e restaura etapas (Undo) sem mutar original', () => {
    const base = createChecklistFromTemplate('blank', 'Operações');
    expect(addStep(base, { title: '   ' }).steps).toHaveLength(0);

    const c1 = addStep(base, { title: 'Primeira', category: 'Qualidade', priority: 'critical' });
    const c2 = addStep(c1, { title: 'Segunda', category: 'Publicação', priority: 'normal' });
    expect(c1.steps).toHaveLength(1);
    expect(c2.steps).toHaveLength(2);

    const edited = updateStep(c2, c2.steps[1].id, {
      title: 'Segunda Editada',
      note: 'Detalhe importante',
      priority: 'critical',
    });
    expect(edited.steps[1].title).toBe('Segunda Editada');
    expect(edited.steps[1].note).toBe('Detalhe importante');
    expect(edited.steps[1].priority).toBe('critical');

    const moved = moveStep(edited, edited.steps[1].id, 'up');
    expect(moved.steps[0].title).toBe('Segunda Editada');
    // Mover além dos limites não altera ordem
    expect(moveStep(moved, moved.steps[0].id, 'up').steps[0].title).toBe('Segunda Editada');

    const { checklist: afterRemove, removed, index } = removeStep(moved, moved.steps[0].id);
    expect(afterRemove.steps).toHaveLength(1);
    expect(removed?.title).toBe('Segunda Editada');
    expect(index).toBe(0);

    const restored = restoreStep(afterRemove, removed!, index);
    expect(restored.steps).toHaveLength(2);
    expect(restored.steps[0].title).toBe('Segunda Editada');
  });

  it('filtra etapas por status, categoria e busca sem acento', () => {
    const cl = createChecklistFromTemplate('web-final');
    expect(filterSteps(cl.steps, { status: 'done' })).toHaveLength(3);
    expect(filterSteps(cl.steps, { status: 'pending' })).toHaveLength(3);
    expect(filterSteps(cl.steps, { status: 'critical' })).toHaveLength(5);
    expect(filterSteps(cl.steps, { category: 'Segurança' })).toHaveLength(1);

    const byAccent = filterSteps(cl.steps, { query: 'documentacao' });
    expect(byAccent.length).toBeGreaterThanOrEqual(2);
    expect(filterSteps(cl.steps, { query: 'responsivo' })).toHaveLength(1);
  });

  it('marca e desmarca todas as etapas e duplica entregas com IDs novos', () => {
    const cl = createChecklistFromTemplate('feature-release');
    const allDone = setAllStepsDone(cl, true, '2026-12-22T14:00:00.000Z');
    expect(computeGateMetrics(allDone.steps).status).toBe('ready');

    const allReset = setAllStepsDone(allDone, false);
    expect(computeGateMetrics(allReset.steps).completed).toBe(0);

    const copy = duplicateChecklist(allDone);
    expect(copy.id).not.toBe(allDone.id);
    expect(copy.title).toContain('(Cópia)');
    expect(copy.steps[0].id).not.toBe(allDone.steps[0].id);
  });

  it('exporta corretamente em Texto Plano, Markdown e JSON + reimporta backup', () => {
    const cl = createChecklistFromTemplate('web-final', 'Meu App Final', '2026-12-22T15:00:00.000Z');

    const plain = exportChecklist(cl, 'plain', { includeNotes: true, includeAsciiBar: true });
    expect(plain).toContain('CHECKLIST DE ENTREGA: Meu App Final (v1.0.0)');
    expect(plain).toContain('[x]');
    expect(plain).toContain('[ ]');
    expect(plain).toContain('[CRÍTICA]');
    expect(plain).toContain('50%');

    const md = exportChecklist(cl, 'markdown', { includeNotes: false, includeAsciiBar: false });
    expect(md).toContain('# Meu App Final (v1.0.0)');
    expect(md).toContain('- [x]');
    expect(md).toContain('- [ ]');
    expect(md).not.toContain('  >');

    const json = exportChecklist(cl, 'json');
    const reimported = parseImportedChecklistJson(json);
    expect(reimported).not.toBeNull();
    expect(reimported?.title).toBe('Meu App Final');
    expect(reimported?.steps).toHaveLength(cl.steps.length);
    expect(reimported?.id).not.toBe(cl.id);
  });

  it('sanitiza payloads corrompidos ou maliciosos (__proto__) em localStorage e importação', () => {
    expect(sanitizePersistedState(null)).toBeNull();
    expect(sanitizePersistedState([])).toBeNull();
    expect(sanitizePersistedState({ checklists: [] })).toBeNull();
    expect(parseImportedChecklistJson('{json quebrado')).toBeNull();

    const hostile = JSON.parse(
      '{"activeChecklistId":"nao-existe","checklists":[{"id":"__proto__","title":"Seguro","steps":[{"id":"s1","title":"Ok","category":"Invalida","priority":"critical","done":true},{"id":"s1","title":"Dup","done":false},{"title":"   "}]}]}',
    );
    const clean = sanitizePersistedState(hostile);
    expect(clean).not.toBeNull();
    expect(clean!.checklists).toHaveLength(1);
    expect(clean!.checklists[0].id).not.toBe('__proto__');
    expect(clean!.checklists[0].steps).toHaveLength(2);
    expect(clean!.checklists[0].steps[0].category).toBe('Geral');
    expect(clean!.checklists[0].steps[0].id).not.toBe(clean!.checklists[0].steps[1].id);
    expect(clean!.activeChecklistId).toBe(clean!.checklists[0].id);
  });
});
