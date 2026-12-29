import {
    CalculadorAtaqueCriatura, CalculadorResistencias, ConferidorCriatura,
} from "../criatura";
import { CalculadorAtaqueNpc, CATEGORIAS_NPC, NIVEL_MAXIMO_NPC } from "../npc";
import { apontarPerdidas } from "./atualizador-ficha";
import { apontar, type Falha } from "./conferencia";
import type {
    AtaqueNpcGuardado, FichaBando, FichaCriatura, FichaNpc, NpcMontado,
} from "./fichas-ameacas";

// Passa as fichas do Mestre pelas regras do Guia. Cada motor confere o próprio assunto, e aqui as
// respostas ganham o lugar da ficha em que estão. Tudo é aviso.

/** O que falta resolver e o que não segue o Guia numa criatura. */
export function conferirFichaCriatura(ficha: FichaCriatura): readonly Falha[] {
    const base = new ConferidorCriatura(ficha);
    const resistencias = new CalculadorResistencias(ficha.nivel, ficha);

    const ataques = ficha.ataques.flatMap((ataque, indice) => apontar(
        `ataques[${indice}]`, new CalculadorAtaqueCriatura(ficha, ataque).listarProblemas(),
    ));

    return [
        ...apontarPerdidas(ficha.paraResolver),
        ...apontar("nivel", base.conferirNivel()),
        ...apontar("efetivo", base.conferirEfetivo()),
        ...apontar("atributos", base.conferirAtributos()),
        ...apontar("tenacidade", base.conferirTenacidade()),
        ...apontar("resistencias", resistencias.conferirPontos()),
        ...apontar("resistencias", resistencias.conferirAlvos()),
        ...apontar("fraquezas", resistencias.conferirFraquezas()),
        ...ataques,
    ];
}

/** O que falta resolver e o que não segue o Guia num NPC. */
export function conferirFichaNpc(ficha: FichaNpc): readonly Falha[] {
    return [...apontarPerdidas(ficha.paraResolver), ...conferirNpc(ficha)];
}

/** O que falta resolver e o que não segue o Guia em quem se repete no Bando. */
export function conferirFichaBando({ membro, paraResolver }: FichaBando): readonly Falha[] {
    const doMembro = conferirNpc(membro)
        .map(({ lugar, texto }) => ({ lugar: `membro.${lugar}`, texto }));

    return [...apontarPerdidas(paraResolver), ...doMembro];
}

function conferirNpc(npc: NpcMontado): readonly Falha[] {
    const passou = npc.nivel > NIVEL_MAXIMO_NPC;

    return [
        ...apontar("nivel", passou ? [`O Nível vai de 0 a ${NIVEL_MAXIMO_NPC}.`] : []),
        ...npc.ataques.flatMap((ataque, indice) =>
            apontar(`ataques[${indice}]`, conferirAtaqueNpc(npc, ataque))),
    ];
}

/** Sem a arma na tabela da Categoria, o ataque não tem dano. */
function conferirAtaqueNpc(npc: NpcMontado, ataque: AtaqueNpcGuardado): readonly string[] {
    const calculador = new CalculadorAtaqueNpc(npc);

    if (calculador.obterArma(ataque.arma)) return calculador.listarProblemas(ataque.arma, ataque);

    return [`A Categoria ${CATEGORIAS_NPC[npc.categoria].nome} não usa esta arma.`];
}
