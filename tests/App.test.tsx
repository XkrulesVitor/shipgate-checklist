import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../src/App';

describe('ShipGate — integração da interface', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('carrega entrega inicial com 50%, status Bloqueado e libera Pronto para Publicar ao concluir todas', () => {
    render(<App />);

    expect(screen.getByTestId('progress-percent')).toHaveTextContent('50%');
    expect(screen.getByTestId('gate-status-badge')).toHaveTextContent('Bloqueado');

    fireEvent.click(screen.getByRole('button', { name: 'Concluir todas' }));

    expect(screen.getByTestId('progress-percent')).toHaveTextContent('100%');
    expect(screen.getByTestId('gate-status-badge')).toHaveTextContent('Pronto para Publicar');
  });

  it('permite adicionar nova etapa crítica, editar inline, reordenar e desfazer exclusão (Undo)', () => {
    render(<App />);

    const titleInput = screen.getByLabelText('Título da nova etapa');
    fireEvent.change(titleInput, { target: { value: 'Revisar links do README' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crítica' }));
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));

    expect(screen.getByText('Revisar links do README')).toBeInTheDocument();

    // Edita a etapa criada
    fireEvent.click(screen.getByRole('button', { name: 'Editar etapa "Revisar links do README"' }));
    const editTitle = screen.getByLabelText('Editar título da etapa');
    fireEvent.change(editTitle, { target: { value: 'Revisar todos os links finais' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar etapa' }));
    expect(screen.getByText('Revisar todos os links finais')).toBeInTheDocument();

    // Move para cima
    fireEvent.click(
      screen.getByRole('button', { name: 'Mover etapa "Revisar todos os links finais" para cima' }),
    );

    // Exclui e desfaz com Undo
    fireEvent.click(
      screen.getByRole('button', { name: 'Excluir etapa "Revisar todos os links finais"' }),
    );
    expect(screen.queryByText('Revisar todos os links finais')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    expect(screen.getByText('Revisar todos os links finais')).toBeInTheDocument();
  });

  it('abre modal de Exportação em Texto, alterna para Markdown/JSON e fecha com Escape', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Exportar texto' }));

    const dialog = screen.getByRole('dialog');
    const preview = within(dialog).getByTestId('export-preview-textarea') as HTMLTextAreaElement;
    expect(preview.value).toContain('CHECKLIST DE ENTREGA: Entrega do Projeto Final Web');
    expect(preview.value).toContain('[x]');

    fireEvent.click(within(dialog).getByRole('button', { name: 'Markdown (.md)' }));
    expect(preview.value).toContain('# Entrega do Projeto Final Web');
    expect(preview.value).toContain('- [x]');

    fireEvent.click(within(dialog).getByRole('button', { name: 'JSON Backup (.json)' }));
    expect(preview.value).toContain('"schema": "shipgate-checklist/v1"');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('cria entrega a partir de template, alterna modo escuro e resiste a localStorage corrompido', () => {
    window.localStorage.setItem('shipgate:state:v1', '{json quebrado');
    render(<App />);

    // Deve cair no estado inicial íntegro
    expect(screen.getByDisplayValue('Entrega do Projeto Final Web')).toBeInTheDocument();

    // Cria a partir do template Em branco
    fireEvent.click(screen.getByRole('button', { name: 'Em branco' }));
    expect(screen.getByTestId('gate-status-badge')).toHaveTextContent('Sem etapas');
    expect(screen.getByText('Esta entrega ainda não tem etapas')).toBeInTheDocument();

    // Alterna modo escuro
    fireEvent.click(screen.getByRole('button', { name: 'Ativar modo escuro' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });
});
