import { MoldeDomEnum, UsoFragmentoEnum } from "../enums";
import { ITENS, type ItemAgente } from "../equipamento";
import type { FragmentoAgente } from "./fragmento-agente";
import { LINHA_I, MODULOS } from "./fragmentos.dados";
import { contarMoldes, nomearModulo } from "./modulos";
import { contarEncaixes, listarFragmentosVigentes, podeForjar } from "./usos";

const { ACOPLADO, FORJADO } = UsoFragmentoEnum;

// Confere os fragmentos de um agente: os moldes de cada um e onde cada um está.
//
// Livro: "Extração", "Usos" e "Dom".
export class ConferidorFragmentos {
    constructor(
        private readonly fragmentos: readonly FragmentoAgente[],
        private readonly itens: readonly ItemAgente[],
    ) {}

    /** O que está fora da regra, em texto. Vazio quando está tudo certo. */
    listarProblemas(): readonly string[] {
        return [
            ...this.fragmentos.flatMap((fragmento) => this.conferirMoldes(fragmento)),
            ...this.conferirEstojos(),
            ...this.conferirLugares(),
            ...this.itens.flatMap((item) => this.conferirItem(item)),
        ];
    }

    /** A quantidade de moldes é a do Módulo, sem repetir, e o dano sem tipo começa no I. */
    private conferirMoldes({ modulo, doms }: FragmentoAgente): readonly string[] {
        const problemas: string[] = [];
        const moldes = contarMoldes(modulo);

        if (doms.length !== moldes) {
            const palavra = moldes > 1 ? "moldes" : "molde";

            problemas.push(`O ${nomearModulo(modulo)} tem ${moldes} ${palavra}.`);
        }

        if (new Set(doms.map(({ molde }) => molde)).size < doms.length) {
            problemas.push("Os dois moldes de um fragmento são diferentes.");
        }

        const semTipo = doms.some((dom) => dom.molde === MoldeDomEnum.DANO && dom.tipo === null);

        if (semTipo && MODULOS.indexOf(modulo) < LINHA_I) {
            problemas.push("O dano sem tipo começa no Módulo I.");
        }

        return problemas;
    }

    /** Todo fragmento guardado tem um Estojo inteiro só para ele. */
    private conferirEstojos(): readonly string[] {
        const vigentes = listarFragmentosVigentes(this.fragmentos, this.itens);

        // O que não tem Estojo muda de uso: sai da contenção e fica solto.
        const algumSaiu = vigentes.some(({ uso }, indice) => uso !== this.fragmentos[indice].uso);

        return algumSaiu ? ["Há um fragmento guardado sem um Estojo inteiro só para ele."] : [];
    }

    /** Todo acoplado ou forjado aponta para um item que existe. */
    private conferirLugares(): readonly string[] {
        const semItem = this.fragmentos
            .filter(({ uso }) => uso === ACOPLADO || uso === FORJADO)
            .filter(({ itemId }) => !this.itens.some(({ id }) => id === itemId));

        return semItem.map(() => "Há um fragmento acoplado ou forjado sem item.");
    }

    /** Cada item aceita os acoplados que cabem nele e, se puder, um só Forjado. */
    private conferirItem(item: ItemAgente): readonly string[] {
        const { nome } = ITENS[item.item];
        const problemas: string[] = [];

        const contar = (uso: UsoFragmentoEnum): number => this.fragmentos
            .filter((fragmento) => fragmento.uso === uso && fragmento.itemId === item.id).length;

        const forjados = contar(FORJADO);
        const encaixes = contarEncaixes(item, forjados > 0);

        if (contar(ACOPLADO) > encaixes) {
            const palavra = encaixes === 1 ? "fragmento" : "fragmentos";

            problemas.push(`${nome} aceita ${encaixes} ${palavra}.`);
        }

        if (forjados > 1 || (forjados > 0 && !podeForjar(item.item))) {
            problemas.push(`${nome} não pode ser um fragmento Forjado.`);
        }

        return problemas;
    }
}
