import type { BonusDto, ParcelaDto } from "../comum";
import {
    AtributoEnum, CategoriaItemEnum, ItemEnum, ModificacaoEnum, NumeroAgenteEnum, PorteEnum,
    TipoDanoEnum,
} from "../enums";
import { ESCUDOS, INVENTARIO_MOCHILA, PROTECOES } from "./armas.dados";
import type {
    BonusEquipamentoListarDto, ItemAgenteDto, ItensEmUsoValidarDto,
} from "./equipamento.dtos";
import { ITENS } from "./itens.dados";
import { NOME_MODIFICACAO } from "./modificacoes.dados";
import { calcularPesoItem, estaFuncionando } from "./peso";
import { contarVezes } from "./sobrecarga";

const { FISICO, BALISTICO, EXPLOSAO, QUIMICO, MENTAL } = TipoDanoEnum;
const CORRENTES: readonly TipoDanoEnum[] = [FISICO, BALISTICO];

function somarResistencia(tipoDano: TipoDanoEnum, origem: string, valor: number): BonusDto {
    return { numero: NumeroAgenteEnum.RESISTENCIA_TIPO, tipoDano, origem, valor };
}

/** Resistências que o item traz da loja. No par de escudos, a base dobra. */
function listarResistenciasLoja({ item, modificacoes }: ItemAgenteDto): readonly BonusDto[] {
    const { nome } = ITENS[item];
    const escudo = ESCUDOS[item];
    if (escudo) {
        const valor = escudo.resistencia * (modificacoes.AKIMBO ? 2 : 1);
        return CORRENTES.map((tipo) => somarResistencia(tipo, nome, valor));
    }
    return Object.entries(PROTECOES[item] ?? {})
        .map(([tipo, valor]) => somarResistencia(tipo as TipoDanoEnum, nome, valor));
}

/** Blindada: +3 na compra, que já ocupa 2 empilhamentos, e +6 no 3º. */
function calcularBlindada(empilhamentos = 0): number {
    return empilhamentos >= 3 ? 6 : empilhamentos === 2 ? 3 : 0;
}

/**
 * Resistências de uma proteção ou de um escudo. Blindada, Revestida, Camuflada, Disfarçada e o que
 * soma em toda proteção (o Tanque) mexem só nas resistências que o item já tinha da loja; as outras
 * modificações criam a própria.
 */
function listarResistenciasItem(
    item: ItemAgenteDto, porItem: readonly ParcelaDto[],
): readonly BonusDto[] {
    const { modificacoes } = item;
    const { nome } = ITENS[item.item];
    const lista: BonusDto[] = [];
    for (const loja of listarResistenciasLoja(item)) {
        const tipo = loja.tipoDano!;
        const ganhos = [
            loja,
            somarResistencia(tipo, `Blindada (${nome})`, calcularBlindada(modificacoes.BLINDADA)),
            somarResistencia(tipo, `Revestida (${nome})`, modificacoes.REVESTIDA ?? 0),
            ...porItem.map(({ origem, valor }) =>
                somarResistencia(tipo, `${origem} (${nome})`, valor)),
        ];
        const total = ganhos.reduce((soma, { valor }) => soma + valor, 0);
        const perda = Math.min(
            total, (modificacoes.CAMUFLADA ?? 0) + (modificacoes.DISFARCADA ?? 0),
        );
        const origemPerda = modificacoes.CAMUFLADA ? "Camuflada" : "Disfarçada";
        lista.push(...ganhos, somarResistencia(tipo, `${origemPerda} (${nome})`, -perda));
    }
    lista.push(
        somarResistencia(QUIMICO, "Hazmat", 2 * (modificacoes.HAZMAT ?? 0)),
        somarResistencia(QUIMICO, "Isolante", 2 * (modificacoes.ISOLANTE ?? 0)),
        somarResistencia(EXPLOSAO, `Antibombas (${nome})`, 2 * (modificacoes.ANTIBOMBAS ?? 0)),
        somarResistencia(
            MENTAL, "Revestimento Cognitivo", 2 * (modificacoes.REVESTIMENTO_COGNITIVO ?? 0),
        ),
    );
    return lista.filter(({ valor }) => valor !== 0);
}

/** Tudo que uma proteção ou um escudo em uso muda na ficha. */
function listarBonusProtecao(
    item: ItemAgenteDto, porItem: readonly ParcelaDto[],
): readonly BonusDto[] {
    const { modificacoes } = item;
    const { nome, categoria } = ITENS[item.item];
    const lista = [...listarResistenciasItem(item, porItem)];
    if (modificacoes.AJUSTADA) {
        lista.push({
            numero: NumeroAgenteEnum.DEFESA,
            origem: `Ajustada (${nome})`,
            valor: categoria === CategoriaItemEnum.ESCUDO ? 1 : modificacoes.AJUSTADA - 1,
        });
    }
    if (modificacoes.SINTONIZADOR_NEURAL) {
        lista.push({
            numero: NumeroAgenteEnum.RESISTIR,
            origem: "Sintonizador Neural",
            valor: modificacoes.SINTONIZADOR_NEURAL,
        });
    }
    if (item.item === ItemEnum.ARMADURA_PESADA || item.item === ItemEnum.ESCUDO_BARREIRA_MOVEL) {
        lista.push({
            numero: NumeroAgenteEnum.DADOS_TESTE, atributo: AtributoEnum.DESTREZA,
            origem: nome, valor: -1,
        });
    }
    if (item.item === ItemEnum.ARMADURA_PESADA) {
        lista.push({ numero: NumeroAgenteEnum.ESQUIVAR, origem: nome, valor: -2 });
    }
    return lista;
}

/** Inventário e resistências de uma mochila em uso. */
function listarBonusMochila({ item, modificacoes }: ItemAgenteDto): readonly BonusDto[] {
    const camadas = modificacoes.CAMADAS_EXTRAS ?? 0;
    return [
        {
            numero: NumeroAgenteEnum.INVENTARIO, origem: ITENS[item].nome,
            valor: INVENTARIO_MOCHILA[item] ?? 0,
        },
        {
            numero: NumeroAgenteEnum.INVENTARIO, origem: "Compartimentos Extras",
            valor: 2 * (modificacoes.COMPARTIMENTOS_EXTRAS ?? 0),
        },
        ...CORRENTES.map((tipo) => somarResistencia(tipo, "Camadas Extras", camadas)),
    ].filter(({ valor }) => valor !== 0);
}

/** Dos conjuntos de bônus possíveis, o de maior soma: só um item de cada lugar conta. */
function escolherMaior(opcoes: readonly (readonly BonusDto[])[]): readonly BonusDto[] {
    const somar = (lista: readonly BonusDto[]): number =>
        lista.reduce((total, { valor }) => total + valor, 0);
    return opcoes.reduce<readonly BonusDto[]>(
        (melhor, opcao) =>
            (melhor.length === 0 || somar(opcao) > somar(melhor) ? opcao : melhor),
        [],
    );
}

/**
 * Bônus que os itens dão à ficha. Só contam itens em uso e inteiros, no máximo uma proteção de
 * Corpo, um escudo e um equipamento (a mochila). A Tática vale também com a arma guardada.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Proteções", "Escudos", "Armazenamento", "Uso, Durabilidade
 * e Reparo" e "Equipamentos de Campo".
 */
export function listarBonusEquipamento(dto: BonusEquipamentoListarDto): readonly BonusDto[] {
    const inteiros = dto.itens.filter(({ quebrado, quantidade }) => !quebrado && quantidade > 0);
    const emUso = inteiros.filter((item) => item.emUso);
    const daCategoria = (categoria: CategoriaItemEnum): readonly ItemAgenteDto[] =>
        emUso.filter(({ item }) => ITENS[item].categoria === categoria);
    const porItem = dto.resistenciaPorItem ?? [];

    const lista = [
        ...escolherMaior(daCategoria(CategoriaItemEnum.PROTECAO)
            .map((item) => listarBonusProtecao(item, porItem))),
        ...escolherMaior(daCategoria(CategoriaItemEnum.ESCUDO)
            .map((item) => listarBonusProtecao(item, porItem))),
        ...escolherMaior(daCategoria(CategoriaItemEnum.ARMAZENAMENTO).map(listarBonusMochila)),
    ];
    const tatica = Math.max(0, ...inteiros.filter(({ modificacoes }) => modificacoes.TATICA)
        .map((item) => contarVezes(item, ModificacaoEnum.TATICA)));
    if (tatica > 0) {
        lista.push({ numero: NumeroAgenteEnum.DADOS_INICIATIVA, origem: "Tática", valor: tatica });
    }
    if (emUso.some(({ item }) => item === ItemEnum.ANCORA_MNEMONICA)) {
        lista.push({ numero: NumeroAgenteEnum.RESISTIR, origem: "Âncora Mnemônica", valor: 2 });
    }
    if (emUso.some(({ item }) => item === ItemEnum.FONES_DE_RUIDO_BRANCO)) {
        lista.push(somarResistencia(MENTAL, "Fones de Ruído Branco", 2));
    }
    return lista;
}

const MAOS_DO_AGENTE = 2;
const OCUPAM_AS_MAOS: readonly CategoriaItemEnum[] = [
    CategoriaItemEnum.CORPO_A_CORPO, CategoriaItemEnum.ARMA_DE_FOGO, CategoriaItemEnum.ESCUDO,
];

/** Mãos que uma unidade ocupa. As exóticas não têm porte no livro, e ficam fora da conta. */
function contarMaos({ item, duasMaos, modificacoes }: ItemAgenteDto, maoPesada = false): number {
    const { categoria, porte } = ITENS[item];
    const segurada = OCUPAM_AS_MAOS.includes(categoria) || item === ItemEnum.ANCORA_MNEMONICA;
    if (!segurada) return 0;
    if (porte === PorteEnum.UMA_OU_DUAS_MAOS) return duasMaos ? 2 : 1;
    if (porte === PorteEnum.UMA_MAO) return modificacoes.AKIMBO ? 2 : 1;
    if (porte !== PorteEnum.DUAS_MAOS) return 0;
    return maoPesada && categoria === CategoriaItemEnum.CORPO_A_CORPO ? 1 : 2;
}

/** Um Compartimento escolhe um item só. */
function temCompartimentoRepetido({ alvos = [] }: ItemAgenteDto): boolean {
    const categorias = alvos.map((alvo) => ITENS[alvo].categoria);
    return new Set(categorias).size < categorias.length;
}

const COMPARTIMENTOS = [
    [ModificacaoEnum.COMPARTIMENTO_MEDICO, CategoriaItemEnum.MEDICINAL],
    [ModificacaoEnum.COMPARTIMENTO_OPERACIONAL, CategoriaItemEnum.OPERACIONAL],
] as const;

/** Os Compartimentos que ainda não escolheram o item deles, e por isso não aliviam peso nenhum. */
function listarCompartimentosVazios(
    { alvos = [], modificacoes }: ItemAgenteDto,
): readonly string[] {
    return COMPARTIMENTOS
        .filter(([modificacao, categoria]) => modificacoes[modificacao]
            && !alvos.some((alvo) => ITENS[alvo].categoria === categoria))
        .map(([modificacao]) => `Falta escolher o item do ${NOME_MODIFICACAO[modificacao]}.`);
}

/**
 * Confere o que o agente usa ao mesmo tempo, com as mãos, e o que está na Pochete.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Uso, Durabilidade e Reparo", "Armazenamento" e "Maestrias"
 * (Mão Pesada).
 */
export function validarItensEmUso(dto: ItensEmUsoValidarDto): readonly string[] {
    const { itens, paiol } = dto;
    const emUso = itens.filter((item) => item.emUso);
    const contar = (filtro: (item: ItemAgenteDto) => boolean): number =>
        emUso.filter(filtro).reduce((total, { quantidade }) => total + quantidade, 0);
    const naCategoria = (categoria: CategoriaItemEnum) =>
        ({ item }: ItemAgenteDto): boolean => ITENS[item].categoria === categoria;
    const ehPochete = ({ item }: ItemAgenteDto): boolean => item === ItemEnum.POCHETE;

    const problemas: string[] = [];
    if (contar(naCategoria(CategoriaItemEnum.PROTECAO)) > 1) {
        problemas.push("Só uma proteção de Corpo conta por vez.");
    }
    if (contar(naCategoria(CategoriaItemEnum.ESCUDO)) > 1) {
        problemas.push("Só um escudo conta por vez.");
    }
    const ehArmazenamento = naCategoria(CategoriaItemEnum.ARMAZENAMENTO);
    if (contar((item) => ehArmazenamento(item) && !ehPochete(item)) > 1) {
        problemas.push("Cada agente usa uma mochila só.");
    }
    if (contar(ehPochete) > 1) problemas.push("Cada agente usa uma Pochete só.");

    const maos = emUso.reduce((total, item) =>
        total + item.quantidade * contarMaos(item, dto.maoPesada), 0);
    if (maos > MAOS_DO_AGENTE) problemas.push(`Os itens em uso pedem ${maos} mãos.`);
    if (itens.some(temCompartimentoRepetido)) {
        problemas.push("Cada Compartimento da mochila escolhe um item só.");
    }
    problemas.push(...emUso.flatMap(listarCompartimentosVazios));

    const guardados = itens.filter(({ naPochete }) => (naPochete ?? 0) > 0);
    const total = guardados.reduce((soma, { naPochete }) => soma + naPochete!, 0);
    const temPochete = itens.some((item) => ehPochete(item) && estaFuncionando(item));
    if (total > 0 && !temPochete) problemas.push("Há itens na Pochete, mas nenhuma Pochete em uso.");
    if (total > 4) problemas.push(`A Pochete guarda 4 itens, e há ${total}.`);
    for (const item of guardados) {
        if (calcularPesoItem({ item, itens, paiol }).total > 1) {
            problemas.push(`${ITENS[item.item].nome} pesa mais que 1 e não cabe na Pochete.`);
        }
    }
    return problemas;
}
