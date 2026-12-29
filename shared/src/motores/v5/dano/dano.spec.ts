import { describe, expect, it } from "vitest";

import { calcularMedia, criarParcelaDados, escreverFormula } from "../comum";
import type { ItemAgenteDto } from "../equipamento";
import { AlcanceEnum, AtributoEnum, CondicaoEnum, ItemEnum, TipoDanoEnum } from "../enums";
import { CONDICOES } from "../estado";
import { nomearTipoDano } from "../ficha";
import { criarAtributos } from "../_livro/atributos";
import { criarItem } from "../_livro/itens";
import { lerSecao, lerTabelas, limparTexto } from "../_livro/livro";
import { CalculadorAtaque } from "./calculador-ataque";
import { CalculadorExplosivo } from "./calculador-explosivo";
import { calcularDanoCondicao, obterTipoCondicao, obterTipoCondicaoDano } from "./condicoes";
import { calcularDanoCorpo, calcularDanoSoco } from "./corpo";
import { CONDICOES_DANO } from "./dano.dados";
import type { AtaqueMontarDto, DanoAtaqueDto as DanoAtaque } from "./dano.dtos";
import {
    calcularDanoCritico, calcularDanoFurtivo, calcularEspinhos, repartirDano,
} from "./golpe";
import { calcularGastoMunicao, obterEfeitoMunicao } from "./municao";

type Modificacoes = ItemAgenteDto["modificacoes"];

const atributos = criarAtributos({ FORCA: 6, DESTREZA: 4, VIGOR: 4 });

function montar(
    item: ItemEnum, modificacoes: Modificacoes = {}, extra: Partial<AtaqueMontarDto> = {},
): AtaqueMontarDto {
    return { arma: criarItem(item, { modificacoes }), atributos, ...extra };
}

function comMunicao(modificacoes: Modificacoes): Partial<AtaqueMontarDto> {
    return { municao: criarItem(ItemEnum.MUNICAO_9MM, { modificacoes }) };
}

const calcularDano = ({ parcelasDano, ...ataque }: AtaqueMontarDto): DanoAtaque =>
    new CalculadorAtaque(ataque).calcularDano(parcelasDano);
const escrever = (dto: AtaqueMontarDto): string => escreverFormula(calcularDano(dto).formula);

describe("calcularDanoCorpo — livro, Corpo e Pontuação Corporal", () => {
    it("segue a tabela, com as pontas", () => {
        const [faixas, danos] = lerTabelas(lerSecao("Corpo e Pontuação Corporal"))[0];
        faixas.slice(1).forEach((faixa, indice) => {
            const [inicio, fim] = faixa === "< 0" ? [-3, -1]
                : faixa === "13+" ? [13, 20] : faixa.split("–").map(Number);
            for (const pontuacao of [inicio, fim ?? inicio]) {
                expect(escreverFormula(calcularDanoCorpo(pontuacao))).toBe(danos[indice + 1]);
            }
        });
    });
});

describe("dano do ataque — livro, Modificações e Akimbo", () => {
    it("dá 2D8 + 2D6 + 24, média 40, no par de Subs do livro", () => {
        const dto = montar(
            ItemEnum.SUBMETRALHADORA, { AKIMBO: 1, POTENCIA: 2, CALIBRE: 2 },
            comMunicao({ INSTAVEL: 2 }),
        );
        expect(escrever(dto)).toBe("2D8 + 2D6 + 24");
        expect(calcularMedia(calcularDano(dto).formula)).toBe(40);
    });

    it("dá 4D8 + 2D6 + 30, média 55, no par de Medianas do livro", () => {
        const dto = montar(
            ItemEnum.ARMA_MEDIANA, { AKIMBO: 1, PESADA: 2, REFORCADA: 2, LETAL: 2 },
        );
        expect(escrever(dto)).toBe("4D8 + 2D6 + 30");
        expect(calcularMedia(calcularDano(dto).formula)).toBe(55);
    });

    it("dá média 23,5 na Pistola do exemplo da armadura", () => {
        const dto = montar(
            ItemEnum.PISTOLA, { POTENCIA: 2, CALIBRE: 2 }, comMunicao({ INSTAVEL: 2 }),
        );
        expect(escrever(dto)).toBe("1D8 + 2D6 + 12");
        expect(calcularMedia(calcularDano(dto).formula)).toBe(23.5);
    });

    it("soma o atributo inteiro até 6, e também quando é negativo", () => {
        expect(escrever(montar(ItemEnum.ARMA_LEVE))).toBe("2D3 + 4");
        const forte = { atributos: criarAtributos({ FORCA: 8 }) };
        expect(escrever(montar(ItemEnum.ARMA_GRANDE, {}, forte))).toBe("2D8 + 6");
        const fraco = { atributos: criarAtributos({ FORCA: -1 }) };
        expect(escrever(montar(ItemEnum.ARMA_GRANDE, {}, fraco))).toBe("2D8 − 1");
        expect(escrever(montar(ItemEnum.PISTOLA))).toBe("1D6");
    });

    it("a Veloz troca para Destreza e desce o dado, que o 2º empilhamento devolve", () => {
        expect(escrever(montar(ItemEnum.ARMA_LEVE, { VELOZ: 1 }))).toBe("1D3 + 4");
        expect(escrever(montar(ItemEnum.ARMA_MEDIANA, { VELOZ: 1, REFORCADA: 1 })))
            .toBe("1D6 + 2D4 + 4");
        expect(escrever(montar(ItemEnum.ARMA_MEDIANA, { VELOZ: 2 }))).toBe("2D6 + 4");
        const veloz = montar(ItemEnum.ARMA_MEDIANA, { VELOZ: 1 });
        expect(new CalculadorAtaque(veloz).calcularTeste().atributo)
            .toBe(AtributoEnum.DESTREZA);
    });

    it("a Pólvora Densa soma metade do máximo, e a Pesada para no D12", () => {
        expect(escrever(montar(ItemEnum.PISTOLA, {}, comMunicao({ POLVORA_DENSA: 3 }))))
            .toBe("1D6 + 9");
        expect(escrever(montar(ItemEnum.ARMA_PESADA, { PESADA: 3 }))).toBe("2D12 + 6");
        const gasolina = criarItem(ItemEnum.GASOLINA, { modificacoes: { INSTAVEL: 1 } });
        expect(escrever(montar(ItemEnum.MOTOSSERRA, {}, { municao: gasolina }))).toBe("2D8 + 22");
    });

    it("o Acessório soma o Corpo e usa o dado dele como base", () => {
        expect(escrever(montar(ItemEnum.ACESSORIO_DE_COMBATE, { REFORCADA: 2 }))).toBe("3D10 + 1D3");
        const arma = criarItem(ItemEnum.ACESSORIO_DE_COMBATE, { duasMaos: true });
        const fraco = criarAtributos({ FORCA: 0, VIGOR: 1 });
        expect(escrever({ arma, atributos: fraco })).toBe("1D4 + 1");
        // Sem dado no Corpo, um dado a mais não soma nada.
        const reforcado = criarItem(
            ItemEnum.ACESSORIO_DE_COMBATE, { modificacoes: { REFORCADA: 2 } },
        );
        expect(escrever({ arma: reforcado, atributos: fraco })).toBe("1D3 + 1");
    });

    it("aceita dano de fora do item, como o Peso do Corpo e o Flanqueando", () => {
        const parcelasDano = [criarParcelaDados("Flanqueando", 1, 8)];
        expect(escrever(montar(ItemEnum.ARMA_GRANDE, {}, { parcelasDano }))).toBe("3D8 + 6");
        expect(escreverFormula(calcularDanoSoco({ atributos, parcelasDano }).formula))
            .toBe("1D10 + 1D8");
    });
});

describe("escudos — livro, Escudos", () => {
    it("bate um degrau abaixo e sem Força; com o Combativo, a base + Força", () => {
        expect(escrever(montar(ItemEnum.ESCUDO_PESADO, { ESPINHOS: 1 }))).toBe("2D4");
        expect(escrever(montar(ItemEnum.ESCUDO_PESADO, { COMBATIVO: 1, REFORCADA: 1 })))
            .toBe("3D6 + 6");
        expect(escrever(montar(ItemEnum.ESCUDO_LEVE, { COMBATIVO: 1, AKIMBO: 1 })))
            .toBe("2D3 + 6");
    });

    it("arremessado, testa Força em alcance curto e só soma Força com a modificação", () => {
        const solto = montar(ItemEnum.ESCUDO_MEDIO, {}, { arremesso: true });
        expect(escrever(solto)).toBe("2D3");
        expect(new CalculadorAtaque(solto).calcularTeste().atributo).toBe(AtributoEnum.FORCA);
        expect(new CalculadorAtaque(solto).calcularAlcance()).toBe(AlcanceEnum.CURTO);
        expect(escrever(montar(ItemEnum.ESCUDO_MEDIO, { ARREMESSO: 1 }, { arremesso: true })))
            .toBe("2D4 + 6");
        expect(escrever(montar(ItemEnum.ESCUDO_MEDIO, { ARREMESSO: 1 }))).toBe("2D3");
    });

    it("só dispara os Espinhos do item de maior empilhamento", () => {
        const espinhos = (quantos: number): ItemAgenteDto =>
            criarItem(ItemEnum.ESCUDO_LEVE, { modificacoes: { ESPINHOS: quantos } });
        expect(calcularEspinhos([espinhos(1), espinhos(3)])).toEqual({ quantidade: 3, faces: 4 });
        expect(calcularEspinhos([])).toBeNull();
    });
});

describe("troca de tipo — livro, Troca de Tipo", () => {
    it("a compra divide o dano, com a metade para baixo no tipo novo e o mesmo total", () => {
        const ataque = calcularDano(montar(ItemEnum.ARMA_GRANDE, { PLASMA: 2 }));
        expect(ataque.tipo?.tipo).toBe(TipoDanoEnum.FISICO);
        expect(repartirDano(15, ataque)).toEqual([
            { dano: 7, tipo: { tipo: "QUIMICO", subtipo: "FOGO" } },
            { dano: 8, tipo: { tipo: "FISICO" } },
        ]);
    });

    it("o 3º empilhamento troca tudo", () => {
        const ataque = calcularDano(montar(ItemEnum.PISTOLA, { EXPLOSIVA: 3 }));
        expect(repartirDano(15, ataque)).toEqual([{ dano: 15, tipo: { tipo: "EXPLOSAO" } }]);
    });
});

describe("teste, alcance e resistência ignorada — livro, Corpo a Corpo e Armas de Fogo", () => {
    it("soma dado e valor fixo pelas modificações", () => {
        const { atributo, dados, valor } = new CalculadorAtaque(
            montar(ItemEnum.PISTOLA, { MIRA_LASER: 1, MIRA_DOT: 3 }),
        ).calcularTeste();
        expect(atributo).toBe(AtributoEnum.PONTARIA);
        expect(dados).toEqual([{ origem: "Mira Laser", valor: 1 }]);
        expect(valor).toEqual([{ origem: "Mira Dot", valor: 6 }]);
    });

    it("Alcance sobe um nível", () => {
        const rifle = montar(ItemEnum.RIFLE_DE_PRECISAO, { ALCANCE: 2 });
        expect(new CalculadorAtaque(rifle).calcularAlcance()).toBe(AlcanceEnum.LONGINQUO);
    });

    it("ignora metade do máximo da base por empilhamento, e o par dobra a base", () => {
        const ignorar = (item: ItemEnum, modificacoes: Modificacoes, municao: Modificacoes = {}) =>
            new CalculadorAtaque(montar(item, modificacoes, comMunicao(municao)))
                .calcularResistenciaIgnorada().total;
        expect(ignorar(ItemEnum.ARMA_MEDIANA, { LACERANTE: 1 })).toBe(6);
        expect(ignorar(ItemEnum.ARMA_PESADA, { LACERANTE: 1, PESADA: 3 })).toBe(10);
        expect(ignorar(ItemEnum.PISTOLA, {}, { PERFURANTE: 2 })).toBe(6);
        expect(ignorar(ItemEnum.PISTOLA, { AKIMBO: 1 }, { PERFURANTE: 2 })).toBe(12);
    });

    it("o crítico maximiza os dados e mantém o fixo", () => {
        const ataque = calcularDano(montar(ItemEnum.ARMA_MEDIANA, { LETAL: 1 }));
        expect(calcularDanoCritico(ataque)).toBe(12 + 6 + 6);
    });
});

describe("calcularDanoFurtivo — livro, Dano Furtivo", () => {
    it("é 1D6 sempre; com o Instinto Assassino, 1D8 e mais 1 a cada 5 Níveis", () => {
        expect(calcularDanoFurtivo(20, false)).toEqual({ quantidade: 1, faces: 6 });
        const dados = [0, 4, 5, 14, 20].map((nivel) => calcularDanoFurtivo(nivel, true).quantidade);
        expect(dados).toEqual([1, 1, 2, 3, 5]);
    });
});

describe("condições do ataque — livro, Condições de Dano e de Controle", () => {
    it("dá 1 dado da base por acúmulo e soma 0, 2 e 5 na DT", () => {
        const [sangramento, atordoado] = new CalculadorAtaque(
            montar(ItemEnum.ARMA_GRANDE, { SANGRAMENTO: 3, ATORDOANTE: 2 }),
        ).listarCondicoes({ intelecto: 20, forcaSangramento: 29 });
        expect(sangramento).toEqual({
            condicao: CondicaoEnum.SANGRAMENTO, origem: "Sangramento", dt: 34,
            dadoPorAcumulo: { quantidade: 1, faces: 8 }, turnos: 3,
        });
        expect(atordoado).toMatchObject({ dt: 22, dadoPorAcumulo: null, turnos: 1 });
    });

    it("a de fábrica e a da munição não viram duas; vale a de maior DT", () => {
        const condicoes = new CalculadorAtaque(
            montar(ItemEnum.LANCA_CHAMAS, {}, comMunicao({ INCENDIARIA: 2 })),
        ).listarCondicoes({ intelecto: 20 });
        expect(condicoes).toHaveLength(1);
        expect(condicoes[0]).toMatchObject({ condicao: CondicaoEnum.EM_CHAMAS, dt: 22 });
    });

    it("a resistência desconta uma vez do total do turno", () => {
        expect(calcularDanoCondicao({ dano: 18, resistencia: 5 })).toBe(13);
        expect(calcularDanoCondicao({ dano: 4, resistencia: 5 })).toBe(0);
        expect(calcularDanoCondicao({ dano: 0, resistencia: 0, fraqueza: 3 })).toBe(0);
    });

    it("munição: cenas, Selante, Supressora e gasto do par", () => {
        const { MUNICAO_9MM } = ItemEnum;
        expect(obterEfeitoMunicao({
            item: MUNICAO_9MM, modificacoes: { MUNICAO_EXTRA: 3, SELANTE: 2, SUPRESSORA: 2 },
        })).toEqual({ cenas: 5, turnosSelante: 2, supressora: "CRITICO" });
        expect(obterEfeitoMunicao({ item: MUNICAO_9MM, modificacoes: { MUNICAO_EXTRA: 2 } }).cenas)
            .toBe(4);
        expect(calcularGastoMunicao(criarItem(ItemEnum.PISTOLA, { modificacoes: { AKIMBO: 1 } })))
            .toBe(2);
    });
});

describe("CalculadorExplosivo — livro, Explosivos e Exóticos", () => {
    it("soma Potente e Detonante sobre a base", () => {
        const explosivo = criarItem(ItemEnum.GRANADA_DE_FRAGMENTACAO, {
            modificacoes: {
                POTENTE: 1, DETONANTE: 1, ESTABILIZADA: 2, AERODINAMICA: 3, ADESIVA: 1,
            },
        });
        const calculado = new CalculadorExplosivo(explosivo).calcular();
        expect(escreverFormula(calculado.dano!.formula)).toBe("4D12 + 18");
        expect(calculado).toMatchObject({
            alcance: AlcanceEnum.LONGO, raio: 5, dadosReacaoAlvo: -1, turnosArea: 0,
        });
        expect(calculado.teste.valor).toEqual([{ origem: "Aerodinâmica", valor: 4 }]);
    });

    it("Míssil leva as miras da Bazuca; Fumaça não causa dano", () => {
        const missil = new CalculadorExplosivo(
            criarItem(ItemEnum.MISSIL),
            criarItem(ItemEnum.BAZUCA, { modificacoes: { MIRA_LASER: 1, MIRA_DOT: 2 } }),
        ).calcular();
        expect(missil.teste.dados).toHaveLength(1);
        expect(missil.teste.valor[0].valor).toBe(4);
        expect(missil.raio).toBe(7);
        const fumaca = new CalculadorExplosivo(
            criarItem(ItemEnum.GRANADA_DE_FUMACA, { modificacoes: { PERSISTENTE: 2 } }),
        ).calcular();
        expect(fumaca).toMatchObject({ dano: null, turnosArea: 5, raio: 5 });
    });

    it("Posicionável detona a 30 m, mais 5 por empilhamento extra", () => {
        const explosivo = criarItem(ItemEnum.GRANADA_DE_MAO, { modificacoes: { POSICIONAVEL: 3 } });
        expect(new CalculadorExplosivo(explosivo).calcular()).toMatchObject({
            metrosDetonacao: 40, bonusDtPerceber: 5,
        });
        expect(new CalculadorExplosivo(criarItem(ItemEnum.GRANADA_DE_MAO)).calcular()
            .bonusDtPerceber).toBeNull();
    });

    it("aplica a condição de fábrica com o dado da base do explosivo", () => {
        const listar = (item: ItemEnum) =>
            new CalculadorExplosivo(criarItem(item)).listarCondicoes(25);
        expect(listar(ItemEnum.GRANADA_INCENDIARIA)[0])
            .toMatchObject({ dt: 25, dadoPorAcumulo: { quantidade: 1, faces: 10 } });
        expect(listar(ItemEnum.GRANADA_DE_CONGELAMENTO)[0])
            .toMatchObject({ condicao: CondicaoEnum.IMOBILIZADO, turnos: 2, dadoPorAcumulo: null });
    });

    it("o Sangramento é Físico, e as outras condições de dano são Químicas", () => {
        expect(obterTipoCondicaoDano(CondicaoEnum.SANGRAMENTO)).toBe(TipoDanoEnum.FISICO);
        for (const condicao of [
            CondicaoEnum.EM_CHAMAS, CondicaoEnum.ENVENENADO, CondicaoEnum.CORROIDO,
        ]) expect(obterTipoCondicaoDano(condicao)).toBe(TipoDanoEnum.QUIMICO);
    });

    it("cada condição de dano tem o tipo e o subtipo da tabela do livro", () => {
        const [[, ...linhas]] = lerTabelas(lerSecao("Condições de Dano"));

        const doLivro = linhas.map(([nome, tipo]) => [limparTexto(nome), limparTexto(tipo)]);
        const doMotor = CONDICOES_DANO.map((condicao) =>
            [CONDICOES[condicao].nome, nomearTipoDano(obterTipoCondicao(condicao))]);

        expect(doMotor).toEqual(doLivro);
    });

    it("uma condição que não causa dano não tem tipo", () => {
        expect(() => obterTipoCondicao(CondicaoEnum.ATORDOADO)).toThrow(RangeError);
    });
});
