import knex, { type Knex } from 'knex';
import configuracao from '../../knexfile';

/** Abre o banco do `.env` (ou das variáveis do terminal) e recusa o que não for desta máquina. */
export function abrirBancoLocal(): Knex {
  const { host } = configuracao.connection as { host?: string };
  if (host !== 'localhost' && host !== '127.0.0.1') {
    throw new Error(`Recusado: DB_HOST deve apontar para esta máquina (veio "${host}").`);
  }
  return knex(configuracao);
}
