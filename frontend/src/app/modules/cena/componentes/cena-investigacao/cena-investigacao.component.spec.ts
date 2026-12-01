import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { CenaInvestigacaoLayout } from './cena-investigacao-layout.service';
import { CenaInvestigacao } from './cena-investigacao.component';

@Component({
  imports: [CenaInvestigacao],
  template: `
    <app-cena-investigacao
      rotuloEsquerda="Biblioteca da cena"
      rotuloDireita="Agentes e rolagens"
      [palcoDocumentoId]="palco()"
    >
      <p cenaEsquerda id="esquerda">documentos</p>
      <p cenaCentro id="centro">quadro</p>
      <p cenaPalco id="palco">palco</p>
      <p cenaDireita id="direita">mesa</p>
    </app-cena-investigacao>
  `,
})
class Hospedeiro {
  readonly palco = signal<number | null>(null);
}

/** A tela que provê o estado de recolher (mestre e espectador). */
@Component({
  imports: [CenaInvestigacao],
  providers: [CenaInvestigacaoLayout],
  template: `
    <app-cena-investigacao
      rotuloEsquerda="Biblioteca da cena"
      rotuloDireita="Agentes e rolagens"
      [palcoDocumentoId]="palco()"
    >
      <p cenaEsquerda id="esquerda">documentos</p>
      <p cenaCentro id="centro">quadro</p>
      <p cenaPalco id="palco">palco</p>
      <p cenaDireita id="direita">mesa</p>
    </app-cena-investigacao>
  `,
})
class HospedeiroRecolhivel {
  readonly palco = signal<number | null>(null);
}

const texto = (elemento: Element | null | undefined): string =>
  (elemento?.textContent ?? '').replace(/\s+/g, ' ').trim();

describe('CenaInvestigacao', () => {
  type Consulta = { matches: boolean; ouvintes: Set<() => void> };
  let consultas: Record<string, Consulta>;

  /** `matchMedia` controlável: a largura do teste decide quais consultas casam. */
  const definirLargura = (largura: number): void => {
    consultas = {
      '(max-width: 560px)': { matches: largura <= 560, ouvintes: new Set() },
      '(min-width: 1500px)': { matches: largura >= 1500, ouvintes: new Set() },
    };
    vi.stubGlobal('matchMedia', (consulta: string) => {
      const atual = consultas[consulta] ?? { matches: false, ouvintes: new Set() };
      return {
        get matches() { return atual.matches; },
        addEventListener: (_: string, ouvinte: () => void) => atual.ouvintes.add(ouvinte),
        removeEventListener: (_: string, ouvinte: () => void) => atual.ouvintes.delete(ouvinte),
      };
    });
  };
  const redimensionar = (largura: number): void => {
    consultas['(max-width: 560px)'].matches = largura <= 560;
    consultas['(min-width: 1500px)'].matches = largura >= 1500;
    for (const consulta of Object.values(consultas)) consulta.ouvintes.forEach((ouvinte) => ouvinte());
  };

  const montar = (largura: number, hospedeiro: typeof Hospedeiro = Hospedeiro) => {
    definirLargura(largura);
    const fixture = TestBed.createComponent(hospedeiro);
    fixture.detectChanges();
    const elemento = fixture.nativeElement as HTMLElement;
    const casca = () => elemento.querySelector<HTMLElement>('.cena-investigacao')!;
    const botao = (rotulo: string) =>
      Array.from(elemento.querySelectorAll<HTMLButtonElement>('button')).find(
        (item) => texto(item) === rotulo || item.getAttribute('aria-label') === rotulo,
      );
    return { fixture, elemento, casca, botao };
  };

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  describe('recolher (tela do mestre)', () => {
    const montarRecolhivel = (largura = 1920) => {
      const montado = montar(largura, HospedeiroRecolhivel);
      const casca = montado.fixture.debugElement.injector.get(CenaInvestigacaoLayout);
      const agir = (acao: () => void) => {
        acao();
        montado.fixture.detectChanges();
      };
      return { ...montado, cena: casca, agir };
    };
    const escondido = (elemento: HTMLElement, id: string) =>
      elemento.querySelector(`#${id}`)!.closest('[hidden]') !== null;

    it('recolhe cada coluna numa faixa que a reabre, sem desmontar o conteúdo', () => {
      const { elemento, botao, cena, agir } = montarRecolhivel();
      agir(() => cena.recolherEsquerda());
      expect(escondido(elemento, 'esquerda')).toBe(true);
      expect(escondido(elemento, 'direita')).toBe(false);
      agir(() => cena.recolherAgentes());
      // só uma das partes fechada: a coluna continua, quem a desenha arruma o conteúdo
      expect(escondido(elemento, 'direita')).toBe(false);
      agir(() => cena.recolherRolagens());
      expect(escondido(elemento, 'direita')).toBe(true);
      agir(() => botao('Abrir Biblioteca da cena')!.click());
      agir(() => botao('Abrir Agentes e rolagens')!.click());
      expect(escondido(elemento, 'esquerda')).toBe(false);
      expect(escondido(elemento, 'direita')).toBe(false);
    });

    it('minimiza o palco num selo e o reabre quando um documento é apresentado', () => {
      const { fixture, elemento, botao, cena, agir } = montarRecolhivel();
      agir(() => cena.minimizarPalco());
      expect(escondido(elemento, 'palco')).toBe(true);
      expect(botao('○ Palco')).toBeDefined();
      agir(() => fixture.componentInstance.palco.set(40));
      expect(escondido(elemento, 'palco')).toBe(false);
      agir(() => cena.minimizarPalco());
      agir(() => botao('● No palco')!.click());
      expect(escondido(elemento, 'palco')).toBe(false);
    });

    it('a Mesa só vai para o lado a lado com a Biblioteca recolhida, as duas partes abertas e no modo largo', () => {
      const { cena, agir } = montarRecolhivel();
      expect(cena.mesaAoLado()).toBe(false);
      agir(() => cena.recolherEsquerda());
      expect(cena.mesaAoLado()).toBe(true);
      agir(() => cena.recolherRolagens());
      expect(cena.rolagensRecolhidas()).toBe(true);
      expect(cena.mesaAoLado()).toBe(false);
      agir(() => cena.abrirRolagens());
      expect(cena.mesaAoLado()).toBe(true);
      agir(() => cena.recolherAgentes());
      expect(cena.mesaAoLado()).toBe(false);
      agir(() => cena.abrirAgentes());
      agir(() => redimensionar(1200));
      expect(cena.mesaAoLado()).toBe(false);
    });

    it('lembra as escolhas na próxima montagem', () => {
      const primeira = montarRecolhivel();
      primeira.agir(() => primeira.cena.recolherEsquerda());
      primeira.agir(() => primeira.cena.minimizarPalco());
      primeira.fixture.destroy();

      const { elemento } = montarRecolhivel();
      expect(escondido(elemento, 'esquerda')).toBe(true);
      expect(escondido(elemento, 'palco')).toBe(true);
      expect(escondido(elemento, 'direita')).toBe(false);
    });

    it('sem o estado provido, a preferência salva é ignorada', () => {
      localStorage.setItem(
        'contratados-rpg:investigacao-mestre',
        JSON.stringify({ esquerda: true, agentes: true, rolagens: true, palco: true }),
      );
      const { elemento } = montar(1920);
      for (const id of ['esquerda', 'direita', 'palco']) expect(escondido(elemento, id)).toBe(false);
    });
  });

  describe('largo', () => {
    it('desenha as três colunas, o palco sobre o quadro, sem gavetas nem abas', () => {
      const { elemento, casca } = montar(1920);
      expect(casca().dataset['modo']).toBe('largo');
      expect(elemento.querySelector('.cena-investigacao__lateral--esquerda #esquerda')).not.toBeNull();
      expect(elemento.querySelector('.cena-investigacao__lateral--direita #direita')).not.toBeNull();
      expect(elemento.querySelector('.cena-investigacao__centro #centro')).not.toBeNull();
      expect(elemento.querySelector('.cena-investigacao__palco #palco')).not.toBeNull();
      expect(elemento.querySelector('app-gaveta')).toBeNull();
      expect(elemento.querySelector('app-abas')).toBeNull();
      expect(elemento.querySelector('.cena-investigacao__atalhos')).toBeNull();
    });

    it('cada encaixe é projetado uma só vez', () => {
      const { elemento } = montar(1920);
      for (const id of ['esquerda', 'centro', 'palco', 'direita']) {
        expect(elemento.querySelectorAll(`#${id}`)).toHaveLength(1);
      }
    });
  });

  describe('médio', () => {
    it('colunas laterais ficam em gavetas fechadas, abertas pelos atalhos com os rótulos', () => {
      const { fixture, elemento, casca, botao } = montar(1200);
      expect(casca().dataset['modo']).toBe('medio');
      const gavetas = Array.from(elemento.querySelectorAll('app-gaveta'));
      expect(gavetas).toHaveLength(2);
      expect(elemento.querySelector('.cena-investigacao__lateral')).toBeNull();
      expect(elemento.querySelector('#centro')).not.toBeNull();
      expect(gavetas.map((g) => g.querySelector('section')?.getAttribute('aria-hidden'))).toEqual([
        'true', 'true',
      ]);

      botao('Biblioteca da cena')!.click();
      fixture.detectChanges();
      expect(gavetas[0].querySelector('section')?.getAttribute('aria-hidden')).toBeNull();
      expect(gavetas[0].querySelector('#esquerda')).not.toBeNull();
      expect(gavetas[1].querySelector('section')?.getAttribute('aria-hidden')).toBe('true');

      botao('Agentes e rolagens')!.click();
      fixture.detectChanges();
      expect(gavetas[1].querySelector('section')?.getAttribute('aria-hidden')).toBeNull();
      expect(gavetas[1].querySelector('#direita')).not.toBeNull();
    });
  });

  describe('celular', () => {
    const painelVisivel = (elemento: HTMLElement) => ({
      documentos: !elemento.querySelectorAll<HTMLElement>('.cena-investigacao__lateral')[0].hidden,
      mesa: !elemento.querySelectorAll<HTMLElement>('.cena-investigacao__lateral')[1].hidden,
      centro: !elemento.querySelector<HTMLElement>('.cena-investigacao__centro')!.hidden,
      // escondido por classe (visibility), não por `hidden`: o mural precisa medir o próprio tamanho
      quadro: !elemento
        .querySelector<HTMLElement>('.cena-investigacao__quadro')!
        .classList.contains('cena-investigacao__quadro--escondido'),
    });

    it('vira abas Palco · Quadro · Documentos · Mesa, começando no quadro', () => {
      const { elemento, casca } = montar(360);
      expect(casca().dataset['modo']).toBe('celular');
      const abas = Array.from(elemento.querySelectorAll('[app-aba]')).map((a) => texto(a));
      expect(abas).toEqual(['Palco', 'Quadro', 'Documentos', 'Mesa']);
      expect(elemento.querySelector('app-gaveta')).toBeNull();
      expect(painelVisivel(elemento)).toEqual({
        documentos: false, mesa: false, centro: true, quadro: true,
      });
    });

    it('trocar de aba mostra só o painel escolhido, sem desmontar os outros', () => {
      const { fixture, elemento, botao } = montar(360);
      botao('Documentos')!.click();
      fixture.detectChanges();
      expect(painelVisivel(elemento)).toMatchObject({ documentos: true, mesa: false, centro: false });
      botao('Mesa')!.click();
      fixture.detectChanges();
      expect(painelVisivel(elemento)).toMatchObject({ documentos: false, mesa: true, centro: false });
      botao('Palco')!.click();
      fixture.detectChanges();
      expect(painelVisivel(elemento)).toMatchObject({ centro: true, quadro: false });
      expect(elemento.querySelector('#centro')).not.toBeNull();
      expect(elemento.querySelector('#esquerda')).not.toBeNull();
    });

    it('um palco novo leva à aba Palco; sem palco, nada muda', () => {
      const { fixture, elemento, botao } = montar(360);
      botao('Mesa')!.click();
      fixture.detectChanges();
      fixture.componentInstance.palco.set(null);
      fixture.detectChanges();
      expect(painelVisivel(elemento).mesa).toBe(true);

      fixture.componentInstance.palco.set(40);
      fixture.detectChanges();
      expect(painelVisivel(elemento)).toMatchObject({ mesa: false, centro: true, quadro: false });
      expect(botao('Palco')!.getAttribute('aria-selected')).toBe('true');
    });

    it('a faixa do aviso tem "Ver", que leva à aba Palco', () => {
      const { fixture, elemento, botao } = montar(360);
      fixture.componentInstance.palco.set(40);
      fixture.detectChanges();
      botao('Quadro')!.click();
      fixture.detectChanges();
      botao('Ver')!.click();
      fixture.detectChanges();
      expect(botao('Palco')!.getAttribute('aria-selected')).toBe('true');
      expect(painelVisivel(elemento)).toMatchObject({ quadro: false });
    });

    it('fora da aba Palco, o palco vira aviso e "Fechar aviso" o dispensa até o próximo', () => {
      const { fixture, elemento, botao } = montar(360);
      const palco = () => elemento.querySelector<HTMLElement>('.cena-investigacao__palco')!;
      expect(palco().classList.contains('cena-investigacao__palco--dispensado')).toBe(true);

      fixture.componentInstance.palco.set(40);
      fixture.detectChanges();
      botao('Quadro')!.click();
      fixture.detectChanges();
      expect(palco().classList.contains('cena-investigacao__palco--aviso')).toBe(true);
      expect(palco().classList.contains('cena-investigacao__palco--dispensado')).toBe(false);

      botao('Fechar aviso')!.click();
      fixture.detectChanges();
      expect(palco().classList.contains('cena-investigacao__palco--dispensado')).toBe(true);

      fixture.componentInstance.palco.set(41);
      fixture.detectChanges();
      botao('Quadro')!.click();
      fixture.detectChanges();
      expect(palco().classList.contains('cena-investigacao__palco--dispensado')).toBe(false);
    });
  });

  it('acompanha a mudança de largura ao vivo e desliga os ouvintes ao destruir', () => {
    const { fixture, casca } = montar(1920);
    expect(casca().dataset['modo']).toBe('largo');
    redimensionar(1200);
    fixture.detectChanges();
    expect(casca().dataset['modo']).toBe('medio');
    redimensionar(360);
    fixture.detectChanges();
    expect(casca().dataset['modo']).toBe('celular');
    expect(Object.values(consultas).every((c) => c.ouvintes.size === 1)).toBe(true);
    fixture.destroy();
    expect(Object.values(consultas).every((c) => c.ouvintes.size === 0)).toBe(true);
  });
});
