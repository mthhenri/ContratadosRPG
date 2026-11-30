import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';

import type { CenaDocumentoResumoDto } from '@contratados-rpg/shared/dtos/cena';
import type { DocumentoRecuperadoDto } from '@contratados-rpg/shared/dtos/documento';
import { TipoDocumentoEnum } from '@contratados-rpg/shared/enums';

import { SessaoService } from '../../../../core/services/sessao.service';
import { TempoRealService } from '../../../../core/services/tempo-real.service';
import { CampanhaProjecaoService } from '../../../campanha/campanha-projecao.service';
import { quadro as quadroDeTeste, tempoRealDoQuadroFalso } from '../../../quadro/quadro-teste.fixtures';
import { QuadroService } from '../../../quadro/quadro.service';
import { CenaInvestigacaoLeitura } from './cena-investigacao-leitura.component';

const CAMPANHA_ID = 9;
const CENA_ID = 50;

const texto = (elemento: Element | null | undefined): string =>
  (elemento?.textContent ?? '').replace(/\s+/g, ' ').trim();

const resumo = (
  documentoId: number,
  extras: Partial<CenaDocumentoResumoDto> = {},
): CenaDocumentoResumoDto => ({
  documentoId,
  titulo: `Documento ${documentoId}`,
  tipo: TipoDocumentoEnum.TEXTO,
  revelado: true,
  ordem: documentoId,
  emFoco: false,
  noPalco: false,
  imagemUrl: null,
  ...extras,
});

const documentoCompleto = (id: number, titulo = `Documento ${id}`): DocumentoRecuperadoDto => ({
  id,
  campanhaId: CAMPANHA_ID,
  titulo,
  tipo: TipoDocumentoEnum.TEXTO,
  conteudoMarkdown: 'Texto revelado',
  imagemUrl: null,
  revelado: true,
  ordem: id,
  createdDate: '2026-09-29T00:00:00.000Z',
  updatedDate: '2026-09-29T00:00:00.000Z',
});

const projecaoFalsa = (documentos: CenaDocumentoResumoDto[]) => ({
  listarDocumentosCenaEspectador: vi.fn(() => of(documentos)),
  recuperarDocumentoCenaEspectador: vi.fn((_c: number, _e: number, id: number) =>
    of(documentoCompleto(id)),
  ),
});

describe('CenaInvestigacaoLeitura', () => {
  const montar = (
    opcoes: {
      usuarioAlvoId?: number | null;
      documentos?: CenaDocumentoResumoDto[];
      /** Ajusta a projeção antes da primeira detecção de mudanças. */
      antes?: (projecao: ReturnType<typeof projecaoFalsa>) => void;
    } = {},
  ) => {
    const cenaDocumentoAlterado$ = new Subject<{ campanhaId: number; cenaId: number }>();
    const documentoAlterado$ = new Subject<{
      campanhaId: number; documentoId: number | null; alteracao: string;
    }>();
    const reconexao$ = new Subject<void>();
    const tempoReal = {
      ...tempoRealDoQuadroFalso(),
      conectar: vi.fn(),
      entrarSalaCampanha: vi.fn(),
      sairSalaCampanha: vi.fn(),
      cenaDocumentoAlterado$,
      documentoAlterado$,
      reconexao$,
    };
    const projecao = projecaoFalsa(opcoes.documentos ?? []);
    opcoes.antes?.(projecao);
    const quadroService = {
      recuperarQuadro: vi.fn(() => of(quadroDeTeste())),
      recuperarQuadroJogadores: vi.fn(() => of(quadroDeTeste({ editavel: false }))),
      recuperarQuadroJogadoresPrevia: vi.fn(() => of(quadroDeTeste({ editavel: false }))),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: CampanhaProjecaoService, useValue: projecao },
        { provide: TempoRealService, useValue: tempoReal },
        { provide: QuadroService, useValue: quadroService },
        { provide: SessaoService, useValue: { usuario: () => ({ id: 1 }) } },
      ],
    });
    const fixture = TestBed.createComponent(CenaInvestigacaoLeitura);
    fixture.componentRef.setInput('campanhaId', CAMPANHA_ID);
    fixture.componentRef.setInput('cenaId', CENA_ID);
    if (opcoes.usuarioAlvoId !== undefined) {
      fixture.componentRef.setInput('usuarioAlvoId', opcoes.usuarioAlvoId);
    }
    fixture.detectChanges();
    const elemento = fixture.nativeElement as HTMLElement;
    const atualizar = () => {
      fixture.detectChanges();
      fixture.detectChanges();
    };
    return {
      fixture, elemento, projecao, quadroService, tempoReal,
      cenaDocumentoAlterado$, documentoAlterado$, reconexao$, atualizar,
    };
  };

  it('lê os documentos da projeção do espectador da cena e os põe na coluna, sem ações', () => {
    const { elemento, projecao } = montar({ documentos: [resumo(1), resumo(2)] });
    expect(projecao.listarDocumentosCenaEspectador).toHaveBeenCalledWith(CAMPANHA_ID, CENA_ID);
    const coluna = elemento.querySelector('app-cena-documentos-coluna')!;
    expect(coluna.querySelectorAll('.cena-documentos__item')).toHaveLength(2);
    expect(texto(coluna)).toContain('Revelado pelo mestre');
    const botoes = Array.from(coluna.querySelectorAll('button')).map((b) => texto(b));
    expect(botoes).toEqual([]);
  });

  it('o palco carrega só o documento noPalco, pela projeção, e mostra "Mestre apresentou"', () => {
    const { elemento, projecao } = montar({
      documentos: [resumo(1), resumo(2, { noPalco: true }), resumo(3, { emFoco: true })],
    });
    expect(projecao.recuperarDocumentoCenaEspectador).toHaveBeenCalledTimes(1);
    expect(projecao.recuperarDocumentoCenaEspectador).toHaveBeenCalledWith(CAMPANHA_ID, CENA_ID, 2);
    const palco = elemento.querySelector('app-cena-palco')!;
    expect(texto(palco)).toContain('Mestre apresentou');
    expect(texto(palco.querySelector('.cena-palco__titulo'))).toBe('Documento 2');
    expect(palco.querySelector('app-leitor-documento')).not.toBeNull();
  });

  it('sem documento noPalco não renderiza o cartão do palco nem busca conteúdo', () => {
    const { elemento, projecao } = montar({
      documentos: [resumo(1), resumo(3, { emFoco: true })],
    });
    expect(projecao.recuperarDocumentoCenaEspectador).not.toHaveBeenCalled();
    expect(elemento.querySelector('app-cena-palco .cena-palco')).toBeNull();
    expect(elemento.querySelector('app-leitor-documento')).toBeNull();
  });

  it('o foco do mestre nunca vira palco, mesmo sozinho na lista', () => {
    const { elemento, projecao } = montar({ documentos: [resumo(3, { emFoco: true })] });
    expect(projecao.recuperarDocumentoCenaEspectador).not.toHaveBeenCalled();
    expect(elemento.querySelector('app-leitor-documento')).toBeNull();
  });

  it('cena:documento-alterado da própria cena refaz a lista e abre o novo palco', () => {
    const { elemento, projecao, cenaDocumentoAlterado$, atualizar } = montar({
      documentos: [resumo(1)],
    });
    expect(projecao.listarDocumentosCenaEspectador).toHaveBeenCalledTimes(1);
    projecao.listarDocumentosCenaEspectador.mockReturnValue(
      of([resumo(1, { noPalco: true })]),
    );
    cenaDocumentoAlterado$.next({ campanhaId: CAMPANHA_ID, cenaId: CENA_ID });
    atualizar();
    expect(projecao.listarDocumentosCenaEspectador).toHaveBeenCalledTimes(2);
    expect(projecao.recuperarDocumentoCenaEspectador).toHaveBeenCalledWith(CAMPANHA_ID, CENA_ID, 1);
    expect(elemento.querySelector('app-cena-palco app-leitor-documento')).not.toBeNull();
  });

  it('ignora cena:documento-alterado de outra cena ou campanha', () => {
    const { projecao, cenaDocumentoAlterado$ } = montar({ documentos: [resumo(1)] });
    cenaDocumentoAlterado$.next({ campanhaId: CAMPANHA_ID, cenaId: CENA_ID + 1 });
    cenaDocumentoAlterado$.next({ campanhaId: CAMPANHA_ID + 1, cenaId: CENA_ID });
    expect(projecao.listarDocumentosCenaEspectador).toHaveBeenCalledTimes(1);
  });

  it('o mestre tirar do palco fecha o cartão; ocultar o documento o some da coluna e do palco', () => {
    const { elemento, projecao, cenaDocumentoAlterado$, atualizar } = montar({
      documentos: [resumo(1, { noPalco: true })],
    });
    expect(elemento.querySelector('app-cena-palco app-leitor-documento')).not.toBeNull();
    // Oculto: a projeção do espectador já não o devolve.
    projecao.listarDocumentosCenaEspectador.mockReturnValue(of([]));
    cenaDocumentoAlterado$.next({ campanhaId: CAMPANHA_ID, cenaId: CENA_ID });
    atualizar();
    expect(elemento.querySelector('app-cena-palco app-leitor-documento')).toBeNull();
    expect(elemento.querySelectorAll('.cena-documentos__item')).toHaveLength(0);
  });

  it('documentoAlterado da campanha e reconexão refazem a lista', () => {
    const { projecao, documentoAlterado$, reconexao$ } = montar({ documentos: [resumo(1)] });
    documentoAlterado$.next({ campanhaId: CAMPANHA_ID + 1, documentoId: 1, alteracao: 'ALTERADO' });
    expect(projecao.listarDocumentosCenaEspectador).toHaveBeenCalledTimes(1);
    documentoAlterado$.next({ campanhaId: CAMPANHA_ID, documentoId: 1, alteracao: 'ALTERADO' });
    expect(projecao.listarDocumentosCenaEspectador).toHaveBeenCalledTimes(2);
    reconexao$.next();
    expect(projecao.listarDocumentosCenaEspectador).toHaveBeenCalledTimes(3);
  });

  it('404 ao abrir o palco (deixou de estar revelado) refaz a lista e fecha o palco', () => {
    const { elemento, projecao } = montar({
      documentos: [resumo(1, { noPalco: true })],
      antes: (p) => {
        p.recuperarDocumentoCenaEspectador.mockReturnValue(
          throwError(() => ({ status: 404 })) as never,
        );
        p.listarDocumentosCenaEspectador
          .mockReturnValueOnce(of([resumo(1, { noPalco: true })]))
          .mockReturnValueOnce(of([]));
      },
    });
    expect(projecao.listarDocumentosCenaEspectador).toHaveBeenCalledTimes(2);
    expect(elemento.querySelector('app-cena-palco .cena-palco')).toBeNull();
    expect(elemento.querySelector('app-cena-palco [role="alert"]')).toBeNull();
  });

  it('erro de rede no palco mostra o aviso e "Tentar novamente" busca de novo', () => {
    const { elemento, projecao, atualizar } = montar({
      documentos: [resumo(1, { noPalco: true })],
      antes: (p) => {
        p.recuperarDocumentoCenaEspectador
          .mockReturnValueOnce(throwError(() => ({ status: 500 })) as never);
      },
    });
    atualizar();
    const palco = elemento.querySelector('app-cena-palco')!;
    expect(palco.querySelector('[role="alert"]')).not.toBeNull();
    Array.from(palco.querySelectorAll<HTMLButtonElement>('button'))
      .find((b) => texto(b) === 'Tentar novamente')!.click();
    atualizar();
    expect(projecao.recuperarDocumentoCenaEspectador).toHaveBeenCalledTimes(2);
    expect(palco.querySelector('app-leitor-documento')).not.toBeNull();
    expect(palco.querySelector('[role="alert"]')).toBeNull();
  });

  describe('quadro', () => {
    it('espectador (sem alvo): lê o quadro dos jogadores pelo endpoint de espectador', () => {
      const { quadroService } = montar();
      expect(quadroService.recuperarQuadroJogadores).toHaveBeenCalledWith(CAMPANHA_ID);
      expect(quadroService.recuperarQuadroJogadoresPrevia).not.toHaveBeenCalled();
    });

    it('prévia (com alvo): lê o recorte daquele jogador pelo endpoint de prévia', () => {
      const { quadroService } = montar({ usuarioAlvoId: 7 });
      expect(quadroService.recuperarQuadroJogadoresPrevia).toHaveBeenCalledWith(CAMPANHA_ID, 7);
      expect(quadroService.recuperarQuadroJogadores).not.toHaveBeenCalled();
      expect(quadroService.recuperarQuadro).not.toHaveBeenCalled();
    });
  });
});
