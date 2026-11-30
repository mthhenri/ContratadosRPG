import { of, Subject } from 'rxjs';

import { CenaTipoEnum, DocumentoAlteracaoEnum, TipoDocumentoEnum } from '@contratados-rpg/shared/enums';
import type { CenaDocumentoResumoDto } from '@contratados-rpg/shared/dtos/cena';
import type { DocumentoRecuperadoDto } from "@contratados-rpg/shared/dtos/documento";

import {
  CAMPANHA_ID,
  CENA_ID,
  USUARIO_JOGADOR,
  itemDaColuna,
  montarPainel,
  texto,
  type OpcoesDoPainel,
} from '../../../encontro/paginas/painel/painel-encontro.testing';
import { PainelCenaSemIniciativaJogador } from './painel-sem-iniciativa-jogador.page';

/** Um usuário que é jogador da campanha mas não tem ficha nela. */
const USUARIO_SEM_FICHA = 8;

/**
 * Prova a visão do jogador da cena sem iniciativa (m7-24): a casca da `ui-39` sem trilha, a
 * própria ficha no palco pelo mesmo `app-ficha-campanha-card` e nenhum controle de cena.
 */
describe('PainelCenaSemIniciativaJogador', () => {
  const montar = (opcoes: OpcoesDoPainel = {}) =>
    montarPainel(PainelCenaSemIniciativaJogador, {
      cenaTipo: CenaTipoEnum.INVESTIGACAO,
      semEncontro: true,
      incluirFichaDoJogador: true,
      usuarioId: USUARIO_JOGADOR,
      ...opcoes,
    });

  it('monta a casca da Investigação, sem trilha, com título e status da cena', () => {
    const { fixture, fichaService } = montar();
    const elemento = fixture.nativeElement as HTMLElement;

    expect(fichaService.recuperarFicha).toHaveBeenCalledWith(200);
    expect(elemento.querySelector('app-cena-investigacao')).not.toBeNull();
    expect(elemento.querySelector('app-quadro-tela')).not.toBeNull();
    expect(elemento.querySelector('app-historico-rolagens-sidebar')).not.toBeNull();
    expect(elemento.querySelector('app-trilha-turnos')).toBeNull();
    expect(texto(elemento.querySelector('.cena-jogador__titulo'))).toBe(
      'Investigação · Contenção no Setor 12',
    );
    expect(texto(elemento.querySelector('.cena-jogador__cabecalho app-chip'))).toBe('Em cena');
  });

  it('a própria ficha é o cartão no topo de Agentes; sem segmentado nem ficha embutida', () => {
    const elemento = montar().fixture.nativeElement as HTMLElement;
    const mesa = elemento.querySelector('.cena-jogador__mesa')!;
    expect(mesa.firstElementChild?.tagName.toLowerCase()).toBe('app-espectador-ficha-card');
    expect(mesa.querySelector('app-segmentado')).toBeNull();
    expect(elemento.querySelector('app-ficha-campanha-card')).toBeNull();
  });

  it('não tem controles de cena — só "Ir para" e as Ferramentas (ui-46)', () => {
    const elemento = montar().fixture.nativeElement as HTMLElement;

    const categorias = Array.from(elemento.querySelectorAll('.coluna-acoes__categoria')).map(
      (categoria) => texto(categoria),
    );
    expect(categorias).toEqual(['Ir para', 'Ferramentas']);
    expect(itemDaColuna(elemento, 'Abrir cena')).toBeUndefined();
    expect(itemDaColuna(elemento, 'Encerrar cena')).toBeUndefined();
  });

  it('sem ficha na campanha, não há cartão próprio e a ficha não é buscada', () => {
    const { fixture, fichaService } = montar({ usuarioId: USUARIO_SEM_FICHA });
    const elemento = fixture.nativeElement as HTMLElement;

    expect(fichaService.recuperarFicha).not.toHaveBeenCalled();
    expect(elemento.querySelector('.cena-jogador__mesa > app-espectador-ficha-card')).toBeNull();
  });

  describe('documentos e palco (quadro-07)', () => {
    const resumo = (
      documentoId: number,
      extras: Partial<CenaDocumentoResumoDto> = {},
    ): CenaDocumentoResumoDto => ({
      documentoId, titulo: `Documento ${documentoId}`, tipo: TipoDocumentoEnum.TEXTO,
      revelado: true, ordem: documentoId, emFoco: false, noPalco: false, imagemUrl: null,
      ...extras,
    });
    const documentoCompleto = (id: number, titulo = `Documento ${id}`): DocumentoRecuperadoDto => ({
      id, campanhaId: CAMPANHA_ID, titulo, tipo: TipoDocumentoEnum.TEXTO,
      conteudoMarkdown: 'Texto do palco', imagemUrl: null, revelado: true, ordem: id,
      createdDate: '2026-09-29T00:00:00.000Z', updatedDate: '2026-09-29T00:00:00.000Z',
    });

    const montarComDocumentos = (documentos: readonly CenaDocumentoResumoDto[]) => {
      const montado = montar();
      const recarregar = (lista: readonly CenaDocumentoResumoDto[]) => {
        montado.cenaService.listarDocumentos.mockReturnValue(of([...lista]));
        montado.cenaDocumentoAlterado$.next({ campanhaId: CAMPANHA_ID, cenaId: CENA_ID });
        montado.fixture.detectChanges();
        montado.fixture.detectChanges();
      };
      recarregar(documentos);
      const elemento = montado.fixture.nativeElement as HTMLElement;
      return { ...montado, elemento, recarregar };
    };

    it('a coluna do jogador lista o revelado, sem ações do mestre, só com "Quadro"', () => {
      const { elemento } = montarComDocumentos([resumo(40), resumo(41)]);
      const coluna = elemento.querySelector('app-cena-documentos-coluna')!;
      expect(texto(coluna)).toContain('Revelado pelo mestre');
      const botoes = Array.from(coluna.querySelectorAll('button')).map((botao) => texto(botao));
      expect(botoes).toEqual(['Quadro', 'Quadro']);
      expect(coluna.querySelector('app-chip')).toBeNull();
      expect(texto(coluna)).not.toMatch(/Oculto|Apresentar|Tirar|Anexar/);
    });

    it('sem documentos, a coluna diz que nada foi revelado', () => {
      const { elemento } = montarComDocumentos([]);
      expect(texto(elemento.querySelector('app-cena-documentos-coluna'))).toContain(
        'Nada revelado ainda.',
      );
    });

    it('o documento que o mestre pôs no palco aparece sozinho, sem "Tirar"', () => {
      const { elemento, documentoService } = montarComDocumentos([resumo(40, { noPalco: true })]);
      expect(documentoService.recuperar).toHaveBeenCalledWith(40);
      const palco = elemento.querySelector('app-cena-palco')!;
      expect(texto(palco)).toContain('Mestre apresentou');
      expect(palco.querySelector('app-leitor-documento')).not.toBeNull();
      expect(
        Array.from(palco.querySelectorAll('button')).some((botao) => texto(botao) === 'Tirar'),
      ).toBe(false);
    });

    it('sem nada no palco o jogador não vê cartão de palco', () => {
      const { elemento, documentoService } = montarComDocumentos([resumo(40)]);
      expect(documentoService.recuperar).not.toHaveBeenCalled();
      expect(elemento.querySelector('app-cena-palco .cena-palco')).toBeNull();
    });

    it('o foco do mestre nunca vira palco para o jogador', () => {
      const { elemento, documentoService } = montarComDocumentos([
        resumo(40, { emFoco: true, noPalco: false }),
      ]);
      expect(documentoService.recuperar).not.toHaveBeenCalled();
      expect(elemento.querySelector('app-leitor-documento')).toBeNull();
    });

    it('o mestre tirar do palco fecha o cartão do jogador', () => {
      const { elemento, recarregar } = montarComDocumentos([resumo(40, { noPalco: true })]);
      expect(elemento.querySelector('app-cena-palco app-leitor-documento')).not.toBeNull();
      recarregar([resumo(40)]);
      expect(elemento.querySelector('app-cena-palco app-leitor-documento')).toBeNull();
    });

    it('trocar o palco de A para B descarta A atrasado', () => {
      const montado = montarComDocumentos([]);
      const cargaA = new Subject<DocumentoRecuperadoDto>();
      const cargaB = new Subject<DocumentoRecuperadoDto>();
      montado.documentoService.recuperar
        .mockReturnValueOnce(cargaA as never)
        .mockReturnValueOnce(cargaB as never);
      montado.recarregar([resumo(40, { noPalco: true }), resumo(41)]);
      montado.recarregar([resumo(40), resumo(41, { noPalco: true })]);
      cargaB.next(documentoCompleto(41, 'B'));
      montado.fixture.detectChanges();
      cargaA.next(documentoCompleto(40, 'A'));
      montado.fixture.detectChanges();
      expect(texto(montado.elemento.querySelector('.cena-palco__titulo'))).toBe('B');
    });

    it.each([DocumentoAlteracaoEnum.REMOVIDO, DocumentoAlteracaoEnum.OCULTADO])(
      'evento %s fecha o palco e impede retorno de conteúdo pendente', (alteracao) => {
        const montado = montarComDocumentos([]);
        const carga = new Subject<DocumentoRecuperadoDto>();
        montado.documentoService.recuperar.mockReturnValueOnce(carga as never);
        montado.recarregar([resumo(40, { noPalco: true })]);
        montado.documentoAlterado$.next({ campanhaId: CAMPANHA_ID, documentoId: 40, alteracao });
        montado.fixture.detectChanges();
        carga.next(documentoCompleto(40));
        montado.fixture.detectChanges();
        expect(montado.elemento.querySelector('app-cena-palco app-leitor-documento')).toBeNull();
      },
    );

    it('evento ALTERADO do documento no palco recarrega o conteúdo', () => {
      const montado = montarComDocumentos([]);
      montado.documentoService.recuperar
        .mockReturnValueOnce(of(documentoCompleto(40)) as never)
        .mockReturnValueOnce(of(documentoCompleto(40, 'Corrigido')) as never);
      montado.recarregar([resumo(40, { noPalco: true })]);
      montado.documentoAlterado$.next({
        campanhaId: CAMPANHA_ID, documentoId: 40, alteracao: DocumentoAlteracaoEnum.ALTERADO,
      });
      montado.fixture.detectChanges();
      expect(montado.documentoService.recuperar).toHaveBeenCalledTimes(2);
      expect(texto(montado.elemento.querySelector('.cena-palco__titulo'))).toBe('Corrigido');
    });

    it('erro no palco mostra o aviso e "Tentar novamente" recupera', () => {
      const montado = montarComDocumentos([]);
      const carga = new Subject<DocumentoRecuperadoDto>();
      montado.documentoService.recuperar
        .mockReturnValueOnce(carga as never)
        .mockReturnValueOnce(of(documentoCompleto(40)) as never);
      montado.recarregar([resumo(40, { noPalco: true })]);
      carga.error({ status: 500 });
      montado.fixture.detectChanges();
      const palco = montado.elemento.querySelector('app-cena-palco')!;
      expect(palco.querySelector('[role="alert"]')).not.toBeNull();
      expect(palco.querySelector('app-esqueleto')).toBeNull();
      Array.from(palco.querySelectorAll<HTMLButtonElement>('button'))
        .find((botao) => texto(botao) === 'Tentar novamente')!.click();
      montado.fixture.detectChanges();
      expect(palco.querySelector('app-leitor-documento')).not.toBeNull();
    });
  });
});
