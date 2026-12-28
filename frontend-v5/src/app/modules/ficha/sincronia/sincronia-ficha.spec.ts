import {
  aplicarMudancas,
  compararFichas,
  criarFichaVazia,
  montarAgente,
  type AgenteCondicaoDto,
  type AgenteFichaDto,
  type FichaAgenteRevisaoDto,
  type FichaAgenteRevisoesDto,
  type MudancaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { CondicaoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { resumirAgente } from "@contratados-rpg/shared/motores/v5/ficha";

import { juntarMudanca, type Envio } from "./envio";
import {
  FalhaSincronia,
  SincroniaFicha,
  type AvisoSincronia,
  type EstadoSincronia,
  type MotivoFalha,
} from "./sincronia-ficha";

const vida = (diferenca: number): MudancaDto =>
  ({ tipo: "SOMAR", parte: "estado.vidaAtual", diferenca });
const historia = (valor: string): MudancaDto =>
  ({ tipo: "DEFINIR", parte: "textos.historia", valor });

/** Uma API de mentira com as mesmas funções da verdadeira, e quedas sob encomenda. */
class ApiFalsa {
  ficha: AgenteFichaDto;
  revisoes: FichaAgenteRevisaoDto[] = [];
  /** Os próximos pedidos falham assim. "PERDER" grava e não responde. */
  falhas: (MotivoFalha | "PERDER")[] = [];
  enviados: { codigo: string; mudancas: readonly MudancaDto[]; revisao: number }[] = [];
  abertas = 0;
  readonly telas: { tela: SincroniaFicha; pessoa: number; surda: boolean }[] = [];

  constructor() {
    const vazia = criarFichaVazia("Agente");
    this.ficha = { ...vazia, estado: { ...vazia.estado, vidaAtual: 40, energiaAtual: 10 } };
  }

  private responder(revisoes: readonly FichaAgenteRevisaoDto[]): FichaAgenteRevisoesDto {
    return {
      id: 1, revisao: this.revisoes.length, revisoes,
      resumo: resumirAgente(montarAgente(this.ficha)),
    };
  }

  private async rede(): Promise<"PERDER" | null> {
    await Promise.resolve();
    const falha = this.falhas.shift() ?? null;
    if (falha && falha !== "PERDER") throw new FalhaSincronia(falha, "motivo");
    return falha as "PERDER" | null;
  }

  gravar(pessoa: number, codigo: string, revisaoBase: number, mudancas: readonly MudancaDto[]) {
    if (this.revisoes.some((revisao) => revisao.codigo === codigo)) return;
    const depois = aplicarMudancas(this.ficha, mudancas);
    if (compararFichas(this.ficha, depois).length === 0) return;
    this.ficha = depois;
    const revisao: FichaAgenteRevisaoDto = {
      revisao: this.revisoes.length + 1, revisaoBase, codigo, autorId: pessoa,
      autorNome: `Pessoa ${pessoa}`, data: "", mudancas,
    };
    this.revisoes.push(revisao);
    for (const { tela, surda } of this.telas) if (!surda) tela.receber(this.responder([revisao]));
  }

  criarTela(pessoa: number, guardados: { envios: readonly Envio[] } = { envios: [] }) {
    const estados: EstadoSincronia[] = [];
    const avisos: AvisoSincronia[] = [];
    let numero = 0;
    const tela = new SincroniaFicha({
      id: 1,
      criarCodigo: () => `p${pessoa}-${++numero}`,
      guarda: { ler: () => guardados.envios, gravar: (envios) => { guardados.envios = envios; } },
      aoMudar: (estado) => estados.push(estado),
      aoAvisar: (aviso) => avisos.push(aviso),
      transporte: {
        abrir: async () => {
          await this.rede();
          this.abertas += 1;
          return {
            id: 1, usuarioId: 1, campanhaId: null, imagemUrl: null, copiaDe: null,
      podeEditar: true,
            revisao: this.revisoes.length, resumo: this.responder([]).resumo, ficha: this.ficha,
          };
        },
        enviar: async ({ codigo, revisao, mudancas }) => {
          this.enviados.push({ codigo, revisao, mudancas });
          const falha = await this.rede();
          this.gravar(pessoa, codigo, revisao, mudancas);
          if (falha === "PERDER") throw new FalhaSincronia("SEM_CONEXAO");
          return this.responder(this.revisoes.slice(revisao));
        },
        buscar: async ({ depoisDe }) => {
          await this.rede();
          return this.responder(this.revisoes.slice(depoisDe));
        },
      },
    });
    const registro = { tela, pessoa, surda: false };
    this.telas.push(registro);
    return {
      tela, avisos, estados, guardados, registro,
      get ultimo() { return estados.at(-1)!; },
      get vida() { return estados.at(-1)!.ficha.estado.vidaAtual; },
    };
  }
}

describe("SincroniaFicha", () => {
  let api: ApiFalsa;

  beforeEach(() => {
    vi.useFakeTimers();
    api = new ApiFalsa();
  });
  afterEach(() => vi.useRealTimers());

  const passar = (ms = 300) => vi.advanceTimersByTimeAsync(ms);

  it("mostra a mudança na hora e a manda depois, com cliques seguidos num envio só", async () => {
    const eu = api.criarTela(1);
    await eu.tela.iniciar();
    eu.tela.mudar([vida(-1)]);
    eu.tela.mudar([vida(-1)]);
    eu.tela.mudar([vida(-1)]);
    expect([eu.vida, eu.ultimo.situacao, api.enviados.length]).toEqual([37, "SALVANDO", 0]);
    await passar();
    expect(api.enviados.map(({ mudancas }) => mudancas)).toEqual([[vida(-3)]]);
    expect([eu.vida, eu.ultimo.situacao, eu.ultimo.aberta.revisao]).toEqual([37, "SALVA", 1]);
    expect(eu.guardados.envios).toEqual([]);
  });

  it("dois golpes ao mesmo tempo, de duas telas, descontam os dois nas duas", async () => {
    const [eu, outra] = [api.criarTela(1), api.criarTela(2)];
    await Promise.all([eu.tela.iniciar(), outra.tela.iniciar()]);
    eu.tela.mudar([vida(-12)]);
    outra.tela.mudar([vida(-7)]);
    await passar();
    expect([eu.vida, outra.vida, api.ficha.estado.vidaAtual]).toEqual([21, 21, 21]);
    expect([...eu.avisos, ...outra.avisos]).toEqual([]);
  });

  it("a mudança de outra pessoa entra por baixo da que ainda não foi enviada", async () => {
    const eu = api.criarTela(1);
    await eu.tela.iniciar();
    eu.tela.mudar([vida(-5)]);
    api.gravar(2, "x", 0, [vida(-10)]);
    expect(eu.vida).toBe(25);
    await passar();
    expect([eu.vida, api.ficha.estado.vidaAtual]).toEqual([25, 25]);
  });

  it("sem conexão, tudo fica na tela e guardado, e segue quando ela volta", async () => {
    const [eu, outra] = [api.criarTela(1), api.criarTela(2)];
    await Promise.all([eu.tela.iniciar(), outra.tela.iniciar()]);
    api.falhas = Array(6).fill("SEM_CONEXAO") as MotivoFalha[];
    eu.registro.surda = true;
    eu.tela.mudar([vida(-4)]);
    await passar();
    expect(eu.ultimo.situacao).toBe("SEM_CONEXAO");
    eu.tela.mudar([historia("Escrita sem internet")]);
    eu.tela.mudar([vida(1)]);
    expect([eu.vida, eu.guardados.envios.length]).toEqual([37, 2]);
    await passar(60_000);
    expect(eu.ultimo.situacao).toBe("SALVA");
    expect([eu.vida, outra.vida]).toEqual([37, 37]);
    expect(outra.ultimo.ficha).toEqual(eu.ultimo.ficha);
    expect(api.ficha.textos.historia).toBe("Escrita sem internet");
  });

  it("a resposta perdida não faz a mudança contar duas vezes", async () => {
    const eu = api.criarTela(1);
    await eu.tela.iniciar();
    eu.registro.surda = true;
    api.falhas = ["PERDER"];
    eu.tela.mudar([vida(-12)]);
    await passar();
    eu.tela.mudar([vida(-1)]);
    await passar(5_000);
    expect([eu.vida, api.ficha.estado.vidaAtual, eu.ultimo.situacao]).toEqual([27, 27, "SALVA"]);
    // O envio repetido foi igual ao primeiro: a mudança nova seguiu em outro.
    expect(new Set(api.enviados.map(({ codigo }) => codigo)).size).toBe(2);
  });

  it("recarregar a página no meio não perde o que faltava enviar", async () => {
    const guardados: { envios: readonly Envio[] } = { envios: [] };
    const antes = api.criarTela(1, guardados);
    await antes.tela.iniciar();
    antes.tela.mudar([vida(-6)]);
    antes.tela.encerrar();
    const depois = api.criarTela(1, guardados);
    await depois.tela.iniciar();
    expect(depois.vida).toBe(34);
    await passar();
    expect([depois.vida, api.ficha.estado.vidaAtual]).toEqual([34, 34]);
  });

  it("busca a revisão que faltou e ignora a que já veio", async () => {
    const eu = api.criarTela(1);
    await eu.tela.iniciar();
    eu.registro.surda = true;
    api.gravar(2, "a", 0, [vida(-1)]);
    eu.registro.surda = false;
    api.gravar(2, "b", 1, [vida(-2)]);
    await passar();
    eu.tela.receber({
      id: 1, revisao: 2, resumo: resumirAgente(montarAgente(api.ficha)), revisoes: api.revisoes,
    });
    expect([eu.vida, eu.ultimo.aberta.revisao, api.abertas]).toEqual([37, 2, 1]);
  });

  it("avisa quem teve a mudança trocada, uma vez, e só se a outra pessoa não a tinha visto",
    async () => {
      const eu = api.criarTela(1);
      await eu.tela.iniciar();
      eu.tela.mudar([historia("Minha")]);
      await passar();
      api.gravar(2, "x", 0, [historia("Dela")]);
      api.gravar(2, "y", 0, [historia("Dela de novo")]);
      expect(eu.avisos).toEqual([
        { tipo: "TROCADA", partes: ["textos.historia"], autorNome: "Pessoa 2" },
      ]);
      eu.tela.mudar([historia("Minha outra vez")]);
      await passar();
      api.gravar(2, "z", api.revisoes.length, [historia("Dela, sabendo")]);
      expect(eu.avisos).toHaveLength(1);
      expect(eu.ultimo.ficha.textos.historia).toBe("Dela, sabendo");
    });

  it("avisa que o elemento mudado já tinha sido tirado por outra pessoa", async () => {
    const condicao: AgenteCondicaoDto = { id: "c", condicao: CondicaoEnum.CAIDO };
    api.gravar(2, "a", 0, [{ tipo: "POR", parte: "estado.condicoes", elemento: condicao }]);
    const eu = api.criarTela(1);
    await eu.tela.iniciar();
    eu.registro.surda = true;
    api.gravar(2, "b", 1, [{ tipo: "TIRAR", parte: "estado.condicoes", id: "c" }]);
    eu.tela.mudar([{
      tipo: "ALTERAR", parte: "estado.condicoes", id: "c",
      campos: { condicao: CondicaoEnum.SURDO },
    }]);
    await passar();
    expect(eu.avisos).toEqual([{ tipo: "REMOVIDO", partes: ["estado.condicoes"] }]);
    expect([eu.ultimo.ficha.estado.condicoes, eu.ultimo.situacao]).toEqual([[], "SALVA"]);
  });

  it("desfaz na tela a mudança que a API recusou, com aviso", async () => {
    const eu = api.criarTela(1);
    await eu.tela.iniciar();
    api.falhas = ["RECUSADA"];
    eu.tela.mudar([vida(-6)]);
    await passar();
    expect([eu.vida, eu.ultimo.situacao]).toEqual([40, "SALVA"]);
    expect(eu.avisos).toEqual([{ tipo: "RECUSADA", motivo: "motivo" }]);
  });

  it("segue com o mesmo envio depois de reabrir a ficha desatualizada", async () => {
    const eu = api.criarTela(1);
    await eu.tela.iniciar();
    api.falhas = ["DESATUALIZADA"];
    eu.tela.mudar([vida(-6)]);
    await passar(1_000);
    expect([eu.vida, api.ficha.estado.vidaAtual, api.abertas]).toEqual([34, 34, 2]);
  });

  it("para e avisa quando o acesso acaba", async () => {
    const eu = api.criarTela(1);
    await eu.tela.iniciar();
    api.falhas = ["SEM_ACESSO"];
    eu.tela.mudar([vida(-6)]);
    await passar(60_000);
    expect(eu.avisos).toEqual([{ tipo: "SEM_ACESSO" }]);
    expect(api.enviados).toHaveLength(1);
  });

  it("abre a ficha de novo se os números da API forem outros, ou se faltar demais", async () => {
    const eu = api.criarTela(1);
    await eu.tela.iniciar();
    const resumo = { ...resumirAgente(montarAgente(api.ficha)), defesa: 99 };
    eu.tela.receber({ id: 1, revisao: 0, resumo, revisoes: [] });
    await passar();
    expect(api.abertas).toBe(2);
    eu.registro.surda = true;
    api.gravar(2, "a", 0, [vida(-3)]);
    eu.tela.receber({ id: 1, revisao: 1, resumo, revisoes: null });
    await passar();
    expect([api.abertas, eu.vida]).toEqual([3, 37]);
  });

  it("números que continuam diferentes ao buscar também reabrem a ficha", async () => {
    const eu = api.criarTela(1);
    await eu.tela.iniciar();
    eu.registro.surda = true;
    api.gravar(2, "a", 0, [vida(-3)]);
    api.revisoes[0] = { ...api.revisoes[0], mudancas: [vida(-1)] };
    await eu.tela.sincronizar();
    expect([eu.vida, api.abertas]).toEqual([37, 2]);
  });

  it("três telas mudando sem parar, com quedas, terminam iguais à API", async () => {
    const telas = [1, 2, 3].map((pessoa) => api.criarTela(pessoa));
    await Promise.all(telas.map(({ tela }) => tela.iniciar()));
    let semente = 7;
    const sortear = (limite: number) => {
      semente = (semente * 1_103_515_245 + 12_345) % 2_147_483_648;
      return Math.floor(semente / 65_536) % limite;
    };
    for (let passo = 0; passo < 300; passo += 1) {
      const { tela, registro } = telas[sortear(3)];
      const mudancas: readonly MudancaDto[] = [
        vida(sortear(9) - 4),
        { tipo: "SOMAR", parte: "estado.energiaAtual", diferenca: sortear(5) - 2 },
        historia(`Texto ${passo}`),
        { tipo: "DEFINIR", parte: "escolhas.nivel", valor: sortear(20) },
      ];
      if (sortear(6) === 0) api.falhas.push(sortear(2) ? "SEM_CONEXAO" : "PERDER");
      if (sortear(8) === 0) registro.surda = !registro.surda;
      tela.mudar([mudancas[sortear(4)]]);
      await passar(sortear(400));
    }
    api.falhas = [];
    for (const { registro } of telas) registro.surda = false;
    await Promise.all(telas.map(({ tela }) => tela.sincronizar()));
    await passar(60_000);
    for (const tela of telas) {
      expect(tela.ultimo.situacao).toBe("SALVA");
      expect(tela.ultimo.ficha).toEqual(api.ficha);
    }
  });
});

describe("juntarMudanca", () => {
  it("junta somas no mesmo sentido, mas não no contrário", () => {
    expect(juntarMudanca([vida(-10)], vida(-3))).toEqual([vida(-13)]);
    expect(juntarMudanca([vida(-10)], vida(3))).toEqual([vida(-10), vida(3)]);
    expect(juntarMudanca([historia("a")], historia("ab"))).toEqual([historia("ab")]);
  });

  it("não junta campos nem elementos diferentes, e respeita o tamanho do envio", () => {
    const usar = (id: string): MudancaDto => ({
      tipo: "SOMAR", parte: "escolhas.itens", id, campo: "quantidade", diferenca: -1,
    });
    expect(juntarMudanca([usar("a")], usar("b"))).toHaveLength(2);
    expect(juntarMudanca([usar("a")], usar("a"))).toEqual([{ ...usar("a"), diferenca: -2 }]);
    const cheio = Array.from({ length: 100 }, (_, numero) => usar(`i${numero}`));
    expect(juntarMudanca(cheio, usar("outro"))).toBeNull();
  });
});
