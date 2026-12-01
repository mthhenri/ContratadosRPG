import {
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

import {
  montarGradeCalendarioMes,
  somarDiasCalendario,
  type CalendarioFaixaSemana,
} from '@contratados-rpg/shared/validators';

import { Icone } from '../../icone/icone.component';

/**
 * Um pedaço de faixa já recortado numa semana da grade (`recortarFaixaPorSemana`, de
 * `shared/validators`), mais o que a grade precisa para desenhá-lo. O primitivo não sabe o que é
 * acontecimento, anexo ou permissão: quem o hospeda traduz os seus dados para isto.
 */
export interface GradeCalendarioFaixa extends CalendarioFaixaSemana {
  readonly id: string | number;
  readonly rotulo: string;
  /** Cor de fundo da faixa (qualquer cor CSS; `#rrggbb` no calendário). */
  readonly cor: string;
  /** Cor do texto sobre a faixa, já escolhida pelo consumidor para manter o contraste. */
  readonly corTexto: string;
  /** `ponto`: marca com título, sem preenchimento (acontecimento de um dia). Padrão `faixa`. */
  readonly estilo?: 'faixa' | 'ponto';
  /** Registro planejado (futuro): contorno tracejado. */
  readonly planejado?: boolean;
}

export interface GradeCalendarioDiaEvento {
  readonly data: string;
}

export interface GradeCalendarioMenuDia extends GradeCalendarioDiaEvento {
  readonly x: number;
  readonly y: number;
}

export interface GradeCalendarioMenuFaixa {
  readonly id: string | number;
  readonly x: number;
  readonly y: number;
}

interface DiaDesenhado {
  readonly data: string;
  readonly numero: number;
  readonly coluna: number;
  readonly doMes: boolean;
  readonly futuro: boolean;
  readonly hoje: boolean;
  readonly marcador: number;
  readonly mais: number;
}

interface FaixaDesenhada extends GradeCalendarioFaixa {
  readonly linha: number;
}

interface SemanaDesenhada {
  readonly dias: readonly DiaDesenhado[];
  readonly faixas: readonly FaixaDesenhada[];
}

const ATRASO_TOQUE_LONGO_MS = 500;
const TOLERANCIA_TOQUE_LONGO_PX = 10;
const CABECALHOS_PADRAO = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

/**
 * Grade do mês, de domingo a sábado (spec `calendario-campanha-mundo`, pergunta aberta 2). Desenha os
 * dias de borda dos meses vizinhos, o "hoje", o dia selecionado, os dias futuros esmaecidos, as
 * faixas contínuas por semana, os pontos de um dia, o marcador de anexos e o "+N" quando o dia
 * lota. Emite clique, menu de contexto (botão direito, toque longo e teclado) e a navegação por
 * setas, por dia e por faixa.
 *
 * Toda a aritmética de datas vem das funções puras de `shared/validators` (texto `AAAA-MM-DD`,
 * nunca `Date`).
 */
@Component({
  selector: 'app-grade-calendario',
  imports: [Icone],
  templateUrl: './grade-calendario.component.html',
  styleUrl: './grade-calendario.component.scss',
})
export class GradeCalendario {
  readonly ano = input.required<number>();
  /** Mês de 1 a 12. */
  readonly mes = input.required<number>();
  /** Dia "de hoje" (`AAAA-MM-DD`); `null` desliga o destaque e o esmaecimento do futuro. */
  readonly hoje = input<string | null>(null);
  readonly selecionado = input<string | null>(null);
  readonly faixas = input<readonly GradeCalendarioFaixa[]>([]);
  /** Quantidade de anexos por dia (`AAAA-MM-DD` → total); dia sem entrada não mostra o marcador. */
  readonly marcadores = input<Readonly<Record<string, number>>>({});
  /** Faixas visíveis por semana; as que passam disso viram "+N" no dia. */
  readonly linhasMaximas = input(3);
  /** Texto acessível de um dia (ex.: "5 de março de 2026"). */
  readonly rotuloDia = input<(data: string) => string>((data) => data);
  readonly rotuloGrade = input('Calendário do mês');
  readonly cabecalhos = input<readonly string[]>(CABECALHOS_PADRAO);

  readonly diaClicado = output<GradeCalendarioDiaEvento>();
  readonly diaMenu = output<GradeCalendarioMenuDia>();
  readonly faixaClicada = output<{ id: string | number }>();
  readonly faixaMenu = output<GradeCalendarioMenuFaixa>();
  /** A seta saiu da grade: `-1` mês anterior, `1` próximo. O consumidor troca `ano`/`mes`. */
  readonly mesSolicitado = output<-1 | 1>();

  private readonly raiz = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destruir = inject(DestroyRef);

  /** Dia que recebe o foco por Tab (roving tabindex). */
  protected readonly dataFoco = signal<string | null>(null);
  private focoPendente: string | null = null;
  private temporizadorToque: ReturnType<typeof setTimeout> | null = null;
  private origemToque: { x: number; y: number } | null = null;
  private cliqueSuprimido = false;

  protected readonly semanasBase = computed(() => montarGradeCalendarioMes(this.ano(), this.mes()));

  protected readonly semanas = computed<readonly SemanaDesenhada[]>(() => {
    const hoje = this.hoje();
    const marcadores = this.marcadores();
    const limite = this.linhasMaximas();
    return this.semanasBase().map((semana, indice) => {
      const faixasDaSemana = this.empilhar(
        this.faixas().filter((faixa) => faixa.semana === indice),
      );
      const ocultasPorColuna = new Array<number>(7).fill(0);
      for (const faixa of faixasDaSemana) {
        if (faixa.linha >= limite) {
          for (let coluna = faixa.colunaInicio; coluna <= faixa.colunaFim; coluna += 1) {
            ocultasPorColuna[coluna] += 1;
          }
        }
      }
      return {
        dias: semana.map((dia, coluna) => ({
          data: dia.data,
          numero: Number(dia.data.slice(8, 10)),
          coluna,
          doMes: dia.doMes,
          futuro: hoje !== null && dia.data > hoje,
          hoje: hoje !== null && dia.data === hoje,
          marcador: marcadores[dia.data] ?? 0,
          mais: ocultasPorColuna[coluna],
        })),
        faixas: faixasDaSemana.filter((faixa) => faixa.linha < limite),
      };
    });
  });

  protected readonly focoEfetivo = computed(() => {
    const foco = this.dataFoco();
    const datas = this.semanasBase().flat().map((dia) => dia.data);
    if (foco !== null && datas.includes(foco)) {
      return foco;
    }
    const preferido = this.selecionado() ?? this.hoje();
    if (preferido !== null && datas.includes(preferido)) {
      return preferido;
    }
    return this.semanasBase().flat().find((dia) => dia.doMes)?.data ?? datas[0];
  });

  constructor() {
    effect(() => {
      this.semanasBase();
      if (this.focoPendente !== null) {
        const alvo = this.focoPendente;
        this.focoPendente = null;
        this.dataFoco.set(alvo);
        queueMicrotask(() => this.focarDia(alvo));
      }
    });
    this.destruir.onDestroy(() => this.cancelarToqueLongo());
  }

  /** Distribui as faixas de uma semana em linhas sem sobreposição (as mais compridas primeiro). */
  private empilhar(faixas: readonly GradeCalendarioFaixa[]): FaixaDesenhada[] {
    const ordenadas = [...faixas].sort(
      (a, b) =>
        a.colunaInicio - b.colunaInicio ||
        b.colunaFim - b.colunaInicio - (a.colunaFim - a.colunaInicio) ||
        String(a.id).localeCompare(String(b.id)),
    );
    const ocupacao: number[][] = [];
    return ordenadas.map((faixa) => {
      let linha = 0;
      while (
        ocupacao[linha] &&
        ocupacao[linha].some((coluna) => coluna >= faixa.colunaInicio && coluna <= faixa.colunaFim)
      ) {
        linha += 1;
      }
      ocupacao[linha] ??= [];
      for (let coluna = faixa.colunaInicio; coluna <= faixa.colunaFim; coluna += 1) {
        ocupacao[linha].push(coluna);
      }
      return { ...faixa, linha };
    });
  }

  protected ehPonto(faixa: GradeCalendarioFaixa): boolean {
    return (faixa.estilo ?? (faixa.colunaInicio === faixa.colunaFim && !faixa.continuaAntes && !faixa.continuaDepois ? 'ponto' : 'faixa')) === 'ponto';
  }

  // ── Interação ────────────────────────────────────────────────────────────

  protected aoClicarDia(data: string): void {
    if (this.cliqueSuprimido) {
      this.cliqueSuprimido = false;
      return;
    }
    this.dataFoco.set(data);
    this.diaClicado.emit({ data });
  }

  protected aoClicarFaixa(id: string | number): void {
    if (this.cliqueSuprimido) {
      this.cliqueSuprimido = false;
      return;
    }
    this.faixaClicada.emit({ id });
  }

  protected aoMenuDia(evento: MouseEvent, data: string): void {
    evento.preventDefault();
    this.diaMenu.emit({ data, x: evento.clientX, y: evento.clientY });
  }

  protected aoMenuFaixa(evento: MouseEvent, id: string | number): void {
    evento.preventDefault();
    evento.stopPropagation();
    this.faixaMenu.emit({ id, x: evento.clientX, y: evento.clientY });
  }

  protected aoPressionar(evento: PointerEvent, destino: () => void): void {
    if (evento.pointerType === 'mouse') {
      return;
    }
    this.cancelarToqueLongo();
    this.origemToque = { x: evento.clientX, y: evento.clientY };
    this.temporizadorToque = setTimeout(() => {
      this.temporizadorToque = null;
      this.cliqueSuprimido = true;
      destino();
    }, ATRASO_TOQUE_LONGO_MS);
  }

  protected aoMoverToque(evento: PointerEvent): void {
    if (this.origemToque === null) {
      return;
    }
    const deslocamento = Math.hypot(
      evento.clientX - this.origemToque.x,
      evento.clientY - this.origemToque.y,
    );
    if (deslocamento > TOLERANCIA_TOQUE_LONGO_PX) {
      this.cancelarToqueLongo();
    }
  }

  protected cancelarToqueLongo(): void {
    if (this.temporizadorToque !== null) {
      clearTimeout(this.temporizadorToque);
      this.temporizadorToque = null;
    }
    this.origemToque = null;
  }

  protected pressionarDia(evento: PointerEvent, data: string): void {
    this.aoPressionar(evento, () => this.diaMenu.emit({ data, x: evento.clientX, y: evento.clientY }));
  }

  protected pressionarFaixa(evento: PointerEvent, id: string | number): void {
    this.aoPressionar(evento, () => this.faixaMenu.emit({ id, x: evento.clientX, y: evento.clientY }));
  }

  protected aoTeclarDia(evento: KeyboardEvent, data: string): void {
    if (evento.key === 'ContextMenu' || (evento.shiftKey && evento.key === 'F10')) {
      evento.preventDefault();
      const caixa = (evento.currentTarget as HTMLElement).getBoundingClientRect();
      this.diaMenu.emit({ data, x: caixa.left + caixa.width / 2, y: caixa.top + caixa.height / 2 });
      return;
    }
    const passos: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    const passo = passos[evento.key];
    if (passo === undefined) {
      return;
    }
    evento.preventDefault();
    const alvo = somarDiasCalendario(data, passo);
    if (this.semanasBase().flat().some((dia) => dia.data === alvo)) {
      this.dataFoco.set(alvo);
      queueMicrotask(() => this.focarDia(alvo));
      return;
    }
    this.focoPendente = alvo;
    this.mesSolicitado.emit(passo < 0 ? -1 : 1);
  }

  protected aoTeclarFaixa(evento: KeyboardEvent, id: string | number): void {
    if (evento.key === 'ContextMenu' || (evento.shiftKey && evento.key === 'F10')) {
      evento.preventDefault();
      const caixa = (evento.currentTarget as HTMLElement).getBoundingClientRect();
      this.faixaMenu.emit({ id, x: caixa.left + caixa.width / 2, y: caixa.top + caixa.height / 2 });
    }
  }

  private focarDia(data: string): void {
    this.raiz.nativeElement
      .querySelector<HTMLElement>(`[data-data="${data}"]`)
      ?.focus();
  }
}
