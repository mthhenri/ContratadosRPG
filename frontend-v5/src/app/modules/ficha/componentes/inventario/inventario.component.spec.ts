import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import {
  AtributoEnum, HabilidadeEnum, ItemEnum, NumeroAgenteEnum, PatenteEnum, SubtipoDanoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import { criarFichaVazia, type AgenteItemDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { JogoAgente } from "../../jogo-agente";
import { montarParte, type FichaDeTeste } from "../../testing/ficha-de-teste";
import { Inventario } from "./inventario.component";

const ATRIBUTOS = {
  ...criarFichaVazia("").escolhas.atributos,
  [AtributoEnum.FORCA]: 2, [AtributoEnum.LUTA]: 2, [AtributoEnum.INTELECTO]: 2,
};

function criar(id: string, item: ItemEnum, parcial: Partial<AgenteItemDto> = {}): AgenteItemDto {
  return { id, item, quantidade: 1, modificacoes: {}, emUso: false, ...parcial };
}

const amuleto: AgenteItemDto = {
  id: "x", quantidade: 1, modificacoes: {}, emUso: true,
  personalizado: {
    nome: "Amuleto", texto: "Quente ao toque.", peso: 0.5, custo: 100,
    bonus: [{ numero: NumeroAgenteEnum.DEFESA, valor: 2 }],
  },
};

function montar(itens: readonly AgenteItemDto[] = [], dados: FichaDeTeste = {}) {
  const parte = montarParte(Inventario, {
    ...dados,
    escolhas: { atributos: ATRIBUTOS, itens, ...dados.escolhas },
    estado: { dinheiro: 1000, ...dados.estado },
  });
  const { raiz, tela } = parte;
  return {
    ...parte,
    texto: (seletor = ".inventario") =>
      raiz.querySelector(seletor)?.textContent?.replace(/\s+/g, " ").trim() ?? "",
    linhas: () => [...raiz.querySelectorAll(".inventario__linha")].map((linha) => [
      linha.querySelector(".inventario__nome")!.textContent,
      linha.querySelector(".inventario__onde")!.textContent,
    ]),
    /** Toca na linha do item, que abre com o que ele faz e as ações. */
    abrir: (nome: string) => {
      [...raiz.querySelectorAll<HTMLButtonElement>(".inventario__linha")]
        .find((linha) => linha.querySelector(".inventario__nome")!.textContent === nome)!.click();
      tela.detectChanges();
    },
    /** Editar ou Excluir, no menu do item aberto. */
    acionar: (nome: string, acao: "Editar" | "Excluir") => {
      [...raiz.querySelectorAll<HTMLButtonElement>(".inventario__linha")]
        .filter((linha) => linha.getAttribute("aria-expanded") !== "true")
        .find((linha) => linha.querySelector(".inventario__nome")!.textContent === nome)?.click();
      tela.detectChanges();
      raiz.querySelector<HTMLButtonElement>(`[aria-label="Ações de ${nome.split(" × ")[0]}"]`)!.click();
      tela.detectChanges();
      [...raiz.querySelectorAll<HTMLElement>("[role=menuitem]")]
        .find(({ textContent }) => textContent!.trim() === acao)!.click();
      tela.detectChanges();
    },
    passo: (rotulo: string, valor: number) => {
      tela.debugElement.queryAll(By.css("app-step-input"))
        .find(({ componentInstance }) => componentInstance.ariaRotulo() === rotulo)!
        .triggerEventHandler("valorAlterado", valor);
      tela.detectChanges();
    },
  };
}

describe("Inventario", () => {
  it("separa o que está em uso, na ordem da loja, com a munição junto da arma", () => {
    const { linhas } = montar([
      amuleto,
      criar("m", ItemEnum.MUNICAO_9MM, { armaId: "p", quantidade: 2 }),
      criar("p", ItemEnum.PISTOLA, { emUso: true, apelido: "Velha Guarda" }),
      criar("k", ItemEnum.BANDAGEM, { emUso: true }),
    ]);
    expect(linhas().map(([nome]) => nome)).toEqual(
      ["Velha Guarda", "9mm × 2", "Amuleto", "Bandagem"]);
    expect(linhas()[1][1]).toContain("na Velha Guarda");
    expect(linhas()[3][1]).toContain("na mochila");
  });

  it("um toque usa e guarda, e os números da ficha acompanham", () => {
    const { abrir, clicar, linhas, store } = montar([amuleto]);
    const { total } = store.agente().defesa;
    abrir("Amuleto");
    clicar("Guardar Amuleto");
    expect(linhas()[0][1]).toBe("na mochila");
    expect(store.agente().defesa.total).toBe(total - 2);
  });

  it("os números do item abrem a conta, e o peso conta o que passa", () => {
    const { abrir, achar, texto } = montar([criar("a", ItemEnum.ARMA_PESADA, { quantidade: 3 })]);
    abrir("Pesada × 3");
    expect(achar("Pesada: Dano: 2D10 + 2. Abrir a conta")).toBeDefined();
    expect(texto(".inventario__peso")).toBe("15 de 10");
    expect(texto()).toContain("Sobrecarregado");
  });

  it("mãos demais avisam", () => {
    const { texto } = montar([
      criar("a", ItemEnum.ARMA_GRANDE, { emUso: true }),
      criar("b", ItemEnum.PISTOLA, { emUso: true }),
    ]);
    expect(texto()).toContain("pedem 3 mãos");
  });

  it("gasta cenas e conserta pela própria linha", () => {
    const { abrir, clicar, ficha, texto } = montar([
      criar("m", ItemEnum.MUNICAO_9MM), criar("e", ItemEnum.ESCUDO_LEVE, { quebrado: true }),
    ]);
    expect(texto()).toContain("3 de 3 cenas");
    abrir("Escudo Leve");
    expect(texto()).toContain("DT 10, até 2 tentativas");
    abrir("9mm");
    clicar("Gastar 1 cena de 9mm");
    expect(texto()).toContain("2 de 3 cenas");
    abrir("Escudo Leve");
    clicar("No Arsenal, por D$ 50");
    expect(ficha().estado.dinheiro).toBe(950);
    expect(texto()).not.toContain("Quebrado");
  });

  it("quem só vê abre o item, sem o que mudar", () => {
    const { abrir, raiz } = montar([
      criar("m", ItemEnum.MUNICAO_9MM), criar("e", ItemEnum.ESCUDO_LEVE, { quebrado: true }),
    ], { podeEditar: false });
    abrir("Escudo Leve");
    const botoes = [...raiz.querySelectorAll("button:not(.inventario__linha)")]
      .map((botao) => botao.getAttribute("aria-label") ?? botao.textContent?.trim());
    expect(botoes.filter((nome) => !nome?.endsWith("Abrir a conta") && !nome?.includes("Ver tudo")))
      .toEqual([]);
  });

  describe("Loja", () => {
    it("busca, avisa o que falta e deixa comprar", () => {
      const { clicar, digitar, escolher, ficha, raiz, texto } = montar();
      clicar("Abrir a loja");
      expect(raiz.querySelectorAll(".loja__lista li")).toHaveLength(Object.values(ItemEnum).length);
      expect(texto(".loja__situacao")).toBe("Você tem D$ 1.000. Peso: 0 de 10.");
      digitar(".loja input[type=search]", "submetralh");
      clicar("Comprar Submetralhadora");
      expect(texto(".loja__fim")).toContain("Na ficha: 1 Faltam D$ 200.");
      clicar("Comprar Submetralhadora");
      expect(ficha().estado.dinheiro).toBe(-200);
      escolher("Como entra na ficha", "INICIAL");
      expect(texto(".loja__situacao")).toContain("D$ 0 de 2.500 e 0 de 5 de peso");
      clicar("Pôr Submetralhadora");
      expect(texto(".loja__situacao")).toContain("D$ 600 de 2.500");
      digitar(".loja input[type=search]", "nada parecido");
      expect(texto(".loja")).toContain("Nenhum item encontrado.");
    });
  });

  describe("Modificar", () => {
    it("pula do 0 ao inicial, avisa a Patente e cobra a troca", () => {
      const { abrir, clicar, ficha, passo, texto } = montar([criar("p", ItemEnum.PISTOLA)]);
      abrir("Pistola");
      clicar("Modificar Pistola");
      passo("Empilhamentos de Potência", 1);
      const janela = "app-modificar-item";
      expect(texto(janela)).toContain("2 de 2 vagas");
      expect(texto(janela)).toContain("Agente usa até 1 de Potência.");
      expect(texto(janela)).toContain("Custa D$ 500");
      passo("Empilhamentos de Potência", 1);
      expect(texto(janela)).toContain("0 de 2 vagas");
      passo("Empilhamentos de Calibre", 1);
      clicar("Aplicar");
      expect(ficha().escolhas.itens[0].modificacoes).toEqual({ CALIBRE: 1 });
      expect(ficha().estado.dinheiro).toBe(500);
    });

    it("sem pagar, mostra o teste de campo", () => {
      const { abrir, clicar, escolher, ficha, passo, texto } = montar([criar("p", ItemEnum.PISTOLA)]);
      abrir("Pistola");
      clicar("Modificar Pistola");
      passo("Empilhamentos de Calibre", 2);
      escolher("Onde", "EM_CAMPO");
      expect(texto("app-modificar-item")).toContain("Calibre, DT 20. Até 2 tentativas");
      clicar("Aplicar");
      expect(ficha().estado.dinheiro).toBe(1000);
    });

    it("no fim da missão, entrega o que passa ou fica e perde Prestígio", () => {
      const { abrir, clicar, escolher, ficha, passo, texto } = montar([
        criar("p", ItemEnum.PISTOLA, { modificacoes: { CALIBRE: 3 } }),
      ], { estado: { prestigio: 5, patente: PatenteEnum.OPERADOR } });
      abrir("Pistola");
      clicar("Modificar Pistola");
      expect(texto("app-modificar-item")).toContain("passa do limite da Patente");
      passo("Empilhamentos de Calibre", 1);
      escolher("O que volta do que saiu", "MISSAO");
      expect(texto("app-modificar-item")).toContain("Voltam D$ 750");
      passo("Empilhamentos de Calibre", 3);
      clicar("Ficar com ele (−1 de Prestígio)");
      expect(ficha().estado.prestigio).toBe(4);
      expect(texto("app-modificar-item")).not.toContain("passa do limite");
      expect(texto("app-modificar-item")).not.toContain("usa até 1 de Calibre.");
    });
  });

  it("editar grava só o que mudou", () => {
    const { acionar, clicar, digitar, escolher, ficha, mudar, salvar } = montar([
      criar("a", ItemEnum.ARMA_LEVE),
    ]);
    acionar("Leve", "Editar");
    digitar("app-editar-item input[type=text]", " Faca do avô ");
    escolher("Tipo do dano Físico", SubtipoDanoEnum.CORTE);
    clicar("Quebrado");
    salvar();
    expect(mudar).toHaveBeenLastCalledWith({
      tipo: "ALTERAR", parte: "escolhas.itens", id: "a",
      campos: { apelido: "Faca do avô", subtipo: SubtipoDanoEnum.CORTE, quebrado: true },
    });
    acionar("Faca do avô", "Editar");
    digitar("app-editar-item input[type=text]", "");
    clicar("Quebrado");
    salvar();
    expect(ficha().escolhas.itens[0]).toEqual(
      criar("a", ItemEnum.ARMA_LEVE, { subtipo: SubtipoDanoEnum.CORTE }));
  });

  it("a mochila escolhe o item do Compartimento, e a Pochete guarda", () => {
    const { acionar, escolher, ficha, passo, salvar } = montar([
      criar("m", ItemEnum.MOCHILA_PEQUENA, {
        emUso: true, modificacoes: { COMPARTIMENTO_MEDICO: 2 },
      }),
      criar("p", ItemEnum.POCHETE, { emUso: true }),
      criar("g", ItemEnum.GRANADA_DE_MAO, { quantidade: 3 }),
    ]);
    acionar("Mochila Pequena", "Editar");
    escolher("Compartimento Médico", ItemEnum.KIT_MEDICO);
    salvar();
    acionar("Granada de Mão × 3", "Editar");
    passo("Quantos na Pochete", 2);
    salvar();
    expect(ficha().escolhas.itens.map(({ alvos, naPochete }) => alvos ?? naPochete))
      .toEqual([[ItemEnum.KIT_MEDICO], undefined, 2]);
  });

  it("vender Quebrado ou inicial antes de Operador avisa e deixa", () => {
    const { acionar, clicar, ficha, passo, texto } = montar([
      criar("g", ItemEnum.GRANADA_DE_MAO, { quantidade: 3, inicial: true, quebrado: true }),
    ]);
    acionar("Granada de Mão × 3", "Excluir");
    expect(texto("app-vender-item")).toContain("não compra um item Quebrado");
    expect(texto("app-vender-item")).toContain("a partir de Operador");
    passo("Quantos saem", 2);
    clicar("Vender por D$ 350");
    expect(ficha().estado.dinheiro).toBe(1350);
    acionar("Granada de Mão", "Excluir");
    clicar("Só tirar");
    clicar("Tem certeza?");
    expect(ficha().escolhas.itens).toEqual([]);
  });

  it("o item da mesa entra com ataque, muda e mostra o dano", () => {
    const { abrir, acionar, achar, clicar, digitar, escolher, ficha, salvar } = montar();
    clicar("Adicionar item");
    digitar("app-item-mesa input[type=text]", "Arpão");
    clicar("Serve para atacar");
    escolher("Tipo do dano", "Físico[Perfuração]");
    escolher("Dado", "10");
    salvar();
    abrir("Arpão");
    expect(achar("Arpão: Dano: 1D10. Abrir a conta")).toBeDefined();
    expect(ficha().escolhas.itens[0].personalizado!.ataque).toMatchObject({
      dano: { dados: [{ quantidade: 1, faces: 10 }], fixo: 0 },
      tipo: { subtipo: SubtipoDanoEnum.PERFURACAO },
    });
    acionar("Arpão", "Editar");
    clicar("Serve para atacar");
    salvar();
    expect(ficha().escolhas.itens).toHaveLength(1);
    expect(ficha().escolhas.itens[0].personalizado!.ataque).toBeUndefined();
  });

  it("cada item abre a janela do que ele faz em jogo", () => {
    const { abrir, clicar, tela } = montar([
      criar("a", ItemEnum.ARMA_LEVE, { emUso: true, modificacoes: { POTENCIA: 1 } }),
      criar("b", ItemEnum.ANESTESIA),
      criar("s", ItemEnum.SUCATA_DE_EXPLOSIVOS),
    ], { escolhas: { habilidades: [{ id: "h", habilidade: HabilidadeEnum.SOBRECARREGAR }] } });
    const jogo = TestBed.inject(JogoAgente);
    for (const [nome, botao, pedido] of [
      ["Anestesia", "Usar: Anestesia", { janela: "ITEM", id: "b", item: ItemEnum.ANESTESIA }],
      ["Sucata de Explosivos", "Montar Explosivo: Sucata de Explosivos", { janela: "MONTAR", id: "s" }],
      ["Leve", "Sobrecarregar: Leve", { janela: "ITEM_NA_CENA", id: "a" }],
    ] as const) {
      abrir(nome);
      clicar(botao);
      expect(jogo.pedido()).toEqual(pedido);
      jogo.fechar();
      tela.detectChanges();
    }
  });
});
