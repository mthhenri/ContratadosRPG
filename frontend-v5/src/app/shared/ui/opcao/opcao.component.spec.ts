import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { Opcao, type OpcaoFormato, type OpcaoTom } from './opcao.component';

@Component({
  imports: [Opcao],
  template: `<button
    app-opcao
    type="button"
    class="tela__opcao"
    [formato]="formato()"
    [tom]="tom()"
    [marcada]="marcada()"
    [tracejada]="tracejada()"
    (click)="cliques = cliques + 1"
  >
    <strong>Azul</strong>
  </button>`,
})
class Hospedeiro {
  readonly formato = signal<OpcaoFormato>('cartao');
  readonly tom = signal<OpcaoTom | null>(null);
  readonly marcada = signal<boolean | null>(null);
  readonly tracejada = signal(false);
  cliques = 0;
}

describe('Opcao', () => {
  function montar() {
    TestBed.configureTestingModule({ imports: [Hospedeiro] });
    const fixture = TestBed.createComponent(Hospedeiro);
    fixture.detectChanges();
    const opcao = () => (fixture.nativeElement as HTMLElement).querySelector('button')!;
    return { fixture, opcao, tela: fixture.componentInstance };
  }

  it('veste o botão nativo como cartão, mantendo a classe de quem usa, o conteúdo e o clique', () => {
    const { opcao, tela } = montar();

    expect(opcao().classList).toContain('opcao');
    expect(opcao().classList).toContain('opcao--cartao');
    expect(opcao().classList).toContain('tela__opcao');
    expect(opcao().querySelector(':scope > strong')?.textContent).toBe('Azul');
    opcao().click();
    expect(tela.cliques).toBe(1);
  });

  it('só anuncia marcada quando a tela informa', () => {
    const { fixture, opcao, tela } = montar();
    expect(opcao().hasAttribute('aria-pressed')).toBe(false);

    tela.marcada.set(false);
    fixture.detectChanges();
    expect(opcao().getAttribute('aria-pressed')).toBe('false');

    tela.marcada.set(true);
    fixture.detectChanges();
    expect(opcao().getAttribute('aria-pressed')).toBe('true');
  });

  it('troca de formato, ganha o tom e o traço interrompido', () => {
    const { fixture, opcao, tela } = montar();
    expect(opcao().className).not.toMatch(/opcao--(primario|neutro|energia|tracejada)/);

    tela.formato.set('etiqueta');
    tela.tom.set('energia');
    tela.tracejada.set(true);
    fixture.detectChanges();

    expect(opcao().classList).toContain('opcao--etiqueta');
    expect(opcao().classList).not.toContain('opcao--cartao');
    expect(opcao().classList).toContain('opcao--energia');
    expect(opcao().classList).toContain('opcao--tracejada');
  });
});
