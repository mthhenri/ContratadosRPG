import { escreverFormula } from "@contratados-rpg/shared/motores/v5/comum";
import { HabilidadeEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type { NumeroHabilidadeDto } from "@contratados-rpg/shared/motores/v5/habilidades";

const H = HabilidadeEnum;

/** O efeito em poucas palavras. `numero` é o primeiro número da habilidade, já na conta da ficha. */
const CURTOS: Readonly<Partial<Record<HabilidadeEnum, (numero: string) => string>>> = {
  [H.FORCA_BRUTA]: (numero) => `+${numero} de dano`,
  [H.PISTOLEIRO]: (numero) => `+${numero} de dano`,
  [H.COURO_GROSSO]: (numero) => `tira ${numero} do dano`,
  [H.EVASAO]: (numero) => `tira ${numero} do dano`,
  [H.INTERFERENCIA_CALCULADA]: (numero) => `+${numero} na Defesa do aliado`,
  [H.INCENTIVO]: (numero) => `passa até ${numero} E`,
  [H.REGENERACAO]: (numero) => `cura ${numero}`,
  [H.GOLPE_CRITICO]: () => "+1 na margem de crítico",
  [H.TREINAMENTO_AVANCADO]: () => "+1 de margem na mira",
  [H.RICOCHETE]: () => "sem Esquivar, −1 dado",
  [H.COMBATER_COM_DUAS_ARMAS]: () => "extra depois do crítico",
  [H.MIRA_RELAMPAGO]: () => "mirar vira movimento",
  [H.GUARDA]: () => "+2 na reação",
  [H.FISICA_APLICADA]: () => "ataca com Intelecto",
  [H.COMANDO]: () => "dois aliados atacam",
  [H.MARCAR_ALVO]: () => "+1 dado para o grupo",
  [H.ANALISE_TATICA]: () => "+1 dado para o grupo",
  [H.SALTO_BESTIAL]: () => "salta e cai batendo",
  [H.GOLPE_CERTEIRO]: () => "rerola dano baixo",
  [H.TRANSFUSAO]: () => "passa Vida",
  [H.INABALAVEL]: () => "ignora uma condição",
  [H.RECUAR]: () => "+1D4 na Defesa dos aliados",
  [H.EXTRAIR_POTENCIAL]: () => "bônus para um aliado",
  [H.SOBRECARREGAR]: () => "dobra uma modificação",
  [H.REFORCO]: () => "+1 dado num equipamento",
  [H.SOMBRA]: () => "volta ao furtivo sem penalidade",
};

/** Sem frase pronta, o começo da regra: a lista corta o que sobrar. */
export function resumirHabilidade(
  habilidade: HabilidadeEnum | null, texto: string, numeros: readonly NumeroHabilidadeDto[] = [],
): string {
  const curto = habilidade ? CURTOS[habilidade] : undefined;
  if (curto) {
    const conta = numeros[0]?.valor;
    const numero = !conta ? "" : "total" in conta ? String(conta.total) : escreverFormula(conta);
    return curto(numero);
  }
  return texto.replace(/^Usa a sua ação (padrão|de movimento)\. /, "")
    .split(". ")[0].replace(/\.$/, "");
}
