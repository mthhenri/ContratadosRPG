import { NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import { CriterioRolagemEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { NOME_TIPO_DANO } from "@contratados-rpg/shared/motores/v5/defesa";
import { NOME_SUBTIPO_DANO } from "@contratados-rpg/shared/motores/v5/ficha";
import {
  CalculadorFaixa, LeitorExpressao, RoladorDados, type DanoPecaDto, type ExpressaoFaixaDto,
  type ExpressaoPecasDto, type PecaDadoDto, type PecaExpressaoDto,
} from "@contratados-rpg/shared/motores/v5/rolagem";
import { montarRolagemTeste } from "@contratados-rpg/shared/motores/v5/testes";

import type { AmbienteMontador } from "./montador-teste";

// O que o montador diz sobre a fórmula: a faixa, a frase e os avisos. As contas são do motor.

/** Menor, maior e média de uma rolagem, ou `null` quando o motor não consegue dizer. */
export function resumirFormula(
  texto: string, { atributos, nivel }: AmbienteMontador,
): ExpressaoFaixaDto | null {
  try {
    const calculador = new CalculadorFaixa(atributos, nivel);
    return calculador.calcular(new LeitorExpressao(texto)) ?? null;
  } catch {
    return null;
  }
}

export function escreverFaixa({ minimo, maximo, media }: ExpressaoFaixaDto): string {
  const numero = (valor: number) => valor.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
  const faixa = minimo === maximo ? numero(minimo) : `${numero(minimo)} a ${numero(maximo)}`;
  return `${faixa} · média ${numero(media)}`;
}

/** Os dados de teste de uma conta das chaves, como o motor os somaria. */
export function contarDadosTeste(
  dados: string, { atributos, nivel }: AmbienteMontador,
): number | null {
  try {
    const expressao = new LeitorExpressao(`{${dados}}d20`);
    const [rolada] = new RoladorDados(() => 1)
      .rolarExpressao({ expressao, atributos, nivel });
    const { usa: [valor] } = expressao.passos[expressao.passos.length - 1];
    return "numero" in valor ? valor.numero : rolada.passos[valor.passo - 1].valor;
  } catch {
    return null;
  }
}

/** "4d20, vale o maior" ou "3d20, vale o pior". */
export function escreverPool(dados: number): string {
  const { quantidade, criterio } = montarRolagemTeste(dados);
  const vale = criterio === CriterioRolagemEnum.MAIOR ? "maior" : "pior";
  return `${quantidade}d20, vale o ${vale}`;
}

/** Aviso de que o teste vai ficar com o pior dado. */
export function avisarTeste(
  formula: ExpressaoPecasDto, ambiente: AmbienteMontador,
): string | null {
  const teste = formula.pecas.find((peca) => peca.forma === "TESTE");
  const dados = teste ? contarDadosTeste(teste.dados, ambiente) : null;
  if (dados === null || dados >= 1) return null;
  const { quantidade } = montarRolagemTeste(dados);
  return `Com ${dados} dados, rola ${quantidade}d20 e vale o pior.`;
}

export type ExpressaoAvaliada =
  | { readonly valida: true; readonly minimo: number; readonly maximo: number }
  | { readonly valida: false; readonly erro: string };

/** Confere uma conta escrita para um bônus fixo ou para a quantidade de dados de uma peça. */
export function avaliarConta(
  conta: string, uso: "BONUS" | "QUANTIDADE", ambiente: AmbienteMontador,
): ExpressaoAvaliada {
  const texto = conta.trim();
  if (!texto) return { valida: false, erro: "Escreva uma conta, como (FOR+VIG)*2." };
  if (uso === "BONUS" && /d\d|\{/i.test(texto)) {
    return { valida: false, erro: "O bônus fixo não aceita dados." };
  }
  if (!parentesesCasam(texto)) return { valida: false, erro: "Os parênteses não fecham." };
  try {
    const expressao = new LeitorExpressao(`0+(${texto})`);
    const faixa = new CalculadorFaixa(ambiente.atributos, ambiente.nivel).calcular(expressao);
    return faixa
      ? { valida: true, minimo: faixa.minimo, maximo: faixa.maximo }
      : { valida: false, erro: "Não dá para dizer quanto essa conta dá." };
  } catch (erro) {
    return { valida: false, erro: erro instanceof Error ? erro.message : "Conta inválida." };
  }
}

function parentesesCasam(texto: string): boolean {
  let abertos = 0;
  for (const letra of texto) {
    if (letra === "(") abertos += 1;
    if (letra === ")") abertos -= 1;
    if (abertos < 0) return false;
  }
  return abertos === 0;
}

/** "5 dados", "1 a 6 dados" ou "+5". */
export function escreverValorConta(
  { minimo, maximo }: Extract<ExpressaoAvaliada, { valida: true }>, uso: "BONUS" | "QUANTIDADE",
): string {
  if (uso === "BONUS") return `${minimo >= 0 ? "+" : ""}${minimo}`;
  if (minimo !== maximo) return `${minimo} a ${maximo} dados`;
  return `${minimo} ${minimo === 1 ? "dado" : "dados"}`;
}

export function nomearDano({ tipo, subtipo }: DanoPecaDto): string {
  return subtipo ? NOME_SUBTIPO_DANO[subtipo] : NOME_TIPO_DANO[tipo];
}

function lerDado(peca: PecaDadoDto, ambiente: AmbienteMontador): string {
  const { quantidade, faces, manter, explode } = peca;
  let base = `${quantidade}d${faces}`;
  if (typeof quantidade === "string") {
    const avaliada = avaliarConta(quantidade, "QUANTIDADE", ambiente);
    if (avaliada.valida && avaliada.minimo === avaliada.maximo) {
      base = `${avaliada.minimo}d${faces} (${quantidade})`;
    } else {
      base = `d${faces} × (${quantidade})`;
    }
  }
  const opcoes: string[] = [];
  if (manter) {
    const qual = manter.quais === "maiores" ? "maior" : "menor";
    opcoes.push(manter.quantos === 1
      ? `fica com o ${qual}` : `fica com os ${manter.quantos} ${manter.quais}`);
  }
  if (explode) opcoes.push("explode no máximo");
  return [base, ...opcoes].join(", ");
}

function lerPeca(peca: PecaExpressaoDto, ambiente: AmbienteMontador): string {
  switch (peca.forma) {
    case "DADO":
      return lerDado(peca, ambiente);
    case "FONTE": {
      const { fonte, multiplicador, divisor } = peca;
      const nome = fonte === "NIVEL" ? "Nível" : NOME_ATRIBUTO[fonte];
      const valor = fonte === "NIVEL" ? ambiente.nivel : ambiente.atributos[fonte];
      let escala = "";
      if (multiplicador !== undefined) escala = ` × ${multiplicador}`;
      if (divisor !== undefined) escala = ` ÷ ${divisor}`;
      return `${nome}${escala} (${valor})`;
    }
    case "NUMERO":
      return String(peca.valor);
    case "CONTA":
      return peca.texto;
    case "TESTE": {
      const dados = contarDadosTeste(peca.dados, ambiente);
      const pool = dados === null ? "" : ` (${escreverPool(dados)})`;
      const critico = peca.margem > 1 ? `, crítico de ${21 - peca.margem} a 20` : "";
      return `teste de ${peca.dados}${pool}${critico}`;
    }
  }
}

/** A fórmula em português, na ordem das peças. */
export function lerFrase(formula: ExpressaoPecasDto, ambiente: AmbienteMontador): string {
  const frase = formula.pecas.map((peca, indice) => {
    const dano = peca.dano ? ` de ${nomearDano(peca.dano)}` : "";
    const texto = `${lerPeca(peca, ambiente)}${dano}`;
    if (indice === 0) return peca.sinal === -1 ? `− ${texto}` : texto;
    return `${peca.sinal === -1 ? "−" : "+"} ${texto}`;
  }).join(" ");
  return formula.repeticoes > 1 ? `${formula.repeticoes} rolagens de: ${frase}` : frase;
}
