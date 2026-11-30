import type {
  QuadroCategoriaDto,
  QuadroDto,
  QuadroLugarDto,
  QuadroNotaDto,
  QuadroPaginaDto,
} from '@contratados-rpg/shared/dtos/quadro';
import {
  TipoCampanhaMembroPapelEnum,
  TipoDocumentoEnum,
  TipoPaginaCadernoEnum,
  TipoQuadroCategoriaCorEnum,
  TipoQuadroEnum,
  TipoQuadroItemEnum,
} from '@contratados-rpg/shared/enums';

/**
 * Como a tela lê o quadro (`quadro-02`): a forma de cada papel, os selos e o que quem olha pode
 * tocar. A regra de verdade é do backend (§14); aqui só se decide o que oferecer.
 */

/** Quem olha. */
export interface LeitorDoQuadro {
  readonly usuarioId: number;
  readonly papel: TipoCampanhaMembroPapelEnum;
}

export type FormaDoItem = 'nota' | 'documento' | 'foto' | 'pagina';

export function formaDoLugar(lugar: QuadroLugarDto): FormaDoItem {
  if (lugar.tipoItem === TipoQuadroItemEnum.NOTA) return 'nota';
  if (lugar.tipoItem === TipoQuadroItemEnum.PAGINA) return 'pagina';
  return lugar.documento?.tipo === TipoDocumentoEnum.IMAGEM ? 'foto' : 'documento';
}

export const ROTULO_FORMA: Readonly<Record<FormaDoItem, string>> = {
  nota: 'Nota',
  documento: 'Documento',
  foto: 'Foto',
  pagina: 'Página',
};

export function tituloDoLugar(lugar: QuadroLugarDto): string {
  const titulo = lugar.nota?.titulo ?? lugar.documento?.titulo ?? lugar.pagina?.titulo;
  return titulo?.trim() ? titulo : 'Sem título';
}

/**
 * Quem o papel e o inspetor nomeiam: na nota e na página, quem escreveu; no documento e na foto,
 * quem prendeu neste quadro. O `??` do documento cobre o backend ainda sem o campo.
 */
export function autorDoLugar(lugar: QuadroLugarDto): string | null {
  if (lugar.tipoItem === TipoQuadroItemEnum.DOCUMENTO) return lugar.presoPorNome ?? null;
  return lugar.nota?.autorNome ?? lugar.pagina?.autorNome ?? null;
}

/** A linha no pé do papel. */
export function assinaturaDoLugar(lugar: QuadroLugarDto): string | null {
  const autor = autorDoLugar(lugar);
  if (!autor) return null;
  return `${lugar.tipoItem === TipoQuadroItemEnum.DOCUMENTO ? 'preso por' : 'por'} ${autor}`;
}

/**
 * "Só eu vejo" é coisa de item dos jogadores: a página do mestre é `PRIVADA` no banco, mas, como a
 * nota dele, não leva selo.
 */
export function ehPrivado(lugar: QuadroLugarDto): boolean {
  return Boolean(lugar.nota?.privado || (lugar.pagina?.privado && lugar.dosJogadores));
}

export function ehMestre(leitor: LeitorDoQuadro): boolean {
  return leitor.papel === TipoCampanhaMembroPapelEnum.MESTRE;
}

/** O quadro em que o papel escreve. */
export function quadroProprio(leitor: LeitorDoQuadro): TipoQuadroEnum {
  return ehMestre(leitor) ? TipoQuadroEnum.MESTRE : TipoQuadroEnum.JOGADOR;
}

/**
 * Conteúdo de uma nota: só quem escreve no quadro em que ela **nasceu**. O mestre não altera nota
 * dos jogadores, nem quando ela está no quadro dele.
 */
export function podeEditarNota(leitor: LeitorDoQuadro, nota: QuadroNotaDto): boolean {
  if (leitor.papel === TipoCampanhaMembroPapelEnum.ESPECTADOR) return false;
  if (nota.quadroOrigem !== quadroProprio(leitor)) return false;
  return ehMestre(leitor) || !nota.privado || nota.usuarioAutorId === leitor.usuarioId;
}

/** "Só eu vejo": do jogador, na nota que é dele. */
export function podeMarcarPrivada(leitor: LeitorDoQuadro, nota: QuadroNotaDto): boolean {
  return (
    leitor.papel === TipoCampanhaMembroPapelEnum.JOGADOR &&
    nota.quadroOrigem === TipoQuadroEnum.JOGADOR &&
    nota.usuarioAutorId === leitor.usuarioId
  );
}

/** Como a página abre: o editor privado, o colaborativo ou só a leitura. */
export type ModoDaPagina = 'PRIVADA' | 'ESQUADRAO' | 'LEITURA';

/**
 * Quem escreve: na do esquadrão, os jogadores (o mestre escreve nela só pelo Caderno); na privada,
 * só o autor. O espectador nunca.
 */
export function modoDaPagina(leitor: LeitorDoQuadro, pagina: QuadroPaginaDto): ModoDaPagina {
  if (leitor.papel === TipoCampanhaMembroPapelEnum.ESPECTADOR) return 'LEITURA';
  if (pagina.tipo === TipoPaginaCadernoEnum.ESQUADRAO) {
    return leitor.papel === TipoCampanhaMembroPapelEnum.JOGADOR ? 'ESQUADRAO' : 'LEITURA';
  }
  return pagina.usuarioAutorId === leitor.usuarioId ? 'PRIVADA' : 'LEITURA';
}

/** "Só eu vejo" na página: qualquer jogador na do esquadrão; na privada, o jogador autor. */
export function podeAlterarPrivacidadeDaPagina(
  leitor: LeitorDoQuadro,
  pagina: QuadroPaginaDto,
): boolean {
  return (
    leitor.papel === TipoCampanhaMembroPapelEnum.JOGADOR &&
    (pagina.tipo === TipoPaginaCadernoEnum.ESQUADRAO || pagina.usuarioAutorId === leitor.usuarioId)
  );
}

export function seloPrivadoDaPagina(
  leitor: LeitorDoQuadro,
  pagina: QuadroPaginaDto,
): string | null {
  if (!pagina.privado) return null;
  const propria = pagina.usuarioAutorId === leitor.usuarioId;
  // A do próprio mestre não é um "Só eu vejo": o quadro inteiro já é dele.
  if (propria && ehMestre(leitor)) return null;
  return propria ? 'Só você vê' : 'Privado';
}

/** O mestre lê a nota privada de um jogador; para ele o selo não pode dizer "Só você vê". */
export function seloPrivado(leitor: LeitorDoQuadro, lugar: QuadroLugarDto): string | null {
  if (!ehPrivado(lugar)) return null;
  const autor = lugar.nota?.usuarioAutorId ?? lugar.pagina?.usuarioAutorId;
  return autor === leitor.usuarioId ? 'Só você vê' : 'Privado';
}

/** Quando o item nasceu, para o selo "Nova": a nota pelo item, o resto por ter sido preso. */
function nascimento(lugar: QuadroLugarDto): number {
  return Date.parse(lugar.nota?.createdDate ?? lugar.createdDate);
}

/**
 * Ids dos lugares novos para o mestre no quadro dos jogadores: presos depois da última marcação.
 * Item privado não conta (como no protótipo).
 */
export function lugaresNovos(jogadores: QuadroDto, lidasAte: number): ReadonlySet<number> {
  return new Set(
    jogadores.lugares
      .filter((lugar) => !ehPrivado(lugar) && nascimento(lugar) > lidasAte)
      .map((lugar) => lugar.id),
  );
}

/** Nome de cada papel colorido da paleta. */
export const ROTULO_COR: Readonly<Record<TipoQuadroCategoriaCorEnum, string>> = {
  [TipoQuadroCategoriaCorEnum.AMARELO]: 'Amarelo',
  [TipoQuadroCategoriaCorEnum.ROSA]: 'Rosa',
  [TipoQuadroCategoriaCorEnum.PESSEGO]: 'Pêssego',
  [TipoQuadroCategoriaCorEnum.LILAS]: 'Lilás',
  [TipoQuadroCategoriaCorEnum.VERDE]: 'Verde',
  [TipoQuadroCategoriaCorEnum.AZUL]: 'Azul',
  [TipoQuadroCategoriaCorEnum.AREIA]: 'Areia',
  [TipoQuadroCategoriaCorEnum.MAGENTA]: 'Magenta',
};

export const CORES_DE_CATEGORIA = Object.values(TipoQuadroCategoriaCorEnum);

/** A cor seguinte da paleta — o clique no quadradinho da categoria troca por ela. */
export function proximaCor(cor: TipoQuadroCategoriaCorEnum): TipoQuadroCategoriaCorEnum {
  return CORES_DE_CATEGORIA[(CORES_DE_CATEGORIA.indexOf(cor) + 1) % CORES_DE_CATEGORIA.length];
}

/** A primeira cor ainda sem uso, para a categoria nova nascer distinta. */
export function corLivre(
  categorias: readonly QuadroCategoriaDto[],
): TipoQuadroCategoriaCorEnum {
  const usadas = new Set(categorias.map((categoria) => categoria.cor));
  return CORES_DE_CATEGORIA.find((cor) => !usadas.has(cor)) ?? CORES_DE_CATEGORIA[0];
}

/**
 * Sugestão da primeira abertura de um quadro sem categorias (`quadro-01`): a tela oferece, não
 * grava sozinha.
 */
export function categoriasSugeridas(
  quadro: TipoQuadroEnum,
): readonly { readonly nome: string; readonly cor: TipoQuadroCategoriaCorEnum }[] {
  const base = [
    { nome: 'Pista', cor: TipoQuadroCategoriaCorEnum.AMARELO },
    { nome: 'Suspeito', cor: TipoQuadroCategoriaCorEnum.ROSA },
    { nome: 'Pergunta', cor: TipoQuadroCategoriaCorEnum.PESSEGO },
  ];
  return quadro === TipoQuadroEnum.MESTRE
    ? [...base, { nome: 'Bastidor', cor: TipoQuadroCategoriaCorEnum.LILAS }]
    : base;
}

/** O que a legenda e o sumário agrupam: uma categoria, ou o que ficou sem. */
export interface GrupoDeItens {
  readonly categoria: QuadroCategoriaDto | null;
  readonly lugares: readonly QuadroLugarDto[];
}

export function agruparPorCategoria(quadro: QuadroDto): readonly GrupoDeItens[] {
  const conhecidas = new Set(quadro.categorias.map((categoria) => categoria.id));
  const porTitulo = (a: QuadroLugarDto, b: QuadroLugarDto): number =>
    tituloDoLugar(a).localeCompare(tituloDoLugar(b), 'pt-BR');
  const grupos: GrupoDeItens[] = quadro.categorias.map((categoria) => ({
    categoria,
    lugares: quadro.lugares
      .filter((lugar) => lugar.categoriaId === categoria.id)
      .sort(porTitulo),
  }));
  grupos.push({
    categoria: null,
    lugares: quadro.lugares
      .filter((lugar) => lugar.categoriaId === null || !conhecidas.has(lugar.categoriaId))
      .sort(porTitulo),
  });
  return grupos.filter((grupo) => grupo.lugares.length > 0);
}
