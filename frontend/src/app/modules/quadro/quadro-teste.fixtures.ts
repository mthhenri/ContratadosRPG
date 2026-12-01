import { Subject } from 'rxjs';
import { vi } from 'vitest';
/** Montagem de quadros para os specs do módulo (`quadro-02`). Só os testes importam. */
import type {
  QuadroDto,
  QuadroFioDto,
  QuadroLugarDto,
  QuadroNotaDto,
  QuadroPaginaDto,
} from '@contratados-rpg/shared/dtos/quadro';
import {
  TipoDocumentoEnum,
  TipoPaginaCadernoEnum,
  TipoQuadroCategoriaCorEnum,
  TipoQuadroEnum,
  TipoQuadroItemEnum,
  TipoQuadroZonaEnum,
} from '@contratados-rpg/shared/enums';

export const DATA = '2026-11-29T10:00:00.000000Z';

export function nota(id: number, dados: Partial<QuadroNotaDto> = {}): QuadroNotaDto {
  return {
    id,
    quadroOrigem: TipoQuadroEnum.JOGADOR,
    titulo: `Nota ${id}`,
    conteudoMarkdown: 'texto',
    usuarioAutorId: 2,
    autorNome: 'Ana',
    privado: false,
    createdDate: DATA,
    updatedDate: DATA,
    ...dados,
  };
}

export function lugarNota(
  id: number,
  dados: Partial<QuadroLugarDto> = {},
  conteudo: Partial<QuadroNotaDto> = {},
): QuadroLugarDto {
  return {
    id,
    tipoItem: TipoQuadroItemEnum.NOTA,
    posicaoX: id * 100,
    posicaoY: 50,
    largura: 250,
    rotacao: 0,
    categoriaId: null,
    dosJogadores: true,
    createdDate: DATA,
    presoPorNome: 'Bruno',
    presoPeloMestre: false,
    quando: null,
    linhaZonaId: null,
    nota: nota(id + 1000, conteudo),
    documento: null,
    pagina: null,
    ...dados,
  };
}

export function pagina(id: number, dados: Partial<QuadroPaginaDto> = {}): QuadroPaginaDto {
  return {
    id,
    tipo: TipoPaginaCadernoEnum.ESQUADRAO,
    titulo: `Página ${id}`,
    conteudoMarkdown: 'texto',
    usuarioAutorId: null,
    autorNome: null,
    privado: false,
    createdDate: DATA,
    updatedDate: DATA,
    ...dados,
  };
}

export function lugarPagina(
  id: number,
  paginaId: number,
  conteudo: Partial<QuadroPaginaDto> = {},
): QuadroLugarDto {
  return {
    ...lugarNota(id),
    tipoItem: TipoQuadroItemEnum.PAGINA,
    largura: 340,
    nota: null,
    pagina: pagina(paginaId, conteudo),
  };
}

export function lugarDocumento(
  id: number,
  documentoId: number,
  tipo: TipoDocumentoEnum = TipoDocumentoEnum.TEXTO,
): QuadroLugarDto {
  return {
    ...lugarNota(id),
    tipoItem: TipoQuadroItemEnum.DOCUMENTO,
    nota: null,
    documento: {
      id: documentoId,
      titulo: `Documento ${documentoId}`,
      tipo,
      trecho: tipo === TipoDocumentoEnum.TEXTO ? 'começo' : null,
      imagemUrl: tipo === TipoDocumentoEnum.IMAGEM ? '/uploads/x.png' : null,
      revelado: true,
    },
  };
}

export function fio(
  id: number,
  lugarOrigemId: number,
  lugarDestinoId: number,
  dados: Partial<QuadroFioDto> = {},
): QuadroFioDto {
  return {
    id,
    lugarOrigemId,
    lugarDestinoId,
    rotulo: null,
    duvida: false,
    ancoraOrigem: null,
    ancoraDestino: null,
    ...dados,
  };
}

export function quadro(dados: Partial<QuadroDto> = {}): QuadroDto {
  return {
    campanhaId: 7,
    tipo: TipoQuadroEnum.JOGADOR,
    editavel: true,
    lugares: [lugarNota(1), lugarNota(2)],
    fios: [fio(10, 1, 2)],
    zonas: [
      {
        id: 30,
        tipo: TipoQuadroZonaEnum.REGIAO,
        nome: 'Suspeitos',
        posicaoX: 0,
        posicaoY: 0,
        largura: null,
      },
    ],
    categorias: [{ id: 20, nome: 'Pista', cor: TipoQuadroCategoriaCorEnum.AMARELO, ordem: 1 }],
    notasSoltas: [],
    paginasSoltas: [],
    itensNoQuadroMestre: [],
    ...dados,
  };
}

/**
 * Tempo real do quadro para as telas que montam o `QuadroStore`/`QuadroTela` (Investigação):
 * os fluxos que a store e a presença escutam e as chamadas de presença, todos inertes. Use com
 * spread no dublê do `TempoRealService` da tela, antes dos fluxos que o teste dirige.
 */
export function tempoRealDoQuadroFalso() {
  return {
    conectado: () => true,
    quadroLugarAlterado$: new Subject<unknown>(),
    quadroItemAlterado$: new Subject<unknown>(),
    quadroFioAlterado$: new Subject<unknown>(),
    quadroZonaAlterada$: new Subject<unknown>(),
    quadroCategoriaAlterada$: new Subject<unknown>(),
    quadroRemovido$: new Subject<unknown>(),
    campanhaAcessoAlterado$: new Subject<unknown>(),
    presencaQuadro$: new Subject<unknown>(),
    presencaQuadroPedida$: new Subject<unknown>(),
    campanhaIngressada$: new Subject<number>(),
    enviarPresencaQuadro: vi.fn(),
    pedirPresencaQuadro: vi.fn(),
  };
}
