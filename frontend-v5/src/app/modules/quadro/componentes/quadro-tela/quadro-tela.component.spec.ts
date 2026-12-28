import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import type { QuadroAncoraTrechoDto, QuadroDto } from '@contratados-rpg/shared/dtos/quadro';
import {
  QuadroAncoraTipoEnum,
  TipoCampanhaMembroPapelEnum,
  TipoDocumentoEnum,
  TipoQuadroEnum,
  TipoQuadroItemEnum,
} from '@contratados-rpg/shared/enums';

import { ConfirmacaoService } from '../../../../shared/ui/confirmacao/confirmacao.service';
import { NotificacaoService } from '../../../../shared/ui/notificacao/notificacao.service';
import { fio, lugarDocumento, lugarNota, lugarPagina, pagina, quadro } from '../../quadro-teste.fixtures';
import { QuadroStore } from '../../quadro.store';
import { QuadroTela } from './quadro-tela.component';

describe('QuadroTela', () => {
  let fixture: ComponentFixture<QuadroTela>;
  let atual: ReturnType<typeof signal<QuadroDto | null>>;
  let store: Record<string, unknown>;
  let confirmar: ReturnType<typeof vi.fn>;
  let notificar: ReturnType<typeof vi.fn>;

  const raiz = () => fixture.nativeElement as HTMLElement;
  const botao = (texto: string) =>
    Array.from(raiz().querySelectorAll<HTMLButtonElement>('.quadro-tela__barra button')).find(
      (item) => item.textContent?.trim() === texto,
    );
  const papel = (id: number) => raiz().querySelector<HTMLElement>(`[data-lugar="${id}"]`)!;
  const teclar = (alvo: HTMLElement, key: string) => {
    alvo.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    fixture.detectChanges();
  };

  function montar(inicial: QuadroDto, papelDoLeitor = TipoCampanhaMembroPapelEnum.JOGADOR): void {
    atual = signal<QuadroDto | null>(inicial);
    confirmar = vi.fn(() => Promise.resolve(false));
    notificar = vi.fn();
    store = {
      campanhaId: 7,
      quadro: atual,
      editavel: signal(inicial.editavel),
      leitor: signal({ usuarioId: 2, papel: papelDoLeitor }),
      novas: signal(new Set<number>()),
      ativo: signal(inicial.tipo),
      carregando: signal(false),
      erro: signal(false),
      ultimaAcao: signal(null),
      chegadas: signal(new Set<number>()),
      dispensarChegada: vi.fn(),
      trocar: vi.fn(),
      criarFio: vi.fn(() => of(fio(99, 1, 2))),
      tirar: vi.fn(),
      cortarFio: vi.fn(),
      prender: vi.fn(() => of(lugarDocumento(5, 55))),
      criarCategoria: vi.fn(() => of({ id: 1 })),
      criarPagina: vi.fn(() => of(lugarNota(9))),
      alterarPrivacidadeDaPagina: vi.fn(() => of(null)),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: QuadroStore, useValue: store },
        { provide: ConfirmacaoService, useValue: { confirmar } },
        { provide: NotificacaoService, useValue: { notificar } },
      ],
    });
    fixture = TestBed.createComponent(QuadroTela);
    fixture.detectChanges();
  }

  beforeEach(() => localStorage.clear());

  it('quem edita vê criar e Ligar; só leitura mostra o chip e esconde a criação', () => {
    montar(quadro());
    expect(botao('+ Nota')).toBeDefined();
    expect(botao('Ligar')).toBeDefined();
    expect(raiz().textContent).not.toContain('Só leitura');
    TestBed.resetTestingModule();
    montar(quadro({ editavel: false }));
    expect(botao('+ Nota')).toBeUndefined();
    expect(botao('+ Zona')).toBeUndefined();
    expect(botao('Categorias')).toBeDefined();
    expect(raiz().textContent).toContain('Só leitura');
  });

  it('o mestre tem o seletor dos dois quadros', () => {
    montar(quadro({ tipo: TipoQuadroEnum.MESTRE }), TipoCampanhaMembroPapelEnum.MESTRE);
    const opcoes = Array.from(raiz().querySelectorAll('.quadro-tela__qual-item')).map((item) =>
      item.textContent?.trim(),
    );
    expect(opcoes).toEqual(['Meu quadro', 'Quadro dos jogadores']);
  });

  it('modo Ligar por teclado liga dois itens; Esc sai do modo', () => {
    montar(quadro({ fios: [] }));
    botao('Ligar')!.click();
    fixture.detectChanges();
    expect(raiz().textContent).toContain('Escolha o primeiro item');
    teclar(papel(1), 'Enter');
    teclar(papel(2), 'Enter');
    expect(store['criarFio']).toHaveBeenCalledWith(1, 2, null);
    botao('Ligar')!.click();
    fixture.detectChanges();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(raiz().querySelector('.quadro-tela__dica')).toBeNull();
  });

  it('não liga duas vezes o mesmo par, em qualquer sentido', () => {
    montar(quadro({ fios: [fio(10, 2, 1)] }));
    botao('Ligar')!.click();
    fixture.detectChanges();
    teclar(papel(1), 'Enter');
    teclar(papel(2), 'Enter');
    expect(store['criarFio']).not.toHaveBeenCalled();
    expect(notificar).toHaveBeenCalled();
  });

  it('tirar um item com fios pergunta antes; sem fios, tira direto', async () => {
    montar(quadro());
    teclar(papel(1), 'Delete');
    await Promise.resolve();
    expect(confirmar).toHaveBeenCalled();
    expect(store['tirar']).not.toHaveBeenCalled();
    atual.set(quadro({ fios: [] }));
    fixture.detectChanges();
    confirmar.mockClear();
    teclar(papel(1), 'Delete');
    expect(confirmar).not.toHaveBeenCalled();
    expect(store['tirar']).toHaveBeenCalled();
  });

  it('sugere categorias na primeira abertura, sem gravar sozinho, e lembra o "Agora não"', () => {
    montar(quadro({ categorias: [] }));
    expect(raiz().textContent).toContain('Categorias sugeridas');
    expect(store['criarCategoria']).not.toHaveBeenCalled();
    Array.from(raiz().querySelectorAll('button'))
      .find((item) => item.textContent?.includes('Agora não'))!
      .click();
    fixture.detectChanges();
    expect(raiz().textContent).not.toContain('Categorias sugeridas');
    TestBed.resetTestingModule();
    montar(quadro({ categorias: [] }));
    expect(raiz().textContent).not.toContain('Categorias sugeridas');
  });

  it('o destaque de uma categoria excluída por outra pessoa se desfaz sozinho', () => {
    montar(quadro({ lugares: [lugarNota(1, { categoriaId: 20 }), lugarNota(2)] }));
    const apagados = () => raiz().querySelectorAll('.quadro-mural__item--apagado').length;
    raiz()
      .querySelector<HTMLButtonElement>('.quadro-legenda__entrada[aria-label^="Pista"]')!
      .click();
    fixture.detectChanges();
    expect(apagados()).toBe(1);
    atual.set(quadro({ categorias: [] }));
    fixture.detectChanges();
    expect(apagados()).toBe(0);
  });

  it('quadro vazio mostra o aviso', () => {
    montar(quadro({ lugares: [], fios: [], zonas: [] }));
    expect(raiz().textContent).toContain('Nada preso ainda.');
  });

  it('prender um documento já preso não duplica: avisa e vai até ele', () => {
    montar(quadro({ lugares: [lugarNota(1), lugarDocumento(2, 55)], fios: [] }));
    fixture.componentRef.setInput('prenderDocumentoId', 55);
    fixture.detectChanges();
    expect(store['prender']).not.toHaveBeenCalled();
    expect(notificar).toHaveBeenCalledWith(
      expect.objectContaining({ resumo: 'Isso já está no quadro.' }),
    );
  });

  it('prender um documento novo grava o lugar no quadro', () => {
    montar(quadro({ fios: [] }));
    fixture.componentRef.setInput('prenderDocumentoId', 55);
    fixture.detectChanges();
    expect(store['prender']).toHaveBeenCalledWith(
      expect.objectContaining({ tipoItem: TipoQuadroItemEnum.DOCUMENTO, itemId: 55 }),
    );
  });

  it('de um trecho: o mesmo par se liga por trechos diferentes, não pelo mesmo', () => {
    const [chave, camera] = ['A chave sumiu do quadro.', 'A câmera parou à meia-noite.'];
    const ancora = (citacao: string, indiceBloco: number): QuadroAncoraTrechoDto => ({
      tipo: QuadroAncoraTipoEnum.TRECHO,
      citacao,
      indiceBloco,
    });
    montar(
      quadro({
        lugares: [
          lugarPagina(1, 500, { conteudoMarkdown: `${chave}\n\n${camera}` }),
          lugarNota(2),
        ],
        fios: [fio(10, 1, 2, { ancoraOrigem: ancora(chave, 0) })],
      }),
    );
    const componente = fixture.componentInstance as unknown as {
      aoEscolherTrecho(dto: unknown): void;
    };
    componente.aoEscolherTrecho({ origemId: 1, ancora: ancora(chave, 0) });
    fixture.detectChanges();
    expect(raiz().textContent).toContain('Clique no item que se liga a este trecho.');
    teclar(papel(2), 'Enter');
    expect(store['criarFio']).not.toHaveBeenCalled();
    expect(notificar).toHaveBeenCalled();

    componente.aoEscolherTrecho({ origemId: 1, ancora: ancora(camera, 1) });
    fixture.detectChanges();
    teclar(papel(2), 'Enter');
    expect(store['criarFio']).toHaveBeenCalledWith(1, 2, ancora(camera, 1));
  });

  it('ponto na foto: marcar entra no modo Ligar; remarcar altera o fio sem entrar nele', () => {
    const ponto = { tipo: QuadroAncoraTipoEnum.PONTO as const, x: 0.2, y: 0.4, rotulo: 'porta' };
    montar(
      quadro({
        lugares: [lugarDocumento(1, 55, TipoDocumentoEnum.IMAGEM), lugarNota(2)],
        fios: [fio(10, 1, 2, { rotulo: 'foi aqui', ancoraOrigem: ponto })],
      }),
    );
    store['alterarFio'] = vi.fn();
    const componente = fixture.componentInstance as unknown as {
      marcarPontoNaFoto(lugar: { id: number }): void;
      remarcarPontoDoFio(fio: { id: number }): void;
      aoMarcarPonto(posicao: { x: number; y: number }): void;
    };
    componente.marcarPontoNaFoto({ id: 1 });
    fixture.detectChanges();
    expect(raiz().querySelector('app-quadro-ponto-janela')).not.toBeNull();
    componente.aoMarcarPonto({ x: 0.7, y: 0.1 });
    fixture.detectChanges();
    expect(raiz().querySelector('app-quadro-ponto-janela')).toBeNull();
    expect(raiz().textContent).toContain('Clique no item que se liga a este ponto.');
    teclar(papel(2), 'Enter');
    expect(store['criarFio']).toHaveBeenCalledWith(1, 2, {
      ...ponto,
      x: 0.7,
      y: 0.1,
      rotulo: null,
    });

    componente.remarcarPontoDoFio({ id: 10 });
    fixture.detectChanges();
    componente.aoMarcarPonto({ x: 0.9, y: 0.8 });
    fixture.detectChanges();
    expect(store['alterarFio']).toHaveBeenCalledWith(10, 'foi aqui', false, {
      ...ponto,
      x: 0.9,
      y: 0.8,
    });
    expect(raiz().querySelector('.quadro-tela__dica')).toBeNull();
  });

  it('"+ Página" só no quadro editável', () => {
    montar(quadro());
    botao('+ Página')!.click();
    expect(store['criarPagina']).toHaveBeenCalledWith(
      expect.objectContaining({ titulo: 'Nova página' }),
    );
    TestBed.resetTestingModule();
    montar(quadro({ editavel: false }));
    expect(botao('+ Página')).toBeUndefined();
  });

  it('tornar a página privada pergunta antes; compartilhar só segue com o pendente gravado', async () => {
    montar(quadro({ lugares: [lugarPagina(1, 500)], fios: [] }));
    const componente = fixture.componentInstance as unknown as {
      alterarPrivacidadeDaPagina(dto: unknown): Promise<void>;
    };
    await componente.alterarPrivacidadeDaPagina({ pagina: pagina(500), privado: true });
    expect(confirmar).toHaveBeenCalled();
    expect(store['alterarPrivacidadeDaPagina']).not.toHaveBeenCalled();

    fixture.componentRef.setInput('descarregarNoCaderno', () => of(false));
    await componente.alterarPrivacidadeDaPagina({ pagina: pagina(500), privado: false });
    expect(store['alterarPrivacidadeDaPagina']).not.toHaveBeenCalled();

    fixture.componentRef.setInput('descarregarNoCaderno', () => of(true));
    await componente.alterarPrivacidadeDaPagina({ pagina: pagina(500), privado: false });
    expect(store['alterarPrivacidadeDaPagina']).toHaveBeenCalledWith(500, false);
  });
});
