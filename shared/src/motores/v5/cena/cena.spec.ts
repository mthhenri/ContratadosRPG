import { describe, expect, it } from "vitest";

import { limparTexto, lerSecao, lerTabelas, lerTexto } from "../_livro/livro";
import {
    AbordagemSocialEnum, AcaoInvestigacaoEnum, HabilidadeEnum, ManobraFurtivaEnum,
    ManobraPerseguicaoEnum, ModoFurtivoEnum, NivelCooperacaoEnum, RitmoPerseguicaoEnum,
    TipoAcaoEnum, TipoCenaEnum,
} from "../enums";
import { NOME_ATRIBUTO } from "../atributos";
import { calcularBusca, CalculadorBusca, contarAcertosBusca } from "./calculador-busca";
import {
    CalculadorConversa, calcularCooperacaoInicial, COOPERACAO_MINIMA, obterNivelCooperacao,
    type TesteConversa,
} from "./calculador-conversa";
import { CalculadorFurtividade } from "./calculador-furtividade";
import {
    avancarPerseguidor, CalculadorPerseguicao, contarCasas, podeEsconder,
} from "./calculador-perseguicao";
import {
    CalculadorResistencia, CUSTO_FORCAR, lerTesteResistencia, podeForcar, type RodadaResistencia,
} from "./calculador-resistencia";
import { cenaTemIniciativa } from "./cena";
import { DADOS_DO_MODO, MANOBRAS_FURTIVAS } from "./furtiva.dados";
import {
    conseguiuObservar, contarAcertosManobra, esconderAgente, passarFurtividade, perderFurtividade,
    reduzirRuido,
} from "./furtividade";
import { ACOES_INVESTIGACAO, calcularAcaoInvestigacao } from "./investigacao";
import { CASAS_DO_SALTO, MANOBRAS_PERSEGUICAO, RITMOS } from "./perseguicao.dados";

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
    const testar = (extra: Partial<TesteConversa>, cooperacao = 5): number =>
        new CalculadorConversa({ cooperacao }).avaliarTeste({
            resultado: 15, dt: 15, ...extra,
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
        expect(testar({ critico: true }, 9)).toBe(10);
        const quaseHostil = new CalculadorConversa({ cooperacao: 1 });
        expect(quaseHostil.avaliarTeste({ resultado: 2, dt: 15 })).toEqual({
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
        expect(new CalculadorConversa({ cooperacao: 0 }).podeTentar()).toBe(false);
        const hostil = new CalculadorConversa({ cooperacao: 0, comecouHostil: true });
        expect(hostil.podeTentar()).toBe(true);
        expect(hostil.podeTentar(undefined, true)).toBe(false);
        const falharam = [AUTORIDADE, EMPATIA];
        const neutro = new CalculadorConversa({ cooperacao: 4, falharam });
        expect(neutro.podeTentar(AUTORIDADE)).toBe(false);
        expect(neutro.podeTentar(EMPATIA)).toBe(true);
    });
});

describe("cena furtiva — livro, Cena Furtiva", () => {
    const { CAUTELOSO, DESCUIDADO, NORMAL } = ModoFurtivoEnum;
    const { DISTRAIR, ISCA, OBSERVAR } = ManobraFurtivaEnum;
    const criar = (destreza: number, ...habilidades: readonly HabilidadeEnum[]) =>
        new CalculadorFurtividade({ destreza, habilidades });

    it("a Furtividade começa entre Destreza × 5 + 10 e 100", () => {
        expect(criar(4).calcularInicial(12)).toBe(30);
        expect(criar(4).calcularInicial(72)).toBe(72);
        expect(criar(4).calcularMinima(true)).toBe(50);
        expect(criar(9).calcularMinima(true)).toBe(55);
    });

    it("a reserva é a Destreza, e Esconder-se a gasta", () => {
        const camuflado = criar(0, HabilidadeEnum.CAMUFLAGEM_RAPIDA);
        expect(criar(-1).calcularReserva()).toBe(0);
        expect(criar(0).contarDadosEsconder(3)).toBe(1);
        expect(camuflado.contarDadosEsconder(3)).toBe(2);
        expect(camuflado.contarDadosEsconder(1)).toBe(1);
        expect(criar(0).contarDadosEsconder(0)).toBe(0);
        expect(criar(0).contarDadosEsconder(0, true)).toBe(1);
        expect(esconderAgente({ furtividade: 95, reserva: 2, rolados: [8] }))
            .toEqual({ furtividade: 100, reserva: 1 });
        expect(esconderAgente({ furtividade: 40, reserva: 0, rolados: [8] }))
            .toEqual({ furtividade: 48, reserva: 0 });
        expect(criar(0).obterAcaoEsconder()).toBe(TipoAcaoEnum.PADRAO);
        expect(criar(0, HabilidadeEnum.GATUNO).obterAcaoEsconder())
            .toBe(TipoAcaoEnum.MOVIMENTO);
    });

    it("cada modo tem os dados e o Ruído da tabela", () => {
        const [tabela] = lerTabelas(lerSecao("Agir em Silêncio"));
        Object.values(ModoFurtivoEnum).forEach((modo, indice) => {
            const [, teste, ruido] = tabela[indice + 1];
            expect(DADOS_DO_MODO[modo]).toBe(teste === "normal" ? 0 : lerNumero(teste));
            expect(criar(0).calcularRuido(modo, { resultado: 9, dt: 15 }))
                .toBe(ruido === "nenhum" ? 0 : lerNumero(ruido));
        });
        expect(criar(0).calcularRuido(NORMAL, { resultado: 15, dt: 15 })).toBe(0);
        expect(criar(0).calcularRuido(DESCUIDADO, { resultado: 30, dt: 15 })).toBe(2);
        expect(criar(0).calcularRuido(CAUTELOSO, { resultado: 1, dt: 15 })).toBe(0);
        const passos = criar(0, HabilidadeEnum.PASSOS_FURTIVOS);
        expect(passos.calcularRuido(NORMAL, { resultado: 10, dt: 15 })).toBe(0);
        expect(passos.calcularRuido(NORMAL, { resultado: 9, dt: 15 })).toBe(1);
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
        const perder = (
            acertos: number, { comFolego = 0, observada = false } = {},
        ): number => new CalculadorBusca({ perdaPorAcerto: 9, observada })
            .calcularPerda(acertos, comFolego);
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
        expect(contarCasas({ ritmo: DESESPERADO, passou: true, critico: true })).toBe(4);
    });

    it("as manobras e o Medo mudam as casas", () => {
        const [tabela] = lerTabelas(lerSecao("Manobras de Perseguição"));
        expect(Object.values(ManobraPerseguicaoEnum).map((manobra) => {
            const { nome, custo } = MANOBRAS_PERSEGUICAO[manobra];
            return [nome, custo];
        })).toEqual(tabela.slice(1).map(([nome, custo]) => [nome, lerNumero(custo)]));
        const falhou = { ritmo: DESESPERADO, passou: false };
        expect(contarCasas(falhou)).toBe(0);
        expect(contarCasas({ ...falhou, segundoFolego: true })).toBe(1);
        expect(contarCasas({ ...falhou, extras: 1 })).toBe(1);
        expect(contarCasas({ ritmo: NORMAL, passou: false, dianteMedo: true })).toBe(0);
    });

    it("ninguém passa direto pelo Medo, e passar da última casa é escapar", () => {
        const trilha = new CalculadorPerseguicao({ ultimaCasa: 8, casasMedo: [4, 6] });
        expect(trilha.andarAgente(2, 3)).toEqual({ posicao: 3, escapou: false });
        expect(trilha.andarAgente(3, 3).posicao).toBe(3);
        expect(trilha.andarAgente(3, 3, true).posicao).toBe(5);
        expect(trilha.andarAgente(6, 2)).toEqual({ posicao: 8, escapou: false });
        expect(trilha.andarAgente(6, 4)).toEqual({ posicao: 9, escapou: true });
        expect(trilha.andarAgente(2, CASAS_DO_SALTO).posicao).toBe(3);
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
        const caca = new CalculadorPerseguicao({ ultimaCasa: 8 });
        expect(caca.andarPresa({ posicao: 5, passo: 2, atrapalharam: 1 }))
            .toEqual({ posicao: 6, escapou: false });
        expect(caca.andarPresa({ posicao: 7, passo: 2 }).escapou).toBe(true);
        expect(podeEsconder({ posicao: 5, perseguidor: 3 })).toBe(true);
        expect(podeEsconder({ posicao: 5, perseguidor: 4 })).toBe(false);
        const chegou = { posicao: 5, perseguidor: 1, acabouChegar: true };
        expect(podeEsconder(chegou)).toBe(false);
        expect(podeEsconder({ ...chegou, gatuno: true })).toBe(true);
    });
});

describe("resistência — livro, Cena de Resistência", () => {
    const fechar = (extra: Partial<RodadaResistencia>) =>
        new CalculadorResistencia({ objetivo: 9, prazo: 5 }).fecharRodada({
            progresso: 0, dificuldade: 15, rodada: 1, resultados: [], ...extra,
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
