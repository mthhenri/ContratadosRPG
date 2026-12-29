/** Monta um registro com um valor para cada chave, como uma conta para cada atributo. */
export function montarRegistro<TChave extends string, TValor>(
    chaves: readonly TChave[], calcular: (chave: TChave) => TValor,
): Readonly<Record<TChave, TValor>> {
    const registro = {} as Record<TChave, TValor>;

    for (const chave of chaves) registro[chave] = calcular(chave);

    return registro;
}
