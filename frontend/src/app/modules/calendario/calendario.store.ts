import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Subject, catchError, filter, finalize, merge, switchMap, tap } from 'rxjs';

import type { CalendarioAnexoDto, CalendarioEventoDto, CalendarioRecuperadoDto } from '@contratados-rpg/shared/dtos/calendario';
import {
  diasNoMes,
  formatarCalendarioData,
  lerCalendarioData,
  somarDiasCalendario,
} from '@contratados-rpg/shared/validators';

import { TempoRealService } from '../../core/services/tempo-real.service';
import { eventosDoDia, janelaDaAgenda, janelaDoMes } from './calendario-faixas';
import { CalendarioService } from './calendario.service';

export type CalendarioModo = 'MES' | 'AGENDA';

/**
 * Estado da página do calendário (provida por página). Lê o recorte de quem pede — uma janela por
 * vez, a do mês na visão Mês e a em volta do "hoje" na Agenda — e a refaz quando o tempo real avisa
 * (`calendario:alterado`, um invalidador sem dados), quando a conexão volta ou depois de uma
 * mutação. Toda leitura é um GET; `switchMap` descarta a anterior.
 *
 * As datas são sempre texto `AAAA-MM-DD`. O único `Date` daqui é o mês da vida real, só para abrir o
 * calendário enquanto o mestre não definiu o "hoje" do jogo.
 */
@Injectable()
export class CalendarioStore {
  private readonly calendarioService = inject(CalendarioService);
  private readonly tempoRealService = inject(TempoRealService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly recarregar$ = new Subject<void>();
  private campanhaIdAtual = 0;

  readonly campanhaId = signal(0);
  readonly ano = signal(new Date().getFullYear());
  readonly mes = signal(new Date().getMonth() + 1);
  readonly modo = signal<CalendarioModo>('MES');
  readonly diaAberto = signal<string | null>(null);

  readonly dados = signal<CalendarioRecuperadoDto | null>(null);
  readonly carregando = signal(true);
  readonly erro = signal(false);
  /** Já houve uma leitura bem-sucedida; esconde o esqueleto nas atualizações seguintes. */
  readonly carregouUmaVez = signal(false);

  readonly hoje = computed(() => this.dados()?.hojeData ?? null);
  readonly eventos = computed<readonly CalendarioEventoDto[]>(() => this.dados()?.eventos ?? []);
  readonly eventosDoDiaAberto = computed(() => {
    const dia = this.diaAberto();
    return dia === null ? [] : eventosDoDia(this.eventos(), dia);
  });
  readonly anexosDoDiaAberto = computed(() => {
    const dia = this.diaAberto();
    return dia === null ? [] : (this.dados()?.anexosDoDia ?? []).filter((anexo) => anexo.anexoData === dia);
  });

  /** Anexos presos a um dia da janela lida. */
  anexosDeDia(data: string): readonly CalendarioAnexoDto[] {
    return (this.dados()?.anexosDoDia ?? []).filter((anexo) => anexo.anexoData === data);
  }

  /** A janela que a tela pede agora. */
  private janela(): { inicioData: string; fimData: string } {
    const hoje = this.dados()?.hojeData ?? null;
    return this.modo() === 'AGENDA' && hoje !== null
      ? janelaDaAgenda(hoje)
      : janelaDoMes(this.ano(), this.mes());
  }

  iniciar(campanhaId: number): void {
    this.campanhaIdAtual = campanhaId;
    this.campanhaId.set(campanhaId);
    this.tempoRealService.conectar();
    this.tempoRealService.entrarSalaCampanha(campanhaId);
    this.destroyRef.onDestroy(() => this.tempoRealService.sairSalaCampanha(campanhaId));

    merge(
      this.recarregar$,
      this.tempoRealService.calendarioAlterado$.pipe(filter((evento) => evento.campanhaId === campanhaId)),
      // Revelar, ocultar ou remover um documento (ou apagar uma página do esquadrão) muda o que um
      // anexo mostra: refaz o GET, sem evento novo no servidor.
      this.tempoRealService.documentoAlterado$.pipe(filter((evento) => evento.campanhaId === campanhaId)),
      this.tempoRealService.paginaEsquadraoExcluida$.pipe(filter((evento) => evento.campanhaId === campanhaId)),
      this.tempoRealService.reconexao$,
    )
      .pipe(
        switchMap(() => this.ler()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
    this.recarregar();
  }

  /** Refaz a leitura da janela atual. */
  recarregar(): void {
    this.recarregar$.next();
  }

  private ler() {
    const { inicioData, fimData } = this.janela();
    return this.calendarioService.recuperar(this.campanhaIdAtual, inicioData, fimData).pipe(
      tap((dados) => {
        const primeiraLeitura = !this.carregouUmaVez();
        this.dados.set(dados);
        this.erro.set(false);
        this.carregouUmaVez.set(true);
        // Sem "hoje" o calendário fica no mês da vida real; com "hoje" abre nele, na primeira leitura.
        if (primeiraLeitura && dados.hojeData !== null) {
          this.irParaData(dados.hojeData, false);
        }
        this.garantirJanela(dados);
      }),
      catchError(() => {
        this.erro.set(true);
        return EMPTY;
      }),
      finalize(() => this.carregando.set(false)),
    );
  }

  /** Se a leitura veio para outra janela (o modo ou o "hoje" mudou nesse meio-tempo), lê de novo. */
  private garantirJanela(dados: CalendarioRecuperadoDto): void {
    const { inicioData, fimData } = this.janela();
    if (dados.inicioData !== inicioData || dados.fimData !== fimData) {
      this.recarregar();
    }
  }

  // ── Navegação ──────────────────────────────────────────────────────────────

  mesAnterior(): void {
    this.deslocarMes(-1);
  }

  mesSeguinte(): void {
    this.deslocarMes(1);
  }

  private deslocarMes(delta: -1 | 1): void {
    const total = this.ano() * 12 + (this.mes() - 1) + delta;
    this.ano.set(Math.floor(total / 12));
    this.mes.set((total % 12) + 1);
    this.recarregar();
  }

  /** Vai para o mês de uma data; `ler` refaz a leitura (a primeira leitura já está em curso). */
  irParaData(data: string, ler = true): void {
    const partes = lerCalendarioData(data);
    if (!partes) {
      return;
    }
    this.ano.set(partes.ano);
    this.mes.set(partes.mes);
    if (ler) {
      this.recarregar();
    }
  }

  irParaHoje(): void {
    const hoje = this.hoje();
    if (hoje !== null) {
      this.irParaData(hoje);
      this.diaAberto.set(hoje);
    }
  }

  mudarModo(modo: CalendarioModo): void {
    if (this.modo() === modo) {
      return;
    }
    this.modo.set(modo);
    this.recarregar();
  }

  // ── Dia aberto ─────────────────────────────────────────────────────────────

  abrirDia(data: string): void {
    this.diaAberto.set(data);
    const partes = lerCalendarioData(data);
    if (partes && this.modo() === 'MES' && (partes.ano !== this.ano() || partes.mes !== this.mes())) {
      this.irParaData(data);
    }
  }

  fecharDia(): void {
    this.diaAberto.set(null);
  }

  navegarDia(delta: -1 | 1): void {
    const dia = this.diaAberto();
    if (dia !== null) {
      this.abrirDia(somarDiasCalendario(dia, delta));
    }
  }

  /** Primeiro dia do mês visível (`AAAA-MM-01`). */
  primeiroDiaDoMes(): string {
    return formatarCalendarioData({ ano: this.ano(), mes: this.mes(), dia: 1 });
  }

  ultimoDiaDoMes(): string {
    return formatarCalendarioData({ ano: this.ano(), mes: this.mes(), dia: diasNoMes(this.ano(), this.mes()) });
  }
}
