import type {
  QuadroPresencaDto,
  QuadroPresencaRecebidaDto,
} from '@contratados-rpg/shared/dtos/quadro';
import { TipoCampanhaMembroPapelEnum } from '@contratados-rpg/shared/enums';
import {
  QUADRO_PRESENCA_MAO_PARADA_MS,
  QUADRO_PRESENCA_SUMICO_MS,
  lerQuadroPresenca,
} from '@contratados-rpg/shared/validators';

import type { Ponto } from './quadro-geometria';

/** Outra pessoa no quadro dos jogadores, uma entrada por conexão (`quadro-06`). */
export interface PresenteNoQuadro extends Omit<QuadroPresencaDto, 'quadro'> {
  readonly conexaoId: string;
  readonly usuarioId: number;
  /** Último anúncio, mesmo parado. */
  readonly vistoEm: number;
  /** Última vez que a mão, o item ou o fio mudaram. */
  readonly mexeuEm: number;
}

export type Presentes = ReadonlyMap<string, PresenteNoQuadro>;

export interface MaoNoQuadro extends Ponto {
  readonly conexaoId: string;
  readonly nome: string;
  readonly cor: string;
  readonly segurando: boolean;
}

export interface SeguradoPorOutro {
  readonly nome: string;
  readonly cor: string;
}

export interface FioPuxadoPorOutro {
  readonly conexaoId: string;
  readonly origemId: number;
  readonly bloco: number | null;
  readonly ponta: Ponto;
}

export type ChaveDeMovel = `${'lugar' | 'zona'}:${number}`;

/** Aplica um anúncio recebido: entra, atualiza ou sai. O mestre nunca segura item neste quadro. */
export function aplicarPresenca(
  presentes: Presentes,
  evento: QuadroPresencaRecebidaDto,
  agora: number,
): Presentes {
  // Mão num item privado: quem não pode vê-la só renova que a pessoa está ali, sem mão.
  if (evento.privada && evento.presenca === null) {
    const atual = presentes.get(evento.conexaoId);
    return atual
      ? new Map(presentes).set(evento.conexaoId, {
          ...atual,
          mao: null,
          segura: null,
          fio: null,
          vistoEm: agora,
        })
      : presentes;
  }
  const lida = evento.presenca === null ? null : lerQuadroPresenca(evento.presenca);
  // Anúncio ilegível não apaga quem estava; a saída (`null`) sim.
  if (evento.presenca !== null && !lida) return presentes;
  const proximos = new Map(presentes);
  if (!lida) {
    return proximos.delete(evento.conexaoId) ? proximos : presentes;
  }
  const segura = evento.papel === TipoCampanhaMembroPapelEnum.MESTRE ? null : lida.segura;
  const anterior = presentes.get(evento.conexaoId);
  const parado =
    !!anterior &&
    JSON.stringify([anterior.mao, anterior.segura, anterior.fio]) ===
      JSON.stringify([lida.mao, segura, lida.fio]);
  proximos.set(evento.conexaoId, {
    conexaoId: evento.conexaoId,
    usuarioId: evento.usuarioId,
    cor: lida.cor,
    mao: lida.mao,
    segura,
    fio: lida.fio,
    vistoEm: agora,
    mexeuEm: parado ? anterior.mexeuEm : agora,
  });
  return proximos;
}

/** Tira quem parou de se anunciar. */
export function expirarPresentes(presentes: Presentes, agora: number): Presentes {
  const vivos = [...presentes].filter(([, p]) => agora - p.vistoEm < QUADRO_PRESENCA_SUMICO_MS);
  return vivos.length === presentes.size ? presentes : new Map(vivos);
}

function maoAtiva(presente: PresenteNoQuadro, agora: number): boolean {
  return presente.mao !== null && agora - presente.mexeuEm < QUADRO_PRESENCA_MAO_PARADA_MS;
}

export function maosNoQuadro(
  presentes: Presentes,
  agora: number,
  nomeDe: (usuarioId: number) => string,
): readonly MaoNoQuadro[] {
  return [...presentes.values()]
    .filter((presente) => maoAtiva(presente, agora))
    .map((presente) => ({
      conexaoId: presente.conexaoId,
      nome: nomeDe(presente.usuarioId),
      cor: presente.cor,
      x: presente.mao!.x,
      y: presente.mao!.y,
      segurando: presente.segura !== null || presente.fio !== null,
    }));
}

/** Itens e zonas na mão de outra pessoa, enquanto a mão dela está ativa. */
export function seguradosPorOutros(
  presentes: Presentes,
  agora: number,
  nomeDe: (usuarioId: number) => string,
): ReadonlyMap<ChaveDeMovel, SeguradoPorOutro> {
  return new Map(
    [...presentes.values()]
      .filter((presente) => presente.segura && agora - presente.mexeuEm < QUADRO_PRESENCA_MAO_PARADA_MS)
      .map((presente) => [
        `${presente.segura!.tipo}:${presente.segura!.id}` as ChaveDeMovel,
        { nome: nomeDe(presente.usuarioId), cor: presente.cor },
      ]),
  );
}

export function fiosPuxados(presentes: Presentes, agora: number): readonly FioPuxadoPorOutro[] {
  return [...presentes.values()]
    .filter((presente) => presente.fio && maoAtiva(presente, agora))
    .map((presente) => ({
      conexaoId: presente.conexaoId,
      origemId: presente.fio!.origemId,
      bloco: presente.fio!.bloco,
      ponta: presente.mao!,
    }));
}
