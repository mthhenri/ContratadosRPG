import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';

import type { CenaResumoDto } from '@contratados-rpg/shared/dtos/cena';
import { CenaStatusEnum, CenaTipoEnum } from '@contratados-rpg/shared/enums';

import { CampanhaCenaAtivaService } from './campanha-cena-ativa.service';
import { CampanhaIrPara, type CampanhaIrParaAtual, type CampanhaIrParaPrevia } from './campanha-ir-para.component';

const CAMPANHA = 8;
const INVESTIGACAO: CenaResumoDto = {
  id: 91, nome: 'Pistas', tipo: CenaTipoEnum.INVESTIGACAO, status: CenaStatusEnum.ATIVA, temEncontro: false,
};

@Component({
  imports: [CampanhaIrPara],
  template: `
    <app-campanha-ir-para
      [campanhaId]="campanhaId"
      [papel]="papel()"
      [atual]="atual()"
      [cenaAtiva]="cenaAtiva()"
      [bibliotecaAberta]="bibliotecaAberta()"
      [previa]="previa()"
      (alternarBiblioteca)="alternou.set(alternou() + 1)"
    />
  `,
})
class Hospedeiro {
  readonly campanhaId = CAMPANHA;
  readonly papel = signal<'MESTRE' | 'JOGADOR' | 'ESPECTADOR'>('MESTRE');
  readonly atual = signal<CampanhaIrParaAtual>('campanha');
  readonly cenaAtiva = signal<CenaResumoDto | null | undefined>(null);
  readonly bibliotecaAberta = signal<boolean | null>(false);
  readonly previa = signal<CampanhaIrParaPrevia | null>(null);
  readonly alternou = signal(0);
}

/** ui-46: o andar "Ir para" — mesmos lugares por papel, lugar atual marcado. */
describe('CampanhaIrPara', () => {
  let fixture: ComponentFixture<Hospedeiro>;
  let raiz: HTMLElement;
  let cenaLida: BehaviorSubject<CenaResumoDto | null>;
  let observar: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    cenaLida = new BehaviorSubject<CenaResumoDto | null>(null);
    observar = vi.fn(() => cenaLida.asObservable());
    TestBed.configureTestingModule({
      imports: [Hospedeiro],
      providers: [provideRouter([]), { provide: CampanhaCenaAtivaService, useValue: { observar } }],
    });
    fixture = TestBed.createComponent(Hospedeiro);
    fixture.detectChanges();
    raiz = fixture.nativeElement as HTMLElement;
  });

  const itens = () =>
    Array.from(raiz.querySelectorAll<HTMLElement>('[app-coluna-acoes-item]')).map((el) => ({
      texto: el.textContent?.trim(),
      href: el.getAttribute('href'),
      atual: el.getAttribute('aria-current'),
      el,
    }));
  const textos = () => itens().map((i) => i.texto);

  it('mestre sem cena: Campanha (atual), Cenas, Quadro, Biblioteca (abre o painel) e Calendário', () => {
    expect(textos()).toEqual(['Campanha', 'Cenas', 'Quadro', 'Biblioteca', 'Calendário']);
    expect(itens()[4].href).toBe(`/campanhas/${CAMPANHA}/calendario`);
    expect(itens()[2].href).toBe(`/campanhas/${CAMPANHA}/quadro`);
    expect(itens()[0]).toMatchObject({ href: `/campanhas/${CAMPANHA}`, atual: 'page' });
    expect(itens()[1].href).toBe(`/campanhas/${CAMPANHA}/cenas`);
    const biblioteca = itens()[3];
    expect(biblioteca.href).toBeNull();
    biblioteca.el.click();
    expect(fixture.componentInstance.alternou()).toBe(1);
  });

  it('mestre com cena aberta: o item da cena leva direto a ela, com o rótulo do tipo', () => {
    fixture.componentInstance.cenaAtiva.set(INVESTIGACAO);
    fixture.detectChanges();
    expect(textos()).toEqual(['Campanha', 'Investigação', 'Cenas', 'Quadro', 'Biblioteca', 'Calendário']);
    expect(itens()[1].href).toBe(`/campanhas/${CAMPANHA}/cenas/91`);
  });

  it('jogador: sem o hub "Cenas"; a cena ao vivo entra pelo resolvedor do hub', () => {
    fixture.componentInstance.papel.set('JOGADOR');
    fixture.componentInstance.cenaAtiva.set(INVESTIGACAO);
    fixture.detectChanges();
    expect(textos()).toEqual(['Campanha', 'Investigação', 'Quadro', 'Biblioteca', 'Calendário']);
    expect(itens()[1].href).toBe(`/campanhas/${CAMPANHA}/cenas`);
  });

  it('espectador: rotas do espectador e "Cena atual" sempre presente', () => {
    fixture.componentInstance.papel.set('ESPECTADOR');
    fixture.componentInstance.bibliotecaAberta.set(null);
    fixture.detectChanges();
    expect(itens().map(({ texto, href }) => [texto, href])).toEqual([
      ['Campanha', `/campanhas/${CAMPANHA}/espectador`],
      ['Cena atual', `/campanhas/${CAMPANHA}/espectador/iniciativa`],
      ['Quadro', `/campanhas/${CAMPANHA}/espectador/quadro`],
      ['Biblioteca', `/campanhas/${CAMPANHA}/espectador/documentos`],
      ['Calendário', `/campanhas/${CAMPANHA}/espectador/calendario`],
    ]);
  });

  it('prévia de espectador: o Quadro leva à rota do espectador, que tira os privados', () => {
    fixture.componentInstance.papel.set('ESPECTADOR');
    fixture.componentInstance.previa.set({ tipo: 'espectador' });
    fixture.detectChanges();
    const item = itens().find((candidato) => candidato.texto === 'Quadro')!;
    expect(item.href).toBe(`/campanhas/${CAMPANHA}/espectador/quadro`);
  });

  it('sem painel da Biblioteca na tela, o item navega; na própria Biblioteca, é o atual', () => {
    fixture.componentInstance.bibliotecaAberta.set(null);
    fixture.detectChanges();
    expect(itens()[3].href).toBe(`/campanhas/${CAMPANHA}/documentos`);

    fixture.componentInstance.atual.set('biblioteca');
    fixture.detectChanges();
    expect(itens()[3].atual).toBe('page');
    expect(itens()[0].atual).toBeNull();
  });

  it('prévia de jogador: "Sair da prévia" primeiro, rotas da prévia e Biblioteca indisponível', () => {
    fixture.componentInstance.papel.set('MESTRE');
    fixture.componentInstance.previa.set({ tipo: 'jogador', usuarioAlvoId: 3 });
    fixture.componentInstance.cenaAtiva.set(INVESTIGACAO);
    fixture.detectChanges();
    expect(itens().map(({ texto, href }) => [texto, href])).toEqual([
      ['Sair da prévia', `/campanhas/${CAMPANHA}`],
      ['Campanha', `/campanhas/${CAMPANHA}/previa/3`],
      ['Investigação', `/campanhas/${CAMPANHA}/previa/3/investigacao`],
      ['Quadro', null],
      ['Biblioteca', null],
      ['Calendário', null],
    ]);
    expect((itens()[3].el as HTMLButtonElement).disabled).toBe(true);
    expect((itens()[4].el as HTMLButtonElement).disabled).toBe(true);
    expect((itens()[5].el as HTMLButtonElement).disabled).toBe(true);
  });

  it('Calendário: é o atual na própria tela', () => {
    fixture.componentInstance.atual.set('calendario');
    fixture.detectChanges();
    expect(itens().find((item) => item.texto === 'Calendário')).toMatchObject({ atual: 'page' });
    expect(itens()[0].atual).toBeNull();
  });

  it('Quadro (quadro-02): é o atual na própria tela', () => {
    fixture.componentInstance.atual.set('quadro');
    fixture.detectChanges();
    expect(itens()[2]).toMatchObject({ texto: 'Quadro', atual: 'page' });
  });

  it('lê a cena sozinho só quando o consumidor não a fornece', () => {
    expect(observar).not.toHaveBeenCalled();
    fixture.componentInstance.cenaAtiva.set(undefined);
    fixture.detectChanges();
    expect(observar).toHaveBeenCalledWith(CAMPANHA, false);

    cenaLida.next(INVESTIGACAO);
    fixture.detectChanges();
    expect(textos()).toContain('Investigação');
  });
});
