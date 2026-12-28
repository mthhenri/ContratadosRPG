/** Começo de tudo que o site da 5.0.0 guarda no navegador. */
const PREFIXO = "v5:contratados-rpg:";

/**
 * Nome próprio deste site para algo guardado no navegador (sessão, tema, preferências). É o único
 * lugar que monta esses nomes: no lançamento os dois sites trocam de endereço, e um nome igual ao
 * do site da 4.1.4 (`contratados-rpg.sessao`, `contratados-rpg:tema`…) faria um ler os dados do
 * outro. O lint recusa o nome antigo escrito à mão.
 */
export function chaveNavegador(nome: string): string {
  return PREFIXO + nome;
}
