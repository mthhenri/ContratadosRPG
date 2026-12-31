import { AsyncLocalStorage } from 'node:async_hooks';
import { Inject, Injectable } from '@nestjs/common';
import type { Knex } from 'knex';
import { KNEX_CONNECTION } from './database.provider';

/**
 * Transação corrente da cadeia assíncrona em execução — lida pelo `BaseRepository` para que todo
 * repositório chamado dentro de {@link TransactionService.execute} use a mesma transação sem
 * receber o `trx` por parâmetro (o SQL continua no repositório dono da tabela).
 */
export const transactionContext = new AsyncLocalStorage<Knex.Transaction>();

/** O que esperar a transação corrente ser confirmada para rodar. */
const contextoDepois = new AsyncLocalStorage<(() => void)[]>();

/**
 * Unidade de trabalho em runtime (m7-22). A service envolve numa chamada as escritas que precisam
 * ser atômicas — trocar a cena ativa, criar a cena com o seu encontro — e qualquer repositório
 * chamado dentro do callback participa da mesma transação. Falha em qualquer passo desfaz tudo.
 *
 * Chamada aninhada reaproveita a transação já aberta. Emissão de tempo real fica **fora** do
 * callback (§9: emitir só depois de persistir — e persistido só é o que já foi confirmado).
 */
@Injectable()
export class TransactionService {
  constructor(@Inject(KNEX_CONNECTION) private readonly conexao: Knex) {}

  async execute<TResultado>(operacao: () => Promise<TResultado>): Promise<TResultado> {
    if (transactionContext.getStore()) {
      return operacao();
    }
    const depois: (() => void)[] = [];
    const resultado = await this.conexao.transaction((transacao) =>
      transactionContext.run(transacao, () => contextoDepois.run(depois, operacao)),
    );
    for (const avisar of depois) {
      avisar();
    }
    return resultado;
  }

  /**
   * Roda depois de a transação corrente ser confirmada, ou já, quando não há uma aberta. É para a
   * emissão de tempo real de quem grava dentro da transação de outra service; se ela for desfeita,
   * nada roda.
   */
  afterCommit(avisar: () => void): void {
    const depois = contextoDepois.getStore();
    if (depois) {
      depois.push(avisar);
      return;
    }
    avisar();
  }
}
