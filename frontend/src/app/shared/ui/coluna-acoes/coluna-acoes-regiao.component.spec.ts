import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ColunaAcoes, reiniciarColunaAcoesParaTeste } from './coluna-acoes.component';
import { ColunaAcoesItem } from './coluna-acoes-item.component';
import { ColunaAcoesRegiao } from './coluna-acoes-regiao.component';

@Component({
  imports: [ColunaAcoes, ColunaAcoesItem, ColunaAcoesRegiao],
  template: `
    <app-coluna-acoes id="teste-andares" rotulo="Ações da campanha">
      <app-coluna-acoes-regiao tipo="ferramentas">
        <button app-coluna-acoes-item icone="calculadora">Calculadora</button>
      </app-coluna-acoes-regiao>
      <app-coluna-acoes-regiao tipo="nesta-tela">
        <button app-coluna-acoes-item icone="membros" (click)="cliques.set(cliques() + 1)">Membros</button>
        <button app-coluna-acoes-item icone="excluir" [perigo]="true">Excluir campanha</button>
      </app-coluna-acoes-regiao>
      <app-coluna-acoes-regiao tipo="ir-para" [rotulo]="rotuloIrPara()">
        <a app-coluna-acoes-item icone="campanhas" [ativo]="true">Campanha</a>
      </app-coluna-acoes-regiao>
      <app-coluna-acoes-regiao tipo="nesta-tela" rotulo="Vazio">
        @if (false) {
          <button app-coluna-acoes-item icone="editar">Nunca</button>
        }
      </app-coluna-acoes-regiao>
    </app-coluna-acoes>
    <button id="fora">fora</button>
  `,
})
class HospedeiroAndares {
  readonly rotuloIrPara = signal<string | null>(null);
  readonly cliques = signal(0);
}

@Component({
  imports: [ColunaAcoes, ColunaAcoesItem, ColunaAcoesRegiao],
  template: `
    <app-coluna-acoes id="so-ir-para" rotulo="Ações">
      <app-coluna-acoes-regiao tipo="ir-para">
        <a app-coluna-acoes-item icone="campanhas">Campanha</a>
      </app-coluna-acoes-regiao>
    </app-coluna-acoes>
  `,
})
class HospedeiroSoIrPara {}

/** ui-46: os três andares da coluna e a folha "Mais" do mobile. */
describe('ColunaAcoesRegiao', () => {
  let fixture: ComponentFixture<HospedeiroAndares>;
  let raiz: HTMLElement;

  beforeEach(() => {
    localStorage.clear();
    reiniciarColunaAcoesParaTeste();
    TestBed.configureTestingModule({ imports: [HospedeiroAndares, HospedeiroSoIrPara] });
    fixture = TestBed.createComponent(HospedeiroAndares);
    fixture.detectChanges();
    raiz = fixture.nativeElement as HTMLElement;
  });

  const rotulos = () =>
    Array.from(raiz.querySelectorAll('.coluna-acoes__regiao > .coluna-acoes__categoria')).map((el) =>
      el.textContent?.trim(),
    );

  it('projeta os andares na ordem fixa — Ir para, Nesta tela, Ferramentas — não na ordem do template', () => {
    expect(rotulos()).toEqual(['Ir para', 'Nesta tela', 'Vazio', 'Ferramentas']);
    const itens = raiz.querySelector('.coluna-acoes__itens')!;
    expect(itens.firstElementChild?.classList).toContain('coluna-acoes__regiao--ir-para');
    expect(raiz.querySelector('.coluna-acoes__resto')?.lastElementChild?.classList).toContain(
      'coluna-acoes__regiao--ferramentas',
    );
  });

  it('cada andar é um grupo com nome acessível, e o rótulo pode ser trocado', () => {
    const irPara = raiz.querySelector('.coluna-acoes__regiao--ir-para')!;
    expect(irPara.getAttribute('role')).toBe('group');
    expect(irPara.getAttribute('aria-label')).toBe('Ir para');

    fixture.componentInstance.rotuloIrPara.set('Prévia · Íris');
    fixture.detectChanges();
    expect(irPara.getAttribute('aria-label')).toBe('Prévia · Íris');
    expect(rotulos()[0]).toBe('Prévia · Íris');
  });

  it('o item de perigo leva a classe própria', () => {
    const excluir = Array.from(raiz.querySelectorAll('[app-coluna-acoes-item]')).find(
      (el) => el.textContent?.trim() === 'Excluir campanha',
    )!;
    expect(excluir.classList).toContain('coluna-acoes__item--perigo');
  });

  it('"Mais" abre e fecha a folha, fecha ao escolher uma ação e ao clicar fora', () => {
    const mais = raiz.querySelector<HTMLButtonElement>('.coluna-acoes__mais')!;
    const resto = raiz.querySelector('.coluna-acoes__resto')!;
    expect(mais.getAttribute('aria-expanded')).toBe('false');
    expect(mais.getAttribute('aria-controls')).toBe(resto.id);

    mais.click();
    fixture.detectChanges();
    expect(mais.getAttribute('aria-expanded')).toBe('true');
    expect(resto.classList).toContain('coluna-acoes__resto--aberto');

    const membros = Array.from(resto.querySelectorAll<HTMLButtonElement>('button')).find(
      (el) => el.textContent?.trim() === 'Membros',
    )!;
    membros.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.cliques()).toBe(1);
    expect(resto.classList).not.toContain('coluna-acoes__resto--aberto');

    mais.click();
    fixture.detectChanges();
    raiz.querySelector<HTMLButtonElement>('#fora')!.click();
    fixture.detectChanges();
    expect(resto.classList).not.toContain('coluna-acoes__resto--aberto');
  });

  it('Esc fecha a folha e devolve o foco ao "Mais"', () => {
    const mais = raiz.querySelector<HTMLButtonElement>('.coluna-acoes__mais')!;
    mais.click();
    fixture.detectChanges();
    raiz
      .querySelector('app-coluna-acoes')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(mais.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(mais);
  });

  it('sem andar além de "Ir para", não há botão "Mais"', () => {
    const outra = TestBed.createComponent(HospedeiroSoIrPara);
    outra.detectChanges();
    expect((outra.nativeElement as HTMLElement).querySelector('.coluna-acoes__mais')).toBeNull();
  });
});
