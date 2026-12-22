import { useState, type FormEvent } from 'react';
import {
  STEP_CATEGORIES,
  type ChecklistStep,
  type StepCategory,
  type StepPriority,
} from '../domain/checklistEngine';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  EditIcon,
  ShieldAlertIcon,
  TrashIcon,
} from './Icons';

export interface StepRowProps {
  step: ChecklistStep;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onToggle: (stepId: string) => void;
  onUpdate: (
    stepId: string,
    patch: { title: string; category: StepCategory; priority: StepPriority; note: string },
  ) => void;
  onMove: (stepId: string, direction: 'up' | 'down') => void;
  onRemove: (stepId: string) => void;
}

/**
 * Linha interativa de etapa do checklist com marcação, edição inline,
 * reordenação acessível (↑/↓) e exclusão.
 */
export function StepRow({
  step,
  canMoveUp,
  canMoveDown,
  onToggle,
  onUpdate,
  onMove,
  onRemove,
}: StepRowProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(step.title);
  const [draftCategory, setDraftCategory] = useState<StepCategory>(step.category);
  const [draftPriority, setDraftPriority] = useState<StepPriority>(step.priority);
  const [draftNote, setDraftNote] = useState(step.note);

  const openEditor = () => {
    setDraftTitle(step.title);
    setDraftCategory(step.category);
    setDraftPriority(step.priority);
    setDraftNote(step.note);
    setIsEditing(true);
  };

  const handleSave = (event: FormEvent) => {
    event.preventDefault();
    if (!draftTitle.trim()) return;
    onUpdate(step.id, {
      title: draftTitle,
      category: draftCategory,
      priority: draftPriority,
      note: draftNote,
    });
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <li className="step-row">
        <form className="step-edit-form" onSubmit={handleSave}>
          <div className="step-edit-grid">
            <input
              type="text"
              className="text-input"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              aria-label="Editar título da etapa"
              maxLength={140}
              required
            />
            <select
              className="select-input"
              value={draftCategory}
              onChange={(e) => setDraftCategory(e.target.value as StepCategory)}
              aria-label="Editar categoria da etapa"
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
              aria-pressed={draftPriority === 'critical'}
              onClick={() =>
                setDraftPriority((prev) => (prev === 'critical' ? 'normal' : 'critical'))
              }
            >
              <ShieldAlertIcon size={14} />
              <span>Crítica</span>
            </button>
          </div>
          <input
            type="text"
            className="text-input"
            value={draftNote}
            onChange={(e) => setDraftNote(e.target.value)}
            placeholder="Observação opcional para a equipe..."
            aria-label="Editar observação da etapa"
            maxLength={280}
          />
          <div className="step-edit-actions">
            <button type="button" className="btn btn-sm" onClick={() => setIsEditing(false)}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              Salvar etapa
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li
      className={`step-row${step.done ? ' is-done' : ''}${step.priority === 'critical' ? ' is-critical' : ''}`}
    >
      <div className="step-main">
        <button
          type="button"
          className="step-checkbox"
          aria-pressed={step.done}
          aria-label={step.done ? `Desmarcar etapa: ${step.title}` : `Concluir etapa: ${step.title}`}
          onClick={() => onToggle(step.id)}
        >
          {step.done && <CheckIcon size={14} />}
        </button>

        <div className="step-content">
          <span className="step-title">{step.title}</span>
          {step.note && <p className="step-note">{step.note}</p>}
          <div className="step-badges">
            <span className="tag-badge">{step.category}</span>
            {step.priority === 'critical' && (
              <span className="tag-badge is-critical">
                <ShieldAlertIcon size={11} />
                <span>Crítica</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="step-actions">
        <button
          type="button"
          className="btn btn-icon"
          disabled={!canMoveUp}
          onClick={() => onMove(step.id, 'up')}
          aria-label={`Mover etapa "${step.title}" para cima`}
          title="Mover para cima"
        >
          <ArrowUpIcon size={14} />
        </button>
        <button
          type="button"
          className="btn btn-icon"
          disabled={!canMoveDown}
          onClick={() => onMove(step.id, 'down')}
          aria-label={`Mover etapa "${step.title}" para baixo`}
          title="Mover para baixo"
        >
          <ArrowDownIcon size={14} />
        </button>
        <button
          type="button"
          className="btn btn-icon"
          onClick={openEditor}
          aria-label={`Editar etapa "${step.title}"`}
          title="Editar etapa"
        >
          <EditIcon size={14} />
        </button>
        <button
          type="button"
          className="btn btn-icon"
          onClick={() => onRemove(step.id)}
          aria-label={`Excluir etapa "${step.title}"`}
          title="Excluir etapa"
        >
          <TrashIcon size={14} />
        </button>
      </div>
    </li>
  );
}
