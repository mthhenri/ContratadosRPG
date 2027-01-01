/** Cópia rasa de um registro, com as chaves de `alteracoes` por cima; o original não muda. */
export function copyWith<TOriginal extends object, TAlteracoes extends object = Partial<TOriginal>>(
    original: TOriginal,
    alteracoes?: TAlteracoes,
): TOriginal & TAlteracoes {
    const copia = Object.assign({}, original, alteracoes) as TOriginal & TAlteracoes;

    return copia;
}
