import { ArquetipoEnum, ClasseEnum, HabilidadeEnum, MelhoriaNivelEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { HABILIDADES } from "@contratados-rpg/shared/motores/v5/habilidades";

import { escreverEscolha } from "../../melhorias-nivel";
import { montarParte } from "../../testing/ficha-de-teste";
import { CatalogoHabilidades } from "./catalogo-habilidades.component";

const FORMACAO = { classe: ClasseEnum.COMBATENTE, arquetipo: ArquetipoEnum.GUERREIRO };
const nome = (habilidade: HabilidadeEnum) => HABILIDADES[habilidade].nome;

function montar(habilidades: readonly HabilidadeEnum[] = []) {
  const parte = montarParte(CatalogoHabilidades, {
    escolhas: {
      formacao: FORMACAO, nivel: 10,
      habilidades: habilidades.map((habilidade, indice) =>
        ({ id: String(indice), habilidade, nivel: 0 })),
    },
  }, { aberto: true });
  const textos = (seletor: string) => [...parte.raiz.querySelectorAll(seletor)]
    .map(({ textContent }) => textContent!.replace(/\s+/g, " ").trim());
  return {
    ...parte,
    grupos: () => textos(".catalogo__grupo-nome"),
    nomes: () => textos(".catalogo__nome"),
    abrirAba: (rotulo: string) => {
      const aba = [...parte.raiz.querySelectorAll<HTMLButtonElement>("button[app-aba]")]
        .find(({ textContent }) => textContent!.trim() === rotulo)!;
      aba.click();
      parte.tela.detectChanges();
    },
  };
}

describe("CatalogoHabilidades", () => {
  it("abre em Todas: as listas do agente, as Gerais e as de fora, em ordem alfabética", () => {
    const { grupos, raiz } = montar();
    expect(grupos().slice(0, 3)).toEqual(["Combatente", "Guerreiro", "Geral"]);
    expect(grupos()).toContain("Suporte");
    for (const secao of raiz.querySelectorAll(".catalogo__grupo")) {
      const nomes = [...secao.querySelectorAll(".catalogo__nome")].map((n) => n.textContent!.trim());
      expect(nomes).toEqual([...nomes].sort((a, b) => a.localeCompare(b, "pt-BR")));
    }
  });

  it("a busca vale só na aba aberta, e cada aba guarda a sua", () => {
    const { abrirAba, digitar, nomes, raiz } = montar();
    const geral = nome(HabilidadeEnum.ADAPTAR_SE);
    digitar("input[type=search]", geral);
    expect(nomes()).toContain(geral);
    abrirAba("Combatente");
    expect(raiz.querySelector<HTMLInputElement>("input[type=search]")!.value).toBe("");
    digitar("input[type=search]", geral);
    expect(nomes()).toEqual([]);
    expect(raiz.textContent).toContain("Nenhuma habilidade encontrada.");
    abrirAba("Todas");
    expect(raiz.querySelector<HTMLInputElement>("input[type=search]")!.value).toBe(geral);
  });

  it("junta as listas de outras classes na aba De fora", () => {
    const { abrirAba, grupos } = montar();
    abrirAba("De fora");
    expect(grupos()).toContain("Especialista");
    expect(grupos()).not.toContain("Combatente");
    expect(grupos()).not.toContain("Geral");
  });

  it("marca e desmarca no cartão", () => {
    const { clicar, ficha } = montar();
    const alvo = HabilidadeEnum.ADAPTAR_SE;
    clicar(`Adicionar ${nome(alvo)}`);
    expect(ficha().escolhas.habilidades.map((item) => item.habilidade)).toEqual([alvo]);
    clicar(`Tirar ${nome(alvo)}`);
    clicar(`Tem certeza? Tirar ${nome(alvo)}`);
    expect(ficha().escolhas.habilidades).toEqual([]);
  });

  it("a lista Na ficha conta e tira", () => {
    const { clicar, ficha, ler } = montar([HabilidadeEnum.ADAPTAR_SE]);
    // Guerreiro já vem com a habilidade inicial, que a lista mostra e não tira.
    expect(ler(".catalogo__etiqueta")).toBe("Na ficha: 2");
    clicar(`Tirar ${nome(HabilidadeEnum.ADAPTAR_SE)} da ficha`);
    clicar(`Tem certeza? Tirar ${nome(HabilidadeEnum.ADAPTAR_SE)} da ficha`);
    expect(ficha().escolhas.habilidades).toEqual([]);
    expect(ler(".catalogo__etiqueta")).toBe("Na ficha: 1");
  });
});

describe("escreverEscolha", () => {
  it("diz a regra inteira das habilidades iniciais", () => {
    expect(escreverEscolha(MelhoriaNivelEnum.INICIAL, false)).toBe(
      "Escolha 2 habilidades de classe ou arquétipo, ou 4 habilidades gerais, "
      + "ou 1 habilidade de classe ou arquétipo e 2 habilidades gerais.");
  });
});
