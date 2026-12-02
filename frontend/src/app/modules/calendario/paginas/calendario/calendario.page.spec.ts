import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { Subject, of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import type { CalendarioAnexoDto, CalendarioRecuperadoDto } from '@contratados-rpg/shared/dtos/calendario';
import { TipoCalendarioAnexoEnum, TipoPaginaCadernoEnum } from '@contratados-rpg/shared/enums';

import { SessaoService } from '../../../../core/services/sessao.service';
import { TempoRealService } from '../../../../core/services/tempo-real.service';
import { TopbarContextoService } from '../../../../core/services/topbar-contexto.service';
import { BibliotecaFlutuante } from '../../../documento/componentes/biblioteca-flutuante/biblioteca-flutuante.component';
import { CadernoFlutuante } from '../../../pagina-caderno/caderno-flutuante.component';
import { CampanhaService } from '../../../campanha/campanha.service';
import { CampanhaIrPara } from '../../../campanha/componentes/campanha-ir-para/campanha-ir-para.component';
import { CalendarioService } from '../../calendario.service';
import { CalendarioPage } from './calendario.page';

// As janelas flutuantes e o "Ir para" têm dependências próprias; aqui só importa a quem a página manda abrir.
const caderno = { abrirPagina: vi.fn(), abrirPaginaDoEsquadrao: vi.fn() };
const biblioteca = { abrirDocumentoPorId: vi.fn() };

@Component({ selector: 'app-caderno-flutuante', template: '' })
class CadernoFalso {
  readonly mostrarGatilho = input(true);
  readonly campanhaId = input(0);
  readonly campanhaNome = input('');
  readonly usuarioAtivoId = input(0);
  readonly ehMestre = input(false);
  readonly membros = input<readonly unknown[]>([]);
  readonly temInventario = input(true);
  abrirPagina = caderno.abrirPagina;
  abrirPaginaDoEsquadrao = caderno.abrirPaginaDoEsquadrao;
}

@Component({ selector: 'app-biblioteca-flutuante', template: '' })
class BibliotecaFalsa {
  readonly campanhaId = input(0);
  readonly campanhaNome = input('');
  readonly ehMestre = input(false);
  readonly paginaRota = input<readonly (string | number)[] | null>(null);
  abrirDocumentoPorId = biblioteca.abrirDocumentoPorId;
}

@Component({ selector: 'app-campanha-ir-para', template: '' })
class IrParaFalso {
  readonly atual = input('');
  readonly papel = input('');
  readonly campanhaId = input(0);
}

function dados(podeAlterarHoje: boolean, podeCriar: boolean): CalendarioRecuperadoDto {
  return {
    campanhaId: 2,
    hojeData: '2026-03-08',
    inicioData: '2026-03-01',
    fimData: '2026-04-04',
    eventos: [],
    anexosDoDia: [],
    podeAlterarHoje,
    podeCriar,
  };
}

function anexo(parcial: Partial<CalendarioAnexoDto>): CalendarioAnexoDto {
  return {
    id: 1,
    tipo: TipoCalendarioAnexoEnum.DOCUMENTO,
    eventoId: null,
    anexoData: '2026-03-12',
    usuarioAutorId: 1,
    bloqueado: false,
    titulo: 'Mapa',
    documentoId: 5,
    paginaCadernoId: null,
    paginaTipo: null,
    autorNome: null,
    removivel: true,
    ...parcial,
  };
}

interface PaginaInterna {
  itensMenu(): readonly { id: string }[];
  abrirMenuDoDia(data: string, x: number, y: number): void;
  abrirAnexo(anexo: CalendarioAnexoDto): void;
  aoAtrelar(): void;
  atrelar: { set(valor: unknown): void; (): unknown };
  ehMestre(): boolean;
}

describe('CalendarioPage', () => {
  function montar(papel: 'MESTRE' | 'JOGADOR' | 'ESPECTADOR') {
    const recuperar = vi.fn(() => of(dados(papel === 'MESTRE', papel !== 'ESPECTADOR')));
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: { get: (chave: string) => (chave === 'campanhaId' || chave === 'id' ? '2' : null) },
              data: papel === 'ESPECTADOR' ? { painelEspectador: { campanha: { nome: 'Mesa' } } } : {},
            },
          },
        },
        { provide: CalendarioService, useValue: { recuperar } },
        {
          provide: TempoRealService,
          useValue: {
            conectar: vi.fn(),
            entrarSalaCampanha: vi.fn(),
            sairSalaCampanha: vi.fn(),
            calendarioAlterado$: new Subject(),
            documentoAlterado$: new Subject(),
            paginaEsquadraoExcluida$: new Subject(),
            reconexao$: new Subject(),
          },
        },
        { provide: CampanhaService, useValue: { recuperarCampanha: () => of({ nome: 'Mesa' }), listarMembros: () => of([]) } },
        { provide: SessaoService, useValue: { usuario: () => ({ id: 3 }) } },
        { provide: TopbarContextoService, useValue: { definir: vi.fn(), limpar: vi.fn() } },
      ],
    });
    TestBed.overrideComponent(CalendarioPage, {
      remove: { imports: [CadernoFlutuante, BibliotecaFlutuante, CampanhaIrPara] },
      add: { imports: [CadernoFalso, BibliotecaFalsa, IrParaFalso] },
    });
    const fixture = TestBed.createComponent(CalendarioPage);
    fixture.detectChanges();
    return { fixture, pagina: fixture.componentInstance as unknown as PaginaInterna, raiz: fixture.nativeElement as HTMLElement };
  }

  it('mestre: o menu do dia oferece criar, atrelar e tornar hoje', () => {
    const { pagina } = montar('MESTRE');
    pagina.abrirMenuDoDia('2026-03-12', 10, 10);
    expect(pagina.itensMenu().map((item) => item.id)).toEqual([
      'novo',
      'atrelar-documento',
      'atrelar-pagina',
      'tornar-hoje',
    ]);
  });

  it('jogador: cria e atrela, mas não muda o hoje', () => {
    const { pagina } = montar('JOGADOR');
    pagina.abrirMenuDoDia('2026-03-12', 10, 10);
    expect(pagina.itensMenu().map((item) => item.id)).toEqual(['novo', 'atrelar-documento', 'atrelar-pagina']);
  });

  it('espectador: nenhuma ação de escrita, nem o botão de novo acontecimento', () => {
    const { pagina, raiz } = montar('ESPECTADOR');
    pagina.abrirMenuDoDia('2026-03-12', 10, 10);
    expect(pagina.itensMenu()).toEqual([]);
    expect(raiz.querySelector('.calendario__novo')).toBeNull();
    expect(raiz.querySelector('.faixa-hoje__acao')).toBeNull();
  });

  it('o botão de novo acontecimento mantém o nome completo para leitores de tela', () => {
    const { raiz } = montar('JOGADOR');
    expect(raiz.querySelector('.calendario__novo')?.getAttribute('aria-label')).toBe('Novo acontecimento');
  });

  it('clique no anexo abre o alvo na janela certa; o bloqueado não abre nada', () => {
    caderno.abrirPagina.mockClear();
    caderno.abrirPaginaDoEsquadrao.mockClear();
    biblioteca.abrirDocumentoPorId.mockClear();
    const { pagina } = montar('JOGADOR');
    pagina.abrirAnexo(anexo({}));
    expect(biblioteca.abrirDocumentoPorId).toHaveBeenCalledWith(5);
    pagina.abrirAnexo(
      anexo({
        tipo: TipoCalendarioAnexoEnum.PAGINA_CADERNO,
        documentoId: null,
        paginaCadernoId: 7,
        paginaTipo: TipoPaginaCadernoEnum.ESQUADRAO,
      }),
    );
    expect(caderno.abrirPaginaDoEsquadrao).toHaveBeenCalledWith(7);
    pagina.abrirAnexo(
      anexo({
        tipo: TipoCalendarioAnexoEnum.PAGINA_CADERNO,
        documentoId: null,
        paginaCadernoId: 8,
        paginaTipo: TipoPaginaCadernoEnum.PRIVADA,
      }),
    );
    expect(caderno.abrirPagina).toHaveBeenCalledWith(8);
    pagina.abrirAnexo(anexo({ bloqueado: true, titulo: null, documentoId: null }));
    expect(biblioteca.abrirDocumentoPorId).toHaveBeenCalledTimes(1);
    expect(caderno.abrirPagina).toHaveBeenCalledTimes(1);
  });

  it('atrelar com sucesso fecha o modal e refaz a leitura', () => {
    const { fixture, pagina } = montar('MESTRE');
    const servico = TestBed.inject(CalendarioService) as unknown as { recuperar: ReturnType<typeof vi.fn> };
    const antes = servico.recuperar.mock.calls.length;
    pagina.atrelar.set({ alvo: { tipo: 'DIA', data: '2026-03-12', rotulo: 'dia' }, aba: 'DOCUMENTO', documentos: [], paginas: [] });
    pagina.aoAtrelar();
    fixture.detectChanges();
    expect(pagina.atrelar()).toBeNull();
    expect(servico.recuperar.mock.calls.length).toBeGreaterThan(antes);
  });
});
