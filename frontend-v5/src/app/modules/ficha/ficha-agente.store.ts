import { computed, DestroyRef, inject, Injectable, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { calcularAgente } from "@contratados-rpg/shared/motores/v5/ficha";
import { montarAgente, type MudancaDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { firstValueFrom } from "rxjs";

import { chaveNavegador } from "../../core/navegador/chave-navegador";
import { SessaoService } from "../../core/services/sessao.service";
import { TempoRealService } from "../../core/services/tempo-real.service";
import { NotificacaoService } from "../../shared/ui/notificacao/notificacao.service";
import { AcervoService } from "./acervo.service";
import { FichaAgenteService } from "./ficha-agente.service";
import type { Envio } from "./sincronia/envio";
import { nomearPartes } from "./sincronia/nomes-das-partes";
import {
  FalhaSincronia,
  SincroniaFicha,
  type AvisoSincronia,
  type EstadoSincronia,
  type GuardaEnvios,
} from "./sincronia/sincronia-ficha";

/**
 * A ficha 5.0.0 aberta numa tela (m13-06). A página o provê e chama `abrir`; as partes dela leem os
 * sinais e mudam a ficha por `mudar`. As contas são refeitas a cada mudança, no navegador.
 */
@Injectable()
export class FichaAgenteStore {
  private readonly transporte = inject(FichaAgenteService);
  private readonly acervo = inject(AcervoService);
  private readonly tempoReal = inject(TempoRealService);
  private readonly sessao = inject(SessaoService);
  private readonly notificacoes = inject(NotificacaoService);

  /** O agente ainda está sendo criado: nada se usa, rola nem gasta. */
  readonly criando: boolean = false;

  private sincronia: SincroniaFicha | null = null;
  private id: number | null = null;
  private readonly estado = signal<EstadoSincronia | null>(null);
  private readonly _falha = signal<string | null>(null);
  /** Quem abriu pode mudar a ficha, mas aqui só a lê. */
  private readonly soLeitura = signal(false);
  /** A imagem posta nesta tela; `undefined` enquanto vale a da abertura. */
  private readonly imagemTrocada = signal<string | null | undefined>(undefined);

  readonly aberta = computed(() => this.estado()?.aberta ?? null);
  readonly ficha = computed(() => this.estado()?.ficha ?? null);
  readonly podeEditar = computed(() =>
    !this.soLeitura() && (this.estado()?.aberta.podeEditar ?? false));
  readonly imagemUrl = computed(() => {
    const trocada = this.imagemTrocada();
    return trocada === undefined ? (this.estado()?.aberta.imagemUrl ?? null) : trocada;
  });
  readonly situacao = computed(() => this.estado()?.situacao ?? "SALVA");
  /** Por que a ficha não abriu, ou deixou de abrir. */
  readonly falha = this._falha.asReadonly();
  readonly entrada = computed(() => {
    const ficha = this.ficha();
    return ficha ? montarAgente(ficha) : null;
  });
  /** Todos os números da ficha, cada um com a sua conta. */
  readonly agente = computed(() => {
    const entrada = this.entrada();
    return entrada ? calcularAgente(entrada) : null;
  });

  constructor() {
    this.tempoReal.fichaAgenteIngressada$.pipe(takeUntilDestroyed()).subscribe((id) => {
      if (id === this.id) void this.sincronia?.sincronizar();
    });
    this.tempoReal.fichaAgenteMudou$.pipe(takeUntilDestroyed())
      .subscribe((evento) => this.sincronia?.receber(evento));
    this.tempoReal.acessoRevogado$.pipe(takeUntilDestroyed()).subscribe((evento) => {
      if (evento.fichaId === this.id && evento.usuarioId === this.sessao.usuario()?.id) {
        this.perderAcesso();
      }
    });
    const voltou = () => void this.sincronia?.sincronizar();
    const segurar = (evento: BeforeUnloadEvent) => {
      if (this.sincronia?.temPendencia()) evento.preventDefault();
    };
    addEventListener("online", voltou);
    addEventListener("beforeunload", segurar);
    inject(DestroyRef).onDestroy(() => {
      removeEventListener("online", voltou);
      removeEventListener("beforeunload", segurar);
      this.fechar();
    });
  }

  async abrir(id: number, soLeitura = false): Promise<void> {
    this.fechar();
    this.soLeitura.set(soLeitura);
    this.id = id;
    this._falha.set(null);
    const sincronia = new SincroniaFicha({
      id,
      transporte: this.transporte,
      guarda: this.criarGuarda(id),
      aoMudar: (estado) => this.estado.set(estado),
      aoAvisar: (aviso) => this.avisar(aviso),
    });
    this.sincronia = sincronia;
    try {
      await sincronia.iniciar();
      if (this.sincronia !== sincronia) return;
      this.tempoReal.conectar();
      this.tempoReal.entrarSalaFichaAgente(id);
    } catch (erro: unknown) {
      if (!(erro instanceof FalhaSincronia)) throw erro;
      if (this.sincronia !== sincronia) return;
      this._falha.set(erro.motivo === "SEM_CONEXAO"
        ? "Não foi possível falar com o servidor. Tente de novo em instantes."
        : erro.message || "Esta ficha não existe ou não está aberta para você.");
    }
  }

  mudar(...mudancas: readonly MudancaDto[]): void {
    if (!this.soLeitura()) this.sincronia?.mudar(mudancas);
  }

  /** A imagem fica fora do histórico: ela tem rota própria e muda na hora. */
  async trocarImagem(arquivo: File | null): Promise<void> {
    if (this.id === null || !this.podeEditar()) return;
    this.imagemTrocada.set(await firstValueFrom(this.acervo.trocarImagem(this.id, arquivo)));
  }

  /** Volta a ficha inteira a uma revisão. A volta também entra no histórico. */
  async restaurar(revisao: number): Promise<void> {
    const { id, sincronia } = this;
    if (id === null || !sincronia) return;
    await sincronia.sincronizar();
    sincronia.receber(await firstValueFrom(
      this.transporte.restaurar({ id, codigo: crypto.randomUUID(), revisao }),
    ));
  }

  private fechar(): void {
    if (this.id !== null) this.tempoReal.sairSalaFichaAgente(this.id);
    this.sincronia?.encerrar();
    this.sincronia = null;
    this.id = null;
    this.estado.set(null);
    this.imagemTrocada.set(undefined);
  }

  /** Por aba e por pessoa: outra conta no mesmo navegador não manda as mudanças desta. */
  private criarGuarda(id: number): GuardaEnvios {
    const chave = chaveNavegador(`ficha-pendente:${this.sessao.usuario()?.id ?? 0}:${id}`);
    return {
      ler: () => {
        try {
          return JSON.parse(sessionStorage.getItem(chave) ?? "[]") as readonly Envio[];
        } catch {
          return [];
        }
      },
      gravar: (envios) => {
        if (envios.length === 0) sessionStorage.removeItem(chave);
        else sessionStorage.setItem(chave, JSON.stringify(envios));
      },
    };
  }

  private avisar(aviso: AvisoSincronia): void {
    switch (aviso.tipo) {
      case "TROCADA":
        this.notificacoes.notificar({
          severidade: "aviso",
          resumo: "Sua mudança foi trocada",
          detalhe: `${aviso.autorNome} mudou ao mesmo tempo: ${nomearPartes(aviso.partes)}.`,
        });
        return;
      case "REMOVIDO":
        this.notificacoes.notificar({
          severidade: "aviso",
          resumo: "Sua mudança não valeu",
          detalhe: `Outra pessoa tirou o que você estava mudando: ${nomearPartes(aviso.partes)}.`,
        });
        return;
      case "RECUSADA":
        this.notificacoes.notificar({
          severidade: "erro", resumo: "A mudança não foi salva", detalhe: aviso.motivo,
        });
        return;
      case "SEM_ACESSO":
        this.perderAcesso();
    }
  }

  private perderAcesso(): void {
    this.sincronia?.encerrar();
    this._falha.set("Esta ficha não está mais aberta para você.");
    this.estado.set(null);
  }
}
