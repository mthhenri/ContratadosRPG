import { NOME_ATRIBUTO, TETO_ATRIBUTO } from "../atributos";
import {
    calcularMaximo, criarParcelaDados, criarParcelaFixa, dividirParaBaixo, montarContaLivre,
    somarFormulas, subirDegraus, type ContaDto, type DadoDto, type ParcelaDto,
    type ParcelaFormulaDto,
} from "../comum";
import {
    contarVezes, estaFuncionando, ITENS, NOME_MODIFICACAO, type ItemAgenteDto,
    type ModificacoesItemDto, type TipoDanoCompletoDto,
} from "../equipamento";
import {
    AtributoEnum, ItemEnum, ModificacaoEnum, SubtipoDanoEnum, TipoDanoEnum,
    type AlcanceEnum,
} from "../enums";
import { deslocarAlcance } from "../testes";
import { calcularDanoCorpo } from "./corpo";
import type {
    AtaqueMontarDto, BonusTesteAtaqueDto, DanoAtaqueDto, DanoTipadoDto, TrocaTipoDto,
} from "./dano.dtos";
import { calcularPontuacaoCorporal, montarPerfilArma, type PerfilArmaDto } from "./perfil";

const { QUIMICO, EXPLOSAO, FISICO } = TipoDanoEnum;

/** Fonte: docs/core/sistema-v5.0.0.md — "Troca de Tipo". */
const TIPO_DA_TROCA: Readonly<Partial<Record<ModificacaoEnum, TipoDanoCompletoDto>>> = {
    [ModificacaoEnum.PLASMA]: { tipo: QUIMICO, subtipo: SubtipoDanoEnum.FOGO },
    [ModificacaoEnum.EXPLOSIVA]: { tipo: EXPLOSAO },
    [ModificacaoEnum.ACIDA]: { tipo: QUIMICO, subtipo: SubtipoDanoEnum.ACIDO },
    [ModificacaoEnum.CRIOGENICA]: { tipo: QUIMICO, subtipo: SubtipoDanoEnum.FRIO },
    [ModificacaoEnum.GALVANICA]: { tipo: QUIMICO, subtipo: SubtipoDanoEnum.ELETRICO },
    [ModificacaoEnum.ESTILHACOS]: { tipo: FISICO, subtipo: SubtipoDanoEnum.PERFURACAO },
};

type Sobrecarga = Pick<ItemAgenteDto, "sobrecarregada">;

/** Troca de tipo de um conjunto de modificações; o item só aceita uma. */
export function obterTrocaTipo(modificacoes: ModificacoesItemDto): TrocaTipoDto | null {
    for (const [modificacao, tipo] of Object.entries(TIPO_DA_TROCA)) {
        const empilhamentos = modificacoes[modificacao as ModificacaoEnum] ?? 0;
        if (empilhamentos > 0) return { tipo, inteira: empilhamentos >= 3 };
    }
    return null;
}

/** Metade do valor máximo da base, para baixo: o que a Letal, a Pólvora e a Perfurante usam. */
export function calcularMetadeMaximo({ quantidade, faces }: DadoDto): number {
    return dividirParaBaixo(quantidade * faces, 2);
}

/**
 * Dado da arma depois da Potência, da Pesada e da Veloz. Só este dado muda: as outras modificações
 * continuam olhando a base. A Veloz desce um degrau, que o 2º empilhamento devolve; em D3, tira um
 * dado.
 */
function trocarPelasModificacoes(
    { quantidade, faces }: DadoDto, modificacoes: ModificacoesItemDto, sobrecarga: Sobrecarga,
): DadoDto {
    const empilhamentos = modificacoes.POTENCIA ?? modificacoes.PESADA ?? 0;
    if (empilhamentos > 0) {
        const vezes = contarVezes(
            sobrecarga, modificacoes.POTENCIA ? ModificacaoEnum.POTENCIA : ModificacaoEnum.PESADA,
        );
        return { quantidade, faces: subirDegraus(faces, (empilhamentos - 1) * vezes) };
    }
    if (modificacoes.VELOZ !== 1) return { quantidade, faces };
    if (faces === 3) return { quantidade: quantidade - 1, faces };
    return { quantidade, faces: subirDegraus(faces, -1) };
}

/** O dado que a arma rola agora, com os degraus que vêm de fora dela. */
function trocarDadoArma(
    dado: DadoDto, modificacoes: ModificacoesItemDto, degraus = 0, sobrecarga: Sobrecarga = {},
): DadoDto {
    const { quantidade, faces } = trocarPelasModificacoes(dado, modificacoes, sobrecarga);
    return { quantidade, faces: subirDegraus(faces, degraus) };
}

/**
 * Dado atual da arma, já modificada: é o que as habilidades somam. `null` no Acessório de quem não
 * tem dado no Corpo.
 */
export function obterDadoAtual(dto: AtaqueMontarDto): DadoDto | null {
    const { base, modificacoes } = montarPerfilArma(dto);
    const semDado = dto.arma.item === ItemEnum.ACESSORIO_DE_COMBATE
        && calcularDanoCorpo(calcularPontuacaoCorporal(dto.atributos)).dados.length === 0;
    return semDado ? null : trocarDadoArma(base, modificacoes, dto.degraus, dto.arma);
}

/** Dado do próprio item: a base da arma ou, no Acessório, 1D3 ou 1D4 mais o dano do Corpo. */
function montarParcelasBase(dto: AtaqueMontarDto, perfil: PerfilArmaDto): ParcelaFormulaDto[] {
    const { item, duasMaos } = dto.arma;
    const { nome } = ITENS[item];
    if (item !== ItemEnum.ACESSORIO_DE_COMBATE) {
        const { quantidade, faces } = trocarDadoArma(
            perfil.base, perfil.modificacoes, dto.degraus, dto.arma,
        );
        return [criarParcelaDados(nome, quantidade, faces)];
    }
    const { dados, fixo } = calcularDanoCorpo(calcularPontuacaoCorporal(dto.atributos));
    /** [ABERTO] Com Pesada ou Veloz, quem muda de degrau é o dado do Corpo, que é a base dele. */
    const doCorpo = dados
        .map((dado) => trocarDadoArma(dado, perfil.modificacoes, dto.degraus, dto.arma))
        .filter(({ quantidade }) => quantidade > 0);
    return [
        criarParcelaDados(nome, 1, duasMaos ? 4 : 3),
        { origem: "Corpo", dados: doCorpo, fixo },
    ];
}

/**
 * Dano normal de um ataque. As modificações calculam sobre a base da loja, com o par; a Potência e
 * a Pesada só trocam o dado da arma. O atributo entra inteiro, até 6.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Modificações", "Corpo a Corpo", "Armas de Fogo",
 * "Munições", "Escudos", "Exóticos" e "Akimbo".
 */
export function calcularDanoAtaque(dto: AtaqueMontarDto): DanoAtaqueDto {
    const perfil = montarPerfilArma(dto);
    const { base, modificacoes, atributoDano } = perfil;
    const municao = dto.municao?.modificacoes ?? {};
    const maximo = base.quantidade * base.faces;
    const metade = calcularMetadeMaximo(base);
    const parcelas = montarParcelasBase(dto, perfil);

    const somarDados = (modificacao: ModificacaoEnum, empilhamentos = 0): void => {
        if (empilhamentos === 0 || base.quantidade === 0) return;
        const quantidade = empilhamentos * contarVezes(dto.arma, modificacao);
        parcelas.push(criarParcelaDados(NOME_MODIFICACAO[modificacao], quantidade, base.faces));
    };
    const somarFixo = (modificacao: ModificacaoEnum, cada: number, empilhamentos = 0): void => {
        if (empilhamentos === 0) return;
        const valor = empilhamentos * cada * contarVezes(dto.arma, modificacao);
        parcelas.push(criarParcelaFixa(NOME_MODIFICACAO[modificacao], valor));
    };
    somarDados(ModificacaoEnum.CALIBRE, modificacoes.CALIBRE);
    somarDados(ModificacaoEnum.REFORCADA, modificacoes.REFORCADA);
    somarFixo(ModificacaoEnum.LETAL, metade, modificacoes.LETAL);
    somarFixo(ModificacaoEnum.POLVORA_DENSA, metade, municao.POLVORA_DENSA);
    somarFixo(ModificacaoEnum.INSTAVEL, maximo, municao.INSTAVEL);
    if (atributoDano) {
        const valor = Math.min(TETO_ATRIBUTO, dto.atributos[atributoDano]);
        parcelas.push(criarParcelaFixa(NOME_ATRIBUTO[atributoDano], valor));
    }
    parcelas.push(...(dto.parcelasDano ?? []));

    const troca = obterTrocaTipo(modificacoes);
    return {
        formula: somarFormulas(parcelas),
        tipo: troca?.inteira ? troca.tipo : perfil.tipo,
        troca,
        base,
    };
}

/**
 * Dano do soco: só o do Corpo, sem somar atributo.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Corpo e Pontuação Corporal".
 */
export function calcularDanoSoco(
    dto: Pick<AtaqueMontarDto, "atributos" | "parcelasDano" | "degraus">,
): DanoAtaqueDto {
    const { parcelasDano = [], degraus } = dto;
    const { dados, fixo } = calcularDanoCorpo(calcularPontuacaoCorporal(dto.atributos));
    const corpo = { dados: dados.map((dado) => trocarDadoArma(dado, {}, degraus)), fixo };
    return {
        formula: somarFormulas([{ origem: "Corpo", ...corpo }, ...parcelasDano]),
        tipo: { tipo: FISICO, subtipo: SubtipoDanoEnum.IMPACTO },
        troca: null,
        base: { quantidade: 1, faces: dados[0]?.faces ?? 3 },
    };
}

/**
 * Divide um dano já rolado (ou maximizado) pelos tipos do ataque. Na troca pela metade, o tipo novo
 * fica com a metade para baixo, e o total não muda.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Troca de Tipo".
 */
export function repartirDano(
    dano: number, { tipo, troca }: Pick<DanoAtaqueDto, "tipo" | "troca">,
): readonly DanoTipadoDto[] {
    if (!troca || troca.inteira) return [{ dano, tipo }];
    const novo = dividirParaBaixo(dano, 2);
    return [{ dano: novo, tipo: troca.tipo }, { dano: dano - novo, tipo }];
}

/** Dano do crítico: os dados no máximo e o valor fixo igual. */
export function calcularDanoCritico(ataque: Pick<DanoAtaqueDto, "formula">): number {
    return calcularMaximo(ataque.formula);
}

/** Qual atributo o ataque testa e o que as modificações somam nele. */
export function calcularTesteAtaque(dto: AtaqueMontarDto): BonusTesteAtaqueDto {
    const { atributoTeste, modificacoes } = montarPerfilArma(dto);
    const dados: ParcelaDto[] = [];
    const valor: ParcelaDto[] = [];
    for (const modificacao of [ModificacaoEnum.BALANCEADA, ModificacaoEnum.MIRA_LASER]) {
        if (!modificacoes[modificacao]) continue;
        const vezes = contarVezes(dto.arma, modificacao);
        dados.push({ origem: NOME_MODIFICACAO[modificacao], valor: vezes });
    }
    for (const modificacao of [ModificacaoEnum.EMPUNHADURA_SOFISTICADA, ModificacaoEnum.MIRA_DOT]) {
        const empilhamentos = modificacoes[modificacao] ?? 0;
        if (empilhamentos === 0) continue;
        const soma = 2 * empilhamentos * contarVezes(dto.arma, modificacao);
        valor.push({ origem: NOME_MODIFICACAO[modificacao], valor: soma });
    }
    return { atributo: atributoTeste, dados, valor };
}

/** Alcance em que a arma ataca sem penalidade. O alvo pode estar um nível além, com −1 dado. */
export function calcularAlcanceAtaque(dto: AtaqueMontarDto): AlcanceEnum {
    const { alcance, modificacoes } = montarPerfilArma(dto);
    return deslocarAlcance(
        alcance, modificacoes.ALCANCE ? contarVezes(dto.arma, ModificacaoEnum.ALCANCE) : 0,
    );
}

/**
 * Resistência ao tipo que o golpe ignora: Lacerante e Perfurante tiram metade do máximo da base por
 * empilhamento. Não vale no dano por turno das condições.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Corpo a Corpo" e "Munições".
 */
export function calcularResistenciaIgnorada(
    dto: AtaqueMontarDto, outras: readonly ParcelaDto[] = [],
): ContaDto {
    const { base, modificacoes } = montarPerfilArma(dto);
    const metade = calcularMetadeMaximo(base);
    const empilhamentos: readonly (readonly [ModificacaoEnum, number])[] = [
        [
            ModificacaoEnum.LACERANTE,
            (modificacoes.LACERANTE ?? 0) * contarVezes(dto.arma, ModificacaoEnum.LACERANTE),
        ],
        [ModificacaoEnum.PERFURANTE, dto.municao?.modificacoes.PERFURANTE ?? 0],
    ];
    return montarContaLivre([
        ...empilhamentos.filter(([, quantos]) => quantos > 0).map(([modificacao, quantos]) =>
            ({ origem: NOME_MODIFICACAO[modificacao], valor: quantos * metade })),
        ...outras,
    ]);
}

/**
 * Dano a mais de um ataque furtivo: 1D6 em todos os Níveis; com o Instinto Assassino, 1D8, e mais 1
 * a cada 5 Níveis. É do tipo da base; a troca pela metade não o muda, e a inteira, sim.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Dano Furtivo".
 */
export function calcularDanoFurtivo(nivel: number, instintoAssassino: boolean): DadoDto {
    if (!instintoAssassino) return { quantidade: 1, faces: 6 };
    return { quantidade: 1 + dividirParaBaixo(nivel, 5), faces: 8 };
}

/** Espinhos: 1D4 por empilhamento a cada ataque corpo a corpo recebido; só o maior dispara. */
export function calcularEspinhos(itens: readonly AtaqueMontarDto["arma"][]): DadoDto | null {
    const maior = Math.max(0, ...itens
        .filter(estaFuncionando)
        .map(({ modificacoes }) => modificacoes.ESPINHOS ?? 0));
    return maior > 0 ? { quantidade: maior, faces: 4 } : null;
}

/** Atributo de quem ataca que as habilidades de ataque usam. */
export function obterAtributoAtaque(dto: AtaqueMontarDto): AtributoEnum {
    return montarPerfilArma(dto).atributoTeste;
}
