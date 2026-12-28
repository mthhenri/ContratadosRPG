import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { RolagemResumoDto } from '@contratados-rpg/shared/dtos/rolagem';
import { RolagemVisibilidadeEnum } from '@contratados-rpg/shared/enums';

import { HistoricoRolagensSidebar } from './historico-rolagens-sidebar.component';
import { HistoricoRolagensJanelaService } from './historico-rolagens-janela.service';

function criarItem(sobrescritas: Partial<RolagemResumoDto> = {}): RolagemResumoDto {
  return {
    id: 1,
    fichaId: 3,
    encontroCombatenteId: null,
    campanhaId: 5,
    usuarioId: 1,
    nomeAutor: 'Agente',
    nomeFicha: 'Ficha',
    rotulo: 'Dano',
    formula: '2d6+3[Físico]',
    visibilidade: RolagemVisibilidadeEnum.PUBLICA,
    resultado: { dados: [], atributos: [], constante: 3, total: 9 },
    createdDate: new Date().toISOString(),
    corFicha: null,
    ...sobrescritas,
  };
}

describe('HistoricoRolagensSidebar', () => {
  let fixture: ComponentFixture<HistoricoRolagensSidebar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HistoricoRolagensSidebar],
    }).compileComponents();
    fixture = TestBed.createComponent(HistoricoRolagensSidebar);
    fixture.componentRef.setInput('itens', []);
    fixture.detectChanges();
  });

  it('usa o contexto recebido no título visível e nos rótulos do histórico', () => {
    fixture.componentRef.setInput('titulo', 'Histórico de Rolagens da Campanha');
    fixture.detectChanges();

    abrir();
    fixture.detectChanges();

    const painel = fixture.nativeElement.querySelector('.historico-rolagens__painel') as HTMLElement;
    expect(painel.getAttribute('aria-label')).toBe('Histórico de Rolagens da Campanha');
    expect(painel.querySelector('.historico-rolagens__titulo')?.textContent?.trim()).toBe(
      'Histórico de Rolagens da Campanha',
    );
  });

  it('abre a rota da campanha em outra janela, inclusive na coluna fixa', () => {
    const janela = TestBed.inject(HistoricoRolagensJanelaService);
    const abrirCampanhaSpy = vi.spyOn(janela, 'abrirCampanha').mockReturnValue(true);
    try {
      fixture.componentRef.setInput('campanhaIdJanela', 8);
      fixture.componentRef.setInput('fixo', true);
      fixture.detectChanges();
      const abrirCampanha = fixture.nativeElement.querySelector(
        '.historico-rolagens__janela',
      ) as HTMLButtonElement;
      expect(abrirCampanha).not.toBeNull();
      expect(abrirCampanha.classList).toContain('botao-icone');
      abrirCampanha.click();
      expect(abrirCampanhaSpy).toHaveBeenLastCalledWith(8, 'campanha');

      fixture.componentRef.setInput('origemJanela', 'espectador');
      fixture.detectChanges();
      abrirCampanha.click();
      expect(abrirCampanhaSpy).toHaveBeenLastCalledWith(8, 'espectador');
    } finally {
      abrirCampanhaSpy.mockRestore();
    }
  });

  it('retira o painel sobreposto sem perder o estado e o devolve ao fechar a janela', () => {
    vi.useFakeTimers();
    const janela = {
      closed: false,
      opener: window as Window | null,
      location: { replace: vi.fn() },
      close: vi.fn(),
      focus: vi.fn(),
    };
    const janelaAberta = vi.spyOn(window, 'open').mockReturnValue(janela as unknown as Window);
    try {
      fixture.componentRef.setInput('campanhaIdJanela', 42);
      abrir();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.historico-rolagens__painel')).not.toBeNull();

      (fixture.nativeElement.querySelector('.historico-rolagens__janela') as HTMLButtonElement).click();
      fixture.detectChanges();
      expect(fixture.componentRef.instance.aberto()).toBe(true);
      expect(fixture.nativeElement.querySelector('.historico-rolagens__painel')).toBeNull();

      janela.closed = true;
      vi.advanceTimersByTime(500);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.historico-rolagens__painel')).not.toBeNull();
    } finally {
      janelaAberta.mockRestore();
      vi.useRealTimers();
    }
  });

  it('mantém o painel montado durante a saída e cancela essa saída ao reabrir', () => {
    vi.useFakeTimers();
    try {
      abrir();
      fixture.detectChanges();

      (fixture.nativeElement.querySelector('.historico-rolagens__fechar') as HTMLButtonElement).click();
      fixture.detectChanges();
      expect(fixture.componentRef.instance.aberto()).toBe(false);
      expect(fixture.nativeElement.querySelector('.historico-rolagens__painel')).not.toBeNull();
      expect(fixture.nativeElement.querySelector('.historico-rolagens__painel--saindo')).not.toBeNull();

      abrir();
      fixture.detectChanges();
      vi.advanceTimersByTime(260);
      fixture.detectChanges();

      expect(fixture.componentRef.instance.aberto()).toBe(true);
      expect(fixture.nativeElement.querySelector('.historico-rolagens__painel')).not.toBeNull();
      expect(fixture.nativeElement.querySelector('.historico-rolagens__painel--saindo')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('mostra o esqueleto de carregamento (ui-14) em vez de um texto solto', () => {
    fixture.componentRef.setInput('carregando', true);
    abrir();
    fixture.detectChanges();

    const painel = fixture.nativeElement as HTMLElement;
    expect(painel.querySelector('.historico-rolagens__esqueleto')).not.toBeNull();
    expect(painel.querySelectorAll('.historico-rolagens__esqueleto-item').length).toBe(3);
    expect(painel.querySelector('app-estado-vazio')).toBeNull();
  });

  it('mostra o estado vazio (ui-14) quando não há rolagens e o carregamento terminou', () => {
    abrir();
    fixture.detectChanges();

    const painel = fixture.nativeElement as HTMLElement;
    const estadoVazio = painel.querySelector('app-estado-vazio');
    expect(estadoVazio).not.toBeNull();
    expect(estadoVazio?.querySelector('.estado-vazio__titulo')?.textContent?.trim()).toBe(
      'Nenhuma rolagem ainda.',
    );
    expect(painel.querySelector('.historico-rolagens__esqueleto')).toBeNull();
  });

  it('mostra a expressão da rolagem como legenda discreta abaixo do rótulo', () => {
    fixture.componentRef.setInput('itens', [criarItem({ formula: '2d6+3[Físico]' })]);
    abrir();
    fixture.detectChanges();

    const formula = (fixture.nativeElement as HTMLElement).querySelector(
      '.cartao-rolagem__formula',
    );
    expect(formula?.textContent?.trim()).toBe('2d6+3[Físico]');
  });

  it('omite a legenda de expressão no teste de Atributo direto (formula nula)', () => {
    fixture.componentRef.setInput('itens', [criarItem({ rotulo: 'Luta', formula: null })]);
    abrir();
    fixture.detectChanges();

    const painel = fixture.nativeElement as HTMLElement;
    expect(painel.querySelector('.cartao-rolagem__formula')).toBeNull();
  });

  it('mostra "Mestre" como origem da rolagem avulsa do mestre, nunca "null" (P-076)', () => {
    fixture.componentRef.setInput("itens", [
      criarItem({ fichaId: null, nomeAutor: "Codex", nomeFicha: null }),
    ]);
    abrir();
    fixture.detectChanges();

    const autor = (fixture.nativeElement as HTMLElement).querySelector(".cartao-rolagem__autor");
    expect(autor?.textContent?.trim()).toBe("Codex · Mestre");
  });

  describe('modo fixo (ui-37)', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('fixo', true);
      fixture.componentRef.setInput('itens', [criarItem({ rotulo: 'Ataque' })]);
      fixture.detectChanges();
    });

    it('renderiza a coluna sem fundo e sem botão de fechar', () => {
      const raiz = fixture.nativeElement as HTMLElement;

      expect(raiz.querySelector('.historico-rolagens__fundo')).toBeNull();
      expect(raiz.querySelector('.historico-rolagens__fechar')).toBeNull();
      expect(raiz.querySelector('.historico-rolagens__painel--fixo')).not.toBeNull();
      expect(raiz.querySelector('.cartao-rolagem__rotulo')?.textContent).toContain('Ataque');
    });

    it('não é focável, então o autofoco do painel sobreposto nunca rouba o foco da página', () => {
      const painel = (fixture.nativeElement as HTMLElement).querySelector(
        '.historico-rolagens__painel',
      ) as HTMLElement;

      expect(painel.hasAttribute('tabindex')).toBe(false);
    });

    it('mantém a contagem visível no cabeçalho', () => {
      const contagem = (fixture.nativeElement as HTMLElement).querySelector(
        '.historico-rolagens__contagem',
      );

      expect(contagem?.textContent?.trim()).toBe('1');
    });
  });

  function abrir(): void {
    fixture.componentRef.instance.aberto.set(true);
  }
});
