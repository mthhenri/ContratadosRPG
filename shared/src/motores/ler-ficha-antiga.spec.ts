import { describe, expect, it } from "vitest";
import type { FichaJogadorDadosDto } from "../dtos/ficha";
import {
    ArquetipoEnum, ClasseEnum, FichaLeituraParteEnum, FragmentoModuloEnum, FragmentoTipoEnum,
    HabilidadeCategoriaEnum, ItemCategoriaEnum, ModificacaoEfeitoTipoEnum, PersonalidadeEstagioEnum,
    SeveridadeLesaoEnum, TipoDanoEnum,
} from "../enums";
import { lerFichaAntiga } from "./ler-ficha-antiga";
import { calcularDerivados, calcularStatsEfetivos } from "./v4/agente";

const item = (campos: object) => ({
    custo: 0, peso: 1, quantidade: 1, guardada: false, modificacoes: [], ...campos,
}) as unknown as FichaJogadorDadosDto["inventario"]["itens"][number];

/** Um agente inventado, com um pouco de cada coisa. */
const DADOS: FichaJogadorDadosDto = {
    classe: ClasseEnum.COMBATENTE,
    arquetipo: ArquetipoEnum.MERCENARIO,
    nivel: 7,
    prestigio: 40,
    atributos: {
        destreza: 2, forca: 3, luta: 1, pontaria: 6, vigor: 3, intelecto: 1, medicina: 0,
        sentidos: 2, social: 1, vontade: 2,
    },
    maestria: "pontaria",
    dinheiro: 12500,
    estado: {
        vidaAtual: 20, energiaAtual: -3, vidaMaxima: 61, energiaMaxima: 40,
        sequelas: [{ nome: "Tremor", descricao: "Nas mãos." }],
        traumas: [{ nome: "Escuro", tratado: true }],
        lesoes: [{
            atributo: "vigor", pontos: 1, severidade: SeveridadeLesaoEnum.LEVE, permanente: true,
        }],
    },
    derivados: { defesa: 19, esquiva: undefined, resistencias: { [TipoDanoEnum.QUIMICO]: 2 } },
    habilidades: [{
        nome: "Mira Firme", categoria: HabilidadeCategoriaEnum.ARQUETIPO, custoEnergia: 3,
        descricao: "Um efeito.", origem: ArquetipoEnum.MERCENARIO,
    }, {
        nome: "Inventada", categoria: HabilidadeCategoriaEnum.UNICA, custoEnergia: null,
        descricao: "Outro efeito.",
    }],
    inventario: {
        itens: [
            item({
                nome: "Pistola", apelido: "Companheira", categoria: ItemCategoriaEnum.ARMAS_DE_FOGO,
                equipado: true, modificacoes: [{ nome: "Potência", empilhamentos: 2 }, {
                    nome: "Da mesa", empilhamentos: 1, descricao: "Brilha.",
                    efeitos: [{ tipo: ModificacaoEfeitoTipoEnum.DANO_FIXO, valor: 4 }],
                }],
            }),
            item({ nome: "Pochete", id: "p", categoria: ItemCategoriaEnum.ARMAZENAMENTO }),
            item({
                nome: "Bandagem", quantidade: 3, containerId: "p",
                categoria: ItemCategoriaEnum.MEDICINAL,
            }),
            item({
                nome: "Osso", modulo: FragmentoModuloEnum.IV, descricao: "Frio.",
                categoria: ItemCategoriaEnum.FRAGMENTO_POTENCIALIZADOR,
            }),
        ],
        amplificadores: [{ nome: "Defesa", empilhamentos: 2 }],
    },
    rolagens: [{
        nome: "Tiro", formula: "PONd20kh1", seguintes: [{ nome: "Dano", formula: "2d8" }],
    }],
    combos: [{ nome: "Abertura", passos: [{ nome: "Primeiro", rolagemNome: "Tiro" }] }],
    fragmentosConsumidos: [{
        modulo: FragmentoModuloEnum.V, bonusEscolhido: "+1 em Defesa", atributoEscolhido: null,
        opcao: {} as never, deltaEnergiaMaxima: 0,
        item: item({ nome: "Dente", categoria: ItemCategoriaEnum.FRAGMENTO_POTENCIALIZADOR }),
    }],
    identidade: {
        personalidade: "Teimoso",
        origem: {
            nome: "Mecânico", descricao: "Uma oficina.",
            formacao: [{ bonus: null, parametro: null, texto: "+1 dado em Força" }],
            especialidade: { gatilho: "Diante de um motor", efeito: "+2 no teste" },
            saberDeCampo: "Motores",
        },
        habilidade: {
            ativa: PersonalidadeEstagioEnum.FORTIFICACAO_1,
            base: { descricao: "Insiste.", custoEnergia: 2 },
            fortificacao1: { descricao: "Insiste mais.", custoEnergia: 0 },
            fortificacao2: null,
        },
    },
    historia: "Uma história.",
    anotacoes: " ",
};

const ler = (dados: FichaJogadorDadosDto = DADOS) => {
    const partes = lerFichaAntiga(dados);
    const secoes = partes.flatMap((parte) => parte.secoes);
    const achar = (titulo: string) => secoes.find((secao) => secao.titulo === titulo);
    return {
        partes, achar,
        numeros: (titulo: string) => Object.fromEntries(
            achar(titulo)!.numeros.map(({ nome, valor }) => [nome, valor]),
        ),
    };
};

describe("ler uma ficha da 4.1.4 ao lado da cópia (m14-03)", () => {
    it("devolve as quatro partes, só com as seções que têm algo", () => {
        const { partes } = ler();
        expect(partes.map(({ parte, secoes }) => [parte, secoes.map(({ titulo }) => titulo)]))
            .toEqual([
                [FichaLeituraParteEnum.AGENTE, [
                    "Carreira", "Atributos", "Números", "Resistências", "Lesões", "Sequelas",
                    "Traumas",
                ]],
                [FichaLeituraParteEnum.HABILIDADES, ["Habilidades", "Rolagens salvas", "Combos"]],
                [FichaLeituraParteEnum.INVENTARIO, [
                    "Armas de Fogo", "Armazenamento", "Medicinal", "Fragmento Potencializador",
                    "Amplificadores", "Fragmentos consumidos",
                ]],
                [FichaLeituraParteEnum.HISTORIA, ["Personalidade", "Origem", "História"]],
            ]);
    });

    it("usa os nomes da 4.1.4", () => {
        expect(ler().numeros("Carreira")).toEqual({
            Classe: "Combatente", Arquétipo: "Mercenário", Nível: "7", Prestígio: "40",
            Patente: "Força Tarefa Especial", Dinheiro: "D$ 12.500",
        });
    });

    it("mostra o atributo de agora, com o de antes da lesão, e a Maestria", () => {
        const { achar, numeros } = ler();
        expect(numeros("Atributos")).toMatchObject({ Vigor: "2 (era 3)", Pontaria: "6" });
        expect(achar("Atributos")!.texto).toBe("Maestria em Pontaria.");
        expect(achar("Lesões")!.itens[0]).toMatchObject({
            nome: "Lesão Leve", etiqueta: "Permanente", valor: "−1 Vigor",
        });
    });

    it("o número gravado vence a conta, e o que falta sai dela", () => {
        const { atributos, classe, estado, habilidades, inventario, nivel } = DADOS;
        const derivados = calcularDerivados(classe, nivel, atributos, habilidades);
        const { bloqueio, esquiva } = calcularStatsEfetivos({
            classe, nivel, atributos, habilidades, estado, ...inventario,
            derivados: { ...derivados, defesa: 19 },
        });
        expect(ler().numeros("Números")).toMatchObject({
            Vida: "20/61", Energia: "-3/40", Defesa: "21", Esquiva: String(esquiva),
            Bloqueio: String(bloqueio), Percepção: `${derivados.percepcao} m`,
            Proficiência: `+${derivados.proficiencia}`,
        });
    });

    it("o Civil não ganha os números que a classe não tem", () => {
        const numeros = ler({
            ...DADOS, classe: ClasseEnum.CIVIL, arquetipo: null, derivados: undefined,
        }).numeros("Números");
        expect(numeros).not.toHaveProperty("Defesa");
        expect(numeros).not.toHaveProperty("Proficiência");
    });

    it("escreve a habilidade com a origem e o custo", () => {
        expect(ler().achar("Habilidades")!.itens).toMatchObject([
            { nome: "Mira Firme", etiqueta: "Arquétipo · Mercenário", valor: "3 E" },
            { nome: "Inventada", etiqueta: "Única", valor: "X E", texto: "Outro efeito." },
        ]);
    });

    it("escreve o item com o nome dado, os números já modificados e cada modificação", () => {
        const [arma] = ler().achar("Armas de Fogo")!.itens;
        expect(arma).toMatchObject({ nome: "Companheira", etiqueta: "Pistola · Equipado" });
        // A Potência soma 4, e a da mesa, mais 4.
        expect(arma.resumo).toMatch(/D\d.*\+8/);
        expect(arma.detalhes).toHaveLength(2);
        expect(arma.detalhes[0]).toBe("Potência ×2: +4 de dano");
        expect(arma.detalhes[1]).toBe("Da mesa: +4 de dano · Brilha.");
    });

    it("diz a quantidade, onde está guardado e o Módulo do fragmento", () => {
        const { achar } = ler();
        expect(achar("Medicinal")!.itens[0]).toMatchObject({ valor: "×3", etiqueta: "Em Pochete" });
        expect(achar("Fragmento Potencializador")!.itens[0])
            .toMatchObject({ nome: "Osso", etiqueta: "Módulo IV", texto: "Frio." });
        expect(achar("Amplificadores")!.itens[0].valor).toBe("×2");
        expect(achar("Fragmentos consumidos")!.itens[0]).toMatchObject({ texto: "+1 em Defesa" });
    });

    it("escreve a modificação que veio de um Fragmento acoplado", () => {
        const { itens } = DADOS.inventario;
        const detalhes = ler({ ...DADOS, inventario: { ...DADOS.inventario, itens: [{
            ...itens[0], modificacoes: [{
                nome: "Osso", empilhamentos: 1,
                origemFragmento: {
                    tipo: FragmentoTipoEnum.POTENCIALIZADOR, modulo: FragmentoModuloEnum.IV,
                },
                efeitos: [{ tipo: ModificacaoEfeitoTipoEnum.BONUS_TESTE, valor: 1 }],
            }],
        }] } }).achar("Armas de Fogo")!.itens[0].detalhes;
        expect(detalhes).toEqual(["Osso (Fragmento IV): +1 dado nos testes"]);
    });

    it("escreve a Personalidade com os estágios e a Origem inteira", () => {
        const { achar } = ler();
        expect(achar("Personalidade")).toMatchObject({
            texto: "Teimoso",
            itens: [
                { nome: "Base", valor: "2 E", etiqueta: "" },
                { nome: "1ª Fortificação", valor: "0 E", etiqueta: "Em uso" },
            ],
        });
        expect(achar("Origem")!.itens.map(({ nome, texto, detalhes }) =>
            [nome, texto || detalhes.join()])).toEqual([
            ["Mecânico", "Uma oficina."], ["Formação", "+1 dado em Força"],
            ["Especialidade", "Diante de um motor · +2 no teste"], ["Saber de Campo", "Motores"],
        ]);
    });

    it("lê uma ficha dos primeiros tempos, sem os campos que vieram depois", () => {
        const { classe, arquetipo, nivel, prestigio, atributos } = DADOS;
        const { partes, numeros } = ler({
            classe, arquetipo, nivel, prestigio, atributos, maestria: null, habilidades: [],
            estado: { vidaAtual: 1, energiaAtual: 1, sequelas: [], traumas: [], lesoes: [] },
            inventario: { itens: [], amplificadores: [] },
        });
        expect(numeros("Carreira").Dinheiro).toBe("D$ 0");
        expect(partes.map(({ secoes }) => secoes.length)).toEqual([3, 0, 0, 0]);
    });
});
