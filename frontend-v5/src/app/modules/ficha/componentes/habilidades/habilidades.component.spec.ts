import { TestBed } from "@angular/core/testing";
import {
  ArquetipoEnum, ClasseEnum, HabilidadeEnum, MomentoHabilidadeEnum, NumeroAgenteEnum,
  PenalidadeEnergiaEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import type { AgenteHabilidadeDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { JogoAgente } from "../../jogo-agente";
import { montarParte, type FichaDeTeste } from "../../testing/ficha-de-teste";
import { Habilidades } from "./habilidades.component";

const FORMACAO = { classe: ClasseEnum.COMBATENTE, arquetipo: ArquetipoEnum.GUERREIRO };
const daMesa: AgenteHabilidadeDto = {
  id: "m", nivel: 0,
  personalizado: {
    nome: "Sexto Sentido", texto: "Percebe o perigo.", custo: 2, momento: null,
    bonus: [{ numero: NumeroAgenteEnum.DEFESA, valor: 3 }],
  },
};

function montar(habilidades: readonly AgenteHabilidadeDto[] = [], dados: FichaDeTeste = {}) {
  const parte = montarParte(Habilidades, {
    ...dados, escolhas: { formacao: FORMACAO, habilidades, ...dados.escolhas },
  });
  return {
    ...parte,
    grupos: () => [...parte.raiz.querySelectorAll(".colunas__coluna")].map((coluna) => ({
      titulo: coluna.querySelector(":scope > app-cartao h2")?.textContent?.trim() ?? "",
      nomes: [...coluna.querySelectorAll(".colunas__cartas app-carta-habilidade .carta__nome")]
        .map(({ textContent }) => textContent),
    })),
    /** Abre o menu do cartão e toca na ação. */
    acionar: (nome: string, acao: "Editar" | "Excluir") => {
      parte.raiz.querySelector<HTMLButtonElement>(`[aria-label="Ações de ${nome}"]`)!.click();
      parte.tela.detectChanges();
      [...parte.raiz.querySelectorAll<HTMLElement>("[role=menuitem]")]
        .find(({ textContent }) => textContent!.trim() === acao)!.click();
      parte.tela.detectChanges();
      // Excluir pede o segundo clique.
      [...parte.raiz.querySelectorAll<HTMLElement>("[role=menuitem]")]
        .find(({ textContent }) => textContent!.trim() === "Tem certeza?")?.click();
      parte.tela.detectChanges();
    },
  };
}

describe("Habilidades", () => {
  it("separa por quando entra, marca a origem e avisa a que a formação não dá", () => {
    const { grupos, ler, raiz } = montar([
      { id: "1", habilidade: HabilidadeEnum.GOLPE_ESMAGADOR, nivel: 0 },
      { id: "2", habilidade: HabilidadeEnum.COURO_GROSSO, nivel: 0 },
      daMesa,
      { id: "3", habilidade: HabilidadeEnum.MUTAVEL },
    ]);
    expect(grupos().find(({ titulo }) => titulo === "No seu turno")!.nomes)
      .toContain("Sexto Sentido");
    expect(grupos().find(({ titulo }) => titulo === "Sempre valem")!.nomes).toContain("Mutável");
    const origens = [...raiz.querySelectorAll(".carta__origem")]
      .map(({ textContent }) => textContent!.trim());
    expect(origens).toContain("Da mesa, Nível 0");
    expect(origens).toContain("Fora da formação");
    expect(origens.some((origem) => origem.startsWith("Inicial, "))).toBe(true);
    expect(ler("app-aviso-ficha")).toContain("não dão acesso a Mutável");
  });

  it("mostra o custo com o Fora de Ritmo e os números do agente, que abrem a conta", () => {
    const { achar, raiz, store } = montar([
      { id: "2", habilidade: HabilidadeEnum.COURO_GROSSO, nivel: 0 }, daMesa,
    ], {
      estado: {
        penalidadesEnergia: [{ id: "p", penalidade: PenalidadeEnergiaEnum.FORA_DE_RITMO }],
      },
    });
    const custos = [...raiz.querySelectorAll(".custo")].map((custo) => custo.getAttribute("aria-label"));
    expect(custos).toContain("gasta 3 E");
    const { VIGOR } = store.agente().atributos;
    expect(achar(`Couro Grosso: Reduz o dano em: ${VIGOR}. Abrir a conta`)).toBeDefined();
  });

  it("a busca acha pelo nome, pelo texto e pelo momento", () => {
    const { grupos, raiz, tela } = montar([
      { id: "2", habilidade: HabilidadeEnum.COURO_GROSSO, nivel: 0 }, daMesa,
      {
        id: "4", personalizado: {
          nome: "Preparo", texto: "", custo: 0, bonus: [],
          momento: MomentoHabilidadeEnum.PREPARACAO,
        },
      },
    ]);
    const nomes = () => grupos().flatMap((grupo) => grupo.nomes);
    const buscar = (texto: string) => {
      const campo = raiz.querySelector<HTMLInputElement>("input[type=search]")!;
      campo.value = texto;
      campo.dispatchEvent(new Event("input"));
      tela.detectChanges();
    };
    const todas = nomes();
    buscar("preparacao");
    expect(nomes()).toContain("Preparo");
    expect(nomes()).not.toContain("Sexto Sentido");
    buscar("percebe o perigo");
    expect(nomes()).toEqual(["Sexto Sentido"]);
    buscar("zzz");
    expect(raiz.textContent).toContain("Nenhuma habilidade com esse nome.");
    buscar("");
    expect(nomes()).toEqual(todas);
  });

  it("a da mesa entra pelo formulário, muda os números e sai", () => {
    const { acionar, clicar, digitar, escolher, ficha, salvar, store } = montar();
    const defesa = store.agente().defesa.total;
    clicar("+ Da mesa");
    digitar("form input[type=text]", " Pele de Pedra ");
    clicar("Somar em um número");
    escolher("Número 1", NumeroAgenteEnum.DEFESA);
    escolher("Veio de qual Nível", "0");
    salvar();
    expect(ficha().escolhas.habilidades).toEqual([{
      id: expect.any(String), nivel: 0,
      personalizado: {
        nome: "Pele de Pedra", texto: "", custo: 0, momento: null,
        bonus: [{ numero: NumeroAgenteEnum.DEFESA, valor: 1 }],
      },
    }]);
    expect(store.agente().defesa.total).toBe(defesa + 1);
    expect(store.agente().defesa.parcelas.map(({ origem }) => origem)).toContain("Pele de Pedra");
    acionar("Pele de Pedra", "Excluir");
    expect(ficha().escolhas.habilidades).toEqual([]);
  });

  it("na do livro, editar muda só o Nível", () => {
    const { acionar, escolher, ficha } = montar([
      { id: "2", habilidade: HabilidadeEnum.COURO_GROSSO, nivel: 0 },
    ], { escolhas: { nivel: 3 } });
    acionar("Couro Grosso", "Editar");
    escolher("Veio de qual Nível", "2");
    expect(ficha().escolhas.habilidades[0]).toMatchObject({ nivel: 2 });
    acionar("Couro Grosso", "Editar");
    escolher("Veio de qual Nível", "SEM_NIVEL");
    expect(ficha().escolhas.habilidades[0].nivel).toBeUndefined();
  });

  it("o Experimento sem Peculiaridade avisa, e ela não conta nos Níveis", () => {
    const { clicar, ficha, ler, salvar } = montar([], {
      escolhas: { formacao: { classe: ClasseEnum.EXPERIMENTO_BESTIAL, arquetipo: null } },
    });
    expect(ler("app-aviso-ficha")).toContain("Falta a Peculiaridade");
    clicar("Escrever Peculiaridade");
    salvar();
    expect(ficha().escolhas.habilidades[0].personalizado).toMatchObject({ peculiaridade: true });
    expect(ficha().escolhas.habilidades[0].nivel).toBeUndefined();
    expect(ler("app-aviso-ficha")).toBe("");
  });

  it("quem só visualiza vê e não muda", () => {
    const { achar, raiz } = montar([daMesa], { podeEditar: false });
    expect(raiz.textContent).toContain("Percebe o perigo.");
    for (const nome of ["+ Do livro", "+ Da mesa", "Ações de Sexto Sentido"]) {
      expect(achar(nome), nome).toBeUndefined();
    }
  });

  it("marcar e gastar cobra as que só custam Energia e abre a janela das outras", () => {
    const { achar, clicar, ficha, raiz } = montar([
      { id: "1", habilidade: HabilidadeEnum.VIGILIA, nivel: 0 },
      { id: "2", habilidade: HabilidadeEnum.MURALHA }, daMesa,
    ]);
    const jogo = TestBed.inject(JogoAgente);
    const energia = ficha().estado.energiaAtual;
    expect(achar("Marcar Muralha")).toBeUndefined();
    clicar("Marcar Sexto Sentido");
    clicar("Gastar 2");
    expect(ficha().estado.energiaAtual).toBe(energia - 2);
    expect(jogo.pedido()).toBeNull();
    clicar("Marcar Vigília");
    raiz.querySelector<HTMLButtonElement>("app-energia-turno button:not(.turno-energia__conta)")!
      .click();
    TestBed.tick();
    expect(jogo.pedido())
      .toEqual({ janela: "HABILIDADE", codigo: HabilidadeEnum.VIGILIA });
  });
});
