import { QUADRO_PRESENCA_ENVIOS_POR_SEGUNDO } from '@contratados-rpg/shared/validators';

/** O que o gateway guarda de uma conexão para a presença do quadro (`quadro-06`). */
export interface QuadroPresencaConexao {
  /** Envios que ainda cabem agora. */
  saldo: number;
  /** Quando o saldo foi calculado (ms). */
  em: number;
  /** Campanhas em que a conexão se anunciou — para avisar a saída se ela cair. */
  readonly campanhas: Set<number>;
}

export function criarQuadroPresencaConexao(agora: number): QuadroPresencaConexao {
  return { saldo: QUADRO_PRESENCA_ENVIOS_POR_SEGUNDO, em: agora, campanhas: new Set() };
}

/** Balde de fichas: repõe na taxa do limite, com rajada de um segundo. */
export function consumirEnvio(conexao: QuadroPresencaConexao, agora: number): boolean {
  const reposto = ((agora - conexao.em) / 1000) * QUADRO_PRESENCA_ENVIOS_POR_SEGUNDO;
  conexao.saldo = Math.min(QUADRO_PRESENCA_ENVIOS_POR_SEGUNDO, conexao.saldo + reposto);
  conexao.em = agora;
  if (conexao.saldo < 1) return false;
  conexao.saldo -= 1;
  return true;
}
