import type { TransactionService } from "./transaction.service";

interface ComTransacao {
    readonly transactionService: TransactionService;
}

type Metodo = (this: ComTransacao, ...argumentos: unknown[]) => Promise<unknown>;

/** O método inteiro é uma gravação só: se um passo falhar, nada fica gravado. */
export function Transactional() {
    return function (_alvo: object, _nome: string, descritor: PropertyDescriptor): void {
        const metodo = descritor.value as Metodo;

        descritor.value = function (this: ComTransacao, ...argumentos: unknown[]) {
            const operacao = metodo.bind(this, ...argumentos) as () => Promise<unknown>;

            const resultado = this.transactionService.execute(operacao);

            return resultado;
        };
    };
}
