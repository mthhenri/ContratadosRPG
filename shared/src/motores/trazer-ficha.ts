import type { FichaJogadorDadosDto } from "../dtos/ficha";
import {
    ArquetipoEnum as ArquetipoAntigoEnum, ClasseEnum as ClasseAntigaEnum,
} from "../enums";
import { ATRIBUTOS, NIVEL_MAXIMO, type AtributosDto } from "./v5/atributos";
import { obterPatentePorPrestigio } from "./v5/carreira";
import { concluirCriacao } from "./v5/criacao";
import { ArquetipoEnum, ClasseEnum } from "./v5/enums";
import { criarFichaVazia, type AgenteFichaDto, type AgenteFormacaoDto } from "./v5/gravacao";

/**
 * Traz uma ficha da 4.1.4 para o Contratados 5 (m14-02): copia só o que é igual nos dois sistemas.
 * Como o seletor `motor.ts`, conhece as duas versões, e por isso só a API o usa.
 */

const CLASSES: Readonly<Partial<Record<ClasseAntigaEnum, ClasseEnum>>> = {
    [ClasseAntigaEnum.COMBATENTE]: ClasseEnum.COMBATENTE,
    [ClasseAntigaEnum.ESPECIALISTA]: ClasseEnum.ESPECIALISTA,
    [ClasseAntigaEnum.SUPORTE]: ClasseEnum.SUPORTE,
    [ClasseAntigaEnum.EXPERIMENTO_BESTIAL]: ClasseEnum.EXPERIMENTO_BESTIAL,
    [ClasseAntigaEnum.EXPERIMENTO_ARTIFICIAL]: ClasseEnum.EXPERIMENTO_ARTIFICIAL,
    [ClasseAntigaEnum.EXPERIMENTO_HIBRIDO]: ClasseEnum.EXPERIMENTO_HIBRIDO,
};

/** Três arquétipos mudaram de nome. */
const ARQUETIPOS: Readonly<Record<ArquetipoAntigoEnum, ArquetipoEnum>> = {
    [ArquetipoAntigoEnum.LUTADOR]: ArquetipoEnum.GUERREIRO,
    [ArquetipoAntigoEnum.MERCENARIO]: ArquetipoEnum.ARTILHEIRO,
    [ArquetipoAntigoEnum.VANGUARDA]: ArquetipoEnum.VANGUARDA,
    [ArquetipoAntigoEnum.ENGENHEIRO]: ArquetipoEnum.ENGENHEIRO,
    [ArquetipoAntigoEnum.ASSASSINO]: ArquetipoEnum.ASSASSINO,
    [ArquetipoAntigoEnum.ACADEMICO]: ArquetipoEnum.ANALISTA,
    [ArquetipoAntigoEnum.PARAMEDICO]: ArquetipoEnum.PARAMEDICO,
    [ArquetipoAntigoEnum.DIPLOMATA]: ArquetipoEnum.DIPLOMATA,
    [ArquetipoAntigoEnum.COMANDANTE]: ArquetipoEnum.COMANDANTE,
};

/** Os limites do formato da ficha 5.0.0 (`v5/gravacao/formato.ts`). */
const MAXIMO_NOME = 120;
const MAXIMO_TEXTO = 40000;
const MAXIMO_NUMERO = 99999;
const MAXIMO_DINHEIRO = 99999999;

/** O que a tradução lê da ficha antiga. */
export type FichaAntigaDto = Pick<
    FichaJogadorDadosDto,
    "classe" | "arquetipo" | "nivel" | "prestigio" | "atributos" | "dinheiro" | "historia"
    | "anotacoes"
>;

function limitar(valor: number | undefined, minimo: number, maximo: number): number {
    return Math.min(maximo, Math.max(minimo, Math.round(valor ?? 0)));
}

/** A classe e o arquétipo com os nomes novos, ou `null` para o Civil, que está fora do núcleo. */
export function traduzirFormacao(
    { classe, arquetipo }: Pick<FichaAntigaDto, "classe" | "arquetipo">,
): AgenteFormacaoDto | null {
    const traduzida = CLASSES[classe];
    if (!traduzida) return null;
    return { classe: traduzida, arquetipo: arquetipo ? ARQUETIPOS[arquetipo] : null };
}

/**
 * A ficha 5.0.0 de um agente da 4.1.4, com a Vida e a Energia cheias, ou `null` para o Civil.
 * Habilidades, itens, Personalidade, Origem e o que mais mudou de regra ficam em branco: o jogador
 * os refaz à mão.
 */
export function trazerFicha({ nome, cor, dados }: {
    readonly nome: string; readonly cor: string | null; readonly dados: FichaAntigaDto;
}): AgenteFichaDto | null {
    const formacao = traduzirFormacao(dados);
    if (!formacao) return null;
    const vazia = criarFichaVazia(nome.slice(0, MAXIMO_NOME));
    const prestigio = limitar(dados.prestigio, -MAXIMO_NUMERO, MAXIMO_NUMERO);
    const antigos = dados.atributos as unknown as Readonly<Record<string, number | undefined>>;
    return concluirCriacao({
        ...vazia,
        cor,
        escolhas: {
            ...vazia.escolhas,
            formacao,
            nivel: limitar(dados.nivel, 0, NIVEL_MAXIMO),
            // Os dez atributos são os mesmos: só a escrita do código muda.
            atributos: Object.fromEntries(ATRIBUTOS.map((atributo) => [
                atributo, limitar(antigos[atributo.toLowerCase()], -20, 99),
            ])) as unknown as AtributosDto,
        },
        estado: {
            ...vazia.estado,
            prestigio,
            patente: obterPatentePorPrestigio(prestigio).patente,
            dinheiro: limitar(dados.dinheiro, -MAXIMO_DINHEIRO, MAXIMO_DINHEIRO),
        },
        textos: {
            ...vazia.textos,
            historia: (dados.historia ?? "").slice(0, MAXIMO_TEXTO),
            anotacoes: (dados.anotacoes ?? "").slice(0, MAXIMO_TEXTO),
        },
    });
}
