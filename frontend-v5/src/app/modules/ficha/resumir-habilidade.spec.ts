import { HabilidadeEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { TEXTOS_HABILIDADES } from "@contratados-rpg/shared/motores/v5/textos";

import { resumirHabilidade } from "./resumir-habilidade";

describe("resumirHabilidade", () => {
  it("usa a frase curta, com o número da conta da ficha", () => {
    const numeros = [{ rotulo: "Soma ao dano", valor: { total: 4, parcelas: [] } }];
    expect(resumirHabilidade(HabilidadeEnum.FORCA_BRUTA, "", numeros)).toBe("+4 de dano");
  });

  it("sem frase curta, fica com o começo da regra, sem a ação", () => {
    expect(resumirHabilidade(null, "Usa a sua ação padrão. Escolha um alvo. Depois, outro."))
      .toBe("Escolha um alvo");
  });

  it("não devolve resumo vazio para nenhuma habilidade do livro", () => {
    const vazios = Object.values(HabilidadeEnum)
      .filter((codigo) => !resumirHabilidade(codigo, TEXTOS_HABILIDADES[codigo]).trim());
    expect(vazios).toEqual([]);
  });
});
