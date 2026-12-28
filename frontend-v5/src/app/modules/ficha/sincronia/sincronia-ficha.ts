import {
  aplicarMudancas,
  lerParte,
  listarPartesPerdidas,
  montarAgente,
  saoIguais,
  type AgenteFichaDto,
  type FichaAgenteAlterarDto,
  type FichaAgenteRecuperadaDto,
  type FichaAgenteRevisaoDto,
  type FichaAgenteRevisoesDto,
  type FichaAgenteRevisoesListarDto,
  type MudancaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { resumirAgente } from "@contratados-rpg/shared/motores/v5/ficha";

import { juntarMudanca, type Envio } from "./envio";

/** Por que a API não respondeu com a ficha. */
export type MotivoFalha =
  /** Rede, servidor fora do ar ou reiniciando: vale tentar de novo. */
  | "SEM_CONEXAO"
  /** A ficha foi excluída ou a pessoa perdeu o acesso. */
  | "SEM_ACESSO"
  /** A API não aceitou a mudança. */
  | "RECUSADA"
  /** A cópia da tela não vale mais. */
  | "DESATUALIZADA";

export class FalhaSincronia extends Error {
  constructor(
    readonly motivo: MotivoFalha,
    mensagem = "",
  ) {
    super(mensagem);
    this.name = "FalhaSincronia";
  }
}

/** Como falar com a API. Toda falha chega como `FalhaSincronia`. */
export interface TransporteFicha {
  readonly abrir: (id: number) => Promise<FichaAgenteRecuperadaDto>;
  readonly enviar: (dto: FichaAgenteAlterarDto) => Promise<FichaAgenteRevisoesDto>;
  readonly buscar: (dto: FichaAgenteRevisoesListarDto) => Promise<FichaAgenteRevisoesDto>;
}

/** Onde fica o que ainda não chegou à API. */
export interface GuardaEnvios {
  readonly ler: () => readonly Envio[];
  readonly gravar: (envios: readonly Envio[]) => void;
}

export type SituacaoFicha = "SALVA" | "SALVANDO" | "SEM_CONEXAO";

/** O que a pessoa precisa saber, além do que já vê na ficha. */
export type AvisoSincronia =
  | { readonly tipo: "TROCADA"; readonly partes: readonly string[]; readonly autorNome: string }
  | { readonly tipo: "REMOVIDO"; readonly partes: readonly string[] }
  | { readonly tipo: "RECUSADA"; readonly motivo: string }
  | { readonly tipo: "SEM_ACESSO" };

export interface EstadoSincronia {
  /** O que a tela mostra: a ficha da API com as mudanças pendentes por cima. */
  readonly ficha: AgenteFichaDto;
  readonly aberta: FichaAgenteRecuperadaDto;
  readonly situacao: SituacaoFicha;
}

export interface SincroniaFichaOpcoes {
  readonly id: number;
  readonly transporte: TransporteFicha;
  readonly guarda: GuardaEnvios;
  readonly aoMudar: (estado: EstadoSincronia) => void;
  readonly aoAvisar: (aviso: AvisoSincronia) => void;
  readonly criarCodigo?: () => string;
}

/** Cliques seguidos cabem num envio só. */
const ESPERA_ENVIO_MS = 250;
const ESPERAS_NOVA_TENTATIVA_MS = [1_000, 2_000, 4_000, 8_000, 15_000];
/** Quantas gravações da pessoa são lembradas, para avisar se alguém passar por cima delas. */
const MAXIMO_LEMBRADAS = 30;

/**
 * Mantém uma ficha 5.0.0 igual à da API (m13-06). A mudança aparece na hora e segue depois; a de
 * outra pessoa entra por baixo da que ainda não foi enviada. Não conhece Angular nem tela.
 */
export class SincroniaFicha {
  private aberta: FichaAgenteRecuperadaDto | null = null;
  private envios: readonly Envio[] = [];
  private lembradas: readonly FichaAgenteRevisaoDto[] = [];
  private visivel: AgenteFichaDto | null = null;
  private semConexao = false;
  private enviando = false;
  private encerrada = false;
  private tentativas = 0;
  private temporizador: ReturnType<typeof setTimeout> | null = null;
  /** Abertura ou busca em andamento: quem chega no meio espera a mesma. */
  private atualizacao: Promise<void> | null = null;

  constructor(private readonly opcoes: SincroniaFichaOpcoes) {}

  /** Abre a ficha e retoma o que tinha ficado sem enviar. A falha sobe para a tela. */
  async iniciar(): Promise<void> {
    const aberta = await this.opcoes.transporte.abrir(this.opcoes.id);
    if (this.encerrada) return;
    this.envios = aberta.podeEditar ? this.opcoes.guarda.ler() : [];
    this.receberAberta(aberta);
    this.agendarEnvio(0);
  }

  /** Para tudo. O que falta enviar continua guardado para a próxima abertura. */
  encerrar(): void {
    this.encerrada = true;
    this.cancelarTemporizador();
  }

  /** Se ainda há mudança que só existe nesta tela. */
  temPendencia(): boolean {
    return this.envios.length > 0;
  }

  /** Muda a ficha na tela agora e a manda em seguida. Mudança sem sentido lança erro. */
  mudar(mudancas: readonly MudancaDto[]): void {
    if (!this.aberta || !this.visivel || !this.aberta.podeEditar || this.encerrada) return;
    const depois = aplicarMudancas(this.visivel, mudancas);
    if (saoIguais(depois, this.visivel)) return;
    for (const mudanca of mudancas) this.enfileirar(mudanca);
    this.visivel = depois;
    this.guardarEnvios();
    this.publicar();
    if (!this.semConexao) this.agendarEnvio(ESPERA_ENVIO_MS);
  }

  /** Revisões que chegaram, por aviso ou como resposta. */
  receber(resposta: FichaAgenteRevisoesDto): void {
    if (!this.aberta || resposta.id !== this.opcoes.id || this.encerrada) return;
    const falta = this.aplicarResposta(resposta);
    if (falta === "REVISOES") void this.atualizar();
    if (falta === "FICHA") void this.reabrir();
  }

  /** A conexão voltou, ou a pessoa entrou na sala: busca o que perdeu e manda o que falta. */
  async sincronizar(): Promise<void> {
    if (!this.aberta || this.encerrada) return;
    this.tentativas = 0;
    this.cancelarTemporizador();
    await this.atualizar();
    if (!this.semConexao) await this.enviar();
  }

  /** Aplica o que veio e diz o que ainda falta para a tela ficar igual à API. */
  private aplicarResposta(resposta: FichaAgenteRevisoesDto): "REVISOES" | "FICHA" | null {
    const { revisao, resumo, revisoes } = resposta;
    if (revisoes === null) return revisao === this.aberta!.revisao ? null : "FICHA";
    let falta: "REVISOES" | "FICHA" | null = null;
    for (const nova of revisoes) {
      if (nova.revisao <= this.aberta!.revisao) continue;
      if (nova.revisao > this.aberta!.revisao + 1) falta = "REVISOES";
      else if (!this.aplicarRevisao(nova)) falta = "FICHA";
      if (falta) break;
    }
    const { ficha, revisao: atual } = this.aberta!;
    if (!falta && revisao === atual && !saoIguais(resumo, resumirAgente(montarAgente(ficha)))) {
      falta = "FICHA";
    }
    this.refazerVisivel();
    this.publicar();
    return falta;
  }

  private aplicarRevisao(nova: FichaAgenteRevisaoDto): boolean {
    const aberta = this.aberta!;
    let ficha: AgenteFichaDto;
    try {
      ficha = aplicarMudancas(aberta.ficha, nova.mudancas);
    } catch {
      // Site e API com versões diferentes: a ficha pronta da API resolve.
      return false;
    }
    this.aberta = { ...aberta, ficha, revisao: nova.revisao };
    const meu = this.envios.find(({ codigo }) => codigo === nova.codigo);
    if (meu) {
      this.darBaixa(meu);
      this.lembradas = [...this.lembradas, nova].slice(-MAXIMO_LEMBRADAS);
      return true;
    }
    const partes = [...new Set(
      this.lembradas.flatMap((minha) => listarPartesPerdidas(minha, nova)),
    )];
    if (partes.length > 0) {
      // Uma vez avisada, a mudança trocada não é mais dela.
      this.lembradas = this.lembradas.filter(
        (minha) => listarPartesPerdidas(minha, nova).length === 0,
      );
      this.opcoes.aoAvisar({ tipo: "TROCADA", partes, autorNome: nova.autorNome });
    }
    return true;
  }

  /** O envio chegou. Avisa do que não valeu porque outra pessoa tirou o elemento. */
  private darBaixa(envio: Envio): void {
    this.envios = this.envios.filter(({ codigo }) => codigo !== envio.codigo);
    this.guardarEnvios();
    const tirados = new Set(envio.mudancas.flatMap((mudanca) =>
      mudanca.tipo === "TIRAR" ? [`${mudanca.parte}/${mudanca.id}`] : []));
    const partes = envio.mudancas.flatMap((mudanca) => {
      if (mudanca.tipo !== "ALTERAR" && mudanca.tipo !== "SOMAR") return [];
      const { parte, id } = mudanca;
      if (id === undefined || tirados.has(`${parte}/${id}`)) return [];
      const elementos = lerParte(this.aberta!.ficha, parte) as readonly { readonly id: string }[];
      return elementos.some((elemento) => elemento.id === id) ? [] : [parte];
    });
    if (partes.length > 0) {
      this.opcoes.aoAvisar({ tipo: "REMOVIDO", partes: [...new Set(partes)] });
    }
  }

  private enfileirar(mudanca: MudancaDto): void {
    const ultimo = this.envios.at(-1);
    const junto = ultimo && !ultimo.tentado ? juntarMudanca(ultimo.mudancas, mudanca) : null;
    if (ultimo && junto) {
      this.envios = [...this.envios.slice(0, -1), { ...ultimo, mudancas: junto }];
      return;
    }
    const criarCodigo = this.opcoes.criarCodigo ?? (() => crypto.randomUUID());
    this.envios = [...this.envios, {
      codigo: criarCodigo(), revisao: this.aberta!.revisao, mudancas: [mudanca], tentado: false,
    }];
  }

  private async enviar(): Promise<void> {
    const [envio] = this.envios;
    if (!envio || this.enviando || this.encerrada || !this.aberta) return;
    this.enviando = true;
    if (!envio.tentado) {
      // Daqui em diante o envio não muda mais: ele pode ter chegado mesmo sem resposta.
      this.envios = [{ ...envio, tentado: true }, ...this.envios.slice(1)];
      this.guardarEnvios();
    }
    this.publicar();
    const { codigo, revisao, mudancas } = envio;
    try {
      const resposta = await this.opcoes.transporte.enviar({
        id: this.opcoes.id, codigo, revisao, mudancas,
      });
      this.enviando = false;
      this.conectou();
      this.receber(resposta);
      // Não veio revisão para ele: ou não mudava nada, ou o elemento já tinha saído.
      const restante = this.envios.find((atual) => atual.codigo === codigo);
      if (restante) this.darBaixa(restante);
      this.refazerVisivel();
      this.publicar();
      this.agendarEnvio(0);
    } catch (erro: unknown) {
      this.enviando = false;
      await this.tratarFalha(erro, codigo);
    }
  }

  private async tratarFalha(erro: unknown, codigo?: string): Promise<void> {
    if (!(erro instanceof FalhaSincronia)) throw erro;
    if (this.encerrada) return;
    if (erro.motivo === "SEM_CONEXAO") {
      this.semConexao = true;
      this.publicar();
      const espera = ESPERAS_NOVA_TENTATIVA_MS[
        Math.min(this.tentativas, ESPERAS_NOVA_TENTATIVA_MS.length - 1)];
      this.tentativas += 1;
      this.agendar(() => void this.tentarDeNovo(), espera);
      return;
    }
    if (erro.motivo === "SEM_ACESSO") {
      this.encerrar();
      this.opcoes.aoAvisar({ tipo: "SEM_ACESSO" });
      return;
    }
    if (erro.motivo === "RECUSADA" && codigo !== undefined) {
      this.envios = this.envios.filter((envio) => envio.codigo !== codigo);
      this.guardarEnvios();
      this.opcoes.aoAvisar({ tipo: "RECUSADA", motivo: erro.message });
    }
    await this.reabrir();
    // A revisão que o envio dizia ter não existe mais: ele segue com a da ficha reaberta.
    if (erro.motivo === "DESATUALIZADA" && this.aberta) {
      const { revisao } = this.aberta;
      this.envios = this.envios.map((envio) => ({ ...envio, revisao }));
      this.guardarEnvios();
    }
    this.agendarEnvio(ESPERA_ENVIO_MS);
  }

  private async tentarDeNovo(): Promise<void> {
    await this.atualizar();
    if (!this.semConexao) await this.enviar();
  }

  /** Busca só as revisões que faltam. */
  private atualizar(): Promise<void> {
    return this.umaDeCadaVez(async () => {
      const resposta = await this.opcoes.transporte.buscar({
        id: this.opcoes.id, depoisDe: this.aberta!.revisao,
      });
      if (this.encerrada) return;
      this.conectou();
      // Já houve a busca: o que ainda falta é resolvido pela ficha inteira.
      if (this.aplicarResposta(resposta)) await this.abrirDeNovo();
    });
  }

  private reabrir(): Promise<void> {
    return this.umaDeCadaVez(() => this.abrirDeNovo());
  }

  private async abrirDeNovo(): Promise<void> {
    const aberta = await this.opcoes.transporte.abrir(this.opcoes.id);
    if (this.encerrada) return;
    this.conectou();
    this.receberAberta(aberta);
  }

  private umaDeCadaVez(operacao: () => Promise<void>): Promise<void> {
    this.atualizacao ??= operacao()
      .catch((erro: unknown) => this.tratarFalhaAoAtualizar(erro))
      .finally(() => { this.atualizacao = null; });
    return this.atualizacao;
  }

  /** Ao atualizar, só rede e acesso são falhas esperadas; as outras tentam de novo mais tarde. */
  private async tratarFalhaAoAtualizar(erro: unknown): Promise<void> {
    const semAcesso = erro instanceof FalhaSincronia && erro.motivo === "SEM_ACESSO";
    await this.tratarFalha(new FalhaSincronia(semAcesso ? "SEM_ACESSO" : "SEM_CONEXAO"));
  }

  private receberAberta(aberta: FichaAgenteRecuperadaDto): void {
    this.aberta = aberta;
    this.refazerVisivel();
    this.publicar();
  }

  /** Reaplica o que falta enviar por cima da ficha da API. */
  private refazerVisivel(): void {
    let visivel = this.aberta!.ficha;
    const validos = this.envios.filter((envio) => {
      try {
        visivel = aplicarMudancas(visivel, envio.mudancas);
        return true;
      } catch (erro: unknown) {
        const motivo = erro instanceof Error ? erro.message : "";
        this.opcoes.aoAvisar({ tipo: "RECUSADA", motivo });
        return false;
      }
    });
    if (validos.length !== this.envios.length) {
      this.envios = validos;
      this.guardarEnvios();
    }
    this.visivel = visivel;
  }

  private conectou(): void {
    this.semConexao = false;
    this.tentativas = 0;
  }

  private publicar(): void {
    if (this.encerrada || !this.aberta || !this.visivel) return;
    const situacao = this.semConexao ? "SEM_CONEXAO" : this.temPendencia() ? "SALVANDO" : "SALVA";
    this.opcoes.aoMudar({ ficha: this.visivel, aberta: this.aberta, situacao });
  }

  private guardarEnvios(): void {
    this.opcoes.guarda.gravar(this.envios);
  }

  private agendarEnvio(espera: number): void {
    if (this.envios.length === 0) return;
    this.agendar(() => void this.enviar(), espera);
  }

  private agendar(tarefa: () => void, espera: number): void {
    this.cancelarTemporizador();
    if (this.encerrada) return;
    this.temporizador = setTimeout(() => {
      this.temporizador = null;
      tarefa();
    }, espera);
  }

  private cancelarTemporizador(): void {
    if (this.temporizador !== null) clearTimeout(this.temporizador);
    this.temporizador = null;
  }
}
