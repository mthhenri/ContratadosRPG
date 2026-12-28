import { montarContaLivre, somarFormulas } from "../comum";
import { HabilidadeEnum, MoldeDomEnum } from "../enums";
import {
    ativarDom, avaliarDom, calcularCustoFragmento, ehParForjado, listarBonusDom,
    listarFragmentosVigentes, montarDanoDom, nomearModulo, obterNumerosDom,
    type DomAtivoDto,
} from "../fragmentos";
import type {
    AgenteCalculadoDto, NumeroItemDto, NumerosDomDto, NumerosFragmentoCalcularDto,
    NumerosFragmentoDto,
} from "./ficha.dtos";
import { agruparBonus } from "./item";

/** Os números de um Dom, com o Sustento Mental como se o gatilho já tivesse acontecido. */
function listarNumerosDom(
    ativo: DomAtivoDto, { dtPersonagem, deslocamento }: AgenteCalculadoDto,
): Pick<NumerosDomDto, "numeros" | "outros"> {
    const origem = `Fragmento, ${nomearModulo(ativo.fragmento.modulo)}`;
    const { cura, bonusDt, ...outros } = obterNumerosDom(ativo, deslocamento.total);
    const numeros: NumeroItemDto[] = [...agruparBonus(listarBonusDom(ativo, true))];
    if (ativo.dom.molde === MoldeDomEnum.DANO) {
        const { dados, tipo } = montarDanoDom(ativo);
        numeros.push({
            rotulo: "Soma no dano", valor: somarFormulas([{ origem, dados, fixo: 0 }]),
            tipos: tipo ? [tipo] : [], soma: true,
        });
    }
    if (cura) {
        numeros.push({
            rotulo: "Cura", valor: somarFormulas([{ origem, dados: cura, fixo: 0 }]), tipos: [],
            soma: false,
        });
    }
    if (bonusDt !== undefined) {
        numeros.push({
            rotulo: "DT", tipos: [], soma: false,
            valor: montarContaLivre([...dtPersonagem.parcelas, { origem, valor: bonusDt }]),
        });
    }
    return { numeros, outros };
}

/**
 * O que a ficha mostra de um fragmento: onde ele está de verdade, a Energia máxima que tira e os
 * números de cada Dom, mesmo do que não vale agora.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Usos", "Custo" e "Dom".
 */
export function calcularNumerosFragmento(
    { agente, calculado, fragmento }: NumerosFragmentoCalcularDto,
): NumerosFragmentoDto {
    const itens = agente.itens ?? [];
    const outros = agente.fragmentos ?? [];
    const comEle = outros.some(({ id }) => id === fragmento.id)
        ? outros.map((outro) => (outro.id === fragmento.id ? fragmento : outro))
        : [...outros, fragmento];
    const fragmentos = listarFragmentosVigentes(comEle, itens);
    const vigente = fragmentos.find(({ id }) => id === fragmento.id)!;
    const contexto = {
        fragmentos, itens, anomalia: calculado.habilidades.includes(HabilidadeEnum.ANOMALIA),
        emAnomaliaBiologica: agente.emAnomaliaBiologica,
    };
    return {
        uso: vigente.uso,
        custo: calcularCustoFragmento(vigente, contexto.anomalia, ehParForjado(vigente, itens)),
        doms: vigente.doms.map((dom) => {
            const ativo = ativarDom(vigente, dom, contexto);
            return {
                dom,
                situacao: avaliarDom(contexto, vigente, dom),
                desperto: ativo.desperto,
                ...listarNumerosDom(ativo, calculado),
            };
        }),
    };
}
