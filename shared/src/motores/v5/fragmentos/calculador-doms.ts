import { ATRIBUTOS } from "../atributos";
import { calcularMedia, type BonusDto as Bonus } from "../comum";
import { MoldeDomEnum, NumeroAgenteEnum, UsoFragmentoEnum } from "../enums";
import type { Dom, FragmentoAgente, FragmentosAgente } from "./fragmento-agente";
import { LINHA_I, MODULOS } from "./fragmentos.dados";
import { LeitorDom, type DanoFragmento, type DomAtivo } from "./leitor-dom";

const { ACOPLADO, FORJADO, NA_CARNE, NO_ESTOJO } = UsoFragmentoEnum;

// Se um Dom vale agora. `DESLIGADO` é solto, contido, ou num item guardado ou Quebrado; `REPETIDO`
// perde para outro igual e maior.
export type SituacaoDom = "VALE" | "DESLIGADO" | "REPETIDO";

// O ataque em que os fragmentos somam dano.
export interface AtaqueFragmentos {
    // Item do ataque; ausente no soco.
    readonly itemId?: string;

    // O dano dos fragmentos na carne não entra: é a Torreta que ataca.
    readonly semNaCarne?: boolean;
}

// Um ou dois Doms de Dano que disputam juntos: os dois de um par Akimbo se somam.
interface GrupoDano {
    readonly chave: string;
    readonly doms: readonly DomAtivo[];
}

// Diz quais Doms valem agora e o que todos eles somam na ficha e no ataque.
//
// Livro: "Usos", "Dom" e "Anomalia Biológica e Metamorfose".
export class CalculadorDoms {
    constructor(private readonly agente: FragmentosAgente) {}

    /** O Dom com a linha da tabela que ele usa, esteja ou não valendo agora. */
    ativarDom(fragmento: FragmentoAgente, dom: Dom): DomAtivo {
        const { anomalia, emAnomaliaBiologica } = this.agente;

        // A habilidade Anomalia usa os números do Módulo acima.
        const linha = MODULOS.indexOf(fragmento.modulo) + (anomalia ? 1 : 0);

        // Contido, não desperta nem na Anomalia Biológica.
        const acorda = emAnomaliaBiologica || fragmento.desperto;

        return {
            fragmento,
            dom,
            indice: Math.min(LINHA_I, linha),
            desperto: fragmento.uso !== NO_ESTOJO && Boolean(acorda),
        };
    }

    /**
     * Os Doms que valem, sem os repetidos: com o mesmo molde e a mesma opção, só o maior. O de Dano
     * fica fora, em `listarDano`, porque depende do ataque.
     */
    listarAtivos(): readonly DomAtivo[] {
        const maiores = new Map<string, DomAtivo>();

        for (const ativo of this.listarLigados()) {
            if (ativo.dom.molde === MoldeDomEnum.DANO) continue;

            const leitor = new LeitorDom(ativo);
            const chave = leitor.obterChave();
            const atual = maiores.get(chave);

            const ganha = !atual || leitor.medirTamanho() > new LeitorDom(atual).medirTamanho();

            if (ganha) maiores.set(chave, ativo);
        }

        return [...maiores.values()];
    }

    /** O que eles somam na ficha. O Sustento Mental espera o gatilho dele na cena. */
    listarBonus(sustentoMentalAtivo = false): readonly Bonus[] {
        return this.listarAtivos()
            .flatMap((ativo) => new LeitorDom(ativo).listarBonus(sustentoMentalAtivo));
    }

    /**
     * O dano que eles somam num ataque. O da carne vale em todo ataque; o de um item, só no ataque
     * com ele. Do mesmo tipo, vale só o maior.
     */
    listarDano(ataque: AtaqueFragmentos = {}): readonly DanoFragmento[] {
        return this.escolherDano(ataque).map((ativo) => new LeitorDom(ativo).montarDano());
    }

    /**
     * Se um Dom vale agora. O de Dano é medido no ataque dele: com o item em que está ou, na carne,
     * com qualquer um.
     */
    avaliarDom(fragmento: FragmentoAgente, dom: Dom): SituacaoDom {
        const temEste = (doms: readonly DomAtivo[]): boolean => doms.some((ativo) =>
            ativo.fragmento.id === fragmento.id && ativo.dom === dom);

        if (!temEste(this.listarLigados())) return "DESLIGADO";

        const itemId = fragmento.uso === NA_CARNE ? undefined : fragmento.itemId;

        const valem = dom.molde === MoldeDomEnum.DANO
            ? this.escolherDano({ itemId }) : this.listarAtivos();

        return temEste(valem) ? "VALE" : "REPETIDO";
    }

    /** Todos os que estão num lugar em que funcionam, ainda com os repetidos. */
    private listarLigados(): readonly DomAtivo[] {
        return this.agente.fragmentos
            .filter((fragmento) => this.estaLigado(fragmento))
            .flatMap((fragmento) => fragmento.doms.map((dom) => this.ativarDom(fragmento, dom)));
    }

    /** Na carne, vale sempre. Num item, só com ele em uso e inteiro. */
    private estaLigado({ uso, itemId }: FragmentoAgente): boolean {
        if (uso === NA_CARNE) return true;
        if (uso !== ACOPLADO && uso !== FORJADO) return false;

        const item = this.agente.itens?.find(({ id }) => id === itemId);

        return Boolean(item?.emUso && !item.quebrado);
    }

    /** Os Doms de Dano que entram num ataque: de cada tipo, o grupo de maior média. */
    private escolherDano(ataque: AtaqueFragmentos): readonly DomAtivo[] {
        const maiores = new Map<string, readonly DomAtivo[]>();

        for (const { chave, doms } of this.agruparDano(ataque)) {
            const atual = maiores.get(chave) ?? [];

            if (calcularMediaDano(doms) > calcularMediaDano(atual)) maiores.set(chave, doms);
        }

        return [...maiores.values()].flat();
    }

    /** Cada Dom na carne disputa sozinho; os do item do ataque somam com os do mesmo tipo. */
    private agruparDano({ itemId, semNaCarne }: AtaqueFragmentos): readonly GrupoDano[] {
        const doTipo = this.listarLigados()
            .filter(({ dom }) => dom.molde === MoldeDomEnum.DANO)
            .map((ativo) => ({ ativo, chave: new LeitorDom(ativo).obterChave() }));

        const naCarne = doTipo
            .filter(({ ativo }) => !semNaCarne && ativo.fragmento.uso === NA_CARNE)
            .map(({ ativo, chave }) => ({ chave, doms: [ativo] }));

        const noItem = doTipo.filter(({ ativo: { fragmento } }) =>
            itemId !== undefined && fragmento.uso !== NA_CARNE && fragmento.itemId === itemId);

        const chavesItem = [...new Set(noItem.map(({ chave }) => chave))];

        const doItem = chavesItem.map((chave) => ({
            chave,
            doms: noItem.filter((outro) => outro.chave === chave).map(({ ativo }) => ativo),
        }));

        return [...naCarne, ...doItem];
    }
}

/** Em Anomalia Biológica, −1 dado em todos os testes. O Exposto entra com as outras condições. */
export function listarBonusAnomalia(): readonly Bonus[] {
    return ATRIBUTOS.map((atributo) => ({
        origem: "Anomalia Biológica", valor: -1, numero: NumeroAgenteEnum.DADOS_TESTE, atributo,
    }));
}

function calcularMediaDano(doms: readonly DomAtivo[]): number {
    const dados = doms.flatMap((ativo) => new LeitorDom(ativo).obterDadosDano());

    return calcularMedia({ dados, fixo: 0 });
}
