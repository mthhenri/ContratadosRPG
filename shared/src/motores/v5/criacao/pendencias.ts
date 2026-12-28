import {
    PONTOS_LIVRES_CRIACAO, validarAtributosCriacao, validarAtributosNivel,
} from "../atributos";
import { ehExperimento, obterBonusAtributo, validarBonusAtributo } from "../classes";
import { ComecoAgenteEnum, PassoCriacaoEnum } from "../enums";
import { validarEquipamentoInicial, type ItemAgenteDto } from "../equipamento";
import { listarEscolhasNivel, type AgenteFichaDto, type AgenteItemDto } from "../gravacao";
import {
    conferirMelhorias, contarFortificacoes, HABILIDADES, obterCamadaHabilidade,
    type MelhoriaConferidaDto,
} from "../habilidades";
import { listarAvisosOrigem, listarAvisosPersonalidade } from "../identidade";
import { validarMaestria } from "../maestrias";
import { calcularCriacao, lerFormacao, montarAtributosSemBonus } from "./criacao";
import type {
    AgenteCriacaoConferirDto, FaltasFichaDto, PendenciaCriacaoDto,
} from "./criacao.dtos";

function conferirComeco({ criacao }: AgenteCriacaoConferirDto): readonly string[] {
    return criacao.comeco === ComecoAgenteEnum.ESQUADRAO && criacao.esquadrao.length === 0
        ? ["Falta dizer o Nível e o Prestígio dos colegas."] : [];
}

function conferirAgente({ criacao, ficha }: AgenteCriacaoConferirDto): readonly string[] {
    const formacao = lerFormacao(criacao.formacao);
    const { bonus } = calcularCriacao(criacao);
    const falta = bonus.length < obterBonusAtributo(formacao).length;
    return [
        ...(ficha.nome.trim() ? [] : ["Falta o nome."]),
        ...(falta
            ? ["Falta escolher o atributo bônus."]
            : validarBonusAtributo({
                ...formacao, bonus, semBonus: montarAtributosSemBonus(criacao),
            })),
    ];
}

function conferirAtributos({ criacao, ficha }: AgenteCriacaoConferirDto): readonly string[] {
    const { atributos, maestria } = ficha.escolhas;
    const { atributosCriacao, bonus, nivel, pontosLivres } = calcularCriacao(criacao);
    const temMaestria = maestria !== null;
    return [
        ...validarAtributosCriacao({
            atributos: atributosCriacao, bonus,
            pontosExtras: pontosLivres.total - PONTOS_LIVRES_CRIACAO,
        }),
        ...(nivel > 0 || temMaestria
            ? validarAtributosNivel({ atributos, criacao: atributosCriacao, nivel, temMaestria })
            : []),
        ...(maestria ? validarMaestria({ maestria, atributos }) : []),
    ];
}

function listarNiveis(
    melhorias: readonly MelhoriaConferidaDto[], situacao: MelhoriaConferidaDto["situacao"],
): string {
    const niveis = melhorias.filter((melhoria) => melhoria.situacao === situacao)
        .map(({ nivel }) => nivel);
    if (niveis.length < 2) return niveis.map((nivel) => `no Nível ${nivel}`).join("");
    return `nos Níveis ${niveis.slice(0, -1).join(", ")} e ${niveis.at(-1)}`;
}

function faltaPeculiaridade({ escolhas }: AgenteFichaDto): boolean {
    return ehExperimento(escolhas.formacao.classe)
        && !escolhas.habilidades.some(({ personalizado }) => personalizado?.peculiaridade);
}

/** O que falta escolher numa ficha pronta, como a trazida da 4.1.4 (m14-03). Avisa e não proíbe. */
export function listarFaltasFicha(ficha: AgenteFichaDto): FaltasFichaDto {
    const { formacao, habilidades, nivel, origem, personalidade } = ficha.escolhas;
    const melhorias = conferirMelhorias({
        ...lerFormacao(formacao), nivel, escolhas: listarEscolhasNivel(habilidades),
    });
    return {
        habilidades: melhorias.reduce((soma, { faltam }) => soma + faltam, 0),
        peculiaridade: faltaPeculiaridade(ficha),
        personalidade: personalidade === null,
        origem: origem === null,
    };
}

function conferirHabilidades({ ficha }: AgenteCriacaoConferirDto): readonly string[] {
    const { formacao, habilidades, nivel, personalidade } = ficha.escolhas;
    const dto = { ...lerFormacao(formacao), nivel, escolhas: listarEscolhasNivel(habilidades) };
    const melhorias = conferirMelhorias(dto);
    const falta = listarNiveis(melhorias, "FALTA");
    const sobra = listarNiveis(melhorias, "SOBRA");
    const deFora = habilidades.flatMap(({ habilidade }) =>
        (habilidade && obterCamadaHabilidade(habilidade, dto) === null
            ? [HABILIDADES[habilidade].nome] : []));
    return [
        ...(falta ? [`Falta escolher habilidade ${falta}.`] : []),
        ...(sobra ? [`Há habilidade que não cabe ${sobra}.`] : []),
        ...(habilidades.some((item) => (item.nivel ?? 0) > nivel)
            ? [`Há habilidade de um Nível acima do ${nivel}.`] : []),
        ...(deFora.length > 0 ? [`De outra formação: ${deFora.join(", ")}.`] : []),
        ...(faltaPeculiaridade(ficha) ? ["Falta a Peculiaridade."] : []),
        ...(personalidade
            ? listarAvisosPersonalidade({
                ...personalidade, fortificacoes: contarFortificacoes(dto),
            }).map((aviso) => `Personalidade: ${aviso}`)
            : ["Falta a Personalidade."]),
    ];
}

function conferirOrigem({ ficha }: AgenteCriacaoConferirDto): readonly string[] {
    const { formacao, origem } = ficha.escolhas;
    return origem ? listarAvisosOrigem({
        ...origem,
        ehExperimento: ehExperimento(formacao.classe),
        amaldicoado: ficha.estado.amaldicoado,
    }) : ["Falta a Origem."];
}

function ehInicial(item: AgenteItemDto): item is AgenteItemDto & ItemAgenteDto {
    return item.item !== undefined && item.inicial === true;
}

function conferirEquipamento({ criacao, ficha }: AgenteCriacaoConferirDto): readonly string[] {
    // A modificação de um item inicial é paga com o dinheiro do agente, e não com esta verba.
    const iniciais = ficha.escolhas.itens.filter(ehInicial)
        .map((item) => ({ ...item, modificacoes: {} }));
    const { dinheiro } = ficha.estado;
    return [
        ...(criacao.dadosDinheiro === null ? ["Falta rolar o Dinheiro Inicial."] : []),
        ...(iniciais.length === 0
            ? ["Falta escolher o equipamento inicial."] : validarEquipamentoInicial(iniciais)),
        ...(dinheiro < 0 ? [`As compras passam do dinheiro em D$ ${-dinheiro}.`] : []),
    ];
}

const CONFERENCIAS = [
    [PassoCriacaoEnum.COMECO, conferirComeco],
    [PassoCriacaoEnum.AGENTE, conferirAgente],
    [PassoCriacaoEnum.ATRIBUTOS, conferirAtributos],
    [PassoCriacaoEnum.HABILIDADES, conferirHabilidades],
    [PassoCriacaoEnum.ORIGEM, conferirOrigem],
    [PassoCriacaoEnum.EQUIPAMENTO, conferirEquipamento],
] as const;

/** O que falta ou não fecha em cada passo, na ordem deles. Avisa e não proíbe. */
export function listarPendencias(dto: AgenteCriacaoConferirDto): readonly PendenciaCriacaoDto[] {
    return CONFERENCIAS.flatMap(([passo, conferir]) =>
        conferir(dto).map((texto) => ({ passo, texto })));
}
