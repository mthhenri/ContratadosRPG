import { HttpErrorResponse } from "@angular/common/http";
import { computed, inject, Injectable, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import type { CenaRecuperadaDto } from "@contratados-rpg/shared/dtos/cena";
import type { EncontroRecuperadoDto } from "@contratados-rpg/shared/dtos/encontro";
import { EncontroStatusEnum } from "@contratados-rpg/shared/enums";
import {
  catchError, debounceTime, EMPTY, filter, finalize, merge, Subject, switchMap, takeUntil,
  tap, type Observable,
} from "rxjs";

import { TempoRealService } from "../../core/services/tempo-real.service";
import { NotificacaoService } from "../../shared/ui/notificacao/notificacao.service";
import { CenaService } from "../cena/cena.service";
import type {
  CombateDaFicha, LugarNoCombate, PedidoAFicha,
} from "../ficha/combate-da-ficha";
import { CombateService } from "./combate.service";
import { acharDaVez, estaEmAndamento, listarAcabadas } from "./ler-combate";

export type FalhaDaCena = "SEM_ACESSO" | "SEM_CONEXAO";

/** Uma mudança costuma gerar mais de um aviso; juntos, eles viram uma leitura só. */
const ESPERA_DOS_AVISOS = 120;

/**
 * O combate de uma cena: a que a página abriu ou, sem uma, a que está em andamento. Os avisos do
 * tempo real só pedem outra leitura: assim um que chega atrasado não devolve a tela a um turno que
 * já passou, e quem volta da falta de internet lê o ponto em que a mesa está.
 */
@Injectable()
export class CombateDaCampanha implements CombateDaFicha {
  private readonly servico = inject(CombateService);
  private readonly cenas = inject(CenaService);
  private readonly tempoReal = inject(TempoRealService);
  private readonly notificacoes = inject(NotificacaoService);

  private readonly leituras = new Subject<void>();
  private readonly campanhaId = signal(0);
  /** `null` acompanha a cena em andamento, seja qual for. */
  private readonly cenaId = signal<number | null>(null);
  private readonly _cena = signal<CenaRecuperadaDto | null>(null);
  private readonly _falha = signal<FalhaDaCena | null>(null);
  private readonly mudancas = signal(0);
  /** Uma mudança respondeu: a leitura que saiu antes dela já nasceu velha. */
  private readonly mudou = new Subject<void>();
  private readonly _pedido = signal<PedidoAFicha | null>(null);
  /** Os eventos até aqui já foram contados à pessoa. */
  private ultimoVisto = { combate: 0, evento: 0 };

  readonly cena = this._cena.asReadonly();
  /** Por que a cena pedida não abriu, ou deixou de estar à vista. */
  readonly falha = this._falha.asReadonly();
  readonly combate = computed(() => {
    const encontro = this._cena()?.encontro ?? null;
    return encontro?.status === EncontroStatusEnum.ENCERRADO ? null : encontro;
  });
  /** Há uma mudança a caminho, e os botões esperam por ela. */
  readonly emOperacao = computed(() => this.mudancas() > 0);
  readonly pedido = this._pedido.asReadonly();
  readonly daVez = computed(() => {
    const combate = this.combate();
    return combate && acharDaVez(combate);
  });

  constructor() {
    this.leituras.pipe(
      debounceTime(ESPERA_DOS_AVISOS), switchMap(() => this.ler()), takeUntilDestroyed(),
    ).subscribe();
    const { tempoReal } = this;
    merge(
      tempoReal.encontroAlterado$.pipe(filter(({ encontro }) => this.ehDaqui(encontro.campanhaId))),
      tempoReal.cenaAlterada$.pipe(filter(({ campanhaId }) => this.ehDaqui(campanhaId))),
      tempoReal.campanhaIngressada$.pipe(filter((id) => this.ehDaqui(id))),
      tempoReal.reconexao$,
    ).pipe(takeUntilDestroyed()).subscribe(() => this.leituras.next());
  }

  /** Quem abre a página é que entra na sala da campanha. */
  abrir(campanhaId: number, cenaId: number | null = null): void {
    this.campanhaId.set(campanhaId);
    this.cenaId.set(cenaId);
    this._cena.set(null);
    this._falha.set(null);
    this._pedido.set(null);
    this.ler().subscribe();
  }

  reler(): void {
    this.leituras.next();
  }

  /** Manda uma mudança e mostra o combate que ela devolveu. */
  mudar(
    montar: (combate: EncontroRecuperadoDto) => Observable<EncontroRecuperadoDto>,
    depois?: () => void,
  ): void {
    const combate = this.combate();
    if (!combate) return;
    this.mandar(montar(combate).pipe(tap((mudado) => {
      this.mudou.next();
      const cena = this._cena();
      if (cena?.encontro?.id === mudado.id) this.mostrar({ ...cena, encontro: mudado });
    })), depois);
  }

  passarVez(): void {
    this.mudar((combate) => {
      const daVez = acharDaVez(combate);
      return daVez ? this.servico.avancar(combate.id, {
        rodada: combate.rodadaAtual, combatenteId: daVez.id,
      }) : EMPTY;
    });
  }

  pedir(pedido: PedidoAFicha): void {
    this._pedido.set(pedido);
  }

  atender(): void {
    this._pedido.set(null);
  }

  achar(fichaId: number): LugarNoCombate | null {
    const combate = this.combate();
    const combatente = combate?.combatentes.find((um) => um.fichaId === fichaId);
    return combate && combatente ? {
      semIniciativa: combatente.iniciativa === null,
      emAndamento: estaEmAndamento(combate),
      ehAVez: this.daVez()?.id === combatente.id,
    } : null;
  }

  dizerIniciativa(fichaId: number, total: number): void {
    this.mudar((combate) => {
      const combatente = combate.combatentes.find((um) => um.fichaId === fichaId);
      return combatente ? this.servico.dizerIniciativa(combatente.id, total) : EMPTY;
    });
  }

  private mandar(pedido: Observable<unknown>, depois?: () => void): void {
    this.mudancas.update((quantas) => quantas + 1);
    pedido.pipe(finalize(() => {
      this.mudancas.update((quantas) => quantas - 1);
      this.leituras.next();
    })).subscribe({
      complete: () => depois?.(),
      // O aviso geral já diz o que houve; a leitura seguinte mostra como a mesa ficou.
      error: () => undefined,
    });
  }

  private ler(): Observable<unknown> {
    const [campanhaId, cenaId] = [this.campanhaId(), this.cenaId()];
    if (!campanhaId) return EMPTY;
    const continua = () => campanhaId === this.campanhaId() && cenaId === this.cenaId();
    return (cenaId === null ? this.cenas.recuperarAtiva(campanhaId)
      : this.cenas.recuperar(cenaId)).pipe(
      takeUntil(this.mudou),
      filter(continua),
      tap((cena) => {
        if (cena && !this.ehDaqui(cena.campanhaId)) this.recusar();
        else this.mostrar(cena);
      }),
      catchError((erro: unknown) => {
        if (!continua()) return EMPTY;
        if (erro instanceof HttpErrorResponse && [403, 404].includes(erro.status)) this.recusar();
        else if (!this._cena()) this._falha.set("SEM_CONEXAO");
        return EMPTY;
      }),
    );
  }

  /** A cena não é desta pessoa, ou deixou de ser: nada dela continua à vista. */
  private recusar(): void {
    this._cena.set(null);
    // Sem uma cena pedida, a que estava em andamento acabou entre a lista e a leitura.
    if (this.cenaId() !== null) this._falha.set("SEM_ACESSO");
  }

  private mostrar(cena: CenaRecuperadaDto | null): void {
    this._cena.set(cena);
    this._falha.set(null);
    const combate = cena?.encontro;
    if (!combate) return;
    const { combate: visto, evento } = this.ultimoVisto;
    if (visto === combate.id) {
      for (const { texto } of listarAcabadas(combate, evento)) {
        this.notificacoes.notificar({ severidade: "informacao", resumo: `${texto}.` });
      }
    }
    this.ultimoVisto = {
      combate: combate.id,
      evento: Math.max(visto === combate.id ? evento : 0, ...combate.eventos.map(({ id }) => id)),
    };
  }

  private ehDaqui(campanhaId: number | null): boolean {
    return campanhaId === this.campanhaId();
  }
}
