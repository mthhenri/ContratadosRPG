/** Um número como a ficha o escreve: vírgula nas casas, até duas, e o sinal de menos do livro. */
export function formatarNumero(valor: number): string {
  const arredondado = Math.round(valor * 100) / 100;
  return String(Math.abs(arredondado)).replace(".", ",").replace(/^/, arredondado < 0 ? "−" : "");
}

/** O mesmo, com "+" quando não tira: serve para o que soma ou tira de um número. */
export function formatarComSinal(valor: number): string {
  return `${valor >= 0 ? "+" : ""}${formatarNumero(valor)}`;
}

/** O número da regra e o que foi mudado na mão: "100 − 10". */
export function formatarAjuste(regra: number, diferenca: number): string {
  return `${formatarNumero(regra)} ${diferenca < 0 ? "−" : "+"} ${formatarNumero(Math.abs(diferenca))}`;
}
