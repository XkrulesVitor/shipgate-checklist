import { useEffect, useMemo, useRef, useState } from 'react';
import {
  exportChecklist,
  parseImportedChecklistJson,
  type DeliveryChecklist,
  type ExportFormat,
} from '../domain/checklistEngine';
import { CheckIcon, CloseIcon, CopyIcon, DownloadIcon, UploadIcon } from './Icons';

export interface ExportModalProps {
  checklist: DeliveryChecklist;
  onClose: () => void;
  onImportChecklist: (imported: DeliveryChecklist) => void;
}

const FORMAT_LABELS: ReadonlyArray<{ id: ExportFormat; label: string; ext: string; mime: string }> = [
  { id: 'plain', label: 'Texto Plano (.txt)', ext: 'txt', mime: 'text/plain;charset=utf-8' },
  { id: 'markdown', label: 'Markdown (.md)', ext: 'md', mime: 'text/markdown;charset=utf-8' },
  { id: 'json', label: 'JSON Backup (.json)', ext: 'json', mime: 'application/json;charset=utf-8' },
];

/**
 * Modal de exportação em tempo real (Texto Plano, Markdown e JSON)
 * com cópia segura, download do arquivo e importação de backup JSON.
 */
export function ExportModal({ checklist, onClose, onImportChecklist }: ExportModalProps) {
  const [format, setFormat] = useState<ExportFormat>('plain');
  const [includeNotes, setIncludeNotes] = useState(true);
  const [includeAsciiBar, setIncludeAsciiBar] = useState(true);
  const [includeTimestamps, setIncludeTimestamps] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const exportedText = useMemo(
    () =>
      exportChecklist(checklist, format, {
        includeNotes,
        includeAsciiBar,
        includeTimestamps,
      }),
    [checklist, format, includeNotes, includeAsciiBar, includeTimestamps],
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    let success = false;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(exportedText);
        success = true;
      } catch {
        success = false;
      }
    }

    if (!success && typeof document !== 'undefined' && typeof document.execCommand === 'function') {
      const textarea = document.createElement('textarea');
      textarea.value = exportedText;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        success = document.execCommand('copy');
      } catch {
        success = false;
      } finally {
        document.body.removeChild(textarea);
      }
    }

    if (success) {
      setCopied(true);
      setFeedback({ text: 'Texto copiado para a área de transferência.' });
    } else {
      setCopied(false);
      setFeedback({
        text: 'Não foi possível copiar automaticamente. Selecione o texto acima e use Ctrl+C.',
        isError: true,
      });
    }
  };

  const handleDownload = () => {
    const meta = FORMAT_LABELS.find((f) => f.id === format) ?? FORMAT_LABELS[0];
    const safeName =
      checklist.title
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'checklist-entrega';

    const blob = new Blob([exportedText], { type: meta.mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeName}.${meta.ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setFeedback({ text: `Arquivo ${safeName}.${meta.ext} baixado.` });
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedChecklistJson(text);
      if (!imported) {
        setFeedback({
          text: 'Arquivo JSON inválido. Selecione um backup exportado pelo ShipGate.',
          isError: true,
        });
        return;
      }
      onImportChecklist(imported);
      onClose();
    } catch {
      setFeedback({ text: 'Não foi possível ler o arquivo selecionado.', isError: true });
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="modal-card">
        <div className="modal-head">
          <div>
            <h2 id="export-modal-title" className="modal-title">
              Exportar Checklist em Texto
            </h2>
            <p className="modal-sub">
              Pronto para colar no WhatsApp, Slack, Pull Request ou salvar como backup.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-icon"
            onClick={onClose}
            aria-label="Fechar modal de exportação"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="filter-pills" role="group" aria-label="Formato de exportação">
          {FORMAT_LABELS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="pill"
              aria-pressed={format === item.id}
              onClick={() => {
                setFormat(item.id);
                setFeedback(null);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        {format !== 'json' && (
          <div className="export-options">
            <label className="export-check">
              <input
                type="checkbox"
                checked={includeNotes}
                onChange={(e) => setIncludeNotes(e.target.checked)}
              />
              <span>Incluir notas das etapas</span>
            </label>
            <label className="export-check">
              <input
                type="checkbox"
                checked={includeAsciiBar}
                onChange={(e) => setIncludeAsciiBar(e.target.checked)}
              />
              <span>Barra visual de progresso</span>
            </label>
            <label className="export-check">
              <input
                type="checkbox"
                checked={includeTimestamps}
                onChange={(e) => setIncludeTimestamps(e.target.checked)}
              />
              <span>Horário de conclusão</span>
            </label>
          </div>
        )}

        <textarea
          className="export-preview"
          value={exportedText}
          readOnly
          aria-label="Prévia do texto exportado"
          data-testid="export-preview-textarea"
        />

        {feedback && (
          <p
            className={`feedback-msg${feedback.isError ? ' is-error' : ''}`}
            role={feedback.isError ? 'alert' : 'status'}
          >
            {feedback.text}
          </p>
        )}

        <div className="modal-footer">
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="sr-only"
              onChange={(e) => {
                void handleImportFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              className="btn btn-subtle"
              onClick={() => fileInputRef.current?.click()}
            >
              <UploadIcon size={15} />
              <span>Importar JSON</span>
            </button>
          </div>

          <div className="gate-actions-row">
            <button type="button" className="btn" onClick={handleDownload}>
              <DownloadIcon size={15} />
              <span>Baixar arquivo</span>
            </button>
            <button type="button" className="btn btn-primary" onClick={handleCopy}>
              {copied ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
              <span>{copied ? 'Copiado!' : 'Copiar texto'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
