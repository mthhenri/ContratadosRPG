import { TestBed } from '@angular/core/testing';

import { TipoDocumentoEnum } from '@contratados-rpg/shared/enums';

import { CenaPalco } from './cena-palco.component';

const texto = (elemento: Element | null | undefined): string =>
  (elemento?.textContent ?? '').replace(/\s+/g, ' ').trim();

describe('CenaPalco', () => {
  const documento = {
    id: 40,
    titulo: 'Relatório do informante',
    tipo: TipoDocumentoEnum.TEXTO,
    conteudoMarkdown: 'Segredos do Setor 7.',
    imagemUrl: null,
  };

  const montar = (entradas: Record<string, unknown> = {}) => {
    const fixture = TestBed.createComponent(CenaPalco);
    for (const [nome, valor] of Object.entries(entradas)) fixture.componentRef.setInput(nome, valor);
    fixture.detectChanges();
    const elemento = fixture.nativeElement as HTMLElement;
    const botao = (rotulo: string) =>
      Array.from(elemento.querySelectorAll<HTMLButtonElement>('button')).find(
        (item) => texto(item) === rotulo,
      );
    return { fixture, elemento, botao };
  };

  afterEach(() => vi.unstubAllGlobals());

  it('palco livre: o mestre vê o cartão com a dica de apresentar', () => {
    const { elemento } = montar({ podeTirar: true });
    expect(texto(elemento)).toContain('Palco livre');
    expect(texto(elemento)).toContain('Apresente algo da Biblioteca da cena');
    expect(elemento.querySelector('app-leitor-documento')).toBeNull();
  });

  it('palco livre: quem não é mestre não vê cartão nenhum', () => {
    const { elemento } = montar();
    expect(elemento.querySelector('.cena-palco')).toBeNull();
    expect(texto(elemento)).toBe('');
  });

  it('no celular o palco livre diz que está livre, em vez de ficar em branco', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { elemento } = montar();
    expect(texto(elemento)).toContain('Quando o mestre apresentar algo, aparece aqui.');
  });

  it('ocupado por não-mestre: "Mestre apresentou", o título e o leitor, sem "Tirar"', () => {
    const { elemento, botao } = montar({ ocupado: true, documento });
    expect(texto(elemento)).toContain('No palco');
    expect(texto(elemento)).toContain('Mestre apresentou');
    expect(texto(elemento.querySelector('.cena-palco__titulo'))).toBe('Relatório do informante');
    expect(elemento.querySelector('app-leitor-documento')).not.toBeNull();
    expect(botao('Tirar')).toBeUndefined();
  });

  it('o mestre vê "Tirar" no palco ocupado e ele emite `tirar`', () => {
    const { fixture, elemento, botao } = montar({ ocupado: true, documento, podeTirar: true });
    const tirou = vi.fn();
    fixture.componentInstance.tirar.subscribe(tirou);
    expect(texto(elemento)).not.toContain('Mestre apresentou');
    botao('Tirar')!.click();
    expect(tirou).toHaveBeenCalledTimes(1);
  });

  it('cena encerrada (somente leitura): o mestre não vê "Tirar" nem "Mestre apresentou"', () => {
    const { elemento, botao } = montar({
      ocupado: true, documento, podeTirar: true, somenteLeitura: true,
    });
    expect(botao('Tirar')).toBeUndefined();
    expect(texto(elemento)).not.toContain('Mestre apresentou');
  });

  it('carregando mostra o esqueleto no lugar do leitor', () => {
    const { elemento } = montar({ ocupado: true, carregando: true });
    expect(elemento.querySelector('app-esqueleto')).not.toBeNull();
    expect(elemento.querySelector('app-leitor-documento')).toBeNull();
  });

  it('erro mostra o aviso e "Tentar novamente" emite', () => {
    const { fixture, elemento, botao } = montar({ ocupado: true, erro: true });
    const tentou = vi.fn();
    fixture.componentInstance.tentarNovamente.subscribe(tentou);
    expect(elemento.querySelector('[role="alert"]')).not.toBeNull();
    botao('Tentar novamente')!.click();
    expect(tentou).toHaveBeenCalledTimes(1);
  });
});
