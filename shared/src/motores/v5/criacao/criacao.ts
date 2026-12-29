import { ATRIBUTOS, type Atributos } from "../atributos";
import { montarRegistro } from "../comum";
import { ArquetipoEnum, ClasseEnum, ComecoAgenteEnum, SituacaoNovoAgenteEnum } from "../enums";
import { CalculadorFicha } from "../ficha";
import type { AgenteFichaDto as Ficha } from "../gravacao";
import { LeitorFicha } from "../preparador";
import { CalculadorCriacao, SEM_HERANCA, type Criacao } from "./calculador-criacao";
import type {
    AgenteCriacaoAplicarDto, AgenteCriacaoCalculadaDto, AgenteCriacaoDto,
} from "./criacao.dtos";

// A criação do começo ao fim: a vazia, o que ela muda na ficha e a ficha pronta para jogar.

/** Uma criação sem nada decidido. */
export function criarCriacaoVazia(): Criacao {
    const semPontos = montarRegistro(ATRIBUTOS, () => 0);

    return {
        formacao: { classe: ClasseEnum.COMBATENTE, arquetipo: ArquetipoEnum.GUERREIRO },
        comeco: ComecoAgenteEnum.ZERO,
        esquadrao: [],
        situacao: SituacaoNovoAgenteEnum.MORTE_OU_INICIO,
        escolhido: { nivel: 0, prestigio: 0 },
        pontosHerdados: SEM_HERANCA,
        dinheiroHerdado: 0,
        bonus: [],
        pontosLivres: semPontos,
        pontosNiveis: semPontos,
        dadosDinheiro: null,
    };
}

/**
 * Leva para a ficha o que mudou na criação. O que o agente já gastou continua gasto: só a diferença
 * do dinheiro entra.
 */
export function aplicarCriacao({ ficha, antes, depois }: AgenteCriacaoAplicarDto): Ficha {
    const nova = new CalculadorCriacao(depois).calcular();
    const anterior = new CalculadorCriacao(antes).calcular();

    const { amaldicoado, atributos, nivel, patente, pontosHerdados, prestigio } = nova;
    const diferenca = nova.dinheiro.total - anterior.dinheiro.total;

    return {
        ...ficha,
        escolhas: {
            ...ficha.escolhas, formacao: depois.formacao, nivel, atributos, pontosHerdados,
        },
        estado: {
            ...ficha.estado,
            prestigio,
            patente,
            amaldicoado,
            dinheiro: ficha.estado.dinheiro + diferenca,
        },
    };
}

/** A ficha pronta para jogar, com a Vida e a Energia cheias. */
export function concluirCriacao(ficha: Ficha): Ficha {
    const agente = new LeitorFicha(ficha).montarAgente();
    const { energiaMaxima, vidaMaxima } = new CalculadorFicha(agente).calcular();

    return {
        ...ficha,
        nome: ficha.nome.trim(),
        estado: {
            ...ficha.estado, vidaAtual: vidaMaxima.total, energiaAtual: energiaMaxima.total,
        },
    };
}

// Daqui para baixo, os nomes antigos: cada um só chama o motor e sai quando ninguém mais o usar.

export { lerFormacao } from "../preparador";

/** Repassa ao motor a criação, para saber tudo que ela decide. */
export function calcularCriacao(
    criacao: AgenteCriacaoDto, temMaestria = false,
): AgenteCriacaoCalculadaDto {
    return new CalculadorCriacao(criacao).calcular(temMaestria);
}

/** Repassa ao motor a criação, para saber os atributos antes dos pontos bônus. */
export function montarAtributosSemBonus(criacao: AgenteCriacaoDto): Atributos {
    return new CalculadorCriacao(criacao).montarAtributosSemBonus();
}
