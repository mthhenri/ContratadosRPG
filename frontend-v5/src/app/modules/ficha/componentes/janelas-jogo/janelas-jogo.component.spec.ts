import { TestBed } from "@angular/core/testing";
import {
  AmplificadorEnum, AtributoEnum, CondicaoEnum, HabilidadeEnum, ItemEnum, MaestriaEnum,
  ModificacaoEnum, MomentoHabilidadeEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import type { AgenteItemDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import { vi } from "vitest";

import { MarcasHabilidade } from "../../marcas-habilidade";
import { JogoAgente, type PedidoJogo } from "../../jogo-agente";
import { marcarDados } from "../../testing/dados-marcados";
import { montarParte, type FichaDeTeste } from "../../testing/ficha-de-teste";
import { JanelasJogo } from "./janelas-jogo.component";

const H = HabilidadeEnum;
const ATRIBUTOS = {
  DESTREZA: 3, FORCA: 3, LUTA: 3, PONTARIA: 3, VIGOR: 4,
  INTELECTO: 3, MEDICINA: 3, SENTIDOS: 3, SOCIAL: 1, VONTADE: 3,
};

function criarItem(
  id: string, item: ItemEnum, parcial: Partial<AgenteItemDto> = {},
): AgenteItemDto {
  return { id, item, quantidade: 1, modificacoes: {}, emUso: false, ...parcial };
}

function abrir(
  pedido: PedidoJogo,
  dados: FichaDeTeste & { readonly habilidades?: readonly HabilidadeEnum[] } = {},
) {
  const { habilidades = [], ...resto } = dados;
  const parte = montarParte(JanelasJogo, {
    ...resto,
    escolhas: {
      nivel: 10, atributos: ATRIBUTOS, ...resto.escolhas,
      habilidades: [
        ...habilidades.map((habilidade, indice) => ({ id: `h${indice}`, habilidade })),
        ...resto.escolhas?.habilidades ?? [],
      ],
    },
    estado: { energiaAtual: 30, vidaAtual: 50, ...resto.estado },
  });
  const jogo = TestBed.inject(JogoAgente);
  jogo.abrir(pedido);
  parte.tela.detectChanges();
  const texto = () => parte.raiz.textContent!.replace(/\s+/g, " ").trim();
  return {
    ...parte, jogo, texto, estado: () => parte.ficha().estado,
    itens: () => parte.ficha().escolhas.itens,
    /** Digita num campo de número pelo nome dele. */
    digitarEm: (rotulo: string, valor: number) => {
      const campo = parte.raiz.querySelector<HTMLInputElement>(`input[aria-label="${rotulo}"]`);
      if (!campo) throw new Error(`Não há campo "${rotulo}".`);
      campo.value = String(valor);
      campo.dispatchEvent(new Event("input", { bubbles: true }));
      campo.dispatchEvent(new Event("change", { bubbles: true }));
      campo.dispatchEvent(new Event("blur"));
      parte.tela.detectChanges();
    },
  };
}

afterEach(() => vi.restoreAllMocks());

describe("Teste", () => {
  const TESTE = {
    janela: "TESTE", titulo: "Teste de Vigor", atributo: AtributoEnum.VIGOR,
  } as const;

  it("fica com o maior dado e diz por quanto passou", () => {
    const { clicar, jogo, mudar, store, texto } = abrir({ ...TESTE, dt: 15 });
    const { dados, valor } = store.agente().testes.VIGOR;
    expect(dados.total).toBe(3);
    marcarDados([7, 20], [12, 20], [4, 20]);
    clicar("Rolar");
    const total = 12 + valor.total;
    expect(texto()).toContain(`Passou${total > 15 ? ` por ${total - 15}` : ""} contra DT 15.`);
    expect(jogo.rolagens()[0]).toMatchObject({ detalhe: "3D20 (7, 12, 4)", total: String(total) });
    expect(mudar).not.toHaveBeenCalled();
    clicar("Pronto");
    expect(jogo.pedido()).toBeNull();
  });

  it("depois de rolar, o foco fica na janela", () => {
    const { achar, clicar, raiz } = abrir(TESTE);
    document.body.append(raiz);
    achar("Rolar")!.focus();
    clicar("Rolar");
    expect(raiz.contains(document.activeElement)).toBe(true);
    raiz.remove();
  });

  it("sem saber a DT, só manda dizer o total", () => {
    const { clicar, texto } = abrir(TESTE);
    clicar("Rolar");
    expect(texto()).toContain("Diga o total ao Mestre.");
  });

  it("Segunda Chance soma um dado, cobra Energia e some quando passa", () => {
    const { achar, clicar, estado, texto } = abrir(
      { ...TESTE, dt: 18 }, { habilidades: [H.SEGUNDA_CHANCE] },
    );
    marcarDados([3, 20], [5, 20], [4, 20], [19, 20]);
    clicar("Rolar");
    expect(texto()).toContain("Falhou por");
    clicar("Segunda Chance: mais 1D20 (2 E)");
    expect(texto()).toContain("Passou");
    expect(estado().energiaAtual).toBe(28);
    expect(estado().usos).toEqual([{ id: H.SEGUNDA_CHANCE, cena: 1, turno: 1 }]);
    expect(achar("Segunda Chance: mais 1D20 (2 E)")).toBeUndefined();
  });

  it("no pior dado, a Segunda Chance tira o pior que saiu", () => {
    const { clicar, texto } = abrir(
      { ...TESTE, atributo: AtributoEnum.SOCIAL, dt: 14 },
      { escolhas: { atributos: { ...ATRIBUTOS, SOCIAL: 0 } }, habilidades: [H.SEGUNDA_CHANCE] },
    );
    marcarDados([2, 20], [15, 20]);
    clicar("Rolar");
    expect(texto()).toContain("Valeu o pior dado.");
    clicar("Segunda Chance: tirar o pior dado (2 E)");
    expect(texto()).toContain("Passou");
  });

  it("Esforço Extra troca Vida por valor no mesmo envio", () => {
    const { clicar, estado, mudar, digitarEm, store, texto } = abrir(
      TESTE, { habilidades: [H.ESFORCO_EXTRA] },
    );
    digitarEm("Esforço Extra", 2);
    marcarDados([10, 20], [4, 20], [2, 20]);
    clicar("Rolar");
    expect(estado().vidaAtual).toBe(44);
    expect(mudar).toHaveBeenCalledTimes(1);
    expect(texto()).toContain(String(12 + store.agente().testes.VIGOR.valor.total));
  });

  it("usa um dado guardado no lugar da rolagem, e ele sai da ficha", () => {
    const { clicar, escolher, estado, jogo } = abrir(
      TESTE, { estado: { dadosGuardados: [{ id: "d1", valor: 17 }] } },
    );
    escolher("Memória Perfeita", "d1");
    clicar("Rolar");
    expect(jogo.rolagens()[0].detalhe).toBe("1D20 (17)");
    expect(estado().dadosGuardados).toEqual([]);
  });

  it("avisa que passa do limite do turno, sem proibir", () => {
    const { clicar, estado, ficha, store, texto, tela } = abrir(TESTE, {
      escolhas: { habilidades: [{ id: "m", personalizado: {
        nome: "Grito", texto: "", custo: 9, momento: MomentoHabilidadeEnum.PREPARACAO, bonus: [],
      } }] },
    });
    const { total } = store.agente().limiteGasto;
    ficha.update((atual) =>
      ({ ...atual, estado: { ...atual.estado, gastoTurno: total - 5 } }));
    tela.detectChanges();
    clicar("Grito (9 E)");
    expect(texto()).toContain("Passa 4 E do limite de gasto do turno.");
    clicar("Rolar");
    expect(estado().energiaAtual).toBe(21);
    expect(estado().gastoTurno).toBe(total + 4);
  });
});

describe("Ataque", () => {
  const MACHADO = criarItem("a", ItemEnum.ARMA_MEDIANA, { emUso: true });
  const ATAQUE = { janela: "ATAQUE", itemId: "a", habilidades: [] } as const;

  it("rola o teste, depois o dano, e cobra cada habilidade no momento dela", () => {
    const { clicar, estado, jogo, store, texto } = abrir(
      ATAQUE, { escolhas: { itens: [MACHADO] }, habilidades: [H.FORCA_BRUTA] },
    );
    expect(texto()).toContain("crítico no 20");
    marcarDados([11, 20]);
    clicar("Rolar o ataque");
    expect(estado().energiaAtual).toBe(30);
    clicar("Acertou");
    clicar("Força Bruta (2 E)");
    clicar("Rolar o dano");
    expect(estado().energiaAtual).toBe(28);
    expect(estado().gastoTurno).toBe(2);
    expect(texto()).toContain("Dano total:");
    expect(jogo.rolagens().map(({ titulo }) => titulo))
      .toEqual(["Dano: Mediana", "Ataque: Mediana"]);
    expect(store.agente().atributos.FORCA).toBe(3);
  });

  it("no crítico, o dano é o máximo", () => {
    const { clicar, jogo, texto } = abrir(ATAQUE, { escolhas: { itens: [MACHADO] } });
    marcarDados([20, 20]);
    clicar("Rolar o ataque");
    clicar("Acertou");
    const [, dados, , fixo = "0"] = /Dano: (\S+)( \+ (\d+))?/.exec(texto())!;
    clicar("Rolar o dano");
    const maximo = [...dados.matchAll(/(\d+)D(\d+)/g)]
      .reduce((soma, [, quantos, faces]) => soma + Number(quantos) * Number(faces), Number(fixo));
    expect(jogo.rolagens()[0].total).toBe(String(maximo));
  });

  it("o combo leva ao golpe seguinte, e o ataque simples não aceita habilidade", () => {
    const { achar, clicar, jogo, texto } = abrir({
      ...ATAQUE, habilidades: [{ habilidade: H.FORCA_BRUTA }],
      depois: [{ id: "g2", habilidades: [] }],
    }, { escolhas: { itens: [MACHADO] }, habilidades: [H.FORCA_BRUTA] });
    clicar("Rolar o ataque");
    clicar("Errou");
    clicar("Próximo golpe do combo");
    expect(texto()).toContain("Soco");
    expect(jogo.pedido()).toMatchObject({ janela: "ATAQUE", depois: [] });
    clicar("Ataque simples");
    clicar("Rolar o ataque");
    clicar("Acertou, rolar o dano");
    expect(achar("Força Bruta (2 E)")).toBeUndefined();
    expect(texto()).toContain("Dano total:");
  });

  it("o Explosivo sai do inventário ao ser arremessado, e o dano ainda rola", () => {
    const { clicar, itens, texto } = abrir({ janela: "ATAQUE", itemId: "g", habilidades: [] }, {
      escolhas: { itens: [criarItem("g", ItemEnum.GRANADA_DE_MAO)] },
    });
    clicar("Rolar o ataque");
    expect(itens()).toEqual([]);
    clicar("Acertou, rolar o dano");
    expect(texto()).toContain("Dano total:");
  });

  it("no toque direto, o ataque já rola; o Explosivo espera a confirmação", () => {
    const direto = abrir({ ...ATAQUE, direto: true }, { escolhas: {
      itens: [MACHADO, criarItem("g", ItemEnum.GRANADA_DE_MAO)],
    } });
    expect(direto.achar("Rolar o ataque")).toBeUndefined();
    expect(direto.achar("Rolar dano")).toBeDefined();
    direto.jogo.abrir({ janela: "ATAQUE", itemId: "g", habilidades: [], direto: true });
    direto.tela.detectChanges();
    expect(direto.achar("Rolar o ataque")).toBeDefined();
  });

  it("no toque direto, o que está marcado na ficha entra, é cobrado e sai da marca", () => {
    const { jogo, tela, estado, texto } = abrir(ATAQUE, { escolhas: { itens: [MACHADO] } });
    const marcas = TestBed.inject(MarcasHabilidade);
    jogo.fechar();
    tela.detectChanges();
    marcas.alternar(H.FORCA_BRUTA);
    jogo.abrir({ ...ATAQUE, soDano: true, direto: true });
    tela.detectChanges();
    expect(texto()).toContain("Mediana, dano");
    expect(texto()).toContain("Usou Força Bruta, 2 E.");
    expect(estado().energiaAtual).toBe(28);
    expect(marcas.marcada(H.FORCA_BRUTA)).toBe(false);
  });

  it("avisa quando o item já saiu da ficha", () => {
    expect(abrir(ATAQUE).texto()).toContain("Este item saiu da ficha ou não ataca mais.");
  });
});

describe("Golpe recebido", () => {
  const GOLPE = { janela: "GOLPE" } as const;

  it("tira a resistência, mostra a prévia e perde a Vida", () => {
    const { clicar, estado, jogo, digitarEm, store, texto } = abrir(GOLPE);
    const segura = store.agente().resistencias.dano.total
      + store.agente().resistencias.tipos.FISICO.total;
    digitarEm("Quanto veio", 20);
    expect(texto()).toContain(`Vida vai de 50 para ${50 - 20 + segura}.`);
    expect(texto()).toContain(`${20 - segura} entra na Vida.`);
    clicar("Aplicar");
    expect(estado().vidaAtual).toBe(50 - 20 + segura);
    expect(texto()).toContain(`Passaram ${20 - segura} de dano.`);
    expect(jogo.rolagens()[0].titulo).toBe("Golpe recebido");
  });

  it("duas fontes de metade valem as duas: 80 vira 20 antes das resistências", () => {
    const { clicar, digitarEm, store, texto } = abrir(GOLPE, { escolhas: {
      amplificadores: [{ id: "a", amplificador: AmplificadorEnum.RESISTENTE }],
    } });
    const { dano, tipos } = store.agente().resistencias;
    digitarEm("Quanto veio", 80);
    clicar("Metade do dano");
    clicar("Amplificador Resistente: metade");
    expect(texto()).toContain(`${20 - dano.total - tipos.FISICO.total} entra na Vida.`);
  });

  it("mostra a conta do golpe, linha por linha", () => {
    const { clicar, digitarEm, raiz, store, tela } = abrir(GOLPE);
    expect(raiz.querySelector(".conta-dano")).toBeNull();
    raiz.querySelector<HTMLButtonElement>('[aria-label^="Físico,"]')!.click();
    tela.detectChanges();
    digitarEm("Quanto veio", 40);
    clicar("Metade do dano");
    const { dano, tipos } = store.agente().resistencias;
    const linhas = [...raiz.querySelectorAll(".conta-dano__linha")]
      .map(({ textContent }) => textContent!.replace(/\s+/g, " ").trim());
    expect(linhas[0]).toBe("Dano Físico 40");
    expect(linhas[1]).toBe("Metade do dano 40 ÷ 2−20");
    expect(linhas.at(-1)).toBe(`Passa${20 - dano.total - tipos.FISICO.total}`);
  });

  it("um golpe de dois tipos tem um campo para cada um", () => {
    const { clicar, digitarEm, estado, raiz, store, tela } = abrir(GOLPE);
    for (const tipo of ["Físico", "Químico"]) {
      raiz.querySelector<HTMLButtonElement>(`[aria-label^="${tipo},"]`)!.click();
      tela.detectChanges();
    }
    expect(raiz.querySelectorAll('[aria-pressed="true"].tipos__um')).toHaveLength(2);
    digitarEm("Dano Físico", 20);
    digitarEm("Dano Químico", 10);
    clicar("Aplicar");
    const { dano, tipos } = store.agente().resistencias;
    expect(estado().vidaAtual)
      .toBe(50 - 30 + 2 * dano.total + tipos.FISICO.total + tipos.QUIMICO.total);
  });

  it("o dano geral vem marcado e soma com um tipo, sem perder o que foi digitado", () => {
    const { clicar, digitarEm, estado, raiz, store, tela } = abrir(GOLPE);
    const botao = (tipo: string) =>
      raiz.querySelector<HTMLButtonElement>(`[aria-label^="${tipo},"]`)!;
    const tocar = (tipo: string) => {
      botao(tipo).click();
      tela.detectChanges();
    };
    expect(botao("Geral").getAttribute("aria-pressed")).toBe("true");
    tocar("Físico");
    expect(botao("Geral").getAttribute("aria-pressed")).toBe("false");
    tocar("Geral");
    digitarEm("Dano Físico", 20);
    digitarEm("Dano Geral", 10);
    clicar("Aplicar");
    const { dano, tipos } = store.agente().resistencias;
    expect(estado().vidaAtual).toBe(50 - 30 + 2 * dano.total + tipos.FISICO.total);
  });

  it("Não Vou Cair deixa com 1 e cobra a Energia dela", () => {
    const { clicar, estado, digitarEm } = abrir(GOLPE, { habilidades: [H.NAO_VOU_CAIR] });
    digitarEm("Quanto veio", 300);
    clicar("Não Vou Cair: fica com 1 (3 E)");
    clicar("Aplicar");
    expect(estado().vidaAtual).toBe(1);
    expect(estado().energiaAtual).toBe(27);
  });
});

describe("Curar, gastar e ganhar", () => {
  it("diz o antes e o depois, e aplica", () => {
    const { clicar, estado, texto } = abrir({ janela: "RECURSO", acao: "GASTAR" });
    clicar("+2");
    expect(texto()).toContain("Energia vai de 30 para 28");
    clicar("Gastar");
    expect(estado().energiaAtual).toBe(28);
  });

  it("a cura para no máximo", () => {
    const { clicar, estado, store } = abrir({ janela: "RECURSO", acao: "CURAR" });
    const maximo = store.agente().vidaMaxima.total;
    for (let vez = 0; vez < 20; vez += 1) clicar("+20");
    clicar("Curar");
    expect(estado().vidaAtual).toBe(maximo);
  });
});

describe("Condições", () => {
  const SANGRAMENTO = {
    id: "c", condicao: CondicaoEnum.SANGRAMENTO, acumulos: 2, faces: 8, turnos: 3,
  } as const;

  it("o dano da condição entra uma vez no turno", () => {
    marcarDados([8, 8], [7, 8]);
    const { clicar, estado, store } = abrir(
      { janela: "CONDICAO", id: "c" }, { estado: { condicoes: [SANGRAMENTO] } },
    );
    const passa = 15 - store.agente().resistencias.dano.total
      - store.agente().resistencias.tipos.FISICO.total;
    clicar(`Sofrer ${passa}`);
    expect(estado().vidaAtual).toBe(50 - passa);
    expect(estado().usos).toEqual([{ id: "c", cena: 1, turno: 1 }]);
  });

  it("falhar no teste põe a condição, e a de dano que já existe ganha um acúmulo", () => {
    const { clicar, escolher, estado, digitarEm, raiz, tela } = abrir(
      { janela: "RESISTIR" }, { estado: { condicoes: [SANGRAMENTO] } },
    );
    /** Há também uma escolha com este nome: o botão é o que tem o texto. */
    const apertar = (nome: string) => {
      [...raiz.querySelectorAll("button")].find((botao) => botao.textContent!.trim() === nome)!
        .click();
      tela.detectChanges();
    };
    escolher("Condição", CondicaoEnum.SANGRAMENTO);
    digitarEm("DT", 40);
    apertar("Testar");
    marcarDados([1, 20], [2, 20], [3, 20], [1, 20]);
    clicar("Rolar");
    clicar("Pôr Sangramento");
    expect(estado().condicoes).toEqual([
      { ...SANGRAMENTO, acumulos: 3, faces: 6, dt: 40 },
    ]);
  });

  it("o efeito de um aliado entra com o prazo", () => {
    const { clicar, escolher, estado, digitarEm } = abrir({ janela: "EFEITO" });
    escolher("Efeito", H.RECUAR);
    digitarEm("Turnos que ainda dura", 2);
    clicar("Pôr na ficha");
    expect(estado().efeitos).toMatchObject([{ efeito: H.RECUAR, turnos: 2 }]);
  });

  it("o item que um aliado usou entra com a duração rolada", () => {
    const { clicar, escolher, estado } = abrir({ janela: "EFEITO" });
    escolher("Efeito", `ITEM:${ItemEnum.ANESTESIA}`);
    marcarDados([4, 4]);
    clicar("Rolar 1D4 + 1");
    clicar("Pôr na ficha");
    expect(estado().itensAtivos).toMatchObject([{ item: ItemEnum.ANESTESIA, turnos: 5 }]);
  });
});

describe("Iniciativa e dados soltos", () => {
  it("rola no toque, num cartão, e só registra o que ficou depois das rerolagens", () => {
    marcarDados([1, 6], [2, 6], [6, 6], [5, 6]);
    const { jogo, raiz, store, tela, texto } = abrir({ janela: "INICIATIVA" });
    expect(store.agente().rerolagensIniciativa).toBe(3);
    expect(raiz.querySelector(".visor app-janela-iniciativa")).not.toBeNull();
    raiz.querySelector<HTMLButtonElement>("app-dados-rolados button")!.click();
    tela.detectChanges();
    expect(texto()).toContain("Restam 2");
    expect(jogo.rolagens()).toEqual([]);
    jogo.fechar();
    tela.detectChanges();
    expect(jogo.rolagens()).toMatchObject([{ titulo: "Iniciativa", total: "13" }]);
  });

  it("a cura de um Dom pode voltar para o próprio agente", () => {
    marcarDados([5, 6]);
    const { estado, raiz, tela } = abrir({
      janela: "FORMULA", titulo: "Cura", cura: true,
      formula: { dados: [{ quantidade: 1, faces: 6 }], fixo: 2 },
    });
    raiz.querySelector<HTMLButtonElement>("app-acoes-jogo button")!.click();
    tela.detectChanges();
    expect(estado().vidaAtual).toBe(57);
  });
});

describe("Habilidade", () => {
  it("cobra a Energia e conta no limite do turno", () => {
    const { clicar, estado, jogo } = abrir(
      { janela: "HABILIDADE", codigo: H.SACUDIR }, {
        habilidades: [H.SACUDIR],
        estado: { condicoes: [{ id: "c", condicao: CondicaoEnum.CAIDO }] },
      },
    );
    clicar("Usar (2 E)");
    expect(estado()).toMatchObject({ energiaAtual: 28, gastoTurno: 2 });
    expect(jogo.pedido()).toBeNull();
  });

  it("Sacudir tira a condição escolhida", () => {
    const { clicar, escolher, estado } = abrir({ janela: "HABILIDADE", codigo: H.SACUDIR }, {
      habilidades: [H.SACUDIR], estado: { condicoes: [{ id: "c", condicao: CondicaoEnum.CAIDO }] },
    });
    escolher("Condição que sai", "c");
    clicar("Usar (2 E)");
    expect(estado().condicoes).toEqual([]);
  });

  it("Memória Perfeita guarda os dados, e cada rerolagem custa 1 E", () => {
    const { clicar, estado, raiz, tela } = abrir(
      { janela: "HABILIDADE", codigo: H.MEMORIA_PERFEITA }, { habilidades: [H.MEMORIA_PERFEITA] },
    );
    marcarDados([4, 20], [9, 20], [15, 20], [18, 20]);
    clicar("Rolar os dados");
    raiz.querySelector<HTMLButtonElement>("app-dados-rolados button")!.click();
    tela.detectChanges();
    clicar("Usar (3 E)");
    expect(estado().dadosGuardados.map(({ valor }) => valor)).toEqual([18, 9, 15]);
    expect(estado().energiaAtual).toBe(27);
  });

  it("a Personalidade cobra a Energia fora do limite do turno", () => {
    const { clicar, estado } = abrir({ janela: "HABILIDADE", codigo: "PERSONALIDADE" }, {
      escolhas: { personalidade: {
        palavra: "Teimoso", significado: "", estagios: [{ custo: 2, texto: "Insiste." }],
      } },
    });
    clicar("Usar (2 E)");
    expect(estado()).toMatchObject({ energiaAtual: 28, gastoTurno: 0 });
  });
});

describe("Itens", () => {
  it("o item que cura pede o teste, gasta e devolve a Vida", () => {
    const { clicar, estado, itens, texto } = abrir(
      { janela: "ITEM", id: "k", item: ItemEnum.KIT_MEDICO },
      { escolhas: { itens: [criarItem("k", ItemEnum.KIT_MEDICO)] } },
    );
    clicar("Testar Medicina, DT 15");
    expect(itens()).toEqual([]);
    marcarDados([12, 20], [10, 20], [10, 10], [10, 10], [1, 10], [1, 10]);
    clicar("Rolar");
    clicar("Continuar");
    expect(texto()).toContain("O agente recupera 28 de Vida.");
    clicar("Aplicar");
    expect(estado().vidaAtual).toBe(78);
  });

  it("num aliado, a ficha de quem usa não muda", () => {
    const { clicar, escolher, estado } = abrir(
      { janela: "ITEM", id: "k", item: ItemEnum.KIT_MEDICO },
      { escolhas: { itens: [criarItem("k", ItemEnum.KIT_MEDICO)] } },
    );
    escolher("Em quem", "NUM_ALIADO");
    clicar("Testar Medicina, DT 15");
    marcarDados([19, 20]);
    clicar("Rolar");
    clicar("Continuar");
    clicar("Pronto");
    expect(estado().vidaAtual).toBe(50);
  });

  it("Mãos Firmes não falha, e o crítico vem no 19", () => {
    const { clicar, texto } = abrir({ janela: "ITEM", id: "k", item: ItemEnum.KIT_MEDICO }, {
      escolhas: {
        itens: [criarItem("k", ItemEnum.KIT_MEDICO)], maestria: MaestriaEnum.MAOS_FIRMES,
      },
    });
    clicar("Testar Medicina, DT 15");
    marcarDados([19, 20]);
    clicar("Rolar");
    expect(texto()).toContain("Crítico");
  });

  it("montar gasta a Sucata antes do teste e dá as modificações da folga", () => {
    const { clicar, itens, texto } = abrir({ janela: "MONTAR", id: "s" }, {
      escolhas: { itens: [criarItem("s", ItemEnum.SUCATA_DE_EXPLOSIVOS, { quantidade: 2 })] },
      habilidades: [H.EXPLOSIVO_CASEIRO],
    });
    clicar("Testar Intelecto, DT 15");
    expect(itens()).toMatchObject([{ id: "s", quantidade: 1 }]);
    marcarDados([18, 20]);
    clicar("Rolar");
    clicar("Montar");
    expect(texto()).toMatch(/O Explosivo fica pronto, com \d empilhamentos?/);
    clicar("Pôr no inventário");
    expect(itens()).toHaveLength(2);
    expect(itens()[1]).toMatchObject({ item: ItemEnum.GRANADA_DE_MAO, montado: true });
  });

  it("Sobrecarregar dobra a modificação e cobra a Energia", () => {
    const { clicar, escolher, estado, itens } = abrir({ janela: "ITEM_NA_CENA", id: "a" }, {
      escolhas: { itens: [criarItem("a", ItemEnum.ARMA_MEDIANA, {
        emUso: true, modificacoes: { REFORCADA: 1 },
      })] },
      habilidades: [H.SOBRECARREGAR],
    });
    escolher("Modificação", ModificacaoEnum.REFORCADA);
    clicar("Pôr no item");
    expect(itens()[0].sobrecarregada).toBe(ModificacaoEnum.REFORCADA);
    expect(estado().energiaAtual).toBe(27);
  });

  it("a modificação desativada volta com um teste", () => {
    const { clicar, itens } = abrir({ janela: "ITEM_NA_CENA", id: "a" }, {
      escolhas: { itens: [criarItem("a", ItemEnum.ARMA_MEDIANA, {
        modificacoes: { REFORCADA: 1 }, desativada: ModificacaoEnum.REFORCADA,
      })] },
    });
    clicar("Testar Intelecto, DT 22");
    marcarDados([20, 20]);
    clicar("Rolar");
    clicar("Reativar");
    expect(itens()[0].desativada).toBeUndefined();
  });
});

describe("Descanso", () => {
  it("diz o que devolve, termina a cena e enche a ficha até o máximo", () => {
    const { clicar, estado, store, texto } = abrir({ janela: "DESCANSO" }, {
      estado: { gastoTurno: 4, usos: [{ id: H.SACUDIR, cena: 1, turno: 1 }] },
    });
    expect(texto()).toMatch(/Recupera até \d+ de Energia e \d+ de Vida/);
    clicar("Descansar");
    expect(estado().usos).toEqual([]);
    expect(estado().vidaAtual).toBeGreaterThan(50);
    expect(estado().vidaAtual).toBeLessThanOrEqual(store.agente().vidaMaxima.total);
  });

  it("a refeição da mochila é gasta junto", () => {
    const { clicar, escolher, itens, mudar, raiz } = abrir({ janela: "DESCANSO" }, {
      escolhas: { itens: [criarItem("r", ItemEnum.REFEICAO)] },
    });
    expect(raiz.querySelector("app-escolha")).not.toBeNull();
    escolher("Refeição", "r");
    clicar("Descansar");
    expect(itens()).toEqual([]);
    expect(mudar).toHaveBeenCalledTimes(1);
  });

  it("não segura o Escape das outras janelas da ficha", () => {
    abrir({ janela: "DESCANSO" });
    const tecla = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
    document.dispatchEvent(tecla);
    expect(tecla.defaultPrevented).toBe(false);
  });
});
