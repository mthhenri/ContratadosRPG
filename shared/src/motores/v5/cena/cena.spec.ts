import { describe, expect, it } from "vitest";

import { limparTexto, lerSecao, lerTabelas, lerTexto } from "../_livro/livro";
import {
    AbordagemSocialEnum, AcaoInvestigacaoEnum, ManobraFurtivaEnum, ManobraPerseguicaoEnum,
    ModoFurtivoEnum, NivelCooperacaoEnum, RitmoPerseguicaoEnum, TipoAcaoEnum, TipoCenaEnum,
} from "../enums";
import { NOME_ATRIBUTO } from "../atributos";
import { cenaTemIniciativa } from "./cena";
import type { ConversaAvaliarDto, RodadaResistenciaFecharDto } from "./cena.dtos";
import {
    calcularBusca, calcularDadosEsconder, calcularFurtividadeInicial, calcularFurtividadeMinima,
    calcularPerdaFurtividade, calcularReservaFurtividade, calcularRuido, conseguiuObservar,
    contarAcertosBusca, contarAcertosManobra, DADOS_DO_MODO, esconderAgente, MANOBRAS_FURTIVAS,
    obterAcaoEsconder, passarFurtividade, perderFurtividade, reduzirRuido,
} from "./furtiva";
import { ACOES_INVESTIGACAO, calcularAcaoInvestigacao } from "./investigacao";
import {
    andarNaTrilha, andarPresa, avancarPerseguidor, calcularCasas, CASAS_DO_SALTO,
    MANOBRAS_PERSEGUICAO, podeSeEsconder, RITMOS,
} from "./perseguicao";
import {
    CUSTO_FORCAR, fecharRodadaResistencia, lerTesteResistencia, podeForcar,
} from "./resistencia";
import {
    avaliarConversa, calcularCooperacaoInicial, COOPERACAO_MINIMA, obterNivelCooperacao,
    podeConversar,
} from "./social";

const lerNumero = (texto: string): number => Number(texto.replace("−", "-").match(/-?\d+/)?.[0]);

describe("cenaTemIniciativa", () => {
    it("só a Investigação não tem ordem de turnos", () => {
        expect(Object.values(TipoCenaEnum).filter((tipo) => !cenaTemIniciativa(tipo)))
            .toEqual([TipoCenaEnum.INVESTIGACAO]);
    });
});

describe("investigação — livro, Investigação", () => {
    const { EXAMINAR, INTERROGAR, PESQUISAR, VASCULHAR, VIGIAR } = AcaoInvestigacaoEnum;

    it("tem as seis ações do livro, com os atributos delas", () => {
        const doLivro = lerSecao("Ações de Investigação").map(limparTexto)
            .map((linha) => /^▢ (.+) \[ (.+) \]/.exec(linha)).filter((achado) => achado !== null)
            .map(([, nome, atributos]) => [nome, atributos]);
        expect(Object.values(ACOES_INVESTIGACAO).map(({ nome, atributos }) =>
            [nome, atributos.map((atributo) => NOME_ATRIBUTO[atributo]).join(" | ")]))
            .toEqual(doLivro);
    });

    it("Vigiar leva 2 turnos, soma 2 dados e não cabe no combate", () => {
        expect(calcularAcaoInvestigacao({ acao: VIGIAR }))
            .toMatchObject({ gasta: null, turnos: 2, dados: 2 });
        expect(calcularAcaoInvestigacao({ acao: VIGIAR, emCombate: true })).toBeNull();
    });

    it("em combate, toda ação perde 1 dado, e cada uma tem o seu limite", () => {
        const emCombate = true;
        expect(calcularAcaoInvestigacao({ acao: VASCULHAR, emCombate }))
            .toMatchObject({ gasta: TipoAcaoEnum.PADRAO, dados: -1, valor: -5 });
        expect(calcularAcaoInvestigacao({ acao: VASCULHAR, emCombate, completa: true }))
            .toMatchObject({ gasta: TipoAcaoEnum.COMPLETA, dados: -1, valor: 0 });
        expect(calcularAcaoInvestigacao({ acao: PESQUISAR, emCombate }))
            .toMatchObject({ gasta: TipoAcaoEnum.TURNO, dados: -1, valor: 0 });
        expect(calcularAcaoInvestigacao({ acao: EXAMINAR, emCombate }))
            .toMatchObject({ gasta: TipoAcaoEnum.PADRAO, danoInterrompe: true });
        expect(calcularAcaoInvestigacao({ acao: INTERROGAR, emCombate, olhoClinico: true }))
            .toMatchObject({ gasta: TipoAcaoEnum.LIVRE, dados: -1 });
    });
});

describe("conversa — livro, Interação Social", () => {
    const testar = (extra: Partial<ConversaAvaliarDto>): number => avaliarConversa({
        cooperacao: 5, resultado: 15, dt: 15, ...extra,
    }).cooperacao;

    it("segue as faixas da tabela", () => {
        const [tabela] = lerTabelas(lerSecao("Nível de Cooperação"));
        const niveis = Object.values(NivelCooperacaoEnum).reverse();
        tabela.slice(1).forEach(([faixa], indice) => {
            const [numeros] = faixa.split(" — ");
            for (const valor of numeros.split(" a ").map(Number)) {
                expect(obterNivelCooperacao(valor), faixa).toBe(niveis[indice]);
            }
        });
        expect(Object.keys(COOPERACAO_MINIMA)).toHaveLength(tabela.length - 1);
        expect(Object.values(AbordagemSocialEnum))
            .toHaveLength(lerTabelas(lerSecao("Abordagens"))[0].length - 1);
    });

    it("sobe ou desce 1, ou 2 no crítico e por 10 ou mais", () => {
        expect(testar({})).toBe(6);
        expect(testar({ critico: true })).toBe(7);
        expect(testar({ resultado: 24 })).toBe(6);
        expect(testar({ resultado: 25 })).toBe(7);
        expect(testar({ resultado: 14 })).toBe(4);
        expect(testar({ resultado: 6 })).toBe(4);
        expect(testar({ resultado: 5 })).toBe(3);
        expect(testar({ resultado: 14, critico: true })).toBe(4);
    });

    it("fica entre 0 e 10, e em 0 a conversa acaba", () => {
        expect(testar({ cooperacao: 9, critico: true })).toBe(10);
        expect(avaliarConversa({ cooperacao: 1, resultado: 2, dt: 15 })).toEqual({
            cooperacao: 0, nivel: NivelCooperacaoEnum.HOSTIL, responde: false, encerrada: true,
        });
    });

    it("Boa Impressão começa 2 acima e nunca perde mais de 1; Eloquência apaga a falha", () => {
        expect(calcularCooperacaoInicial(3, true)).toBe(5);
        expect(calcularCooperacaoInicial(9, true)).toBe(10);
        expect(testar({ resultado: 1, boaImpressao: true })).toBe(4);
        expect(testar({ resultado: 1, falhaIgnorada: true })).toBe(5);
    });

    it("com quem começou Hostil, cada um tenta uma vez; Autoridade que falhou não volta", () => {
        const { AUTORIDADE, EMPATIA } = AbordagemSocialEnum;
        expect(podeConversar({ cooperacao: 0 })).toBe(false);
        expect(podeConversar({ cooperacao: 0, comecouHostil: true })).toBe(true);
        expect(podeConversar({ cooperacao: 0, comecouHostil: true, jaTentou: true })).toBe(false);
        const falharam = [AUTORIDADE, EMPATIA];
        expect(podeConversar({ cooperacao: 4, abordagem: AUTORIDADE, falharam })).toBe(false);
        expect(podeConversar({ cooperacao: 4, abordagem: EMPATIA, falharam })).toBe(true);
    });
});

describe("cena furtiva — livro, Cena Furtiva", () => {
    const { CAUTELOSO, DESCUIDADO, NORMAL } = ModoFurtivoEnum;
    const { DISTRAIR, ISCA, OBSERVAR } = ManobraFurtivaEnum;

    it("a Furtividade começa entre Destreza × 5 + 10 e 100", () => {
        expect(calcularFurtividadeInicial({ destreza: 4, rolado: 12 })).toBe(30);
        expect(calcularFurtividadeInicial({ destreza: 4, rolado: 72 })).toBe(72);
        expect(calcularFurtividadeMinima({ destreza: 4, esconderijo: true })).toBe(50);
        expect(calcularFurtividadeMinima({ destreza: 9, esconderijo: true })).toBe(55);
    });

    it("a reserva é a Destreza, e Esconder-se a gasta", () => {
        expect(calcularReservaFurtividade(-1)).toBe(0);
        expect(calcularDadosEsconder({ reserva: 3 })).toBe(1);
        expect(calcularDadosEsconder({ reserva: 3, camuflagemRapida: true })).toBe(2);
        expect(calcularDadosEsconder({ reserva: 1, camuflagemRapida: true })).toBe(1);
        expect(calcularDadosEsconder({ reserva: 0 })).toBe(0);
        expect(calcularDadosEsconder({ reserva: 0, sombraExtra: true })).toBe(1);
        expect(esconderAgente({ furtividade: 95, reserva: 2, rolados: [8] }))
            .toEqual({ furtividade: 100, reserva: 1 });
        expect(esconderAgente({ furtividade: 40, reserva: 0, rolados: [8] }))
            .toEqual({ furtividade: 48, reserva: 0 });
        expect(obterAcaoEsconder()).toBe(TipoAcaoEnum.PADRAO);
        expect(obterAcaoEsconder(true)).toBe(TipoAcaoEnum.MOVIMENTO);
    });

    it("cada modo tem os dados e o Ruído da tabela", () => {
        const [tabela] = lerTabelas(lerSecao("Agir em Silêncio"));
        Object.values(ModoFurtivoEnum).forEach((modo, indice) => {
            const [, teste, ruido] = tabela[indice + 1];
            expect(DADOS_DO_MODO[modo]).toBe(teste === "normal" ? 0 : lerNumero(teste));
            expect(calcularRuido({ modo, resultado: 9, dt: 15 }))
                .toBe(ruido === "nenhum" ? 0 : lerNumero(ruido));
        });
        expect(calcularRuido({ modo: NORMAL, resultado: 15, dt: 15 })).toBe(0);
        expect(calcularRuido({ modo: DESCUIDADO, resultado: 30, dt: 15 })).toBe(2);
        expect(calcularRuido({ modo: CAUTELOSO, resultado: 1, dt: 15 })).toBe(0);
        const passos = { modo: NORMAL, dt: 15, passosFurtivos: true };
        expect(calcularRuido({ ...passos, resultado: 10 })).toBe(0);
        expect(calcularRuido({ ...passos, resultado: 9 })).toBe(1);
    });

    it("a Busca rola 1D100, e mais um a cada 3 de Ruído, com a sobra para depois", () => {
        expect([0, 2, 3, 5, 7].map(calcularBusca)).toEqual([
            { dados: 1, sobra: 0 }, { dados: 1, sobra: 2 }, { dados: 2, sobra: 0 },
            { dados: 2, sobra: 2 }, { dados: 3, sobra: 1 },
        ]);
        expect(contarAcertosBusca([80, 45, 44], 45)).toBe(1);
        expect(contarAcertosBusca([80, 46], 45)).toBe(2);
    });

    it("Observar corta a perda para cima, e Prender o Fôlego, um acerto para baixo", () => {
        const perder = (acertos: number, extra = {}): number =>
            calcularPerdaFurtividade({ acertos, perdaPorAcerto: 9, ...extra });
        expect(perder(2)).toBe(18);
        expect(perder(2, { observada: true })).toBe(10);
        expect(perder(2, { comFolego: 1 })).toBe(13);
        expect(perder(1, { observada: true, comFolego: 1 })).toBe(2);
        expect(perder(0, { comFolego: 1 })).toBe(0);
        expect(perderFurtividade(20, 18)).toEqual({ furtividade: 2, encontrado: false });
        expect(perderFurtividade(18, 18)).toEqual({ furtividade: 0, encontrado: true });
        expect([3, 4].map((sucessos) => conseguiuObservar(sucessos, 4))).toEqual([false, true]);
    });

    it("as manobras custam o da tabela e tiram o Ruído dela", () => {
        const [tabela] = lerTabelas(lerSecao("Manobras de Furtividade"));
        const acoes: Readonly<Record<string, TipoAcaoEnum | null>> = {
            "a do Esconder-se": null, Reação: TipoAcaoEnum.REACAO,
            Padrão: TipoAcaoEnum.PADRAO, Movimento: TipoAcaoEnum.MOVIMENTO,
        };
        expect(Object.values(MANOBRAS_FURTIVAS).map(({ nome, custo, acao }) =>
            [nome, custo, acao])).toEqual(tabela.slice(1).map(([nome, custo, acao]) =>
            [nome, custo === "—" ? 0 : lerNumero(custo), acoes[acao.split(" · ")[0]]]));
        for (const [nome, , , efeito] of tabela.slice(1)) {
            const manobra = Object.values(MANOBRAS_FURTIVAS).find((uma) => uma.nome === nome);
            const tira = /Tira (\d) do Ruído/.exec(efeito)?.[1];
            expect(manobra?.tiraRuido).toBe(tira === undefined ? undefined : Number(tira));
        }
        expect(reduzirRuido(6, [ISCA, DISTRAIR])).toBe(1);
        expect(reduzirRuido(2, [ISCA, OBSERVAR])).toBe(0);
        expect(contarAcertosManobra(ISCA, true)).toBe(1);
        expect(contarAcertosManobra(DISTRAIR)).toBe(1);
        expect(contarAcertosManobra(DISTRAIR, true)).toBe(0);
        expect(contarAcertosManobra(OBSERVAR)).toBe(0);
    });

    it("Puxar para a Sombra passa até 10, sem estourar nenhum dos dois", () => {
        expect(passarFurtividade({ de: 50, para: 20, pontos: 15 })).toEqual({ de: 40, para: 30 });
        expect(passarFurtividade({ de: 6, para: 20, pontos: 10 })).toEqual({ de: 0, para: 26 });
        expect(passarFurtividade({ de: 50, para: 96, pontos: 10 })).toEqual({ de: 46, para: 100 });
    });
});

describe("perseguição — livro, Cena de Perseguição", () => {
    const { DESESPERADO, NORMAL } = RitmoPerseguicaoEnum;

    it("cada ritmo anda as casas da tabela", () => {
        const [tabela] = lerTabelas(lerSecao("Ritmo"));
        Object.values(RITMOS).forEach(({ nome, dados, sucesso, falha }, indice) => {
            const [ritmo, teste, passou, falhou] = tabela[indice + 1];
            expect(ritmo).toBe(nome);
            expect(dados).toBe(teste.includes("dado") ? lerNumero(teste) : 0);
            expect(sucesso).toBe(lerNumero(passou));
            expect(falha).toBe(falhou === "não anda" ? 0 : lerNumero(falhou));
        });
        expect(calcularCasas({ ritmo: DESESPERADO, passou: true, critico: true })).toBe(4);
    });

    it("as manobras e o Medo mudam as casas", () => {
        const [tabela] = lerTabelas(lerSecao("Manobras de Perseguição"));
        expect(Object.values(ManobraPerseguicaoEnum).map((manobra) => {
            const { nome, custo } = MANOBRAS_PERSEGUICAO[manobra];
            return [nome, custo];
        })).toEqual(tabela.slice(1).map(([nome, custo]) => [nome, lerNumero(custo)]));
        const falhou = { ritmo: DESESPERADO, passou: false };
        expect(calcularCasas(falhou)).toBe(0);
        expect(calcularCasas({ ...falhou, segundoFolego: true })).toBe(1);
        expect(calcularCasas({ ...falhou, extras: 1 })).toBe(1);
        expect(calcularCasas({ ritmo: NORMAL, passou: false, dianteDoMedo: true })).toBe(0);
    });

    it("ninguém passa direto pelo Medo, e passar da última casa é escapar", () => {
        const trilha = { posicao: 2, ultimaCasa: 8, casasDeMedo: [4, 6] };
        expect(andarNaTrilha({ ...trilha, casas: 3 })).toEqual({ posicao: 3, escapou: false });
        expect(andarNaTrilha({ ...trilha, posicao: 3, casas: 3 }).posicao).toBe(3);
        expect(andarNaTrilha({ ...trilha, posicao: 3, casas: 3, venceuMedo: true }).posicao)
            .toBe(5);
        expect(andarNaTrilha({ ...trilha, posicao: 6, casas: 2 }))
            .toEqual({ posicao: 8, escapou: false });
        expect(andarNaTrilha({ ...trilha, posicao: 6, casas: 4 }))
            .toEqual({ posicao: 9, escapou: true });
        expect(andarNaTrilha({ ...trilha, casas: CASAS_DO_SALTO }).posicao).toBe(3);
    });

    it("quem persegue para no primeiro que alcança", () => {
        expect(avancarPerseguidor({ posicao: 1, passo: 3, agentes: [6, 3, 4] }))
            .toEqual({ posicao: 3, alcancou: true });
        expect(avancarPerseguidor({ posicao: 1, passo: 3, agentes: [5] }))
            .toEqual({ posicao: 4, alcancou: false });
        expect(avancarPerseguidor({ posicao: 1, passo: 3, atrapalharam: 1, agentes: [4] }))
            .toEqual({ posicao: 3, alcancou: false });
        expect(avancarPerseguidor({ posicao: 1, passo: 1, atrapalharam: 3, agentes: [4] }).posicao)
            .toBe(1);
    });

    it("na Caça, a presa anda o passo dela; no esconderijo, a distância é 2", () => {
        expect(andarPresa({ posicao: 5, passo: 2, ultimaCasa: 8, atrapalharam: 1 }))
            .toEqual({ posicao: 6, escapou: false });
        expect(andarPresa({ posicao: 7, passo: 2, ultimaCasa: 8 }).escapou).toBe(true);
        expect(podeSeEsconder({ posicao: 5, perseguidor: 3 })).toBe(true);
        expect(podeSeEsconder({ posicao: 5, perseguidor: 4 })).toBe(false);
        const chegou = { posicao: 5, perseguidor: 1, acabouDeChegar: true };
        expect(podeSeEsconder(chegou)).toBe(false);
        expect(podeSeEsconder({ ...chegou, gatuno: true })).toBe(true);
    });
});

describe("resistência — livro, Cena de Resistência", () => {
    const fechar = (extra: Partial<RodadaResistenciaFecharDto>) => fecharRodadaResistencia({
        progresso: 0, objetivo: 9, dificuldade: 15, rodada: 1, prazo: 5, resultados: [], ...extra,
    });

    it("soma o Progresso da tabela", () => {
        const [tabela] = lerTabelas(lerSecao("Os Testes"));
        const ganhos = tabela.slice(1).map(([, valor]) => (valor === "nada" ? 0 : lerNumero(valor)));
        expect((["CRITICO", "SUCESSO", "FALHA"] as const).map((resultado) =>
            fechar({ resultados: [resultado] }).progresso)).toEqual(ganhos);
        expect(lerTesteResistencia({ resultado: 14, dt: 15, critico: true })).toBe("FALHA");
        expect(lerTesteResistencia({ resultado: 22, dt: 15, critico: true })).toBe("CRITICO");
        expect(lerTesteResistencia({ resultado: 15, dt: 15 })).toBe("SUCESSO");
    });

    it("a dificuldade sobe 2 quando metade do grupo falha", () => {
        const { dificuldade } = fechar({ resultados: ["FALHA", "FALHA", "SUCESSO", "SUCESSO"] });
        expect(dificuldade).toBe(17);
        expect(fechar({ resultados: ["FALHA", "OUTRA_ACAO", "SUCESSO"] }).dificuldade).toBe(15);
        expect(fechar({ resultados: ["OUTRA_ACAO", "FALHA"] }).dificuldade).toBe(17);
    });

    it("acaba no Objetivo ou no Prazo, e o Objetivo vem antes", () => {
        expect(fechar({}).situacao).toBe("SEGUE");
        expect(fechar({ rodada: 5 }).situacao).toBe("PRAZO_ACABOU");
        expect(fechar({ rodada: 5, progresso: 8, resultados: ["SUCESSO"] }).situacao)
            .toBe("CONSEGUIU");
    });

    it("Forçar custa o do livro, vale até 5 de falta e uma vez por cena", () => {
        expect(lerTexto("Forçar")).toContain(`gastar ${CUSTO_FORCAR} E`);
        expect(podeForcar({ resultado: 10, dt: 15 })).toBe(true);
        expect(podeForcar({ resultado: 9, dt: 15 })).toBe(false);
        expect(podeForcar({ resultado: 15, dt: 15 })).toBe(false);
        expect(podeForcar({ resultado: 14, dt: 15 }, true)).toBe(false);
    });
});
