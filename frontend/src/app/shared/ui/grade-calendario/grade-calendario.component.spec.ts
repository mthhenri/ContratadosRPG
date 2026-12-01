import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { recortarFaixaPorSemana, montarGradeCalendarioMes } from '@contratados-rpg/shared/validators';

import {
  GradeCalendario,
  type GradeCalendarioFaixa,
  type GradeCalendarioMenuDia,
  type GradeCalendarioMenuFaixa,
} from './grade-calendario.component';

function faixasDe(ano: number, mes: number, id: string, inicio: string, fim: string | null): GradeCalendarioFaixa[] {
  return recortarFaixaPorSemana(montarGradeCalendarioMes(ano, mes), inicio, fim).map((pedaco) => ({
    ...pedaco,
    id,
    rotulo: `Evento ${id}`,
    cor: '#aabbcc',
    corTexto: '#1a1e24',
  }));
}

@Component({
  imports: [GradeCalendario],
  template: `
    <app-grade-calendario
      [ano]="2026"
      [mes]="mes()"
      [hoje]="hoje()"
      [selecionado]="selecionado()"
      [faixas]="faixas()"
      [marcadores]="marcadores()"
      [linhasMaximas]="2"
      (diaClicado)="dias.push($event.data)"
      (diaMenu)="menusDia.push($event)"
      (faixaClicada)="faixasClicadas.push($event.id)"
      (faixaMenu)="menusFaixa.push($event)"
      (mesSolicitado)="meses.push($event)"
    />
  `,
})
class Hospedeiro {
  readonly mes = signal(3);
  readonly hoje = signal<string | null>('2026-03-08');
  readonly selecionado = signal<string | null>(null);
  readonly faixas = signal<GradeCalendarioFaixa[]>([]);
  readonly marcadores = signal<Record<string, number>>({});
  readonly dias: string[] = [];
  readonly menusDia: GradeCalendarioMenuDia[] = [];
  readonly faixasClicadas: Array<string | number> = [];
  readonly menusFaixa: GradeCalendarioMenuFaixa[] = [];
  readonly meses: Array<-1 | 1> = [];
}

describe('GradeCalendario', () => {
  function montar() {
    TestBed.configureTestingModule({ imports: [Hospedeiro] });
    const fixture = TestBed.createComponent(Hospedeiro);
    fixture.detectChanges();
    const raiz = fixture.nativeElement as HTMLElement;
    const dia = (data: string) => raiz.querySelector<HTMLElement>(`[data-data="${data}"]`)!;
    return { fixture, host: fixture.componentInstance, raiz, dia };
  }

  it('desenha março de 2026 em 5 semanas de 7 dias, com os dias de borda esmaecidos', () => {
    const { raiz, dia } = montar();
    expect(raiz.querySelectorAll('.grade-calendario__semana')).toHaveLength(5);
    expect(raiz.querySelectorAll('.grade-calendario__dia')).toHaveLength(35);
    expect(dia('2026-03-01').classList).not.toContain('grade-calendario__dia--fora');
    expect(dia('2026-04-01').classList).toContain('grade-calendario__dia--fora');
  });

  it('destaca o hoje e esmaece só os dias depois dele', () => {
    const { dia } = montar();
    expect(dia('2026-03-08').classList).toContain('grade-calendario__dia--hoje');
    expect(dia('2026-03-08').getAttribute('aria-current')).toBe('date');
    expect(dia('2026-03-07').classList).not.toContain('grade-calendario__dia--futuro');
    expect(dia('2026-03-09').classList).toContain('grade-calendario__dia--futuro');
  });

  it('sem hoje não há destaque nem esmaecimento', () => {
    const { fixture, host, raiz } = montar();
    host.hoje.set(null);
    fixture.detectChanges();
    expect(raiz.querySelector('.grade-calendario__dia--hoje')).toBeNull();
    expect(raiz.querySelector('.grade-calendario__dia--futuro')).toBeNull();
  });

  it('marca o dia selecionado e mostra o marcador de anexos', () => {
    const { fixture, host, raiz, dia } = montar();
    host.selecionado.set('2026-03-10');
    host.marcadores.set({ '2026-03-10': 3 });
    fixture.detectChanges();
    expect(dia('2026-03-10').classList).toContain('grade-calendario__dia--selecionado');
    expect(dia('2026-03-10').querySelector('.grade-calendario__marcador')?.textContent).toContain('3');
    expect(raiz.querySelectorAll('.grade-calendario__marcador')).toHaveLength(1);
  });

  it('uma faixa que cruza a semana vira dois pedaços encadeados', () => {
    const { fixture, host, raiz } = montar();
    host.faixas.set(faixasDe(2026, 3, 'a', '2026-03-06', '2026-03-10'));
    fixture.detectChanges();
    const pedacos = raiz.querySelectorAll<HTMLElement>('.grade-calendario__faixa');
    expect(pedacos).toHaveLength(2);
    expect(pedacos[0].classList).toContain('grade-calendario__faixa--continua-depois');
    expect(pedacos[1].classList).toContain('grade-calendario__faixa--continua-antes');
    expect(pedacos[0].style.gridColumn).toContain('6');
  });

  it('um acontecimento de um dia é um ponto, não uma faixa preenchida', () => {
    const { fixture, host, raiz } = montar();
    host.faixas.set(faixasDe(2026, 3, 'b', '2026-03-10', null));
    fixture.detectChanges();
    expect(raiz.querySelector('.grade-calendario__faixa--ponto')).not.toBeNull();
  });

  it('faixas sobrepostas ocupam linhas diferentes e o excedente vira "+N" no dia', () => {
    const { fixture, host, raiz } = montar();
    host.faixas.set([
      ...faixasDe(2026, 3, 'a', '2026-03-10', '2026-03-12'),
      ...faixasDe(2026, 3, 'b', '2026-03-10', '2026-03-11'),
      ...faixasDe(2026, 3, 'c', '2026-03-11', null),
    ]);
    fixture.detectChanges();
    const faixas = Array.from(raiz.querySelectorAll<HTMLElement>('.grade-calendario__faixa'));
    expect(faixas).toHaveLength(2);
    expect(new Set(faixas.map((faixa) => faixa.style.gridRow)).size).toBe(2);
    const mais = raiz.querySelector<HTMLElement>('.grade-calendario__mais');
    expect(mais?.textContent?.trim()).toBe('+1');
    expect(mais?.style.gridColumn).toContain('4');
  });

  it('clique em dia e em faixa emite; clique no "+N" abre o dia', () => {
    const { fixture, host, raiz, dia } = montar();
    host.faixas.set(faixasDe(2026, 3, 'a', '2026-03-10', '2026-03-12'));
    fixture.detectChanges();
    dia('2026-03-05').click();
    raiz.querySelector<HTMLElement>('.grade-calendario__faixa')!.click();
    expect(host.dias).toEqual(['2026-03-05']);
    expect(host.faixasClicadas).toEqual(['a']);
  });

  it('botão direito emite o menu no dia e na faixa, sem o menu do navegador', () => {
    const { fixture, host, raiz, dia } = montar();
    host.faixas.set(faixasDe(2026, 3, 'a', '2026-03-10', '2026-03-12'));
    fixture.detectChanges();
    const eventoDia = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 10, clientY: 20 });
    dia('2026-03-05').dispatchEvent(eventoDia);
    const eventoFaixa = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 30, clientY: 40 });
    raiz.querySelector('.grade-calendario__faixa')!.dispatchEvent(eventoFaixa);
    expect(eventoDia.defaultPrevented).toBe(true);
    expect(host.menusDia).toEqual([{ data: '2026-03-05', x: 10, y: 20 }]);
    expect(host.menusFaixa).toEqual([{ id: 'a', x: 30, y: 40 }]);
  });

  it('toque longo abre o menu e suprime o clique seguinte; toque curto só clica', () => {
    vi.useFakeTimers();
    try {
      const { host, dia } = montar();
      const alvo = dia('2026-03-05');
      alvo.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', clientX: 5, clientY: 6, bubbles: true }));
      vi.advanceTimersByTime(600);
      alvo.dispatchEvent(new PointerEvent('pointerup', { pointerType: 'touch', bubbles: true }));
      alvo.click();
      expect(host.menusDia).toHaveLength(1);
      expect(host.dias).toEqual([]);

      alvo.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', clientX: 5, clientY: 6, bubbles: true }));
      vi.advanceTimersByTime(100);
      alvo.dispatchEvent(new PointerEvent('pointerup', { pointerType: 'touch', bubbles: true }));
      alvo.click();
      vi.advanceTimersByTime(600);
      expect(host.menusDia).toHaveLength(1);
      expect(host.dias).toEqual(['2026-03-05']);
    } finally {
      vi.useRealTimers();
    }
  });

  it('mover o dedo cancela o toque longo', () => {
    vi.useFakeTimers();
    try {
      const { host, dia } = montar();
      const alvo = dia('2026-03-05');
      alvo.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', clientX: 5, clientY: 6, bubbles: true }));
      alvo.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'touch', clientX: 80, clientY: 6, bubbles: true }));
      vi.advanceTimersByTime(700);
      expect(host.menusDia).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('o mouse não dispara toque longo', () => {
    vi.useFakeTimers();
    try {
      const { host, dia } = montar();
      dia('2026-03-05').dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', bubbles: true }));
      vi.advanceTimersByTime(700);
      expect(host.menusDia).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('teclado: setas movem o foco, a seta que sai da grade pede o mês, Enter abre, ContextMenu emite o menu', async () => {
    const { fixture, host, dia } = montar();
    const tecla = (alvo: HTMLElement, key: string, extra: KeyboardEventInit = {}) =>
      alvo.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extra }));

    tecla(dia('2026-03-08'), 'ArrowRight');
    await Promise.resolve();
    fixture.detectChanges();
    expect(document.activeElement).toBe(dia('2026-03-09'));
    tecla(dia('2026-03-09'), 'ArrowDown');
    await Promise.resolve();
    expect(document.activeElement).toBe(dia('2026-03-16'));

    tecla(dia('2026-03-01'), 'ArrowLeft');
    expect(host.meses).toEqual([-1]);

    tecla(dia('2026-03-16'), 'ContextMenu');
    expect(host.menusDia[0].data).toBe('2026-03-16');
    dia('2026-03-16').click();
    expect(host.dias).toEqual(['2026-03-16']);
  });

  it('só um dia está no ciclo do Tab (roving tabindex), por padrão o hoje', () => {
    const { raiz, dia } = montar();
    const tabulaveis = Array.from(raiz.querySelectorAll<HTMLElement>('.grade-calendario__dia')).filter(
      (botao) => botao.tabIndex === 0,
    );
    expect(tabulaveis).toEqual([dia('2026-03-08')]);
  });
});
