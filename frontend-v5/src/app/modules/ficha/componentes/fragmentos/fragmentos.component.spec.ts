import { TestBed } from "@angular/core/testing";
import {
  CondicaoEnum, ItemEnum, ModuloFragmentoEnum, MoldeDomEnum, TipoDanoEnum, UsoFragmentoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import type { DomDto } from "@contratados-rpg/shared/motores/v5/fragmentos";
import type {
  AgenteFragmentoDto, AgenteItemDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { vi } from "vitest";

import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import { JogoAgente } from "../../jogo-agente";
import { montarParte, type FichaDeTeste } from "../../testing/ficha-de-teste";
import { Fragmentos } from "./fragmentos.component";

const { ACOPLADO, FORJADO, NA_CARNE, NO_ESTOJO, SOLTO } = UsoFragmentoEnum;
const { I, II, V, VI } = ModuloFragmentoEnum;
const DEFESA: DomDto = { molde: MoldeDomEnum.PROTECAO, opcao: "DEFESA" };
const DANO: DomDto = { molde: MoldeDomEnum.DANO, tipo: { tipo: TipoDanoEnum.FISICO } };
const NOME = "Fragmento de Módulo VI";

function criar(id: string, parcial: Partial<AgenteFragmentoDto> = {}): AgenteFragmentoDto {
  return { id, modulo: VI, doms: [DEFESA], uso: NA_CARNE, forma: NA_CARNE, ...parcial };
}
function criarItem(
  id: string, item: ItemEnum, parcial: Partial<AgenteItemDto> = {},
): AgenteItemDto {
  return { id, item, quantidade: 1, modificacoes: {}, emUso: false, ...parcial };
}

function montar(
  fragmentos: readonly AgenteFragmentoDto[] = [], itens: readonly AgenteItemDto[] = [],
  { escolhas, ...dados }: FichaDeTeste = {},
) {
  const parte = montarParte(Fragmentos, {
    ...dados, escolhas: { nivel: 8, fragmentos, itens, ...escolhas },
  });
  return {
    ...parte,
    texto: () => parte.raiz.textContent!.replace(/\s+/g, " "),
    lista: () => parte.ficha().escolhas.fragmentos,
  };
}

describe("Fragmentos", () => {
  it("sem nenhum, só convida a pôr", () => {
    const { achar, texto } = montar();
    expect(texto()).toContain("O agente não tem Fragmentos.");
    expect(achar("+ Fragmento")).toBeDefined();
  });

  it("mostra o custo e o que o Dom faz, e muda ao despertar", () => {
    const { clicar, store, texto } = montar([criar("a")]);
    const dormindo = store.agente().energiaMaxima.total;
    expect(texto()).toContain("−3 E");
    expect(texto()).toContain("Adormecido");
    clicar(`Cumpriu a Fome: ${NOME}`);
    expect(texto()).toContain("Desperto");
    expect(texto()).toContain("Resistência a dano");
    expect(store.agente().energiaMaxima.total).toBe(dormindo);
    clicar(`Quebrou a Exigência: ${NOME}`);
    expect(texto()).toContain("só aceita a Fome depois do próximo descanso longo");
  });

  it.each([
    ["solto", criar("a", { uso: SOLTO }), "Solto, o Dom não vale"],
    ["contido", criar("a", { uso: NO_ESTOJO, itemId: "e" }), "Contido, é inerte"],
    ["guardado", criar("a", { uso: ACOPLADO, itemId: "p" }), "O item está guardado"],
    ["Quebrado", criar("a", { uso: ACOPLADO, itemId: "q" }), "O item está Quebrado"],
  ])("diz por que o Dom não vale: %s", (_, fragmento, motivo) => {
    const { texto } = montar([fragmento], [
      criarItem("e", ItemEnum.ESTOJO_DE_CONTENCAO), criarItem("p", ItemEnum.PISTOLA),
      criarItem("q", ItemEnum.PISTOLA, { emUso: true, quebrado: true }),
    ]);
    expect(texto()).toContain(motivo);
  });

  it("de dois Dons iguais, avisa qual não vale", () => {
    const { raiz } = montar([criar("a"), criar("b", { modulo: V })]);
    const [menor, maior] = [...raiz.querySelectorAll("li")].map((linha) => linha.textContent);
    expect(menor).toContain("outro fragmento tem um Dom igual e maior");
    expect(maior).not.toContain("Dom igual e maior");
  });

  it("acopla no item escolhido", () => {
    const { clicar, escolher, lista } = montar(
      [criar("a", { uso: SOLTO, forma: ACOPLADO, doms: [DANO] })],
      [criarItem("p", ItemEnum.PISTOLA), criarItem("c", ItemEnum.COLETE_LEVE)],
    );
    clicar(`Acoplar: ${NOME}`);
    escolher("Em qual item", "c");
    clicar("Acoplar");
    expect(lista()[0]).toMatchObject({ uso: ACOPLADO, itemId: "c" });
  });

  it("põe um Forjado novo com o item, e o Módulo III pede dois moldes", () => {
    const { clicar, escolher, ficha, lista, raiz, salvar } = montar();
    clicar("+ Fragmento");
    escolher("Módulo", ModuloFragmentoEnum.III);
    expect(raiz.querySelectorAll("app-escolha-dom")).toHaveLength(2);
    escolher("Forma", FORJADO);
    escolher("Vira qual item", ItemEnum.ARMA_MEDIANA);
    salvar();
    expect(lista()[0]).toMatchObject({ modulo: ModuloFragmentoEnum.III, uso: FORJADO });
    expect(lista()[0].doms).toHaveLength(2);
    expect(ficha().escolhas.itens).toMatchObject([{ item: ItemEnum.ARMA_MEDIANA, forjado: true }]);
  });

  it("corrigir manda só o que mudou", () => {
    const { clicar, escolher, mudar, salvar } = montar([criar("a")]);
    clicar(`Editar ${NOME}`);
    escolher("Módulo", V);
    salvar();
    expect(mudar).toHaveBeenCalledWith({
      tipo: "ALTERAR", parte: "escolhas.fragmentos", id: "a", campos: { modulo: V },
    });
  });

  it("avisa abaixo do piso e deixa pôr assim mesmo", () => {
    const { clicar, escolher, lista, salvar, texto } = montar([criar("a", { modulo: II })]);
    clicar("+ Fragmento");
    escolher("Módulo", II);
    expect(texto()).toContain("Leva a Energia máxima abaixo do piso");
    salvar();
    expect(lista()).toHaveLength(2);
    expect(texto()).toContain("precisa de um Estojo de Contenção");
  });

  it("a Anomalia Biológica pede confirmação e só sai com o fim da cena", async () => {
    const { achar, clicar, ficha, store, tela, texto } = montar([criar("a", { modulo: I })]);
    const confirmar = vi.spyOn(TestBed.inject(ConfirmacaoService), "confirmar")
      .mockResolvedValueOnce(false).mockResolvedValue(true);
    clicar("Anomalia Biológica");
    await tela.whenStable();
    expect(ficha().estado.emAnomaliaBiologica).toBeFalsy();
    clicar("Anomalia Biológica");
    await tela.whenStable();
    tela.detectChanges();
    expect(confirmar.mock.calls[0][0].mensagem).toContain("não tem volta");
    expect(texto()).toContain("Desperto");
    expect(achar("Anomalia Biológica")).toBeUndefined();
    expect(store.agente().condicoes.map(({ condicao }) => condicao))
      .toContain(CondicaoEnum.EXPOSTO);
    clicar("Fim da cena");
    expect(ficha().estado.emAnomaliaBiologica).toBeFalsy();
  });

  it("o Fenômeno conta os usos e volta na cena seguinte", () => {
    const { achar, clicar } = montar([criar("a", { doms: [{ molde: MoldeDomEnum.FENOMENO }] })]);
    clicar(`Usar o Fenômeno (resta 1): ${NOME}`);
    expect(achar(`Usar o Fenômeno (resta 1): ${NOME}`)).toBeUndefined();
    clicar("Fim da cena");
    expect(achar(`Usar o Fenômeno (resta 1): ${NOME}`)).toBeDefined();
  });

  it("quem só lê não tem botão de mudar", () => {
    const { achar } = montar([criar("a", { uso: SOLTO })], [], { podeEditar: false });
    for (const nome of ["+ Fragmento", `Editar ${NOME}`, `Impor na carne: ${NOME}`]) {
      expect(achar(nome)).toBeUndefined();
    }
  });

  it("o Dom de dano abre a rolagem dele", () => {
    const { clicar } = montar([criar("a", { doms: [DANO] })]);
    clicar(`Rolar o dano: ${NOME}`);
    expect(TestBed.inject(JogoAgente).pedido())
      .toMatchObject({ janela: "FORMULA", formula: { dados: [{ quantidade: 1 }] } });
  });
});
