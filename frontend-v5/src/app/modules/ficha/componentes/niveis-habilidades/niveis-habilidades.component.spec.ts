import {
  ArquetipoEnum, ClasseEnum, HabilidadeEnum, MelhoriaNivelEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import {
  HABILIDADES,
  listarHabilidadesDisponiveis,
  obterCamadaHabilidade,
} from "@contratados-rpg/shared/motores/v5/habilidades";

import { montarParte } from "../../testing/ficha-de-teste";
import { NiveisHabilidades } from "./niveis-habilidades.component";

const FORMACAO = { classe: ClasseEnum.COMBATENTE, arquetipo: ArquetipoEnum.GUERREIRO };
const doTipo = (camada: string) =>
  listarHabilidadesDisponiveis(MelhoriaNivelEnum.CLASSE_OU_ARQUETIPO, FORMACAO)
    .filter((item) => obterCamadaHabilidade(item, FORMACAO) === camada);
const [propria, outraPropria, terceira] = doTipo("PROPRIA");
const [geral] = doTipo("GERAL");

function montar(habilidades: readonly HabilidadeEnum[], nivel = 0) {
  return montarParte(NiveisHabilidades, {
    escolhas: {
      formacao: FORMACAO, nivel,
      habilidades: habilidades.map((habilidade, indice) =>
        ({ id: String(indice), habilidade, nivel: 0 })),
    },
  });
}

describe("NiveisHabilidades", () => {
  it.each([
    ["Falta escolher", [propria]],
    ["", [propria, outraPropria]],
    ["Não cabe neste Nível", [propria, outraPropria, terceira]],
  ])("a situação do Nível: '%s'", (situacao, escolhidas) => {
    expect(montar(escolhidas).ler(".nivel__situacao")).toBe(situacao);
  });

  it("a lista de um Nível mostra o que ele aceita e não fecha sozinha", () => {
    const { clicar, ficha, raiz } = montar([propria, geral]);
    clicar("Escolher no Nível 0");
    const nomes = [...raiz.querySelectorAll("app-catalogo-habilidades .catalogo__nome")]
      .map(({ textContent }) => textContent);
    expect(nomes.length).toBeGreaterThan(5);
    expect(nomes).toContain(HABILIDADES[outraPropria].nome);
    const outraGeral = doTipo("GERAL")[1];
    clicar(`Adicionar ${HABILIDADES[outraGeral].nome}`);
    expect(ficha().escolhas.habilidades.at(-1)).toEqual({
      id: expect.any(String), habilidade: outraGeral, nivel: 0,
    });
    const marca = (habilidade: HabilidadeEnum, verbo: string) => raiz.querySelector<HTMLButtonElement>(
      `app-catalogo-habilidades [aria-label="${verbo} ${HABILIDADES[habilidade].nome}"]`)!;
    expect(marca(outraGeral, "Tirar").disabled).toBe(false);
    expect(marca(outraPropria, "Adicionar").disabled).toBe(true);
  });

  it("busca no nome e no texto, sem acento", () => {
    const { clicar, digitar, raiz } = montar([]);
    clicar("Escolher no Nível 0");
    const contar = () => raiz.querySelectorAll("app-catalogo-habilidades .catalogo__nome").length;
    const todas = contar();
    digitar("input[type=search]", "critico");
    expect(contar()).toBeGreaterThan(0);
    expect(contar()).toBeLessThan(todas);
    digitar("input[type=search]", "zzzz");
    expect(raiz.textContent).toContain("Nenhuma habilidade encontrada.");
  });

  it("não perde a escolha de um Nível que o agente deixou de ter", () => {
    const { raiz } = montarParte(NiveisHabilidades, {
      escolhas: {
        formacao: FORMACAO, nivel: 1,
        habilidades: [{ id: "1", habilidade: propria, nivel: 5 }],
      },
    });
    expect(raiz.querySelector(".niveis__fora")!.textContent)
      .toContain(`${HABILIDADES[propria].nome} (Nível 5)`);
  });
});
