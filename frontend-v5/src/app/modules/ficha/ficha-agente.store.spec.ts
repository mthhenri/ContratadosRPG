import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import {
  aplicarMudancas,
  criarFichaVazia,
  montarAgente,
  type AgenteFichaDto,
  type FichaAgenteRecuperadaDto,
  type MudancaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { resumirAgente } from "@contratados-rpg/shared/motores/v5/ficha";
import { Subject } from "rxjs";

import { SessaoService } from "../../core/services/sessao.service";
import { TempoRealService } from "../../core/services/tempo-real.service";
import { NotificacaoService } from "../../shared/ui/notificacao/notificacao.service";
import { FichaAgenteStore } from "./ficha-agente.store";

const CHAVE = "v5:contratados-rpg:ficha-pendente:1:7";
const golpe: MudancaDto = { tipo: "SOMAR", parte: "estado.vidaAtual", diferenca: -12 };

describe("FichaAgenteStore", () => {
  let api: HttpTestingController;
  let ficha: AgenteFichaDto;
  const notificar = vi.fn();
  const tempoReal = {
    conectar: vi.fn(),
    entrarSalaFichaAgente: vi.fn(),
    sairSalaFichaAgente: vi.fn(),
    fichaAgenteIngressada$: new Subject<number>(),
    fichaAgenteMudou$: new Subject<unknown>(),
    acessoRevogado$: new Subject<{ fichaId: number; usuarioId: number }>(),
  };

  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    const vazia = criarFichaVazia("Agente");
    ficha = { ...vazia, estado: { ...vazia.estado, vidaAtual: 30 } };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideHttpClientTesting(), FichaAgenteStore,
        { provide: TempoRealService, useValue: tempoReal },
        { provide: SessaoService, useValue: { usuario: () => ({ id: 1 }) } },
        { provide: NotificacaoService, useValue: { notificar } },
      ],
    });
    api = TestBed.inject(HttpTestingController);
  });

  const resumir = (atual: AgenteFichaDto) => resumirAgente(montarAgente(atual));
  const respirar = () => new Promise((resolver) => setTimeout(resolver));
  const pedir = (final: string) => api.expectOne(({ url }) => url.endsWith(final));

  async function abrir(soLeitura?: boolean): Promise<FichaAgenteStore> {
    const store = TestBed.inject(FichaAgenteStore);
    const abertura = store.abrir(7, soLeitura);
    const dados: FichaAgenteRecuperadaDto = {
      id: 7, usuarioId: 1, campanhaId: null, imagemUrl: null, copiaDe: null,
      podeEditar: true, revisao: 0,
      resumo: resumir(ficha), ficha,
    };
    pedir("/ficha/agente/7").flush({ sucesso: true, dados });
    await abertura;
    return store;
  }

  it("abre a ficha, faz as contas e entra na sala dela", async () => {
    const store = await abrir();
    expect(store.ficha()).toEqual(ficha);
    expect(store.podeEditar()).toBe(true);
    expect(store.agente()).not.toBeNull();
    expect(tempoReal.entrarSalaFichaAgente).toHaveBeenCalledWith(7);
  });

  it("aberta só para ler, não muda nem para quem poderia", async () => {
    const store = await abrir(true);
    expect(store.podeEditar()).toBe(false);
    store.mudar(golpe);
    expect(store.ficha()!.estado.vidaAtual).toBe(30);
    expect(sessionStorage.getItem(CHAVE)).toBeNull();
  });

  it("mostra a mudança na hora, guarda na aba e a apaga quando a API responde", async () => {
    const store = await abrir();
    store.mudar(golpe);
    expect([store.ficha()?.estado.vidaAtual, store.situacao()]).toEqual([18, "SALVANDO"]);
    expect(sessionStorage.getItem(CHAVE)).toContain("estado.vidaAtual");
    const saida = new Event("beforeunload", { cancelable: true });
    dispatchEvent(saida);
    expect(saida.defaultPrevented).toBe(true);

    const pedido = await vi.waitFor(() => pedir("/ficha/agente/7/mudancas"));
    const envio = pedido.request.body as { codigo: string; mudancas: MudancaDto[] };
    expect(envio.mudancas).toEqual([golpe]);
    pedido.flush({
      sucesso: true,
      dados: {
        id: 7, revisao: 1, resumo: resumir(aplicarMudancas(ficha, [golpe])),
        revisoes: [{
          revisao: 1, revisaoBase: 0, codigo: envio.codigo, autorId: 1, autorNome: "Ana",
          data: "", mudancas: [golpe],
        }],
      },
    });
    await respirar();
    expect([store.ficha()?.estado.vidaAtual, store.situacao()]).toEqual([18, "SALVA"]);
    expect(sessionStorage.getItem(CHAVE)).toBeNull();
  });

  it("diz por que não abriu, com e sem conexão", async () => {
    const store = TestBed.inject(FichaAgenteStore);
    let abertura = store.abrir(7);
    pedir("/ficha/agente/7").error(new ProgressEvent("error"));
    await abertura;
    expect(store.falha()).toContain("Não foi possível falar com o servidor");
    abertura = store.abrir(7);
    pedir("/ficha/agente/7").flush(
      { sucesso: false, mensagem: "Ficha não encontrada." }, { status: 404, statusText: "x" },
    );
    await abertura;
    expect(store.falha()).toBe("Ficha não encontrada.");
    expect(store.ficha()).toBeNull();
  });

  it("some da tela de quem perde o acesso, e só dela", async () => {
    const store = await abrir();
    tempoReal.acessoRevogado$.next({ fichaId: 7, usuarioId: 2 });
    expect(store.ficha()).not.toBeNull();
    tempoReal.acessoRevogado$.next({ fichaId: 7, usuarioId: 1 });
    expect(store.ficha()).toBeNull();
    expect(store.falha()).toBe("Esta ficha não está mais aberta para você.");
  });

  it("avisa com o nome da parte quando a mudança de outra pessoa troca a minha", async () => {
    const store = await abrir();
    store.mudar({ tipo: "DEFINIR", parte: "textos.historia", valor: "Minha" });
    const delas: MudancaDto = { tipo: "DEFINIR", parte: "textos.historia", valor: "Dela" };
    const pedido = await vi.waitFor(() => pedir("/ficha/agente/7/mudancas"));
    const { codigo, mudancas } = pedido.request.body as { codigo: string; mudancas: MudancaDto[] };
    const comum = { revisaoBase: 0, data: "" };
    pedido.flush({
      sucesso: true,
      dados: {
        id: 7, revisao: 2, resumo: resumir(aplicarMudancas(ficha, [delas])),
        revisoes: [
          { ...comum, revisao: 1, codigo, autorId: 1, autorNome: "Ana", mudancas },
          { ...comum, revisao: 2, codigo: "x", autorId: 2, autorNome: "Bia", mudancas: [delas] },
        ],
      },
    });
    await respirar();
    expect(store.ficha()?.textos.historia).toBe("Dela");
    expect(notificar).toHaveBeenCalledWith(expect.objectContaining({
      severidade: "aviso", detalhe: "Bia mudou ao mesmo tempo: história.",
    }));
  });

  it("sai da sala ao fechar a tela", async () => {
    await abrir();
    TestBed.resetTestingModule();
    expect(tempoReal.sairSalaFichaAgente).toHaveBeenCalledWith(7);
  });
});
