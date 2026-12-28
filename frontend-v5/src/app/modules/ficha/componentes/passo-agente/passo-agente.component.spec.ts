import { ArquetipoEnum, AtributoEnum, ClasseEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { montarPasso } from "../../testing/rascunho-de-teste";
import { PassoAgente } from "./passo-agente.component";

describe("PassoAgente", () => {
  it("guarda o nome, mostra o que a classe dá e troca a classe", () => {
    const { digitar, escolher, raiz, store } = montarPasso(PassoAgente);
    digitar("app-campo input", "Agente");
    expect(store.ficha()?.nome).toBe("Agente");
    expect(raiz.textContent).toContain("Já vem com +1 em Luta e +1 em Força.");
    expect(raiz.textContent).toContain("Força Bruta");
    escolher("Classe", ClasseEnum.ESPECIALISTA);
    expect(store.ficha()?.escolhas.formacao.classe).toBe(ClasseEnum.ESPECIALISTA);
    expect(raiz.textContent).not.toContain("Força Bruta");
  });

  it("deixa escolher o ponto que o arquétipo não fixa", () => {
    const { escolher, store } = montarPasso(PassoAgente, {
      formacao: { classe: ClasseEnum.ESPECIALISTA, arquetipo: ArquetipoEnum.ENGENHEIRO },
    });
    const listar = () => store.pendencias().map(({ texto }) => texto);
    expect(listar()).toContain("Falta escolher o atributo bônus.");
    escolher("Atributo bônus", AtributoEnum.FORCA);
    expect(store.ficha()?.escolhas.atributos).toMatchObject({ INTELECTO: 2, FORCA: 2 });
    expect(listar()).not.toContain("Falta escolher o atributo bônus.");
  });
});
