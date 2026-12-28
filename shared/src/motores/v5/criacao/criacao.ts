import {
    ATRIBUTOS, calcularPontosAtributo, CUSTO_MAESTRIA, PONTOS_LIVRES_CRIACAO, type AtributosDto,
    type PontosHerdadosDto,
} from "../atributos";
import {
    calcularBonusMonetario, calcularDinheiroInicial, calcularNivelNovoAgente,
    calcularPrestigioNovoAgente, obterPatentePorPrestigio,
} from "../carreira";
import {
    aceitaBonusAtributo, ehExperimento, obterBonusAtributo, somarPontoAtributo, type FormacaoDto,
} from "../classes";
import { montarContaLivre } from "../comum";
import {
    ArquetipoEnum, ClasseEnum, ComecoAgenteEnum, SituacaoNovoAgenteEnum, type AtributoEnum,
} from "../enums";
import { calcularAgente } from "../ficha";
import { montarAgente, type AgenteFichaDto, type AgenteFormacaoDto } from "../gravacao";
import type {
    AgenteCriacaoAplicarDto, AgenteCriacaoCalculadaDto, AgenteCriacaoDto, MembroEsquadraoDto,
} from "./criacao.dtos";

/** O ponto que todo atributo já tem. */
const PONTO_BASE = 1;
const SEM_HERANCA: PontosHerdadosDto = { treinamento: 0, instrutor: 0 };

function montarAtributos(contar: (atributo: AtributoEnum) => number): AtributosDto {
    return Object.fromEntries(
        ATRIBUTOS.map((atributo) => [atributo, contar(atributo)]),
    ) as AtributosDto;
}

function somarPontos(pontos: AtributosDto): number {
    return ATRIBUTOS.reduce((total, atributo) => total + pontos[atributo], 0);
}

export function lerFormacao({ classe, arquetipo }: AgenteFormacaoDto): FormacaoDto {
    return arquetipo ? { classe, arquetipo } : { classe };
}

/** Uma criação sem nada decidido. */
export function criarCriacaoVazia(): AgenteCriacaoDto {
    return {
        formacao: { classe: ClasseEnum.COMBATENTE, arquetipo: ArquetipoEnum.GUERREIRO },
        comeco: ComecoAgenteEnum.ZERO,
        esquadrao: [],
        situacao: SituacaoNovoAgenteEnum.MORTE_OU_INICIO,
        escolhido: { nivel: 0, prestigio: 0 },
        pontosHerdados: SEM_HERANCA,
        dinheiroHerdado: 0,
        bonus: [],
        pontosLivres: montarAtributos(() => 0),
        pontosNiveis: montarAtributos(() => 0),
        dadosDinheiro: null,
    };
}

/** O que o Nível 0, o esquadrão ou o Mestre dão a quem entra. */
function calcularComeco(criacao: AgenteCriacaoDto): MembroEsquadraoDto {
    const { comeco, escolhido, esquadrao, formacao, situacao } = criacao;
    if (comeco === ComecoAgenteEnum.ESCOLHIDO) return escolhido;
    const doZero = comeco === ComecoAgenteEnum.ZERO;
    const membros = doZero ? [] : esquadrao;
    return {
        nivel: calcularNivelNovoAgente(membros.map(({ nivel }) => nivel)),
        prestigio: calcularPrestigioNovoAgente({
            prestigios: membros.map(({ prestigio }) => prestigio),
            situacao: doZero ? SituacaoNovoAgenteEnum.MORTE_OU_INICIO : situacao,
            ehExperimento: ehExperimento(formacao.classe),
        }),
    };
}

/** Os atributos da criação antes dos pontos bônus. */
export function montarAtributosSemBonus({ pontosLivres }: AgenteCriacaoDto): AtributosDto {
    return montarAtributos((atributo) => PONTO_BASE + pontosLivres[atributo]);
}

/**
 * O ponto fixo do arquétipo já vem dado; no de escolha, vale o que ainda está entre as opções. O
 * ponto que passaria do limite pode ir para outro atributo.
 */
function listarBonus(criacao: AgenteCriacaoDto): readonly AtributoEnum[] {
    const { bonus, formacao } = criacao;
    const tabela = obterBonusAtributo(lerFormacao(formacao));
    const fixos = tabela.map((opcoes) => (opcoes.length === 1 ? opcoes[0] : null));
    const pontos = tabela.map((_, indice) => bonus[indice] ?? fixos[indice]);
    return tabela.flatMap((opcoes, indice) => {
        const escolhido = bonus[indice];
        const atributos = pontos
            .filter((ponto, outro): ponto is AtributoEnum => outro !== indice && ponto !== null)
            .reduce(somarPontoAtributo, montarAtributosSemBonus(criacao));
        if (escolhido && aceitaBonusAtributo({ opcoes, escolhido, atributos })) return [escolhido];
        return fixos[indice] ?? [];
    });
}

/**
 * Tudo que a criação decide sozinha: Nível, Prestígio, Patente, atributos e dinheiro.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Atributos", "Dinheiro e Equipamento Inicial" e
 * "Iniciando um Novo Agente".
 */
export function calcularCriacao(
    criacao: AgenteCriacaoDto, temMaestria = false,
): AgenteCriacaoCalculadaDto {
    const { comeco, dadosDinheiro, pontosLivres, pontosNiveis, situacao } = criacao;
    const { nivel, prestigio } = calcularComeco(criacao);
    const doZero = comeco === ComecoAgenteEnum.ZERO;
    const bonus = listarBonus(criacao);
    const atributosCriacao = bonus.reduce(somarPontoAtributo, montarAtributosSemBonus(criacao));
    const bonusMonetario = calcularBonusMonetario({ nivel, prestigio });
    const herdado = doZero ? 0 : criacao.dinheiroHerdado;
    const pontosHerdados = doZero ? SEM_HERANCA : criacao.pontosHerdados;
    return {
        nivel,
        prestigio,
        patente: obterPatentePorPrestigio(prestigio).patente,
        amaldicoado: !doZero && situacao === SituacaoNovoAgenteEnum.CONTENCAO,
        bonus,
        atributosCriacao,
        atributos: montarAtributos((atributo) =>
            atributosCriacao[atributo] + pontosNiveis[atributo]),
        pontosLivres: {
            usados: somarPontos(pontosLivres),
            total: PONTOS_LIVRES_CRIACAO + pontosHerdados.treinamento + pontosHerdados.instrutor,
        },
        pontosHerdados,
        pontosNiveis: {
            usados: somarPontos(pontosNiveis) + (temMaestria ? CUSTO_MAESTRIA : 0),
            total: calcularPontosAtributo(nivel),
        },
        dinheiro: montarContaLivre([
            ...(dadosDinheiro === null ? [] : [{
                origem: "Dinheiro Inicial", valor: calcularDinheiroInicial([dadosDinheiro]),
            }]),
            { origem: "Bônus Monetário", valor: bonusMonetario },
            { origem: "Deixado pelo antecessor", valor: herdado },
        ].filter(({ valor }) => valor !== 0)),
    };
}

/**
 * Leva para a ficha o que mudou na criação. O que o agente já gastou continua gasto: só a diferença
 * do dinheiro entra.
 */
export function aplicarCriacao(
    { ficha, antes, depois }: AgenteCriacaoAplicarDto,
): AgenteFichaDto {
    const {
        amaldicoado, atributos, dinheiro, nivel, patente, pontosHerdados, prestigio,
    } = calcularCriacao(depois);
    return {
        ...ficha,
        escolhas: {
            ...ficha.escolhas, formacao: depois.formacao, nivel, atributos, pontosHerdados,
        },
        estado: {
            ...ficha.estado,
            prestigio, patente, amaldicoado,
            dinheiro: ficha.estado.dinheiro + dinheiro.total
                - calcularCriacao(antes).dinheiro.total,
        },
    };
}

/** A ficha pronta para jogar, com a Vida e a Energia cheias. */
export function concluirCriacao(ficha: AgenteFichaDto): AgenteFichaDto {
    const { vidaMaxima, energiaMaxima } = calcularAgente(montarAgente(ficha));
    return {
        ...ficha,
        nome: ficha.nome.trim(),
        estado: {
            ...ficha.estado, vidaAtual: vidaMaxima.total, energiaAtual: energiaMaxima.total,
        },
    };
}
