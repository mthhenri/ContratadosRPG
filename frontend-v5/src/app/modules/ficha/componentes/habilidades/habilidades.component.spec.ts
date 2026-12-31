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
    grupos: () => [...parte.raiz.querySelectorAll("app-grupo-lista")].map((grupo) => ({
      titulo: grupo.querySelector(".grupo__titulo")!.textContent,
      nomes: [...grupo.querySelectorAll(".item__nome")].map(({ textContent }) => textContent),
    })).filter(({ titulo }) => titulo !== "Maestria" && titulo !== "Personalidade"),
  };
}

describe("Habilidades", () => {
  it("separa por origem, com a inicial, e avisa a que a formação não dá", () => {
    const { grupos, ler } = montar([
      { id: "1", habilidade: HabilidadeEnum.GOLPE_ESMAGADOR, nivel: 0 },
      { id: "2", habilidade: HabilidadeEnum.COURO_GROSSO, nivel: 0 },
      daMesa,
      { id: "3", habilidade: HabilidadeEnum.MUTAVEL },
    ]);
    expect(grupos().map(({ titulo }) => titulo)).toContain("Inicial");
    expect(grupos().find(({ titulo }) => titulo === "Da mesa")!.nomes).toEqual(["Sexto Sentido"]);
    expect(grupos().find(({ titulo }) => titulo === "Fora da formação")!.nomes)
      .toEqual(["Mutável"]);
    expect(ler("app-aviso-ficha")).toContain("não dão acesso");
  });

  it("mostra o custo com o Fora de Ritmo e os números do agente, que abrem a conta", () => {
    const { achar, raiz, store } = montar([
      { id: "2", habilidade: HabilidadeEnum.COURO_GROSSO, nivel: 0 }, daMesa,
    ], {
      estado: {
        penalidadesEnergia: [{ id: "p", penalidade: PenalidadeEnergiaEnum.FORA_DE_RITMO }],
      },
    });
    const custos = [...raiz.querySelectorAll(".item__valor")].map(({ textContent }) => textContent);
    expect(custos).toContain("3 E");
    const { VIGOR } = store.agente().atributos;
    expect(achar(`Couro Grosso: Reduz o dano em: ${VIGOR}. Abrir a conta`)).toBeDefined();
  });

  it("filtra por momento e tira o filtro no segundo toque", () => {
    const { clicar, grupos } = montar([
      { id: "2", habilidade: HabilidadeEnum.COURO_GROSSO, nivel: 0 }, daMesa,
      {
        id: "4", personalizado: {
          nome: "Preparo", texto: "", custo: 0, bonus: [],
          momento: MomentoHabilidadeEnum.PREPARACAO,
        },
      },
    ]);
    const todas = grupos().flatMap(({ nomes }) => nomes);
    clicar("Preparação");
    expect(grupos().flatMap(({ nomes }) => nomes)).toContain("Preparo");
    expect(grupos().flatMap(({ nomes }) => nomes)).not.toContain("Sexto Sentido");
    clicar("Preparação");
    expect(grupos().flatMap(({ nomes }) => nomes)).toEqual(todas);
  });

  it("a da mesa entra pelo formulário, muda os números e sai", () => {
    const { clicar, digitar, escolher, ficha, salvar, store } = montar();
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
    clicar("Tirar Pele de Pedra");
    expect(ficha().escolhas.habilidades).toEqual([]);
  });

  it("na do livro, editar muda só o Nível", () => {
    const { clicar, escolher, ficha } = montar([
      { id: "2", habilidade: HabilidadeEnum.COURO_GROSSO, nivel: 0 },
    ], { escolhas: { nivel: 3 } });
    clicar("Editar Couro Grosso");
    escolher("Veio de qual Nível", "2");
    expect(ficha().escolhas.habilidades[0]).toMatchObject({ nivel: 2 });
    clicar("Editar Couro Grosso");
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
    for (const nome of ["+ Do livro", "+ Da mesa", "Editar Sexto Sentido", "Tirar Sexto Sentido"]) {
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
    raiz.querySelector<HTMLButtonElement>("app-energia-turno button")!.click();
    TestBed.tick();
    expect(jogo.pedido())
      .toEqual({ janela: "HABILIDADE", codigo: HabilidadeEnum.VIGILIA });
  });
});
