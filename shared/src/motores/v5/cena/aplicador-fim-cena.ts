import { tirarVida } from "../combate/aplicador-golpe";
import { CategoriaItemEnum, CondicaoEnum, ItemEnum, type ModificacaoEnum } from "../enums";
import { ITENS, listarModificacoes, type Modificacoes } from "../equipamento";
import type {
    AgenteEstadoDto as Estado, AgenteItemDto as Item, MudancaDto as Mudanca,
} from "../gravacao/gravacao.dtos";
import { alterarItem, definirEstado, tirarItens, type FichaLida } from "../preparador";

// Algo da ficha que conta os usos da cena.
interface ComUsos {
    readonly id: string;
    readonly usosCena?: number;
}

// Diz o que o fim da cena muda na ficha: o que durava até ele acaba, e os usos voltam. A lista vem
// vazia quando nada muda.
//
// Livro: "Cálculos" (Duração), "Anomalia Biológica", "Dom", "Usando um Amplificador", "Morrendo",
// "Outros Itens Medicinais", "Consumíveis" e a descrição de cada habilidade.
export class AplicadorFimCena {
    private readonly estado: Estado;

    constructor(private readonly ficha: Pick<FichaLida, "escolhas" | "estado">) {
        this.estado = ficha.estado;
    }

    listarMudancas(): readonly Mudanca[] {
        const { amplificadores, fragmentos, itens } = this.ficha.escolhas;
        const { condicoes, efeitos, itensAtivos, lesoes, usos } = this.estado;

        return [
            ...this.encerrarEstado(),
            ...tirarItens("estado.condicoes", condicoes.filter(({ ateFimDaCena }) => ateFimDaCena)),
            ...tirarItens("estado.efeitos", efeitos),
            ...tirarItens("estado.itensAtivos", itensAtivos),
            ...tirarItens("estado.usos", usos),
            ...this.passarCargaVital(),
            ...lesoes.filter(({ suprimida }) => suprimida)
                .map(({ id }) => alterarItem("estado.lesoes", id, { suprimida: null })),
            ...itens.flatMap((item) => limparItem(item)),
            ...devolverUsos("escolhas.fragmentos", fragmentos),
            ...devolverUsos("escolhas.amplificadores", amplificadores),
        ];
    }

    /** Os campos do estado que voltam ao começo. Só entram os que estão diferentes. */
    private encerrarEstado(): readonly Mudanca[] {
        const {
            acaoPadraoPerdida, condicoes, dtMorrendo, emAnomaliaBiologica, emTurno, furia,
            gastoTurno, itensAtivos, sustentoMentalAtivo, vidaExtra,
        } = this.estado;

        const mudancas: Mudanca[] = [];

        if (emAnomaliaBiologica) mudancas.push(definirEstado("emAnomaliaBiologica", false));
        if (sustentoMentalAtivo) mudancas.push(definirEstado("sustentoMentalAtivo", false));
        if (emTurno) mudancas.push(definirEstado("emTurno", false));
        if (gastoTurno > 0) mudancas.push(definirEstado("gastoTurno", 0));
        if (furia > 0) mudancas.push(definirEstado("furia", 0));
        if (acaoPadraoPerdida) mudancas.push(definirEstado("acaoPadraoPerdida", null));

        // O dano que a Anestesia segurava entra antes de a Vida extra sumir.
        const segurado = itensAtivos.reduce((soma, { dano = 0 }) => soma + dano, 0);

        mudancas.push(...tirarVida(vidaExtra, segurado));

        if (vidaExtra > 0) mudancas.push(definirEstado("vidaExtra", 0));

        // Quem ainda está em Morrendo guarda a DT em que parou.
        const morrendo = condicoes.some(({ condicao }) => condicao === CondicaoEnum.MORRENDO);

        if (dtMorrendo !== null && !morrendo) mudancas.push(definirEstado("dtMorrendo", null));

        return mudancas;
    }

    /** O cansaço da Carga Vital vai até o fim da cena seguinte à que ela acabou. */
    private passarCargaVital(): readonly Mudanca[] {
        const { cargaVitalNestaCena, itensAtivos, posCargaVital } = this.estado;

        // Se ela ainda estava em vigor, acaba agora.
        const acabaAgora = itensAtivos.some(({ item }) => item === ItemEnum.CARGA_VITAL);
        const cansado = acabaAgora || (posCargaVital && cargaVitalNestaCena);

        return [
            ...(cansado === posCargaVital ? [] : [definirEstado("posCargaVital", cansado)]),
            ...(cargaVitalNestaCena ? [definirEstado("cargaVitalNestaCena", false)] : []),
        ];
    }
}

/** Zera os usos da cena de quem usou. */
function devolverUsos(parte: string, itens: readonly ComUsos[]): readonly Mudanca[] {
    return itens.filter(({ usosCena }) => usosCena)
        .map(({ id }) => alterarItem(parte, id, { usosCena: null }));
}

/** O reforço, a sobrecarga e a modificação improvisada de um item duram a cena. */
function limparItem(item: Item): readonly Mudanca[] {
    const { id, improvisada, modificacoes, reforcado, sobrecarregada } = item;

    if (!improvisada && !reforcado && !sobrecarregada) return [];

    // A sobrecarga desativa a modificação da arma. A do Explosivo vale um arremesso, e só acaba.
    const desativa = sobrecarregada && !ehExplosivo(item);

    return [alterarItem("escolhas.itens", id, {
        ...(reforcado && { reforcado: null }),
        ...(sobrecarregada && { sobrecarregada: null }),
        ...(desativa && { desativada: sobrecarregada }),
        ...(improvisada && {
            improvisada: null,
            modificacoes: tirarEmpilhamentos(
                modificacoes, improvisada.modificacao, improvisada.empilhamentos,
            ),
        }),
    })];
}

function ehExplosivo({ item }: Item): boolean {
    return item !== undefined && ITENS[item].categoria === CategoriaItemEnum.EXPLOSIVO;
}

/** Tira empilhamentos de uma modificação. Sem nenhum, ela sai do item. */
function tirarEmpilhamentos(
    modificacoes: Modificacoes, modificacao: ModificacaoEnum, quantos: number,
): Modificacoes {
    const restantes = listarModificacoes(modificacoes)
        .map(([atual, tem]) => [atual, atual === modificacao ? tem - quantos : tem] as const)
        .filter(([, tem]) => tem > 0);

    return Object.fromEntries(restantes);
}
