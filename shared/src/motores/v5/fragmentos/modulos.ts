import { dividirParaBaixo, montarContaLivre } from "../comum";
import {
    CategoriaItemEnum, ItemEnum, ModificacaoEnum, ModuloFragmentoEnum, MoldeDomEnum, PatenteEnum,
    UsoFragmentoEnum,
} from "../enums";
import { ITENS, type ItemAgenteDto } from "../equipamento";
import { calcularPisoEnergia } from "../saude";
import { CUSTO_MODULO, CUSTO_NATURAL_VII, MERCADO_FRAGMENTO, MODULOS } from "./fragmentos.dados";
import type {
    CustoFragmentosCalcularDto, CustoFragmentosDto, FragmentoAgenteDto, FragmentoCarregarDto,
    FragmentoExtrairDto,
} from "./fragmentos.dtos";

const INDICE_III = MODULOS.indexOf(ModuloFragmentoEnum.III);
const INDICE_I = MODULOS.indexOf(ModuloFragmentoEnum.I);
const NIVEL_MODULO_ZERO = 18;

/** "Módulo VII" ou "Módulo Zero". */
export function nomearModulo(modulo: ModuloFragmentoEnum): string {
    return `Módulo ${modulo === ModuloFragmentoEnum.ZERO ? "Zero" : modulo}`;
}

/** Módulo que o Nível da criatura deixa. Fonte: livro, "Módulos". */
export function calcularModuloCriatura(nivelCriatura: number): ModuloFragmentoEnum {
    return MODULOS[Math.min(INDICE_I, Math.max(0, dividirParaBaixo(nivelCriatura, 3)))];
}

/** Só uma criatura Apocalíptica de Nível 18 ou mais deixa o Módulo Zero, e sem teste. */
export function deixaModuloZero(nivelCriatura: number, apocaliptica: boolean): boolean {
    return apocaliptica && nivelCriatura >= NIVEL_MODULO_ZERO;
}

/**
 * Teste de extração contra 15 + Nível da criatura. `null` é o fragmento destruído.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Extração".
 */
export function extrairFragmento(dto: FragmentoExtrairDto): ModuloFragmentoEnum | null {
    const indice = MODULOS.indexOf(calcularModuloCriatura(dto.nivelCriatura));
    const folga = dto.resultado - (15 + dto.nivelCriatura);
    if (dto.critico || folga >= 10) return MODULOS[Math.min(INDICE_I, indice + 1)];
    if (folga >= 0) return MODULOS[indice];
    return folga > -10 ? MODULOS[Math.max(0, indice - 1)] : null;
}

const NAO_FORJA: readonly CategoriaItemEnum[] = [
    CategoriaItemEnum.MUNICAO, CategoriaItemEnum.EXPLOSIVO, CategoriaItemEnum.ARMAZENAMENTO,
    CategoriaItemEnum.MEDICINAL, CategoriaItemEnum.OPERACIONAL,
];

/** Um fragmento só vira arma ou Proteção da loja. Fonte: livro, "Usos". */
export function podeForjar(item: ItemEnum): boolean {
    return !NAO_FORJA.includes(ITENS[item].categoria);
}

/** Quantos fragmentos acoplados um item aceita. O Forjado não aceita nenhum. */
export function contarEncaixes(
    { modificacoes }: Pick<ItemAgenteDto, "modificacoes">, forjado: boolean,
): number {
    if (forjado) return 0;
    return modificacoes[ModificacaoEnum.AKIMBO] ? 2 : 1;
}

/** Se o fragmento está contido: cada Estojo inteiro guarda um. */
function estaContido(
    { id, itemId }: FragmentoAgenteDto, fragmentos: readonly FragmentoAgenteDto[],
    itens: readonly ItemAgenteDto[],
): boolean {
    const estojo = itens.find((item) => item.id === itemId);
    if (estojo?.item !== ItemEnum.ESTOJO_DE_CONTENCAO || estojo.quebrado) return false;
    const guardados = fragmentos.filter((outro) =>
        outro.uso === UsoFragmentoEnum.NO_ESTOJO && outro.itemId === itemId);
    return guardados.findIndex((outro) => outro.id === id) < estojo.quantidade;
}

/**
 * Os fragmentos como estão agora: o que não tem um Estojo inteiro sai da contenção e fica solto,
 * com o custo e o peso dele.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Itens Operacionais" (Estojo de Contenção).
 */
export function listarFragmentosVigentes(
    fragmentos: readonly FragmentoAgenteDto[], itens: readonly ItemAgenteDto[],
): readonly FragmentoAgenteDto[] {
    return fragmentos.map((fragmento) =>
        (fragmento.uso === UsoFragmentoEnum.NO_ESTOJO
            && !estaContido(fragmento, fragmentos, itens)
            ? { ...fragmento, uso: UsoFragmentoEnum.SOLTO } : fragmento));
}

/** Se o fragmento virou um par Akimbo, que custa mais Energia máxima. */
export function ehParForjado(
    { uso, itemId }: FragmentoAgenteDto, itens: readonly ItemAgenteDto[] = [],
): boolean {
    return uso === UsoFragmentoEnum.FORJADO
        && itens.some(({ id, modificacoes }) => id === itemId && Boolean(modificacoes.AKIMBO));
}

/**
 * Energia máxima que um fragmento tira. Imposto na forma natural, usa o Módulo anterior;
 * solto, custa o do próprio Módulo (autor, 28/12/2026). O Forjado num par Akimbo custa 50% a mais, e
 * a Anomalia dobra o que sobrar. No Estojo, ele é inerte.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Custo", "Forjado em par" e "Experimento Artificial".
 */
export function calcularCustoFragmento(
    fragmento: Pick<FragmentoAgenteDto, "modulo" | "uso" | "formaNatural">, anomalia = false,
    parForjado = false,
): number {
    if (fragmento.uso === UsoFragmentoEnum.NO_ESTOJO) return 0;
    const indice = MODULOS.indexOf(fragmento.modulo);
    const natural = fragmento.formaNatural && fragmento.uso !== UsoFragmentoEnum.SOLTO;
    const umaArma = !natural ? CUSTO_MODULO[indice]
        : indice === 0 ? CUSTO_NATURAL_VII : CUSTO_MODULO[indice - 1];
    const custo = parForjado ? dividirParaBaixo(umaArma * 3, 2) : umaArma;
    return anomalia ? custo * 2 : custo;
}

/**
 * Custo de todos os fragmentos e se ele já permite a Anomalia Biológica: metade ou mais da Energia
 * máxima, contada antes de tirar os fragmentos.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Anomalia Biológica e Metamorfose".
 */
export function calcularCustoFragmentos(
    dto: CustoFragmentosCalcularDto & { readonly energiaSemFragmentos: number },
): CustoFragmentosDto {
    const conta = montarContaLivre(dto.fragmentos
        .filter(({ uso }) => uso !== UsoFragmentoEnum.NO_ESTOJO)
        .map((fragmento) => ({
            origem: nomearModulo(fragmento.modulo),
            valor: calcularCustoFragmento(
                fragmento, dto.anomalia, ehParForjado(fragmento, dto.itens),
            ),
        })));
    return {
        conta,
        permiteAnomaliaBiologica: conta.total > 0 && conta.total * 2 >= dto.energiaSemFragmentos,
    };
}

/** Se mais um fragmento cabe sem levar a Energia máxima abaixo do piso. */
export function podeCarregarFragmento(dto: FragmentoCarregarDto): boolean {
    const fragmentos = [...dto.fragmentos.filter(({ id }) => id !== dto.novo.id), dto.novo];
    const { conta } = calcularCustoFragmentos({ ...dto, fragmentos });
    return calcularCustoFragmento(
        dto.novo, dto.anomalia, ehParForjado(dto.novo, dto.itens),
    ) === 0
        || dto.energiaSemFragmentos - conta.total >= calcularPisoEnergia(dto.nivel);
}

/** Quantos moldes o Módulo tem: dois do III em diante. */
export function contarMoldes(modulo: ModuloFragmentoEnum): number {
    return MODULOS.indexOf(modulo) >= INDICE_III ? 2 : 1;
}

/**
 * Confere os fragmentos de um agente: moldes, dano sem tipo e o que cada item aceita.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Extração", "Usos" e "Dom".
 */
export function validarFragmentos(
    fragmentos: readonly FragmentoAgenteDto[], itens: readonly ItemAgenteDto[],
): readonly string[] {
    const problemas: string[] = [];
    for (const { modulo, doms } of fragmentos) {
        const moldes = contarMoldes(modulo);
        if (doms.length !== moldes) {
            problemas.push(`O ${nomearModulo(modulo)} tem ${moldes} molde${moldes > 1 ? "s" : ""}.`);
        }
        if (new Set(doms.map(({ molde }) => molde)).size < doms.length) {
            problemas.push("Os dois moldes de um fragmento são diferentes.");
        }
        const semTipo = doms.some((dom) => dom.molde === MoldeDomEnum.DANO && dom.tipo === null);
        if (semTipo && MODULOS.indexOf(modulo) < INDICE_I) {
            problemas.push("O dano sem tipo começa no Módulo I.");
        }
    }
    const { ACOPLADO, FORJADO } = UsoFragmentoEnum;
    if (listarFragmentosVigentes(fragmentos, itens).some(({ uso }, indice) =>
        uso !== fragmentos[indice].uso)) {
        problemas.push("Há um fragmento guardado sem um Estojo inteiro só para ele.");
    }
    for (const { uso, itemId } of fragmentos) {
        if (uso !== ACOPLADO && uso !== FORJADO) continue;
        if (!itens.some(({ id }) => id === itemId)) {
            problemas.push("Há um fragmento acoplado ou forjado sem item.");
        }
    }
    for (const { id, item, modificacoes } of itens) {
        const no = (uso: UsoFragmentoEnum): number => fragmentos.filter((fragmento) =>
            fragmento.uso === uso && fragmento.itemId === id).length;
        const { nome } = ITENS[item];
        const limite = contarEncaixes({ modificacoes }, no(FORJADO) > 0);
        if (no(ACOPLADO) > limite) {
            problemas.push(`${nome} aceita ${limite} fragmento${limite === 1 ? "" : "s"}.`);
        }
        if (no(FORJADO) > 1 || (no(FORJADO) > 0 && !podeForjar(item))) {
            problemas.push(`${nome} não pode ser um fragmento Forjado.`);
        }
    }
    return problemas;
}

/** Se a patente pode comprar o Módulo no LDA. Vender não tem patente mínima. */
export function podeComprarFragmento(modulo: ModuloFragmentoEnum, patente: PatenteEnum): boolean {
    const mercado = MERCADO_FRAGMENTO[modulo];
    const patentes = Object.values(PatenteEnum);
    return mercado !== null && patentes.indexOf(patente) >= patentes.indexOf(mercado.patenteMinima);
}
