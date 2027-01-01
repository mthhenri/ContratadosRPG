import type { FichaNpcDadosDto, FichaNpcVitalidadeInternoAlterarDto } from "@contratados-rpg/shared/dtos/ficha";
import {
    FragmentoModuloEnum,
    FragmentoTipoEnum,
    HabilidadeTipoNpcEnum,
    ItemCategoriaEnum,
    ModificacaoEfeitoTipoEnum,
    PatenteEnum,
} from "@contratados-rpg/shared/enums";
import type { MotorFicha } from "@contratados-rpg/shared/motores/motor";
import { BusinessException } from "../../../core/exceptions";

const CAMPOS_NUMERICOS_EFEITO: readonly string[] = ["valor", "faces", "duracaoTurnos"];
const CAMPOS_TEXTO_EFEITO: readonly string[] = ["tipoDano", "variante", "condicao", "atributoDt"];
const CAMPOS_LOGICOS_MODIFICACAO: readonly string[] = ["ignoraLimiteTotal", "ignoraLimiteProprio"];
const CAMPOS_TEXTO_ITEM: readonly string[] = [
    "apelido",
    "descricao",
    "dano",
    "informacao",
    "resistencia",
    "bonus",
    "id",
    "containerId",
];
const CAMPOS_LOGICOS_ITEM: readonly string[] = ["equipado", "recarregada"];
const CAMPOS_TEXTO_CONDUTA: readonly string[] = ["gatilhosFuga", "prioridadesAlvo", "reacaoFerimentoSevero"];
const UNIDADES_DE_MUNICAO: readonly string[] = ["CENA", "DISPARO"];

function ehObjeto(valor: unknown): valor is Record<string, unknown> {
    const objeto = typeof valor === "object" && valor !== null && !Array.isArray(valor);

    return objeto;
}

function ehTexto(valor: unknown): valor is string {
    const texto = typeof valor === "string";

    return texto;
}

function ehInteiroNaoNegativo(valor: unknown): boolean {
    const inteiro = Number.isInteger(valor) && (valor as number) >= 0;

    return inteiro;
}

function ehNumeroNaoNegativo(valor: unknown): boolean {
    const numero = typeof valor === "number" && Number.isFinite(valor) && valor >= 0;

    return numero;
}

function ehRegistroSanidade(valor: unknown): boolean {
    const registro =
        ehObjeto(valor) && ehTexto(valor.nome) && (valor.descricao === undefined || ehTexto(valor.descricao));

    return registro;
}

/** Confere cada campo opcional do registro: ausente passa. */
function camposOpcionaisConferem(
    registro: Record<string, unknown>,
    campos: readonly string[],
    conferir: (valor: unknown) => boolean,
): boolean {
    for (const campo of campos) {
        if (registro[campo] !== undefined && !conferir(registro[campo])) {
            return false;
        }
    }

    return true;
}

function ehNumeroFinito(valor: unknown): boolean {
    const finito = typeof valor === "number" && Number.isFinite(valor);

    return finito;
}

function ehLogico(valor: unknown): boolean {
    const logico = typeof valor === "boolean";

    return logico;
}

function ehLista(valor: unknown, conferir: (item: unknown) => boolean): boolean {
    if (!Array.isArray(valor)) {
        return false;
    }

    for (const item of valor) {
        if (!conferir(item)) {
            return false;
        }
    }

    return true;
}

function ehInteiroPositivo(valor: unknown): boolean {
    const positivo = ehInteiroNaoNegativo(valor) && (valor as number) > 0;

    return positivo;
}

function ehEfeitoModificacao(valor: unknown): boolean {
    const efeito =
        ehObjeto(valor) &&
        Object.values(ModificacaoEfeitoTipoEnum).includes(valor.tipo as ModificacaoEfeitoTipoEnum) &&
        camposOpcionaisConferem(valor, CAMPOS_NUMERICOS_EFEITO, ehNumeroFinito) &&
        camposOpcionaisConferem(valor, CAMPOS_TEXTO_EFEITO, ehTexto);

    return efeito;
}

function ehOrigemFragmento(valor: unknown): boolean {
    const origem =
        ehObjeto(valor) &&
        Object.values(FragmentoTipoEnum).includes(valor.tipo as FragmentoTipoEnum) &&
        Object.values(FragmentoModuloEnum).includes(valor.modulo as FragmentoModuloEnum);

    return origem;
}

function ehModificacaoAplicada(valor: unknown): boolean {
    const modificacao =
        ehObjeto(valor) &&
        ehTexto(valor.nome) &&
        ehInteiroPositivo(valor.empilhamentos) &&
        (valor.descricao === undefined || ehTexto(valor.descricao)) &&
        (valor.efeitos === undefined || ehLista(valor.efeitos, ehEfeitoModificacao)) &&
        (valor.empilhamentoMaximo === undefined || ehInteiroPositivo(valor.empilhamentoMaximo)) &&
        camposOpcionaisConferem(valor, CAMPOS_LOGICOS_MODIFICACAO, ehLogico) &&
        (valor.pesoCustom === undefined || ehNumeroNaoNegativo(valor.pesoCustom)) &&
        (valor.itemAlvo === undefined || valor.itemAlvo === null || ehTexto(valor.itemAlvo)) &&
        (valor.origemFragmento === undefined || ehOrigemFragmento(valor.origemFragmento));

    return modificacao;
}

function ehContagemMunicao(valor: unknown): boolean {
    const contagem =
        ehObjeto(valor) &&
        ehInteiroNaoNegativo(valor.atual) &&
        ehInteiroNaoNegativo(valor.maxima) &&
        (valor.atual as number) <= (valor.maxima as number) &&
        UNIDADES_DE_MUNICAO.includes(valor.unidade as string);

    return contagem;
}

type ItemInventarioNpc = NonNullable<FichaNpcDadosDto["inventario"]>[number];

/** Estrutura mínima do item de inventário do NPC — tipo do contrato, sem redefinir. */
function ehItemCarrinho(valor: unknown): valor is ItemInventarioNpc {
    const item =
        ehObjeto(valor) &&
        ehTexto(valor.nome) &&
        Object.values(ItemCategoriaEnum).includes(valor.categoria as ItemCategoriaEnum) &&
        ehNumeroNaoNegativo(valor.custo) &&
        ehNumeroNaoNegativo(valor.peso) &&
        ehInteiroNaoNegativo(valor.quantidade) &&
        typeof valor.guardada === "boolean" &&
        ehLista(valor.modificacoes, ehModificacaoAplicada) &&
        camposOpcionaisConferem(valor, CAMPOS_TEXTO_ITEM, ehTexto) &&
        camposOpcionaisConferem(valor, CAMPOS_LOGICOS_ITEM, ehLogico) &&
        (valor.categoriaEmprestada === undefined ||
            Object.values(ItemCategoriaEnum).includes(valor.categoriaEmprestada as ItemCategoriaEnum)) &&
        (valor.modulo === undefined ||
            Object.values(FragmentoModuloEnum).includes(valor.modulo as FragmentoModuloEnum)) &&
        (valor.contagemMunicao === undefined || ehContagemMunicao(valor.contagemMunicao));

    return item;
}

/**
 * Valida a estrutura REST antes do motor puro, que é o da versão da ficha; não recalcula snapshots nem
 * duplica Categoria.
 */
export function validarDadosNpc(dados: FichaNpcDadosDto, criacao: boolean, motor: MotorFicha): void {
    // A forma do documento
    validarEstruturaNpc(dados);

    // Sanidade, recursos, habilidades e itens
    validarSanidadeNpc(dados);
    validarRecursosNpc(dados);
    validarHabilidadesNpc(dados);

    if (dados.inventario !== undefined && !dados.inventario.every(ehItemCarrinho)) {
        throw new BusinessException("Item de inventário do NPC inválido");
    }

    // As regras do jogo; na criação, também as competências
    const violacoes = motor.validarFichaNpc(dados).violacoes.slice();

    if (criacao && violacoes.length === 0) {
        for (const violacao of motor.validarCompetenciasNpc(dados, true)) {
            violacoes.push(violacao);
        }
    }

    if (violacoes.length > 0) {
        throw new BusinessException("Ficha de NPC viola as regras do jogo", violacoes);
    }
}

function validarEstruturaNpc(dados: FichaNpcDadosDto): void {
    if (
        !ehObjeto(dados) ||
        !ehObjeto(dados.identidadeNarrativa) ||
        !ehTexto(dados.identidadeNarrativa.nome) ||
        !ehTexto(dados.identidadeNarrativa.funcao) ||
        !ehObjeto(dados.atributos) ||
        !ehObjeto(dados.energia) ||
        !ehObjeto(dados.sanidade) ||
        !Array.isArray(dados.sanidade.sequelas) ||
        !Array.isArray(dados.sanidade.traumas) ||
        !Array.isArray(dados.habilidades) ||
        !ehCondutaCombate(dados.condutaCombate) ||
        (dados.anotacoes !== undefined && !ehTexto(dados.anotacoes)) ||
        (dados.patenteEquivalente !== undefined && !Object.values(PatenteEnum).includes(dados.patenteEquivalente)) ||
        (dados.inventario !== undefined && !Array.isArray(dados.inventario))
    ) {
        throw new BusinessException("Documento de NPC inválido");
    }
}

/** Todo campo da conduta é texto, e os três que a ficha mostra existem. */
function ehCondutaCombate(valor: unknown): boolean {
    if (!ehObjeto(valor) || !Object.values(valor).every(ehTexto)) {
        return false;
    }

    for (const campo of CAMPOS_TEXTO_CONDUTA) {
        if (!ehTexto(valor[campo])) {
            return false;
        }
    }

    return true;
}

function ehTrauma(valor: unknown): boolean {
    const trauma = ehObjeto(valor) && ehRegistroSanidade(valor) && typeof valor.tratado === "boolean";

    return trauma;
}

function validarSanidadeNpc(dados: FichaNpcDadosDto): void {
    if (!dados.sanidade.sequelas.every(ehRegistroSanidade) || !ehLista(dados.sanidade.traumas, ehTrauma)) {
        throw new BusinessException("Registros de Sanidade do NPC inválidos");
    }
}

function validarRecursosNpc(dados: FichaNpcDadosDto): void {
    const maximos = [dados.vidaMaxima, dados.defesaBase, dados.bloquear, dados.esquivar, dados.energia.maxima];

    if (
        !maximos.every(ehInteiroNaoNegativo) ||
        !Number.isInteger(dados.vidaAtual) ||
        !Number.isInteger(dados.energia.atual) ||
        (dados.energia.recargaPorTurno !== null && !ehInteiroNaoNegativo(dados.energia.recargaPorTurno)) ||
        (dados.condicoes !== undefined && (!ehObjeto(dados.condicoes) || typeof dados.condicoes.morrendo !== "boolean"))
    ) {
        throw new BusinessException("Recursos ou condições do NPC inválidos");
    }
}

function validarHabilidadesNpc(dados: FichaNpcDadosDto): void {
    for (const habilidade of dados.habilidades) {
        if (
            !ehObjeto(habilidade) ||
            !ehTexto(habilidade.nomeNeutro) ||
            !ehTexto(habilidade.descricao) ||
            (habilidade.nomeNarrativo !== undefined && !ehTexto(habilidade.nomeNarrativo)) ||
            (habilidade.restricao !== undefined && habilidade.restricao !== null && !ehTexto(habilidade.restricao)) ||
            (habilidade.tipo === HabilidadeTipoNpcEnum.ATIVA &&
                habilidade.custoEnergia !== null &&
                !ehInteiroNaoNegativo(habilidade.custoEnergia)) ||
            (habilidade.custoEnergia !== undefined &&
                habilidade.custoEnergia !== null &&
                !ehInteiroNaoNegativo(habilidade.custoEnergia))
        ) {
            throw new BusinessException("Habilidade do NPC inválida");
        }
    }
}

/** A Vitalidade de um NPC pede ao menos um recurso, e cada um com o tipo dele. */
export function validarVitalidadeNpc(dto: FichaNpcVitalidadeInternoAlterarDto): void {
    const nada = dto.vidaAtual === undefined && dto.energiaAtual === undefined && dto.morrendo === undefined;

    if (
        nada ||
        (dto.vidaAtual !== undefined && !Number.isInteger(dto.vidaAtual)) ||
        (dto.energiaAtual !== undefined && !Number.isInteger(dto.energiaAtual)) ||
        (dto.morrendo !== undefined && typeof dto.morrendo !== "boolean")
    ) {
        throw new BusinessException("Vitalidade do NPC inválida");
    }
}
