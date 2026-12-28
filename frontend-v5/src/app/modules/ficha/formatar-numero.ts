/** Um número como o livro o escreve: ponto no milhar, vírgula nas casas, até duas, e o menos. */
export function formatarNumero(valor: number): string {
  const arredondado = Math.round(valor * 100) / 100;
  const [inteiro, casas] = String(Math.abs(arredondado)).split(".");
  const milhar = inteiro.replace(/\B(?=(\d{3})+$)/g, ".");
  return `${arredondado < 0 ? "−" : ""}${milhar}${casas ? `,${casas}` : ""}`;
}

/** Um valor em dinheiro: "D$ 4.200". */
export function formatarDinheiro(valor: number): string {
  return `D$ ${formatarNumero(valor)}`;
}

/** O mesmo, com "+" quando não tira: serve para o que soma ou tira de um número. */
export function formatarComSinal(valor: number): string {
  return `${valor >= 0 ? "+" : ""}${formatarNumero(valor)}`;
}

/** O número da regra e o que foi mudado na mão: "100 − 10". */
export function formatarAjuste(regra: number, diferenca: number): string {
  return `${formatarNumero(regra)} ${diferenca < 0 ? "−" : "+"} ${formatarNumero(Math.abs(diferenca))}`;
}
