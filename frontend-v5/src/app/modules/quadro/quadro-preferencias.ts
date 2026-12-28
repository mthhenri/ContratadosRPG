import type { TipoQuadroEnum } from '@contratados-rpg/shared/enums';

import { ESCALA_MAXIMA, ESCALA_MINIMA, type Vista } from './quadro-geometria';
import { chaveNavegador } from '../../core/navegador/chave-navegador';

/**
 * O que o navegador lembra de cada quadro (`quadro-02`): a vista, a legenda recolhida, a sugestão
 * de categorias dispensada e, para o mestre, até quando o quadro dos jogadores foi lido. Tudo em
 * `localStorage` protegido por try/catch — sem armazenamento, o quadro funciona e só não lembra.
 */

const PREFIXO = chaveNavegador('quadro');

function chave(
  assunto: string,
  campanhaId: number,
  quadro: TipoQuadroEnum,
  usuarioId: number,
): string {
  return `${PREFIXO}:${assunto}:${usuarioId}:${campanhaId}:${quadro}`;
}

function ler(nome: string): string | null {
  try {
    return localStorage.getItem(nome);
  } catch {
    return null;
  }
}

function gravar(nome: string, valor: string): void {
  try {
    localStorage.setItem(nome, valor);
  } catch {
    // Armazenamento cheio ou bloqueado: a preferência não é lembrada.
  }
}

/** Identifica um quadro de uma campanha para um usuário. */
export interface QuadroLembrado {
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
  readonly usuarioId: number;
}

export function lerVista(alvo: QuadroLembrado): Vista | null {
  const texto = ler(chave('vista', alvo.campanhaId, alvo.quadro, alvo.usuarioId));
  if (!texto) return null;
  try {
    const vista = JSON.parse(texto) as Partial<Vista>;
    const numeros = [vista.x, vista.y, vista.escala];
    if (!numeros.every((valor) => typeof valor === 'number' && Number.isFinite(valor))) {
      return null;
    }
    const escala = vista.escala as number;
    if (escala < ESCALA_MINIMA || escala > ESCALA_MAXIMA) return null;
    return { x: vista.x as number, y: vista.y as number, escala };
  } catch {
    return null;
  }
}

export function gravarVista(alvo: QuadroLembrado, vista: Vista): void {
  gravar(chave('vista', alvo.campanhaId, alvo.quadro, alvo.usuarioId), JSON.stringify(vista));
}

function lerMarca(assunto: string, alvo: QuadroLembrado): boolean | null {
  const valor = ler(chave(assunto, alvo.campanhaId, alvo.quadro, alvo.usuarioId));
  return valor === null ? null : valor === '1';
}

function gravarMarca(assunto: string, alvo: QuadroLembrado, valor: boolean): void {
  gravar(chave(assunto, alvo.campanhaId, alvo.quadro, alvo.usuarioId), valor ? '1' : '0');
}

/** `null` quando nunca escolhida — o celular abre recolhida. */
export const lerLegendaRecolhida = (alvo: QuadroLembrado): boolean | null =>
  lerMarca('legenda', alvo);
export const gravarLegendaRecolhida = (alvo: QuadroLembrado, recolhida: boolean): void =>
  gravarMarca('legenda', alvo, recolhida);

export const lerSugestaoDispensada = (alvo: QuadroLembrado): boolean =>
  lerMarca('sugestao', alvo) === true;
export const gravarSugestaoDispensada = (alvo: QuadroLembrado): void =>
  gravarMarca('sugestao', alvo, true);

/** Instante (ms) até o qual o quadro foi marcado como lido; `0` = nunca. */
export function lerLidasAte(alvo: QuadroLembrado): number {
  const valor = Number(ler(chave('lidas', alvo.campanhaId, alvo.quadro, alvo.usuarioId)));
  return Number.isFinite(valor) && valor > 0 ? valor : 0;
}

export function gravarLidasAte(alvo: QuadroLembrado, instante: number): void {
  gravar(chave('lidas', alvo.campanhaId, alvo.quadro, alvo.usuarioId), String(instante));
}
