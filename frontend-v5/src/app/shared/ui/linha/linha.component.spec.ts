import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { Linha, LinhaTamanho } from './linha.component';

@Component({
  imports: [Linha],
  template: `
    <button
      app-linha
      type="button"
      class="tela__linha"
      [atual]="atual()"
      [marcada]="marcada()"
      [faixa]="faixa()"
      [tracejada]="tracejada()"
      [tamanho]="tamanho()"
      (click)="cliques = cliques + 1"
    >
      <strong>Contato na delegacia</strong>
      <span linhaNota>Ontem</span>
    </button>
  `,
})
class Hospedeiro {
  readonly atual = signal(false);
  readonly marcada = signal<boolean | null>(null);
  readonly faixa = signal<string | null>(null);
  readonly tracejada = signal(false);
  readonly tamanho = signal<LinhaTamanho>('padrao');
  cliques = 0;
}

describe('Linha', () => {
  function montar() {
    TestBed.configureTestingModule({ imports: [Hospedeiro] });
    const fixture = TestBed.createComponent(Hospedeiro);
    fixture.detectChanges();
    const linha = () => (fixture.nativeElement as HTMLElement).querySelector('button')!;
    return { fixture, linha, tela: fixture.componentInstance };
  }

  it('veste o botão nativo, mantendo a classe de quem usa e o clique', () => {
    const { linha, tela } = montar();

    expect(linha().classList).toContain('linha');
    expect(linha().classList).toContain('tela__linha');
    linha().click();
    expect(tela.cliques).toBe(1);
  });

  it('projeta o conteúdo no botão e a nota no lugar dela', () => {
    const { linha } = montar();

    expect(linha().querySelector(':scope > strong')?.textContent).toBe('Contato na delegacia');
    expect(linha().querySelector('.linha__nota > [linhaNota]')?.textContent).toBe('Ontem');
  });

  it('só anuncia atual e marcada quando a tela informa', () => {
    const { fixture, linha, tela } = montar();
    expect(linha().hasAttribute('aria-current')).toBe(false);
    expect(linha().hasAttribute('aria-pressed')).toBe(false);

    tela.atual.set(true);
    tela.marcada.set(false);
    fixture.detectChanges();
    expect(linha().getAttribute('aria-current')).toBe('true');
    expect(linha().getAttribute('aria-pressed')).toBe('false');

    tela.marcada.set(true);
    fixture.detectChanges();
    expect(linha().getAttribute('aria-pressed')).toBe('true');
  });

  it('desenha a faixa na cor recebida e o traço interrompido', () => {
    const { fixture, linha, tela } = montar();
    expect(linha().classList).not.toContain('linha--com-faixa');

    tela.faixa.set('red');
    tela.tracejada.set(true);
    fixture.detectChanges();
    expect(linha().classList).toContain('linha--com-faixa');
    expect(linha().classList).toContain('linha--tracejada');
    expect(linha().style.getPropertyValue('--linha-faixa')).toBe('red');
  });

  it('aceita o degrau pequeno', () => {
    const { fixture, linha, tela } = montar();
    tela.tamanho.set('pequeno');
    fixture.detectChanges();

    expect(linha().classList).toContain('linha--pequena');
  });
});
