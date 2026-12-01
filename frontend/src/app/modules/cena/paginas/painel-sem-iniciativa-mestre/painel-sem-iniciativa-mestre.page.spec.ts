import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { of } from 'rxjs';

import type { CenaDocumentoResumoDto } from '@contratados-rpg/shared/dtos/cena';
import type { FichaAlteradaDto, FichaResumoDto } from '@contratados-rpg/shared/dtos/ficha';
import type { RolagemResumoDto } from '@contratados-rpg/shared/dtos/rolagem';
import { CenaStatusEnum, CenaTipoEnum, TipoDocumentoEnum } from '@contratados-rpg/shared/enums';

import { ConfirmacaoService } from '../../../../shared/ui/confirmacao/confirmacao.service';
import { ColunaAcoesItem } from '../../../../shared/ui/coluna-acoes/coluna-acoes-item.component';
import { EspectadorFichaCard } from '../../../campanha/componentes/espectador-ficha-card/espectador-ficha-card.component';
import {
  CAMPANHA_ID,
  CENA_ID,
  fichaResumoDoJogador,
  fichasDeTeste,
  itemDaColuna,
  montarPainel,
  texto,
  type OpcoesDoPainel,
} from '../../../encontro/paginas/painel/painel-encontro.testing';
import { FichaFlutuante } from '../../../ficha/componentes/ficha-flutuante/ficha-flutuante.component';
import { CenaDocumentosColuna } from '../../componentes/cena-documentos-coluna/cena-documentos-coluna.component';
import { QuadroTela } from '../../../quadro/componentes/quadro-tela/quadro-tela.component';
import { PainelCenaSemIniciativaMestre } from './painel-sem-iniciativa-mestre.page';
import { RolagemMestre } from '../../componentes/rolagem-mestre/rolagem-mestre.component';
import {
  HistoricoRolagensJanelaService,
} from "../../../../shared/historico-rolagens-sidebar/historico-rolagens-janela.service";

/**
 * Prova a visão do mestre da cena sem iniciativa (m7-24): a casca da `ui-37` sem trilha, a grade de
 * agentes do Esquadrão, abrir/encerrar pela cena com confirmação, o encerrado só de leitura e as
 * fichas ao vivo (salas `ficha:<id>` só do que a grade exibe).
 */
describe('PainelCenaSemIniciativaMestre', () => {
  const montar = (opcoes: OpcoesDoPainel = {}) =>
    montarPainel(PainelCenaSemIniciativaMestre, {
      cenaTipo: CenaTipoEnum.RESISTENCIA,
      semEncontro: true,
      incluirFichaDoJogador: true,
      ...opcoes,
    });

  it('reconcilia a rolagem do mestre com o broadcast sem duplicar o histórico', () => {
    const { fixture, dados, rolagemRegistrada$ } = montar();
    const rolador = fixture.debugElement.query(By.directive(RolagemMestre)).componentInstance as RolagemMestre;
    const rolagem = { id: 701, campanhaId: CAMPANHA_ID, fichaId: null, nomeAutor: 'Mestre' } as RolagemResumoDto;
    expect(rolador.campanhaId()).toBe(CAMPANHA_ID);
    rolador.rolagemRegistrada.emit(rolagem);
    rolagemRegistrada$.next(rolagem);
    expect(dados.rolagensFeed()).toEqual([rolagem]);
  });

  const clicarEConfirmar = async (
    fixture: ReturnType<typeof montar>['fixture'],
    rotulo: string,
  ) => {
    itemDaColuna(fixture.nativeElement as HTMLElement, rotulo)!.click();
    await Promise.resolve();
    await Promise.resolve();
    fixture.detectChanges();
  };

  it('compõe coluna de ações, cabeçalho, Rolagens e palco — sem trilha de turnos', () => {
    const elemento = montar().fixture.nativeElement as HTMLElement;

    expect(elemento.querySelector('app-coluna-acoes')).not.toBeNull();
    expect(elemento.querySelector('app-historico-rolagens-sidebar')).not.toBeNull();
    expect(elemento.querySelector('.cena-mestre__palco')).not.toBeNull();
    expect(elemento.querySelector('app-trilha-turnos')).toBeNull();
    expect(elemento.querySelector('app-conducao-turno')).toBeNull();
    expect(texto(elemento.querySelector('.cena-mestre__titulo'))).toBe(
      'Resistência · Contenção no Setor 12',
    );
    expect(texto(elemento.querySelector('.cena-mestre__campanha'))).toBe('Campanha de Teste');
    expect(itemDaColuna(elemento, 'Calculadora')).toBeDefined();
    expect(itemDaColuna(elemento, 'Caderno')).toBeDefined();
  });

  it('a grade mostra só os agentes de membros — sem criaturas — com o nome do dono', () => {
    const elemento = montar().fixture.nativeElement as HTMLElement;

    const cards = Array.from(elemento.querySelectorAll('app-espectador-ficha-card'));
    expect(cards).toHaveLength(1);
    expect(texto(cards[0])).toContain('K. Amaral');
    expect(texto(cards[0])).toContain('Bia');
    expect(texto(elemento.querySelector('.cena-mestre__secao-meta'))).toBe('1 agente');
    // O card só abre a ficha: sem o menu "⋯" do Esquadrão.
    expect(elemento.querySelector('.espectador-ficha__menu-botao')).toBeNull();
  });

  it('clicar no abrir do card abre a ficha flutuante do agente', () => {
    const { fixture } = montar();
    const flutuante = fixture.debugElement.query(By.directive(FichaFlutuante))
      .componentInstance as FichaFlutuante;
    const abrir = vi.spyOn(flutuante, 'abrir').mockImplementation(() => undefined);

    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('.espectador-ficha__abrir-ficha')!
      .click();

    expect(abrir).toHaveBeenCalledWith(
      expect.objectContaining({ fichaId: 200, usuarioIdDono: 7 }),
    );
  });

  it('na Investigação os agentes viram retratos, com as defesas sob demanda e lembradas', () => {
    localStorage.clear();
    const { fixture } = montar({ cenaTipo: CenaTipoEnum.INVESTIGACAO });
    const elemento = fixture.nativeElement as HTMLElement;
    const botao = () =>
      elemento.querySelector<HTMLButtonElement>('button[aria-label="Mostrar defesas"]')!;

    expect(elemento.querySelector('.espectador-ficha--retrato')).not.toBeNull();
    const cartao = () =>
      fixture.debugElement.query(By.directive(EspectadorFichaCard)).componentInstance as EspectadorFichaCard;
    expect(cartao().mostrarDefesas()).toBe(false);
    expect(botao().getAttribute('aria-pressed')).toBe('false');
    botao().click();
    fixture.detectChanges();
    expect(cartao().mostrarDefesas()).toBe(true);
    expect(botao().getAttribute('aria-pressed')).toBe('true');
    expect(localStorage.getItem('contratados-rpg:investigacao-defesas')).toBe('true');
    localStorage.clear();
  });

  it('com a Biblioteca recolhida, a Mesa põe agentes e rolagens lado a lado', () => {
    localStorage.clear();
    const { fixture } = montar({ cenaTipo: CenaTipoEnum.INVESTIGACAO });
    const elemento = fixture.nativeElement as HTMLElement;
    const aoLado = () => elemento.querySelector('.cena-mestre__mesa--ao-lado');

    expect(aoLado()).toBeNull();
    elemento.querySelector<HTMLButtonElement>('[aria-label="Recolher Biblioteca da cena"]')!.click();
    fixture.detectChanges();
    expect(aoLado()).not.toBeNull();
    localStorage.clear();
  });

  it('agentes e rolagens fecham cada um pelo próprio botão e reabrem pela barra', () => {
    localStorage.clear();
    const { fixture } = montar({ cenaTipo: CenaTipoEnum.INVESTIGACAO });
    const elemento = fixture.nativeElement as HTMLElement;
    const clicar = (rotulo: string) => {
      elemento.querySelector<HTMLButtonElement>('[aria-label="' + rotulo + '"]')!.click();
      fixture.detectChanges();
    };
    const tem = (classe: string) => elemento.querySelector('.' + classe) !== null;

    clicar('Recolher rolagens');
    expect(tem('cena-mestre__rolagens--recolhidas')).toBe(true);
    expect(tem('cena-mestre__todos--recolhida')).toBe(false);
    expect(elemento.querySelector('app-rolagem-mestre')).not.toBeNull();
    clicar('Abrir rolagens');
    clicar('Recolher agentes');
    expect(tem('cena-mestre__todos--recolhida')).toBe(true);
    expect(tem('cena-mestre__rolagens--recolhidas')).toBe(false);
    clicar('Abrir agentes');
    expect(tem('cena-mestre__todos--recolhida')).toBe(false);
    localStorage.clear();
  });

  it('sem agentes, o palco mostra um estado vazio compacto', () => {
    const elemento = montar({ incluirFichaDoJogador: false }).fixture
      .nativeElement as HTMLElement;

    expect(elemento.querySelector('app-espectador-ficha-card')).toBeNull();
    expect(texto(elemento.querySelector('.cena-mestre__palco app-estado-vazio'))).toContain(
      'Nenhum agente',
    );
  });

  describe('cena planejada', () => {
    const montarPlanejada = () => montar({ cenaStatus: CenaStatusEnum.PLANEJADA });

    it('mostra o selo de planejada e oferece só "Abrir cena"', () => {
      const elemento = montarPlanejada().fixture.nativeElement as HTMLElement;

      const chips = Array.from(
        elemento.querySelectorAll('.cena-mestre__cabecalho app-chip'),
      ).map((chip) => texto(chip));
      expect(chips).toEqual(['Planejada', 'Cena planejada']);
      expect(itemDaColuna(elemento, 'Abrir cena')).toBeDefined();
      expect(itemDaColuna(elemento, 'Encerrar cena')).toBeUndefined();
    });

    it('"Abrir cena" confirma, abre pela cena e troca para "Encerrar cena"', async () => {
      const { fixture, cenaService } = montarPlanejada();
      const confirmar = vi
        .spyOn(TestBed.inject(ConfirmacaoService), 'confirmar')
        .mockResolvedValue(true);

      await clicarEConfirmar(fixture, 'Abrir cena');

      const elemento = fixture.nativeElement as HTMLElement;
      expect(confirmar).toHaveBeenCalledWith(expect.objectContaining({ titulo: 'Abrir cena' }));
      expect(cenaService.abrirCena).toHaveBeenCalledWith(CENA_ID);
      expect(itemDaColuna(elemento, 'Abrir cena')).toBeUndefined();
      expect(itemDaColuna(elemento, 'Encerrar cena')).toBeDefined();
      expect(texto(elemento.querySelector('.cena-mestre__cabecalho'))).not.toContain(
        'Cena planejada',
      );
    });

    it('cancelar a confirmação não abre a cena', async () => {
      const { fixture, cenaService } = montarPlanejada();
      vi.spyOn(TestBed.inject(ConfirmacaoService), 'confirmar').mockResolvedValue(false);

      await clicarEConfirmar(fixture, 'Abrir cena');

      expect(cenaService.abrirCena).not.toHaveBeenCalled();
    });
  });

  describe('cena ativa', () => {
    it('"Encerrar cena" usa o parar e "Trocar tipo" usa o trocar, nunca a lixeira nem o tipo (ui-43)', () => {
      const { fixture } = montar();
      const iconePorRotulo = new Map(
        fixture.debugElement
          .queryAll(By.directive(ColunaAcoesItem))
          .map((item) => [
            texto(item.nativeElement as HTMLElement),
            (item.componentInstance as ColunaAcoesItem).icone(),
          ]),
      );

      expect(iconePorRotulo.get('Encerrar cena')).toBe('parar');
      expect(iconePorRotulo.get('Trocar tipo')).toBe('trocar');
    });

    it('"Encerrar cena" confirma, encerra pela cena e a tela fica só de leitura', async () => {
      const { fixture, cenaService } = montar();
      const confirmar = vi
        .spyOn(TestBed.inject(ConfirmacaoService), 'confirmar')
        .mockResolvedValue(true);

      await clicarEConfirmar(fixture, 'Encerrar cena');

      const elemento = fixture.nativeElement as HTMLElement;
      expect(confirmar).toHaveBeenCalledWith(
        expect.objectContaining({ titulo: 'Encerrar cena' }),
      );
      expect(cenaService.encerrarCena).toHaveBeenCalledWith(CENA_ID);
      expect(itemDaColuna(elemento, 'Encerrar cena')).toBeUndefined();
      expect(texto(elemento.querySelector('.cena-mestre__cabecalho app-chip'))).toBe('Encerrada');
    });

    it('cancelar a confirmação não encerra a cena', async () => {
      const { fixture, cenaService } = montar();
      vi.spyOn(TestBed.inject(ConfirmacaoService), 'confirmar').mockResolvedValue(false);

      await clicarEConfirmar(fixture, 'Encerrar cena');

      expect(cenaService.encerrarCena).not.toHaveBeenCalled();
    });
  });

  it('cena encerrada é só leitura: some "Nesta tela", ficam "Ir para" e as Ferramentas (ui-46)', () => {
    const elemento = montar({ cenaStatus: CenaStatusEnum.ENCERRADA }).fixture
      .nativeElement as HTMLElement;

    const categorias = Array.from(elemento.querySelectorAll('.coluna-acoes__categoria')).map(
      (categoria) => texto(categoria),
    );
    expect(categorias).toEqual(['Ir para', 'Ferramentas']);
    expect(itemDaColuna(elemento, 'Abrir cena')).toBeUndefined();
    expect(itemDaColuna(elemento, 'Encerrar cena')).toBeUndefined();
  });

  describe('fichas ao vivo', () => {
    const alterada = (id: number) => ({ id }) as unknown as FichaAlteradaDto;

    it('entra só na sala das fichas exibidas', () => {
      const { tempoReal } = montar();

      expect(tempoReal.entrarSalaFicha).toHaveBeenCalledTimes(1);
      expect(tempoReal.entrarSalaFicha).toHaveBeenCalledWith(200);
    });

    it('ficha:alterada de uma ficha exibida atualiza o card', () => {
      const { fixture, fichaService, fichaAlterada$ } = montar();
      fichaService.listarFichas.mockReturnValue(
        of([...fichasDeTeste, { ...fichaResumoDoJogador, vidaAtual: 3 } as FichaResumoDto]),
      );

      fichaAlterada$.next(alterada(200));
      fixture.detectChanges();

      const card = fixture.debugElement.query(By.directive(EspectadorFichaCard))
        .componentInstance as EspectadorFichaCard;
      expect(card.ficha().vidaAtual).toBe(3);
    });

    it('ficha:alterada de uma ficha fora da grade é ignorada', () => {
      const { fichaService, fichaAlterada$ } = montar();
      fichaService.listarFichas.mockClear();

      // 999 é de jogador, mas o dono não é membro; 100 é criatura.
      fichaAlterada$.next(alterada(999));
      fichaAlterada$.next(alterada(100));

      expect(fichaService.listarFichas).not.toHaveBeenCalled();
    });
  });

  describe('coluna Documentos — Investigação (m7-25)', () => {
    const montarInvestigacao = (opcoes: OpcoesDoPainel = {}) =>
      montar({ cenaTipo: CenaTipoEnum.INVESTIGACAO, ...opcoes });

    it("mantém uma só rolagem rápida dentro da coluna de rolagens", () => {
      const { fixture } = montarInvestigacao();
      const elemento = fixture.nativeElement as HTMLElement;
      const coluna = elemento.querySelector(".cena-mestre__rolagens");
      expect(coluna?.querySelector("app-rolagem-mestre")).not.toBeNull();
      expect(elemento.querySelectorAll("app-rolagem-mestre")).toHaveLength(1);
      expect(coluna?.querySelector(".cena-mestre__historico app-historico-rolagens-sidebar"))
        .not.toBeNull();
    });

    it("mantém o rolador da Investigação quando o histórico abre em janela", () => {
      const { fixture } = montarInvestigacao();
      vi.spyOn(TestBed.inject(HistoricoRolagensJanelaService), "estaAbertaCampanha")
        .mockReturnValue(true);
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
      const elemento = fixture.nativeElement as HTMLElement;
      expect(elemento.querySelector("app-historico-rolagens-sidebar")).toBeNull();
      expect(elemento.querySelector(".cena-mestre__rolagens app-rolagem-mestre"))
        .not.toBeNull();
    });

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

    /** Reconfigura o retorno de `listarDocumentos` e força um refetch, como o backend faria. */
    const comDocumentos = (
      montado: ReturnType<typeof montarInvestigacao>,
      documentos: readonly CenaDocumentoResumoDto[],
    ) => {
      montado.cenaService.listarDocumentos.mockReturnValue(of([...documentos]));
      montado.cenaDocumentoAlterado$.next({ campanhaId: CAMPANHA_ID, cenaId: CENA_ID });
      montado.fixture.detectChanges();
      montado.fixture.detectChanges();
    };

    const botaoDaColuna = (raiz: HTMLElement, rotulo: string) =>
      Array.from(
        raiz.querySelectorAll<HTMLButtonElement>('app-cena-documentos-coluna button'),
      ).find((botao) => texto(botao) === rotulo);

    it('monta a casca da Investigação com a coluna Documentos e o palco; "Anexar" saiu da coluna de ações', () => {
      const elemento = montarInvestigacao().fixture.nativeElement as HTMLElement;
      expect(elemento.querySelector('app-cena-investigacao app-cena-documentos-coluna')).not.toBeNull();
      expect(elemento.querySelector('app-cena-palco')).not.toBeNull();
      expect(elemento.querySelector('app-quadro-tela')).not.toBeNull();
      expect(itemDaColuna(elemento, 'Anexar documento')).toBeUndefined();
      expect(botaoDaColuna(elemento, '+ Anexar')).toBeDefined();
    });

    it('não mostra a coluna Documentos nem a casca na Resistência', () => {
      const elemento = montar({ cenaTipo: CenaTipoEnum.RESISTENCIA }).fixture
        .nativeElement as HTMLElement;
      expect(elemento.querySelector('app-cena-documentos-coluna')).toBeNull();
      expect(elemento.querySelector('app-cena-investigacao')).toBeNull();
      expect(elemento.querySelector('app-quadro-tela')).toBeNull();
    });

    it('"+ Anexar" abre o modal e lista só o que a cena ainda não tem', () => {
      const montado = montarInvestigacao();
      comDocumentos(montado, [resumo(40)]);
      const { fixture, documentoService } = montado;
      documentoService.listar.mockReturnValue(of([
        { id: 40, titulo: 'Já anexado', tipo: TipoDocumentoEnum.TEXTO, revelado: true, ordem: 1 },
        { id: 41, titulo: 'Da biblioteca', tipo: TipoDocumentoEnum.TEXTO, revelado: false, ordem: 2 },
      ]) as never);
      const elemento = fixture.nativeElement as HTMLElement;
      botaoDaColuna(elemento, '+ Anexar')!.click();
      fixture.detectChanges();
      const modal = Array.from(elemento.querySelectorAll('app-modal')).find((item) =>
        texto(item).includes('Anexar documento'))!;
      expect(texto(modal)).toContain('Da biblioteca');
      expect(texto(modal)).not.toContain('Já anexado');
    });

    it('a lista mostra o estado de cada documento: Oculto, Revelado e No palco', () => {
      const montado = montarInvestigacao();
      comDocumentos(montado, [
        resumo(1, { revelado: false }),
        resumo(2),
        resumo(3, { noPalco: true }),
      ]);
      const itens = Array.from(
        (montado.fixture.nativeElement as HTMLElement).querySelectorAll('.cena-documentos__item'),
      );
      expect(itens.map((item) => texto(item.querySelector('app-chip')))).toEqual([
        'Oculto', 'Revelado', 'No palco',
      ]);
    });

    it('o documento no palco é carregado inteiro e aparece no cartão do palco, com "Tirar"', () => {
      const montado = montarInvestigacao();
      comDocumentos(montado, [resumo(40, { noPalco: true })]);
      const elemento = montado.fixture.nativeElement as HTMLElement;
      expect(montado.documentoService.recuperar).toHaveBeenCalledWith(40);
      const palco = elemento.querySelector('app-cena-palco')!;
      expect(texto(palco)).toContain('No palco');
      expect(texto(palco.querySelector('.cena-palco__titulo'))).toBe('Relatório do informante');
      expect(palco.querySelector('app-leitor-documento')).not.toBeNull();
    });

    it('o foco de navegação do mestre nunca vira palco', () => {
      const montado = montarInvestigacao();
      comDocumentos(montado, [resumo(40, { emFoco: true, noPalco: false })]);
      const elemento = montado.fixture.nativeElement as HTMLElement;
      expect(montado.documentoService.recuperar).not.toHaveBeenCalled();
      expect(elemento.querySelector('app-cena-palco app-leitor-documento')).toBeNull();
      expect(texto(elemento.querySelector('app-cena-palco'))).toContain('Palco livre');
    });

    it('"Revelar e apresentar" (oculto) apresenta pelo endpoint da cena', () => {
      const montado = montarInvestigacao();
      comDocumentos(montado, [resumo(40, { revelado: false })]);
      const elemento = montado.fixture.nativeElement as HTMLElement;
      botaoDaColuna(elemento, 'Revelar e apresentar')!.click();
      montado.fixture.detectChanges();
      expect(montado.cenaService.apresentarDocumento).toHaveBeenCalledWith(CENA_ID, 40);
    });

    it('"Apresentar" (revelado) usa o mesmo endpoint', () => {
      const montado = montarInvestigacao();
      comDocumentos(montado, [resumo(40)]);
      botaoDaColuna(montado.fixture.nativeElement as HTMLElement, 'Apresentar')!.click();
      expect(montado.cenaService.apresentarDocumento).toHaveBeenCalledWith(CENA_ID, 40);
    });

    it('"Tirar do palco" limpa o palco sem remover nem ocultar o documento', () => {
      const montado = montarInvestigacao();
      comDocumentos(montado, [resumo(40, { noPalco: true })]);
      botaoDaColuna(montado.fixture.nativeElement as HTMLElement, 'Tirar do palco')!.click();
      expect(montado.cenaService.limparFocoDocumento).toHaveBeenCalledWith(CENA_ID);
      expect(montado.cenaService.removerDocumento).not.toHaveBeenCalled();
    });

    it('"Tirar" do cartão do palco também limpa o palco', () => {
      const montado = montarInvestigacao();
      comDocumentos(montado, [resumo(40, { noPalco: true })]);
      const tirar = Array.from(
        (montado.fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>(
          'app-cena-palco button',
        ),
      ).find((botao) => texto(botao) === 'Tirar')!;
      tirar.click();
      expect(montado.cenaService.limparFocoDocumento).toHaveBeenCalledWith(CENA_ID);
    });

    it('tirar o documento do palco fecha o leitor do palco', () => {
      const montado = montarInvestigacao();
      comDocumentos(montado, [resumo(40, { noPalco: true })]);
      const elemento = montado.fixture.nativeElement as HTMLElement;
      expect(elemento.querySelector('app-cena-palco app-leitor-documento')).not.toBeNull();
      comDocumentos(montado, [resumo(40)]);
      expect(elemento.querySelector('app-cena-palco app-leitor-documento')).toBeNull();
    });

    it('"Quadro" prende o documento no quadro do mestre', () => {
      const montado = montarInvestigacao();
      comDocumentos(montado, [resumo(40)]);
      const prender = vi
        .spyOn(QuadroTela.prototype as unknown as { prenderDocumento: (id: number) => void }, 'prenderDocumento')
        .mockImplementation(() => undefined);
      botaoDaColuna(montado.fixture.nativeElement as HTMLElement, 'Quadro')!.click();
      montado.fixture.detectChanges();
      expect(prender).toHaveBeenCalledWith(40);
      prender.mockRestore();
    });

    it('remover (menu ⋯) tira o vínculo da cena sem afetar a biblioteca', () => {
      const montado = montarInvestigacao();
      comDocumentos(montado, [resumo(40)]);
      const coluna = montado.fixture.debugElement.query(By.directive(CenaDocumentosColuna))
        .componentInstance as CenaDocumentosColuna;
      coluna.remover.emit(resumo(40));
      expect(montado.cenaService.removerDocumento).toHaveBeenCalledWith(CENA_ID, 40);
      expect(montado.documentoService.listar).not.toHaveBeenCalled();
    });

    it('descer na ordem reenvia a lista inteira reordenada', () => {
      const montado = montarInvestigacao();
      comDocumentos(montado, [resumo(40), resumo(41), resumo(42)]);
      const coluna = montado.fixture.debugElement.query(By.directive(CenaDocumentosColuna))
        .componentInstance as CenaDocumentosColuna;
      coluna.mover.emit({ documento: resumo(40), deslocamento: 1 });
      expect(montado.cenaService.reordenarDocumentos).toHaveBeenCalledWith(CENA_ID, [41, 40, 42]);
    });
  });
});
