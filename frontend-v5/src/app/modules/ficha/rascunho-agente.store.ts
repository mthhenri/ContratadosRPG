import { computed, DestroyRef, effect, inject, Injectable, signal } from "@angular/core";
import {
  aplicarCriacao,
  calcularCriacao,
  concluirCriacao,
  listarPendencias,
  type AgenteCriacaoDto,
} from "@contratados-rpg/shared/motores/v5/criacao";
import type { PassoCriacaoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { calcularAgente } from "@contratados-rpg/shared/motores/v5/ficha";
import {
  aplicarMudancas,
  montarAgente,
  MudancaInvalidaErro,
  type AgenteFichaDto,
  type MudancaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { firstValueFrom } from "rxjs";

import { SessaoService } from "../../core/services/sessao.service";
import { NotificacaoService } from "../../shared/ui/notificacao/notificacao.service";
import { AcervoService } from "./acervo.service";
import type { FichaAgenteStore } from "./ficha-agente.store";
import { FichaAgenteService } from "./ficha-agente.service";
import {
  apagarRascunho, criarRascunho, gravarRascunho, lerRascunho, type Rascunho,
} from "./rascunho-agente";

/**
 * O agente que está sendo criado (m13-13). É uma ficha de verdade que ainda não foi para a API: as
 * partes da ficha a leem e a mudam como se ela estivesse aberta, e tudo fica no aparelho até criar.
 */
@Injectable()
export class RascunhoAgenteStore implements Pick<FichaAgenteStore, keyof FichaAgenteStore> {
  private readonly transporte = inject(FichaAgenteService);
  private readonly acervo = inject(AcervoService);
  private readonly notificacoes = inject(NotificacaoService);
  private readonly usuarioId = inject(SessaoService).usuario()?.id ?? 0;

  private readonly guardado = lerRascunho(this.usuarioId);
  private readonly rascunho = signal<Rascunho>(this.guardado ?? criarRascunho());
  /** Só o que a pessoa mudou vai para o aparelho: abrir a página não cria um rascunho. */
  private readonly mexido = signal(this.guardado !== null);
  private readonly _imagem = signal<{ readonly arquivo: File; readonly url: string } | null>(null);
  private readonly _enviando = signal(false);

  readonly criando = true;
  /** Veio de outra visita. */
  readonly retomado = signal(this.guardado !== null);
  readonly enviando = this._enviando.asReadonly();
  readonly passo = computed(() => this.rascunho().passo);
  readonly vistos = computed(() => this.rascunho().vistos);
  readonly criacao = computed(() => this.rascunho().criacao);
  readonly ficha = computed<AgenteFichaDto | null>(() => this.rascunho().ficha);
  readonly calculada = computed(() =>
    calcularCriacao(this.criacao(), this.rascunho().ficha.escolhas.maestria !== null));
  readonly pendencias = computed(() => listarPendencias(this.rascunho()));

  readonly aberta = signal(null).asReadonly();
  readonly podeEditar = signal(true).asReadonly();
  readonly imagemUrl = computed(() => this._imagem()?.url ?? null);
  readonly situacao = signal("SALVA" as const).asReadonly();
  readonly falha = signal(null).asReadonly();
  readonly entrada = computed(() => montarAgente(this.rascunho().ficha));
  readonly agente = computed(() => calcularAgente(this.entrada()));

  constructor() {
    effect(() => {
      if (this.mexido()) gravarRascunho(this.usuarioId, this.rascunho());
    });
    inject(DestroyRef).onDestroy(() => this.soltarImagem());
  }

  abrir(): Promise<void> {
    return Promise.resolve();
  }

  restaurar(): Promise<void> {
    return Promise.resolve();
  }

  mudar(...mudancas: readonly MudancaDto[]): void {
    try {
      const ficha = aplicarMudancas(this.rascunho().ficha, mudancas);
      this.trocar({ ficha });
    } catch (erro: unknown) {
      if (!(erro instanceof MudancaInvalidaErro)) throw erro;
      this.notificacoes.notificar({
        severidade: "erro", resumo: "A mudança não valeu", detalhe: erro.message,
      });
    }
  }

  /** Muda uma escolha da criação e refaz na ficha o que depende dela. */
  mudarCriacao(campos: Partial<AgenteCriacaoDto>): void {
    const { criacao: antes, ficha } = this.rascunho();
    const depois = { ...antes, ...campos };
    this.trocar({ criacao: depois, ficha: aplicarCriacao({ ficha, antes, depois }) });
  }

  /** Fora de `mudar`: enquanto se escreve, o nome pode ficar vazio. */
  mudarNome(nome: string): void {
    this.trocar({ ficha: { ...this.rascunho().ficha, nome } });
  }

  irPara(passo: PassoCriacaoEnum): void {
    this.retomado.set(false);
    this.trocar({ passo, vistos: [...new Set([...this.vistos(), passo])] });
  }

  /** A imagem só sobe depois de a ficha existir, e não cabe no rascunho. */
  trocarImagem(arquivo: File | null): Promise<void> {
    this.soltarImagem();
    this._imagem.set(arquivo && { arquivo, url: URL.createObjectURL(arquivo) });
    return Promise.resolve();
  }

  recomecar(): void {
    this.soltarImagem();
    this.descartar();
    this.rascunho.set(criarRascunho());
  }

  /** Cria a ficha e devolve o código dela; `null` se não deu, e o rascunho continua. */
  async criar(): Promise<number | null> {
    this._enviando.set(true);
    try {
      const { id } = await firstValueFrom(
        this.transporte.criar(concluirCriacao(this.rascunho().ficha)),
      );
      this.descartar();
      const imagem = this._imagem();
      // Sem a imagem, a ficha já existe: o motivo sai na notificação, e ela se põe pela ficha.
      if (imagem) {
        await firstValueFrom(this.acervo.trocarImagem(id, imagem.arquivo)).catch(() => null);
      }
      return id;
    } catch {
      // O motivo já sai na notificação de erro.
      return null;
    } finally {
      this._enviando.set(false);
    }
  }

  private trocar(campos: Partial<Rascunho>): void {
    this.rascunho.update((atual) => ({ ...atual, ...campos }));
    this.mexido.set(true);
  }

  private descartar(): void {
    this.mexido.set(false);
    this.retomado.set(false);
    apagarRascunho(this.usuarioId);
  }

  private soltarImagem(): void {
    const imagem = this._imagem();
    if (imagem) URL.revokeObjectURL(imagem.url);
    this._imagem.set(null);
  }
}
