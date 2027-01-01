import { TipoUsuarioEnum } from "@contratados-rpg/shared/enums";

import { montarAtalhos, montarGavetas, type ContextoNavegacao } from "./gavetas";

const BASE: ContextoNavegacao = {
  usuario: { nome: "Nina", tipo: TipoUsuarioEnum.NORMAL },
  campanha: null,
  ficha: null,
  versao: "1.14.0",
  versaoNova: false,
};
const MESTRE = { id: 5, nome: "Turno da Noite", papel: "MESTRE" as const };

const rotulos = (contexto: ContextoNavegacao, indice: number) =>
  montarGavetas(contexto)[indice].itens.map((item) => item.rotulo);
const itemDaCampanha = (contexto: ContextoNavegacao, rotulo: string) =>
  montarGavetas(contexto)[1].itens.find((item) => item.rotulo === rotulo);

describe("montarGavetas", () => {
  it("fora de campanha tem a do site e a da pessoa", () => {
    expect(montarGavetas(BASE).map((gaveta) => gaveta.titulo)).toEqual(["Contratados", "Nina"]);
    expect(rotulos(BASE, 0)).toEqual(["Campanhas", "Fichas"]);
    expect(rotulos(BASE, 1)).toEqual(["Perfil", "Novidades", "Tema", "Encerrar sessão"]);
  });

  it("só o administrador vê Admin", () => {
    const admin = { ...BASE, usuario: { nome: "Nina", tipo: TipoUsuarioEnum.ADMIN } };

    expect(rotulos(admin, 0)).toEqual(["Campanhas", "Fichas", "Área Admin"]);
    expect(rotulos({ ...BASE, usuario: { nome: "N", tipo: TipoUsuarioEnum.TESTER } }, 0))
      .toEqual(["Campanhas", "Fichas"]);
  });

  it("sem sessão sobra a da conta, com Entrar, Novidades e Tema", () => {
    const anonimo = { ...BASE, usuario: null, campanha: MESTRE };

    expect(montarGavetas(anonimo)).toHaveLength(1);
    expect(rotulos(anonimo, 0)).toEqual(["Entrar", "Novidades", "Tema"]);
  });

  it("leva o tipo da conta no ícone, a versão em Novidades e o ponto de versão nova", () => {
    const [, pessoa] = montarGavetas({
      ...BASE,
      usuario: { nome: "Nina", tipo: TipoUsuarioEnum.TESTER },
      versaoNova: true,
    });

    expect(pessoa.icone).toBe("conta-teste");
    expect(pessoa.ponto).toBe(true);
    expect(pessoa.itens[1]).toMatchObject({ nota: "v1.14.0", ponto: true });
  });

  it("põe o nome da ficha embaixo de Fichas", () => {
    const [site] = montarGavetas({ ...BASE, ficha: "Vera Salgado" });

    expect(site.itens[1].detalhe).toBe("Vera Salgado");
  });

  it('o Mestre tem Cenas, e "Campanhas" deixa de marcar dentro da campanha', () => {
    const contexto = { ...BASE, campanha: MESTRE };

    expect(rotulos(contexto, 1))
      .toEqual(["Campanha", "Cenas", "Quadro", "Biblioteca", "Calendário"]);
    expect(montarGavetas(contexto)[0].itens[0].exato).toBe(true);
    expect(itemDaCampanha(contexto, "Campanha")).toMatchObject({
      rota: ["/campanhas", 5],
      exato: true,
    });
  });

  it("o jogador não tem Cenas", () => {
    const contexto = { ...BASE, campanha: { ...MESTRE, papel: "JOGADOR" as const } };

    expect(rotulos(contexto, 1)).toEqual(["Campanha", "Quadro", "Biblioteca", "Calendário"]);
  });

  it("o espectador passa por /espectador", () => {
    const contexto = { ...BASE, campanha: { ...MESTRE, papel: "ESPECTADOR" as const } };

    expect(itemDaCampanha(contexto, "Quadro")?.rota)
      .toEqual(["/campanhas", 5, "espectador", "quadro"]);
    expect(itemDaCampanha(contexto, "Biblioteca")?.indisponivel).toBe(false);
  });

  it("na prévia de um jogador, só a campanha abre", () => {
    const contexto = {
      ...BASE,
      campanha: { ...MESTRE, previa: { tipo: "jogador" as const, usuarioAlvoId: 9 } },
    };

    expect(itemDaCampanha(contexto, "Campanha")?.rota).toEqual(["/campanhas", 5, "previa", 9]);
    expect(rotulos(contexto, 1)).not.toContain("Cenas");
    for (const rotulo of ["Quadro", "Biblioteca", "Calendário"]) {
      expect(itemDaCampanha(contexto, rotulo)?.indisponivel).toBe(true);
    }
  });

  it("na prévia do espectador, o Quadro abre", () => {
    const contexto = {
      ...BASE,
      campanha: { ...MESTRE, previa: { tipo: "espectador" as const } },
    };

    expect(itemDaCampanha(contexto, "Quadro")?.indisponivel).toBe(false);
    expect(itemDaCampanha(contexto, "Calendário")?.indisponivel).toBe(true);
  });
});

describe("montarAtalhos", () => {
  const nomes = (contexto: ContextoNavegacao) => montarAtalhos(contexto).map((item) => item.rotulo);

  it("fora de campanha são as do site", () => {
    expect(nomes(BASE)).toEqual(["Campanhas", "Fichas"]);
  });

  it("dentro são até quatro da campanha", () => {
    expect(nomes({ ...BASE, campanha: MESTRE }))
      .toEqual(["Campanha", "Cenas", "Quadro", "Biblioteca"]);
    expect(nomes({ ...BASE, campanha: { ...MESTRE, papel: "JOGADOR" } }))
      .toEqual(["Campanha", "Quadro", "Biblioteca"]);
  });

  it("sem sessão é só Entrar", () => {
    expect(nomes({ ...BASE, usuario: null })).toEqual(["Entrar"]);
  });
});
