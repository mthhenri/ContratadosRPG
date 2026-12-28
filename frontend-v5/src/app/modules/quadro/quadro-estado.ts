import type {
  QuadroCategoriaDto,
  QuadroDto,
  QuadroFioDto,
  QuadroLugarDto,
  QuadroNotaDto,
  QuadroPaginaDto,
  QuadroRemocaoEventoDto,
  QuadroZonaDto,
} from '@contratados-rpg/shared/dtos/quadro';
import { TipoQuadroEnum, TipoQuadroItemEnum } from '@contratados-rpg/shared/enums';

/**
 * Como os eventos `quadro:*` mudam o quadro já carregado (`quadro-02`). Funções puras: cada uma
 * devolve um quadro novo. Os eventos são **upsert por id** — aplicar o mesmo duas vezes, ou o eco
 * do próprio pedido antes da resposta REST, não duplica nada.
 */

type IdComum = { readonly id: number };

/** Substitui o item de mesmo id no lugar dele; um id novo entra no fim. */
function inserirOuTrocar<T extends IdComum>(lista: readonly T[], novo: T): readonly T[] {
  const indice = lista.findIndex((item) => item.id === novo.id);
  if (indice < 0) return [...lista, novo];
  return lista.map((item, posicao) => (posicao === indice ? novo : item));
}

function semIds<T extends IdComum>(lista: readonly T[], ids: ReadonlySet<number>): readonly T[] {
  return ids.size === 0 ? lista : lista.filter((item) => !ids.has(item.id));
}

/** Id do conteúdo preso no lugar (nota, documento ou página). */
export function idDoItem(lugar: QuadroLugarDto): number | null {
  if (lugar.tipoItem === TipoQuadroItemEnum.NOTA) return lugar.nota?.id ?? null;
  if (lugar.tipoItem === TipoQuadroItemEnum.DOCUMENTO) return lugar.documento?.id ?? null;
  return lugar.pagina?.id ?? null;
}

export function aplicarLugar(quadro: QuadroDto, lugar: QuadroLugarDto): QuadroDto {
  const { nota, pagina } = lugar;
  return {
    ...quadro,
    lugares: inserirOuTrocar(quadro.lugares, lugar),
    // Presa de novo, a nota ou a página deixa de ser solta.
    notasSoltas: nota
      ? quadro.notasSoltas.filter((solta) => solta.id !== nota.id)
      : quadro.notasSoltas,
    paginasSoltas: pagina
      ? quadro.paginasSoltas.filter((solta) => solta.id !== pagina.id)
      : quadro.paginasSoltas,
  };
}

/** A página como este quadro a conhece: presa num lugar ou solta. */
export function paginaDoQuadro(quadro: QuadroDto, paginaId: number): QuadroPaginaDto | null {
  return (
    quadro.lugares.find((lugar) => lugar.pagina?.id === paginaId)?.pagina ??
    quadro.paginasSoltas.find((pagina) => pagina.id === paginaId) ??
    null
  );
}

/**
 * O conteúdo de uma página mudou. Sem lugar aqui, é uma página solta: o evento só chega ao quadro
 * onde ela mora.
 */
export function aplicarPagina(quadro: QuadroDto, pagina: QuadroPaginaDto): QuadroDto {
  let presa = false;
  const lugares = quadro.lugares.map((lugar) => {
    if (lugar.pagina?.id !== pagina.id) return lugar;
    presa = true;
    return { ...lugar, pagina };
  });
  if (presa) return { ...quadro, lugares };
  return { ...quadro, paginasSoltas: inserirOuTrocar(quadro.paginasSoltas, pagina) };
}

/**
 * O conteúdo de uma nota mudou: vale para os lugares dela neste quadro. Sem lugar aqui e nascida
 * neste quadro, é uma nota solta (foi tirada, nunca apagada).
 */
export function aplicarNota(quadro: QuadroDto, nota: QuadroNotaDto): QuadroDto {
  let presa = false;
  const lugares = quadro.lugares.map((lugar) => {
    if (lugar.nota?.id !== nota.id) return lugar;
    presa = true;
    return { ...lugar, nota };
  });
  if (presa) return { ...quadro, lugares };
  if (nota.quadroOrigem !== quadro.tipo) return quadro;
  return { ...quadro, notasSoltas: inserirOuTrocar(quadro.notasSoltas, nota) };
}

export function aplicarFio(quadro: QuadroDto, fio: QuadroFioDto): QuadroDto {
  return { ...quadro, fios: inserirOuTrocar(quadro.fios, fio) };
}

export function aplicarZona(quadro: QuadroDto, zona: QuadroZonaDto): QuadroDto {
  return { ...quadro, zonas: inserirOuTrocar(quadro.zonas, zona) };
}

export function aplicarCategoria(quadro: QuadroDto, categoria: QuadroCategoriaDto): QuadroDto {
  const categorias = inserirOuTrocar(quadro.categorias, categoria);
  const emOrdem = [...categorias].sort((a, b) => a.ordem - b.ordem || a.id - b.id);
  return { ...quadro, categorias: emOrdem };
}

/** `quadro:removido` — só ids. Fios de um lugar que saiu também saem. */
export function aplicarRemocao(
  quadro: QuadroDto,
  ids: Pick<
    QuadroRemocaoEventoDto,
    'lugarIds' | 'fioIds' | 'zonaIds' | 'categoriaIds' | 'notaIds' | 'paginaIds'
  >,
): QuadroDto {
  const lugarIds = new Set(ids.lugarIds);
  const fioIds = new Set(ids.fioIds);
  const categoriaIds = new Set(ids.categoriaIds);
  const notaIds = new Set(ids.notaIds);
  const zonaIds = new Set(ids.zonaIds);
  // A linha do tempo excluída solta os itens dela, que mantêm o "Quando".
  const lugaresRestantes = semIds(quadro.lugares, lugarIds).map((lugar) =>
    lugar.linhaZonaId !== null && zonaIds.has(lugar.linhaZonaId)
      ? { ...lugar, linhaZonaId: null }
      : lugar,
  );
  return {
    ...quadro,
    lugares:
      categoriaIds.size === 0
        ? lugaresRestantes
        : lugaresRestantes.map((lugar) =>
            lugar.categoriaId !== null && categoriaIds.has(lugar.categoriaId)
              ? { ...lugar, categoriaId: null }
              : lugar,
          ),
    fios: quadro.fios.filter(
      (fio) =>
        !fioIds.has(fio.id) &&
        !lugarIds.has(fio.lugarOrigemId) &&
        !lugarIds.has(fio.lugarDestinoId),
    ),
    zonas: semIds(quadro.zonas, zonaIds),
    categorias: semIds(quadro.categorias, categoriaIds),
    notasSoltas: semIds(quadro.notasSoltas, notaIds),
    paginasSoltas: semIds(quadro.paginasSoltas, new Set(ids.paginaIds)),
  };
}

/**
 * "Já está no seu quadro": o `GET` do quadro dos jogadores traz a lista, e o que o mestre prende
 * ou tira do dele depois disso chega pelos eventos do quadro do mestre.
 */
export function aplicarItensDoMestre(
  jogadores: QuadroDto,
  mestre: QuadroDto | null,
): QuadroDto {
  if (!mestre || mestre.tipo !== TipoQuadroEnum.MESTRE) return jogadores;
  return {
    ...jogadores,
    itensNoQuadroMestre: mestre.lugares.flatMap((lugar) => {
      const itemId = idDoItem(lugar);
      return itemId === null ? [] : [{ tipoItem: lugar.tipoItem, itemId }];
    }),
  };
}

function ehPrivado(lugar: QuadroLugarDto): boolean {
  return Boolean(lugar.nota?.privado || lugar.pagina?.privado);
}

/**
 * O recorte do espectador, para a **prévia do mestre**: a resposta dele traz os privados, que o
 * espectador de verdade nunca recebe. Para o espectador real não muda nada.
 */
export function semPrivados(quadro: QuadroDto): QuadroDto {
  const privados = new Set(quadro.lugares.filter(ehPrivado).map((lugar) => lugar.id));
  return {
    ...quadro,
    editavel: false,
    lugares: quadro.lugares.filter((lugar) => !privados.has(lugar.id)),
    fios: quadro.fios.filter(
      (fio) => !privados.has(fio.lugarOrigemId) && !privados.has(fio.lugarDestinoId),
    ),
    notasSoltas: quadro.notasSoltas.filter((nota) => !nota.privado),
    paginasSoltas: quadro.paginasSoltas.filter((pagina) => !pagina.privado),
    itensNoQuadroMestre: [],
  };
}
