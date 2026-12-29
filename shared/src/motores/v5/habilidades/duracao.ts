import { CalculadorEfeito, type DuracaoEfeito, type EfeitoAtivo } from "./calculador-efeito";

// A função antiga: ela só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor o efeito e quem o usou, para saber quanto ele dura. */
export function calcularDuracaoEfeito(
    ativo: Pick<EfeitoAtivo, "autor" | "efeito">,
): DuracaoEfeito {
    return new CalculadorEfeito(ativo).calcularDuracao();
}
