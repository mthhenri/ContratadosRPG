import { describe, expect, it } from "vitest";

import { lerLivro, lerSecao, lerTabelas, lerTexto, limparTexto } from "../_livro/livro";
import { calcularMaximo, calcularMinimo } from "../comum";
import { ITENS } from "../equipamento";
import {
    AlcanceEnum, CondicaoEnum, DefeitoExplosivoEnum, FechaduraEnum, HabilidadeEnum, ItemEnum,
    LugarSucataEnum, MaestriaEnum, NumeroEfeitoEnum, TipoAcaoEnum,
} from "../enums";
import { CONDICOES } from "../estado";
import { HABILIDADES } from "../habilidades";
import { MAESTRIAS } from "../maestrias";
import {
    avaliarQuebrarVontade, calcularAcaoItem, calcularMetrosReacao, obterDadoRecuar,
    podePassarNoEnxerto, valeCalculoPerfeito, valeReflexo,
} from "./efeitos";
import {
    EFEITOS_HABILIDADE, EFEITOS_ITEM, EFEITOS_MAESTRIA, EFEITOS_MODIFICACAO, LIMITE_HABILIDADE,
    LIMITE_MAESTRIA, SUPRESSORA_COMPLETA, TURNOS_COLAPSO,
} from "./efeitos.dados";
import type { EfeitoMesaDto } from "./efeitos.dtos";
import {
    calcularDtContingencia, calcularDtDesfibrilador, calcularReducaoDesfibrilador,
    DEFEITOS_EXPLOSIVO, DT_FECHADURA, DT_SUCATA, DURACAO_SINALIZADOR, RISCO_INSTAVEL,
    sortearDefeitos, TESTES_CONTRA_ITEM,
} from "./itens";
import {
    acertaAliadoSemMira, avaliarCorrida, calcularBonusAjuda, calcularCorrida, calcularDadosAlcance,
    calcularDadosVoltarFurtivo, calcularDefesaItem, calcularDtPoder, calcularMetrosMapa,
    DADOS_SEM_MIRA, obterFaixaDistancia,
} from "./mecanicas";

const { CORPO_A_CORPO, CURTO, LONGINQUO, LONGO, MEDIO } = AlcanceEnum;

const LIVRO = lerLivro().map(limparTexto);

/** O parágrafo do livro que começa com este nome, e o que vem logo depois dele. */
function lerDescricao(nome: string): string {
    const inicio = LIVRO.findIndex((linha) => linha === nome
        || (linha.startsWith(`◆ ${nome} `) && /\[.*E\]/.test(linha)));
    expect(inicio, nome).toBeGreaterThan(-1);
    return LIVRO.slice(inicio, inicio + 5).join(" ");
}

/** Cada número e cada condição da lista estão escritos na descrição. */
function conferirEfeitos(texto: string, efeitos: readonly EfeitoMesaDto[]): void {
    for (const { condicao, numero, turnos, valor } of efeitos) {
        if (condicao) expect(texto).toContain(CONDICOES[condicao].nome);
        if (condicao && turnos && turnos > 1) expect(texto).toContain(`${turnos} turnos`);
        if (!numero || valor === undefined) continue;
        const sinal = valor < 0 ? "−" : "+";
        const escrito = numero === NumeroEfeitoEnum.MARGEM_CRITICO ? "aumenta em 1"
            : numero === NumeroEfeitoEnum.ACOES_MOVIMENTO ? "uma ação de movimento a mais"
                : `${sinal}${Math.abs(valor)}`;
        expect(texto.replace("1 dado de dano da arma", "+1")).toContain(escrito);
    }
}

describe("efeitos da mesa — livro, a descrição de cada um", () => {
    it("os das habilidades", () => {
        Object.entries(EFEITOS_HABILIDADE).forEach(([habilidade, efeitos]) =>
            conferirEfeitos(lerDescricao(HABILIDADES[habilidade as HabilidadeEnum].nome), efeitos));
        expect(lerDescricao("Colapso")).toContain(`${TURNOS_COLAPSO} turnos`);
    });

    it("os das Maestrias", () => {
        Object.entries(EFEITOS_MAESTRIA).forEach(([maestria, efeitos]) =>
            conferirEfeitos(lerDescricao(MAESTRIAS[maestria as MaestriaEnum].nome), efeitos));
    });

    it("os dos itens", () => {
        Object.entries(EFEITOS_ITEM).forEach(([item, efeitos]) => {
            const { nome } = ITENS[item as ItemEnum];
            const linha = LIVRO.find((candidata) => candidata.includes("|")
                && candidata.split("|")[1]?.trim() === nome);
            conferirEfeitos(linha ?? "", efeitos);
        });
    });

    it("a Supressora e a Instável", () => {
        const supressora = lerDescricao("Supressora");
        conferirEfeitos(supressora, EFEITOS_MODIFICACAO.SUPRESSORA!);
        const { dados, turnos, valor } = SUPRESSORA_COMPLETA;
        expect(supressora).toContain(`recebe ${dados} dado e ${valor} em todos os testes dele por `
            .replaceAll("-", "−") + `${turnos} turno`);
        expect(lerTexto("Munições")).toContain(`Ao errar, ${RISCO_INSTAVEL}% de chance`);
    });

    it("quantas vezes se usa", () => {
        const { ATAQUE_DUPLO, CLASSIFICACAO_DE_CAMPO, EXPLOSIVO_CASEIRO } = HabilidadeEnum;
        expect(lerDescricao(HABILIDADES[ATAQUE_DUPLO].nome)).toContain("Uma vez por turno");
        expect(lerDescricao(HABILIDADES[CLASSIFICACAO_DE_CAMPO].nome)).toContain("no máximo 2 vezes");
        expect(lerDescricao(HABILIDADES[EXPLOSIVO_CASEIRO].nome)).toContain("Uma vez por sessão");
        expect(LIMITE_HABILIDADE[CLASSIFICACAO_DE_CAMPO]?.usos).toBe(2);
        expect(LIMITE_MAESTRIA.VONTADE_DE_FERRO).toEqual({ usos: 2, periodo: "CENA" });
        expect(LIMITE_MAESTRIA.CALCULO_PERFEITO).toEqual({ usos: 1, periodo: "RODADA" });
    });
});

describe("contas das habilidades e das Maestrias", () => {
    it("Reflexo, Cálculo Perfeito e Quebrar a Vontade", () => {
        expect([24, 25, 29, 30].map((ataque) => valeReflexo(ataque, 25)))
            .toEqual([false, true, true, false]);
        expect([16, 17, 19, 20].map((total) => valeCalculoPerfeito(total, 20)))
            .toEqual([false, true, true, false]);
        expect([19, 20, 29, 30].map((total) => avaliarQuebrarVontade(total, 20)))
            .toEqual(["NADA", "HESITANTE", "HESITANTE", "PERDE_O_TURNO"]);
    });

    it("Recuar! e a distância das reações", () => {
        expect([false, true].map((machucado) => obterDadoRecuar(machucado).faces)).toEqual([4, 6]);
        expect(calcularMetrosReacao(11)).toBe(5);
    });

    it("o Socorro Imediato desce a ação, e as Mãos Velozes não somam com ele", () => {
        const { COMPLETA, LIVRE, MOVIMENTO, PADRAO } = TipoAcaoEnum;
        const descer = (acao: TipoAcaoEnum) => calcularAcaoItem({ acao, socorroImediato: true });
        expect([COMPLETA, PADRAO, MOVIMENTO, LIVRE].map(descer))
            .toEqual([PADRAO, MOVIMENTO, LIVRE, LIVRE]);
        const veloz = (acao: TipoAcaoEnum) => calcularAcaoItem({ acao, maosVelozes: true });
        expect([COMPLETA, PADRAO, MOVIMENTO].map(veloz)).toEqual([COMPLETA, MOVIMENTO, MOVIMENTO]);
        expect(calcularAcaoItem({ acao: PADRAO, maosVelozes: true, socorroImediato: true }))
            .toBe(MOVIMENTO);
    });

    it("o que o Enxerto não passa", () => {
        const fora = Object.values(CondicaoEnum).filter((item) => !podePassarNoEnxerto(item));
        expect(lerDescricao("Enxerto")).toContain(
            "Inconsciente, Machucado e Sobrecarregado não podem ser passados",
        );
        expect(fora.map((item) => CONDICOES[item].nome).sort())
            .toEqual(["Inconsciente", "Machucado", "Sobrecarregado"]);
    });
});

describe("mecânicas", () => {
    it("Corrida: a DT, as livres e o que corre", () => {
        expect(calcularCorrida({ nivel: 7, vigor: 4, feitas: 1 })).toEqual({ dt: 18, livres: 2 });
        expect(calcularCorrida({ nivel: 7, vigor: 4, feitas: 3 }).dt).toBe(28);
        expect(calcularCorrida({ nivel: 0, vigor: -1, feitas: 0 })).toEqual({ dt: 15, livres: 1 });
        const correr = (total: number, critico = false) =>
            avaliarCorrida({ total, dt: 18, critico, deslocamento: 9 });
        expect(correr(22, true)).toEqual({ metros: 31, turnosCansado: 0 });
        expect(correr(18)).toEqual({ metros: 27, turnosCansado: 0 });
        expect(correr(9)).toEqual({ metros: 18, turnosCansado: 0 });
        expect(correr(8)).toEqual({ metros: 13, turnosCansado: 2 });
        const [tabela] = lerTabelas(lerSecao("Corrida"));
        expect(tabela.slice(1).map(([, texto]) => texto.split("×")[0]))
            .toEqual(["3,5", "3", "2", "1,5"]);
    });

    it("Ajudar: a tabela do livro, com até dois aliados", () => {
        const [tabela] = lerTabelas(lerSecao("Ajudar um Aliado"));
        tabela.slice(1).forEach(([faixa, bonus]) => faixa.split(" a ").forEach((dado) =>
            expect(`+${calcularBonusAjuda([Number(dado)])}`).toBe(bonus)));
        expect(calcularBonusAjuda([4])).toBe(0);
        expect(calcularBonusAjuda([20, 15, 20])).toBe(7);
    });

    it("sem mira, perde 1 dado, e o par do 1D4 acerta o aliado", () => {
        expect(DADOS_SEM_MIRA).toBe(-1);
        expect([1, 2, 3, 4].map(acertaAliadoSemMira)).toEqual([false, true, false, true]);
    });

    it("um nível além do alcance tira 1 dado, e mais longe não chega", () => {
        const tirar = (alcance: AlcanceEnum, distancia: AlcanceEnum, olhoFixo = false) =>
            calcularDadosAlcance({ alcance, distancia, olhoFixo });
        expect([CURTO, MEDIO, LONGO, LONGINQUO].map((distancia) => tirar(MEDIO, distancia)))
            .toEqual([0, 0, -1, null]);
        expect(tirar(MEDIO, LONGO, true)).toBe(0);
        expect(tirar(MEDIO, LONGINQUO, true)).toBeNull();
        expect(tirar(CORPO_A_CORPO, CURTO)).toBeNull();
    });

    it("as faixas em metros são as do livro, e a diagonal conta 2", () => {
        const [tabela] = lerTabelas(lerSecao("Tipos de Alcance"));
        const faixas = [CURTO, MEDIO, LONGO, LONGINQUO];
        tabela.slice(2).forEach(([, metros], indice) => metros.match(/\d+/g)!.forEach((limite) =>
            expect(obterFaixaDistancia(Number(limite))).toBe(faixas[indice])));
        expect(obterFaixaDistancia(1)).toBe(CORPO_A_CORPO);
        expect(obterFaixaDistancia(51)).toBeNull();
        expect(calcularMetrosMapa(3, 2)).toBe(7);
    });

    it("voltar ao furtivo, quebrar um item e estudar uma criatura", () => {
        expect(calcularDadosVoltarFurtivo({})).toEqual({ agente: -2, oponente: 2 });
        expect(calcularDadosVoltarFurtivo({ silenciada: true, sombra: true }))
            .toEqual({ agente: 0, oponente: 0 });
        expect(calcularDefesaItem(17)).toBe(22);
        expect(calcularDtPoder(7)).toBe(22);
    });
});

describe("itens", () => {
    it("as DTs fixas são as do livro", () => {
        Object.entries(TESTES_CONTRA_ITEM).forEach(([item, testes]) => {
            const { nome } = ITENS[item as ItemEnum];
            const linha = LIVRO.find((candidata) => candidata.split("|")[1]?.trim() === nome);
            testes.forEach(({ dt }) => expect(linha).toMatch(new RegExp(`(DT|for) ${dt}\\b`)));
        });
        const lockpick = LIVRO.find((linha) => linha.split("|")[1]?.trim() === "Lockpick");
        expect(lockpick).toContain(`Simples ${DT_FECHADURA[FechaduraEnum.SIMPLES]}`);
        expect(lockpick).toContain(`Boa ${DT_FECHADURA[FechaduraEnum.BOA]}`);
        expect(lockpick).toContain(`segurança ${DT_FECHADURA[FechaduraEnum.ALTA_SEGURANCA]}`);
        const [sucata] = lerTabelas(lerSecao("Encontrar Sucata"));
        expect(Object.values(LugarSucataEnum).map((lugar) => String(DT_SUCATA[lugar])))
            .toEqual(sucata.slice(1).map(([, dt]) => dt));
        expect(calcularDtContingencia(24)).toBe(29);
    });

    it("o Desfibrilador e o Sinalizador", () => {
        expect(calcularReducaoDesfibrilador(4)).toBe(20);
        expect([0, 1, 2].map(calcularDtDesfibrilador)).toEqual([10, 15, 20]);
        expect([calcularMinimo(DURACAO_SINALIZADOR), calcularMaximo(DURACAO_SINALIZADOR)])
            .toEqual([2, 5]);
    });

    it("os oito defeitos do Explosivo, na ordem do livro, sem repetir", () => {
        const [, tabela] = lerTabelas(lerSecao("Montar Explosivo"));
        const nomes = Object.values(DefeitoExplosivoEnum)
            .map((defeito) => DEFEITOS_EXPLOSIVO[defeito].nome);
        expect(tabela.slice(1).map(([, texto]) => texto.split(":")[0])).toEqual(nomes);
        const rolados = [3, 3, 8];
        expect(sortearDefeitos(2, () => rolados.shift()!))
            .toEqual([DefeitoExplosivoEnum.FRACO, DefeitoExplosivoEnum.SEM_DEFEITO]);
        expect(sortearDefeitos(0, () => 1)).toEqual([]);
        let proximo = 0;
        expect(sortearDefeitos(12, () => (proximo++ % 8) + 1)).toHaveLength(8);
    });
});
