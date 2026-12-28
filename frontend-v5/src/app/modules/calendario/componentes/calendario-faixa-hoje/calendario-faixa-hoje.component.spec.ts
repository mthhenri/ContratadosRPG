import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import type { CalendarioEventoDto } from '@contratados-rpg/shared/dtos/calendario';

import { CalendarioFaixaHoje } from './calendario-faixa-hoje.component';

const evento = (id: number, titulo: string, inicio: string, fim: string | null): CalendarioEventoDto => ({
  id, campanhaId: 1, usuarioAutorId: 1, titulo, descricao: null, inicioData: inicio, fimData: fim,
  cor: '#aabbcc', oculto: false, editavel: false, anexos: [],
});

@Component({
  imports: [CalendarioFaixaHoje],
  template: `
    <app-calendario-faixa-hoje
      [hoje]="hoje()"
      [eventos]="eventos()"
      [podeAlterarHoje]="mestre()"
      (mudarHoje)="mudou = mudou + 1"
      (irParaHoje)="foi = foi + 1"
    />
  `,
})
class Hospedeiro {
  readonly hoje = signal<string | null>('2026-03-08');
  readonly mestre = signal(true);
  readonly eventos = signal<CalendarioEventoDto[]>([]);
  mudou = 0;
  foi = 0;
}

describe('CalendarioFaixaHoje', () => {
  function montar() {
    TestBed.configureTestingModule({ imports: [Hospedeiro] });
    const fixture = TestBed.createComponent(Hospedeiro);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, raiz: fixture.nativeElement as HTMLElement };
  }

  it('mostra a data do jogo e o dia da semana', () => {
    const { raiz } = montar();
    expect(raiz.querySelector('.faixa-hoje__data')?.textContent).toContain('8 de março de 2026');
    expect(raiz.querySelector('.faixa-hoje__semana')?.textContent).toContain('domingo');
  });

  it('mostra o acontecimento em andamento com "dia N de M"; o de um dia diz "hoje"', () => {
    const { fixture, host, raiz } = montar();
    host.eventos.set([
      evento(1, 'Transferência', '2026-03-06', '2026-03-10'),
      evento(2, 'Reunião', '2026-03-08', null),
      evento(3, 'Depois', '2026-03-09', null),
    ]);
    fixture.detectChanges();
    const itens = Array.from(raiz.querySelectorAll('.faixa-hoje__item')).map((item) => [
      item.querySelector('.faixa-hoje__titulo')?.textContent?.trim(),
      item.querySelector('.faixa-hoje__posicao')?.textContent?.trim(),
    ]);
    expect(itens).toEqual([
      ['Transferência', 'dia 3 de 5'],
      ['Reunião', 'hoje'],
    ]);
  });

  it('só o mestre tem "Mudar hoje"; clicar na data vai ao hoje', () => {
    const { fixture, host, raiz } = montar();
    (raiz.querySelector('.faixa-hoje__acao') as HTMLButtonElement).click();
    (raiz.querySelector('.faixa-hoje__data') as HTMLButtonElement).click();
    expect([host.mudou, host.foi]).toEqual([1, 1]);
    host.mestre.set(false);
    fixture.detectChanges();
    expect(raiz.querySelector('.faixa-hoje__acao')).toBeNull();
  });

  it('sem hoje avisa o mestre para definir, e os demais que o mestre ainda não definiu', () => {
    const { fixture, host, raiz } = montar();
    host.hoje.set(null);
    fixture.detectChanges();
    expect(raiz.querySelector('.faixa-hoje__vazio')?.textContent).toContain('Defina o dia de hoje no jogo');
    host.mestre.set(false);
    fixture.detectChanges();
    expect(raiz.querySelector('.faixa-hoje__vazio')?.textContent).toContain('O mestre ainda não definiu');
  });
});
