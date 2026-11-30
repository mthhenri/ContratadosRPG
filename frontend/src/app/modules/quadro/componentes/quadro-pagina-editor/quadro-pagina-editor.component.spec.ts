import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import type { QuadroPaginaDto } from '@contratados-rpg/shared/dtos/quadro';
import {
  QuadroAncoraTipoEnum,
  TipoCampanhaMembroPapelEnum,
  TipoPaginaCadernoEnum,
} from '@contratados-rpg/shared/enums';

import { EDITOR_MARKDOWN_FACTORY } from '../../../../shared/ui/editor-markdown/editor-markdown.component';
import { CadernoEsquadraoColaborativoService } from '../../../pagina-caderno/caderno-esquadrao-colaborativo.service';
import { CadernoFlutuanteStore } from '../../../pagina-caderno/caderno-flutuante.store';
import { PaginaCadernoService } from '../../../pagina-caderno/pagina-caderno.service';
import { pagina } from '../../quadro-teste.fixtures';
import { QuadroPaginaEditor } from './quadro-pagina-editor.component';

const PRIVADA = pagina(500, {
  tipo: TipoPaginaCadernoEnum.PRIVADA,
  usuarioAutorId: 2,
  autorNome: 'Ana',
  privado: true,
});

describe('QuadroPaginaEditor', () => {
  let fixture: ComponentFixture<QuadroPaginaEditor>;
  let api: Record<string, ReturnType<typeof vi.fn>>;
  let colaboracao: Record<string, unknown>;
  const raiz = () => fixture.nativeElement as HTMLElement;

  function montar(aberta: QuadroPaginaDto, papel: TipoCampanhaMembroPapelEnum, usuarioId = 2): void {
    api = {
      listarPaginas: vi.fn(() => of([])),
      recuperarPagina: vi.fn(() => of({ ...aberta, campanhaId: 7, somenteLeitura: false })),
      alterarPagina: vi.fn(),
    };
    colaboracao = {
      abrir: vi.fn(),
      concluir: vi.fn(),
      definirMembros: vi.fn(),
      documento: signal(null),
      estado: signal('SINCRONIZANDO'),
      titulo: signal(''),
      participantes: signal([]),
      awareness: signal(null),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: PaginaCadernoService, useValue: api },
        {
          provide: EDITOR_MARKDOWN_FACTORY,
          useValue: () => ({
            criar: () => Promise.resolve(),
            destruir: vi.fn(),
            obterMarkdown: () => aberta.conteudoMarkdown,
            definirMarkdown: vi.fn(),
            definirSomenteLeitura: vi.fn(),
            aplicarAcao: vi.fn(),
            definirMargemInferiorRolagem: vi.fn(),
          }),
        },
      ],
    });
    TestBed.overrideComponent(QuadroPaginaEditor, {
      set: {
        providers: [
          CadernoFlutuanteStore,
          { provide: CadernoEsquadraoColaborativoService, useValue: colaboracao },
        ],
      },
    });
    fixture = TestBed.createComponent(QuadroPaginaEditor);
    fixture.componentRef.setInput('campanhaId', 7);
    fixture.componentRef.setInput('leitor', { usuarioId, papel });
    fixture.componentRef.setInput('pagina', aberta);
    fixture.detectChanges();
  }

  function semRotaDoCaderno(): void {
    expect(api['listarPaginas']).not.toHaveBeenCalled();
    expect(api['recuperarPagina']).not.toHaveBeenCalled();
    expect(colaboracao['abrir']).not.toHaveBeenCalled();
    expect(raiz().textContent).toContain('Somente leitura');
    expect(raiz().querySelector('input')).toBeNull();
  }

  it('mestre em página do esquadrão só lê, sem rota do Caderno', () => {
    montar(pagina(500), TipoCampanhaMembroPapelEnum.MESTRE, 1);
    semRotaDoCaderno();
  });

  it('espectador só lê, sem rota do Caderno', () => {
    montar(pagina(500), TipoCampanhaMembroPapelEnum.ESPECTADOR);
    semRotaDoCaderno();
  });

  it('mestre em página privada de jogador só lê', () => {
    montar(PRIVADA, TipoCampanhaMembroPapelEnum.MESTRE, 1);
    semRotaDoCaderno();
  });

  it('o autor da privada recebe o título e o texto gravados', () => {
    montar(PRIVADA, TipoCampanhaMembroPapelEnum.JOGADOR);
    fixture.detectChanges();
    expect(api['recuperarPagina']).toHaveBeenCalledWith(500);
    expect(raiz().querySelector<HTMLInputElement>('[data-foco-inicial]')?.value).toBe('Página 500');
    expect(colaboracao['abrir']).not.toHaveBeenCalled();
  });

  it('"Ligar este trecho" fecha, conta e pede a âncora sobre o texto gravado', async () => {
    montar({ ...PRIVADA, conteudoMarkdown: 'Um.\n\n**Dois** trechos.' }, TipoCampanhaMembroPapelEnum.JOGADOR);
    fixture.componentRef.setInput('ligavel', true);
    fixture.componentRef.setInput('ancoras', [
      { tipo: QuadroAncoraTipoEnum.TRECHO, citacao: 'Um.', indiceBloco: 0 },
    ]);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(raiz().textContent).toContain('1 trecho ligado');

    const eventos: unknown[] = [];
    fixture.componentInstance.fechou.subscribe(() => eventos.push('fechou'));
    fixture.componentInstance.ligarTrecho.subscribe((dto) => eventos.push(dto));
    const componente = fixture.componentInstance as unknown as {
      aoLigarTrecho(trecho: { texto: string; indice: number }): Promise<void>;
    };
    await componente.aoLigarTrecho({ texto: 'Dois trechos.', indice: 1 });
    expect(eventos).toEqual([
      'fechou',
      {
        paginaId: 500,
        ancora: { tipo: QuadroAncoraTipoEnum.TRECHO, citacao: 'Dois trechos.', indiceBloco: 1 },
      },
    ]);
  });

  it('só leitura não conta os trechos ligados', () => {
    montar(pagina(500), TipoCampanhaMembroPapelEnum.ESPECTADOR);
    fixture.componentRef.setInput('ancoras', [
      { tipo: QuadroAncoraTipoEnum.TRECHO, citacao: 'texto', indiceBloco: 0 },
    ]);
    fixture.detectChanges();
    expect(raiz().textContent).not.toContain('trecho ligado');
  });

  it('o jogador na do esquadrão abre a sessão colaborativa e a conclui ao fechar', () => {
    montar(pagina(500), TipoCampanhaMembroPapelEnum.JOGADOR);
    expect(colaboracao['abrir']).toHaveBeenCalledWith(500);
    expect(api['recuperarPagina']).not.toHaveBeenCalled();
    fixture.componentRef.setInput('pagina', null);
    fixture.detectChanges();
    expect(colaboracao['concluir']).toHaveBeenCalled();
  });
});
