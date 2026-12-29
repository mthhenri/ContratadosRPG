import { obterPatente } from "../carreira/patentes";
import { CategoriaItemEnum, ItemEnum, ModificacaoEnum, type PatenteEnum } from "../enums";
import { ARMAS } from "./armas.dados";
import { contarVagas, listarModificacoes, type Modificacoes } from "./item-agente";
import { ITENS } from "./itens.dados";
import {
    ACEITAM_AKIMBO, LISTA_PROPRIA, MODIFICACOES, NOME_MODIFICACAO, type ModificacoesCategoria,
} from "./modificacoes.dados";

// Um item e o que foi posto nele.
export interface ItemModificado {
    readonly item: ItemEnum;
    readonly modificacoes: Modificacoes;

    // Explosivo montado com sucata: não olha a patente.
    readonly montado?: boolean;

    // Item de herança: as modificações viraram propriedades dele, e quem as escreve é o Mestre.
    readonly heranca?: boolean;
}

// Diz quais modificações um item aceita e o que não fecha nas que ele tem.
//
// Livro: "Patentes e Limite de Modificações", "Modificações", "Restrições entre Modificações",
// "Akimbo", "Herança" e "Montar Explosivo".
export class LeitorModificacoes {
    // As que o item aceita agora. Algumas só aparecem depois de outra, como a Faz Parte.
    readonly aceitas: ModificacoesCategoria;

    constructor(private readonly item: ItemModificado) {
        this.aceitas = this.listarAceitas();
    }

    /** O que não fecha nas modificações do item, em texto. Vazio quando está tudo certo. */
    listarProblemas(patente: PatenteEnum): readonly string[] {
        const { heranca, montado, modificacoes } = this.item;

        if (heranca) return [];

        const problemas = listarModificacoes(modificacoes).flatMap(([modificacao, quantos]) => [
            ...this.conferirEmpilhamentos(modificacao, quantos, patente),
            ...this.conferirBloqueios(modificacao),
        ]);

        const ocupadas = contarVagas(modificacoes);
        const { vagas } = obterPatente(patente);

        if (!montado && ocupadas > vagas) {
            problemas.push(`${ITENS[this.item.item].nome} usa ${ocupadas} vagas de ${vagas}.`);
        }

        return problemas;
    }

    /** Junta as listas das categorias do item e tira o que ele não pode receber. */
    private listarAceitas(): ModificacoesCategoria {
        const listas = this.listarCategorias().map((categoria) => MODIFICACOES[categoria]);
        const juntas = listas.flatMap((lista) => Object.entries(lista ?? {}));

        // Na repetida, vale a da última lista: a da categoria do próprio item.
        return Object.fromEntries(
            juntas.filter(([nome]) => this.podeReceber(nome as ModificacaoEnum)),
        );
    }

    /** As categorias de onde vêm as modificações do item. */
    private listarCategorias(): readonly CategoriaItemEnum[] {
        const { item, modificacoes } = this.item;
        const { categoria } = ITENS[item];

        // A Bazuca é exótica, mas usa parte da lista das armas de fogo.
        if (item === ItemEnum.BAZUCA) return [CategoriaItemEnum.ARMA_DE_FOGO];

        // Com a Faz Parte, a exótica abre a lista da arma que é a referência dela.
        if (categoria === CategoriaItemEnum.EXOTICO && modificacoes.FAZ_PARTE) {
            return [ARMAS[item]!.referencia, categoria];
        }

        // Com o Combativo, o escudo abre a lista das armas corpo a corpo.
        if (categoria === CategoriaItemEnum.ESCUDO && modificacoes.COMBATIVO) {
            return [CategoriaItemEnum.CORPO_A_CORPO, categoria];
        }

        return [categoria];
    }

    /** Se este item pode receber uma modificação das categorias dele. */
    private podeReceber(modificacao: ModificacaoEnum): boolean {
        const { item } = this.item;
        const propria = LISTA_PROPRIA[item];

        if (propria) return propria.includes(modificacao);
        if (modificacao === ModificacaoEnum.AKIMBO) return ACEITAM_AKIMBO.includes(item);

        const semLetal = item === ItemEnum.ACESSORIO_DE_COMBATE;

        return !(semLetal && modificacao === ModificacaoEnum.LETAL);
    }

    /** Se o item aceita a modificação e se os empilhamentos cabem nela e na patente. */
    private conferirEmpilhamentos(
        modificacao: ModificacaoEnum, quantos: number, patente: PatenteEnum,
    ): readonly string[] {
        const titulo = NOME_MODIFICACAO[modificacao];
        const limites = this.aceitas[modificacao];

        if (!limites) return [`${ITENS[this.item.item].nome} não aceita ${titulo}.`];

        const { inicial, maximo } = limites;

        if (quantos < inicial || quantos > maximo) {
            return [`${titulo} vai de ${inicial} a ${maximo}.`];
        }

        const { nome, empilhamentos } = obterPatente(patente);

        if (!this.item.montado && quantos > empilhamentos) {
            return [`${nome} usa até ${empilhamentos} de ${titulo}.`];
        }

        return [];
    }

    /** Com quais das seguintes esta não convive. Basta o bloqueio estar escrito em uma das duas. */
    private conferirBloqueios(modificacao: ModificacaoEnum): readonly string[] {
        const limites = this.aceitas[modificacao];

        if (!limites) return [];

        // Só as que vêm depois na lista: assim cada par aparece uma vez.
        const instaladas = listarModificacoes(this.item.modificacoes).map(([nome]) => nome);
        const seguintes = instaladas.slice(instaladas.indexOf(modificacao) + 1);

        return seguintes
            .filter((outra) => limites.bloqueia.includes(outra)
                || this.aceitas[outra]?.bloqueia.includes(modificacao))
            .map((outra) => `${NOME_MODIFICACAO[modificacao]} bloqueia ${NOME_MODIFICACAO[outra]}.`);
    }
}
