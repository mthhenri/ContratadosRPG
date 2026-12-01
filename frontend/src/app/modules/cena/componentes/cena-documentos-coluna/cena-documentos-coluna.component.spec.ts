import { TestBed } from '@angular/core/testing';

import type { CenaDocumentoResumoDto } from '@contratados-rpg/shared/dtos/cena';
import { TipoDocumentoEnum } from '@contratados-rpg/shared/enums';

import { CenaDocumentosColuna } from './cena-documentos-coluna.component';

const texto = (elemento: Element | null | undefined): string =>
  (elemento?.textContent ?? '').replace(/\s+/g, ' ').trim();

const resumo = (
  documentoId: number,
  extras: Partial<CenaDocumentoResumoDto> = {},
): CenaDocumentoResumoDto => ({
  documentoId,
  titulo: `Documento ${documentoId}`,
  tipo: TipoDocumentoEnum.TEXTO,
  revelado: true,
  ordem: documentoId,
  emFoco: false,
  noPalco: false,
  imagemUrl: null,
  ...extras,
});

describe('CenaDocumentosColuna', () => {
  const montar = (entradas: Record<string, unknown>) => {
    const fixture = TestBed.createComponent(CenaDocumentosColuna);
    for (const [nome, valor] of Object.entries(entradas)) fixture.componentRef.setInput(nome, valor);
    fixture.detectChanges();
    const elemento = fixture.nativeElement as HTMLElement;
    const itens = () => Array.from(elemento.querySelectorAll('.cena-documentos__item'));
    const botoesDoItem = (indice: number) =>
      Array.from(itens()[indice].querySelectorAll<HTMLButtonElement>('button')).map((b) => texto(b));
    const botao = (indice: number, rotulo: string) =>
      Array.from(itens()[indice].querySelectorAll<HTMLButtonElement>('button')).find(
        (b) => texto(b) === rotulo,
      );
    return { fixture, elemento, itens, botoesDoItem, botao };
  };

  const tres = [
    resumo(1, { revelado: false }),
    resumo(2),
    resumo(3, { noPalco: true }),
  ];

  describe('mestre', () => {
    it('mostra os chips Oculto, Revelado e No palco', () => {
      const { itens } = montar({ documentos: tres, ehMestre: true });
      expect(itens().map((item) => texto(item.querySelector('app-chip')))).toEqual([
        'Oculto', 'Revelado', 'No palco',
      ]);
    });

    it('"Revelar e apresentar" só para o oculto; "Apresentar" para o revelado; "Tirar do palco" só no palco', () => {
      const { botoesDoItem } = montar({ documentos: tres, ehMestre: true });
      expect(botoesDoItem(0)).toContain('Revelar e apresentar');
      expect(botoesDoItem(0)).not.toContain('Apresentar');
      expect(botoesDoItem(1)).toContain('Apresentar');
      expect(botoesDoItem(1)).not.toContain('Revelar e apresentar');
      expect(botoesDoItem(1)).not.toContain('Tirar do palco');
      expect(botoesDoItem(2)).toContain('Tirar do palco');
      expect(botoesDoItem(2)).not.toContain('Apresentar');
      expect(botoesDoItem(2)).not.toContain('Revelar e apresentar');
    });

    it('os botões emitem apresentar (com o documento), tirar e prender', () => {
      const { fixture, botao } = montar({ documentos: tres, ehMestre: true });
      const coluna = fixture.componentInstance;
      const apresentou = vi.fn();
      const tirou = vi.fn();
      const prendeu = vi.fn();
      coluna.apresentar.subscribe(apresentou);
      coluna.tirar.subscribe(tirou);
      coluna.prender.subscribe(prendeu);
      botao(0, 'Revelar e apresentar')!.click();
      expect(apresentou).toHaveBeenCalledWith(tres[0]);
      botao(2, 'Tirar do palco')!.click();
      expect(tirou).toHaveBeenCalledTimes(1);
      botao(1, 'Quadro')!.click();
      expect(prendeu).toHaveBeenCalledWith(tres[1]);
    });

    it('o ⋯ oferece "Revelar no quadro", ou "Mostrar" se já está no quadro dos jogadores', () => {
      const { fixture } = montar({ documentos: tres, ehMestre: true, noQuadroJogadores: new Set([2]) });
      const coluna = fixture.componentInstance as unknown as {
        itensMenu(indice: number): readonly { id: string; rotulo: string }[];
      };
      expect(coluna.itensMenu(0)[2].rotulo).toBe('Revelar no quadro');
      expect(coluna.itensMenu(1)[2].rotulo).toBe('Mostrar no quadro dos jogadores');
    });

    it('"+ Anexar" emite anexar', () => {
      const { fixture, elemento } = montar({ documentos: tres, ehMestre: true });
      const anexou = vi.fn();
      fixture.componentInstance.anexar.subscribe(anexou);
      Array.from(elemento.querySelectorAll<HTMLButtonElement>('.cena-documentos__cabecalho button'))
        .find((b) => texto(b) === '+ Anexar')!.click();
      expect(anexou).toHaveBeenCalledTimes(1);
    });

    it('ocupado desabilita as ações principais e o anexar', () => {
      const { elemento } = montar({ documentos: tres, ehMestre: true, ocupado: true });
      const desabilitados = Array.from(
        elemento.querySelectorAll<HTMLButtonElement>('.cena-documentos__principal'),
      ).filter((b) => texto(b) !== 'Quadro');
      expect(desabilitados.every((b) => b.disabled)).toBe(true);
    });

    it('cena encerrada (somente leitura): sem ações do mestre, sem menu e sem Anexar', () => {
      const { elemento, botoesDoItem } = montar({
        documentos: tres, ehMestre: true, somenteLeitura: true,
      });
      expect(botoesDoItem(0)).toEqual(['Quadro']);
      expect(elemento.querySelector('app-menu-acoes')).toBeNull();
      expect(texto(elemento.querySelector('.cena-documentos__cabecalho'))).not.toContain('Anexar');
    });

    describe('menu ⋯', () => {
      const abrirMenu = async (
        montado: ReturnType<typeof montar>,
        indice: number,
      ): Promise<HTMLElement[]> => {
        const gatilho = montado.itens()[indice].querySelector<HTMLButtonElement>(
          'button[aria-haspopup="menu"]',
        )!;
        gatilho.click();
        montado.fixture.detectChanges();
        await montado.fixture.whenStable();
        montado.fixture.detectChanges();
        return Array.from(montado.elemento.querySelectorAll<HTMLElement>('[role="menuitem"]'));
      };

      it('lista Subir, Descer e Remover; o primeiro não sobe e o último não desce', async () => {
        const primeiro = montar({ documentos: tres, ehMestre: true });
        const itensPrimeiro = await abrirMenu(primeiro, 0);
        expect(itensPrimeiro.map((i) => texto(i))).toEqual([
          'Subir na ordem', 'Descer na ordem', 'Revelar no quadro', 'Remover da cena',
        ]);
        expect(itensPrimeiro[0].getAttribute('aria-disabled')).toBe('true');
        expect(itensPrimeiro[1].getAttribute('aria-disabled')).toBeNull();
      });

      it('o último documento não desce', async () => {
        const montado = montar({ documentos: tres, ehMestre: true });
        const itens = await abrirMenu(montado, 2);
        expect(itens[1].getAttribute('aria-disabled')).toBe('true');
        expect(itens[0].getAttribute('aria-disabled')).toBeNull();
      });

      it('Subir, Descer e Remover emitem o documento certo', async () => {
        const montado = montar({ documentos: tres, ehMestre: true });
        const moveu = vi.fn();
        const removeu = vi.fn();
        montado.fixture.componentInstance.mover.subscribe(moveu);
        montado.fixture.componentInstance.remover.subscribe(removeu);

        (await abrirMenu(montado, 1))[0].click();
        expect(moveu).toHaveBeenLastCalledWith({ documento: tres[1], deslocamento: -1 });

        (await abrirMenu(montado, 1))[1].click();
        expect(moveu).toHaveBeenLastCalledWith({ documento: tres[1], deslocamento: 1 });

        (await abrirMenu(montado, 1))[3].click();
        expect(removeu).toHaveBeenCalledWith(tres[1]);
      });
    });
  });

  describe('jogador (quem só lê)', () => {
    it('não vê chips de estado nem ações do mestre; só "Quadro"', () => {
      const { elemento, botoesDoItem } = montar({
        documentos: [resumo(2), resumo(4)], ehMestre: false,
      });
      expect(texto(elemento.querySelector('.cena-documentos__titulo'))).toBe('Revelado pelo mestre');
      expect(botoesDoItem(0)).toEqual(['Quadro']);
      expect(botoesDoItem(1)).toEqual(['Quadro']);
      expect(elemento.querySelector('app-menu-acoes')).toBeNull();
      expect(elemento.querySelector('[aria-haspopup="menu"]')).toBeNull();
      expect(texto(elemento)).not.toMatch(/Oculto|Revelado\b(?! pelo)|Apresentar|Tirar|Anexar/);
    });

    it('o que está no palco ganha o chip "No palco", sem ação de tirar', () => {
      const { itens, botoesDoItem } = montar({ documentos: [resumo(3, { noPalco: true })] });
      expect(texto(itens()[0].querySelector('app-chip'))).toBe('No palco');
      expect(botoesDoItem(0)).toEqual(['Quadro']);
    });

    it('"Quadro" emite prender com o documento', () => {
      const { fixture, botao } = montar({ documentos: [resumo(2)] });
      const prendeu = vi.fn();
      fixture.componentInstance.prender.subscribe(prendeu);
      botao(0, 'Quadro')!.click();
      expect(prendeu).toHaveBeenCalledWith(resumo(2));
    });

    it('podePrender=false (espectador e prévia) esconde o "Quadro"', () => {
      const { botoesDoItem, elemento } = montar({
        documentos: [resumo(2)], podePrender: false,
      });
      expect(botoesDoItem(0)).toEqual([]);
      expect(texto(elemento.querySelector('.cena-documentos__rodape'))).toBe('O que o mestre revelou.');
    });
  });

  describe('estados', () => {
    it('vazio: mestre e jogador veem mensagens diferentes', () => {
      expect(texto(montar({ documentos: [], ehMestre: true }).elemento)).toContain(
        'Nenhum documento anexado ainda.',
      );
      expect(texto(montar({ documentos: [] }).elemento)).toContain('Nada revelado ainda.');
    });

    it('carregando mostra esqueletos; falha mostra "Tentar novamente" que emite', () => {
      expect(
        montar({ documentos: [], carregando: true }).elemento.querySelector('[role="status"] app-esqueleto'),
      ).not.toBeNull();
      const { fixture, elemento } = montar({ documentos: [], falha: true });
      const tentou = vi.fn();
      fixture.componentInstance.tentarNovamente.subscribe(tentou);
      Array.from(elemento.querySelectorAll<HTMLButtonElement>('button'))
        .find((b) => texto(b) === 'Tentar novamente')!.click();
      expect(tentou).toHaveBeenCalledTimes(1);
    });
  });
});
