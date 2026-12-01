import { CenaService } from "../../../cena/cena.service";
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { Subject, of } from 'rxjs';
import { signal } from '@angular/core';
import {
  ArquetipoEnum,
  CategoriaNpcEnum,
  ClasseEnum,
  ComportamentoCriaturaEnum,
  NivelAmeacaEnum,
  PorteCriaturaEnum,
  CenaStatusEnum,
  CenaTipoEnum,
  TipoCampanhaMembroPapelEnum,
  TipoDocumentoEnum,
  TipoFichaEnum,
  TipoPaginaCadernoEnum,
} from '@contratados-rpg/shared/enums';
import type { CenaDocumentoResumoDto, CenaResumoDto } from '@contratados-rpg/shared/dtos/cena';
import type { DocumentoResumoDto } from '@contratados-rpg/shared/dtos/documento';
import type { PaginaCadernoResumoDto } from '@contratados-rpg/shared/dtos/pagina-caderno';
import { DocumentoService } from '../../../documento/documento.service';
import { CadernoFlutuante } from '../../../pagina-caderno/caderno-flutuante.component';
import { CampanhaMembroResumoDto, CampanhaRecuperadaDto } from '@contratados-rpg/shared/dtos/campanha';
import type { FichaResumoDto } from '@contratados-rpg/shared/dtos/ficha';

import { CampanhaDetalheMestre } from './detalhe-mestre.page';
import { BibliotecaFlutuante } from '../../../documento/componentes/biblioteca-flutuante/biblioteca-flutuante.component';
import { EspectadorFichaCard } from '../../componentes/espectador-ficha-card/espectador-ficha-card.component';
import { CriaturaEsquadraoCard } from '../../componentes/criatura-esquadrao-card/criatura-esquadrao-card.component';
import { CampanhaDetalheDadosService } from '../detalhe/campanha-detalhe-dados.service';
import { CampanhaService } from '../../campanha.service';
import { CampanhaExportacaoService } from '../../campanha-exportacao.service';
import { FichaService } from '../../../ficha/ficha.service';
import { RolagemService } from '../../../ficha/rolagem.service';
import { RolagemRapida } from "../../../ficha/componentes/rolagem-rapida/rolagem-rapida.component";
import { SessaoService } from '../../../../core/services/sessao.service';
import { TempoRealService } from '../../../../core/services/tempo-real.service';
import { TopbarContextoService } from '../../../../core/services/topbar-contexto.service';
import { PaginaCadernoService } from '../../../pagina-caderno/pagina-caderno.service';
import { ConfirmacaoService } from '../../../../shared/ui/confirmacao/confirmacao.service';

/**
 * Prova o redesenho de `CampanhaDetalheMestre` (`campanha-detalhe-mestre-coluna-acoes.spec.md`,
 * entregável 3): coluna de ações no lugar do menu kebab + botões flutuantes, Esquadrão/Criaturas
 * em grid reusando `EspectadorFichaCard`, sem banner de crítico nem coluna "Membros" ao lado, e
 * "Abrir ficha" disparando `FichaFlutuante`.
 */
describe('CampanhaDetalheMestre', () => {
  const CAMPANHA_ID = 8;

  const campanhaBase: CampanhaRecuperadaDto = {
    id: CAMPANHA_ID,
    nome: 'Contenção Delta',
    descricao: 'Operação em curso',
    codigoConvite: 'DEF456',
    codigoConviteEspectador: 'ESP456',
    naBase: true,
  };

  const membros: CampanhaMembroResumoDto[] = [
    { usuarioId: 1, nome: 'Mestre', papel: TipoCampanhaMembroPapelEnum.MESTRE, fichas: [] },
    { usuarioId: 2, nome: 'Jogador', papel: TipoCampanhaMembroPapelEnum.JOGADOR, fichas: [] },
    { usuarioId: 3, nome: 'Espião', papel: TipoCampanhaMembroPapelEnum.ESPECTADOR, fichas: [] },
  ];

  const fichas: FichaResumoDto[] = [
    {
      id: 4,
      campanhaId: CAMPANHA_ID,
      campanhaNome: null,
      imagemUrl: '/uploads/agentes/dev/vera.png',
      usuarioId: 2,
      nome: 'Vera',
      classe: ClasseEnum.SUPORTE,
      arquetipo: ArquetipoEnum.PARAMEDICO,
      nivel: 1,
      vidaAtual: 15,
      vidaMaxima: 34,
      energiaAtual: 18,
      energiaMaxima: 18,
      morrendo: false,
      machucado: false,
      inconsciente: false,
    },
    {
      id: 9,
      campanhaId: CAMPANHA_ID,
      campanhaNome: null,
      imagemUrl: null,
      usuarioId: 1,
      nome: 'Aberração',
      tipo: TipoFichaEnum.CRIATURA,
      classe: ClasseEnum.COMBATENTE,
      arquetipo: null,
      nivel: 1,
      vidaAtual: 20,
      vidaMaxima: 20,
      energiaAtual: 0,
      energiaMaxima: 0,
      morrendo: false,
      machucado: false,
      inconsciente: false,
      na: NivelAmeacaEnum.MEDIA,
      defesa: 10,
      registro: 'SCP-049',
      porte: PorteCriaturaEnum.GRANDE,
      comportamento: ComportamentoCriaturaEnum.CACADORA,
    } as FichaResumoDto,
    {
      id: 10,
      campanhaId: CAMPANHA_ID,
      campanhaNome: null,
      imagemUrl: null,
      usuarioId: 1,
      nome: 'abismo',
      tipo: TipoFichaEnum.CRIATURA,
      classe: ClasseEnum.COMBATENTE,
      arquetipo: null,
      nivel: 1,
      vidaAtual: 5,
      vidaMaxima: 40,
      energiaAtual: 0,
      energiaMaxima: 0,
      morrendo: false,
      machucado: false,
      inconsciente: false,
    } as FichaResumoDto,
    {
      id: 11,
      campanhaId: CAMPANHA_ID,
      campanhaNome: null,
      imagemUrl: null,
      usuarioId: 1,
      nome: 'Zélia',
      tipo: TipoFichaEnum.NPC,
      categoria: CategoriaNpcEnum.VETERANO,
      classe: ClasseEnum.COMBATENTE,
      arquetipo: null,
      nivel: 4,
      vidaAtual: 22,
      vidaMaxima: 30,
      energiaAtual: 9,
      energiaMaxima: 12,
      defesa: 14,
      esquiva: 9,
      bloqueio: 11,
      morrendo: false,
      machucado: false,
      inconsciente: false,
    } as FichaResumoDto,
    {
      id: 12,
      campanhaId: CAMPANHA_ID,
      campanhaNome: null,
      imagemUrl: null,
      usuarioId: 1,
      nome: 'Álvaro',
      tipo: TipoFichaEnum.NPC,
      categoria: CategoriaNpcEnum.CIVIL,
      classe: ClasseEnum.CIVIL,
      arquetipo: null,
      nivel: 1,
      vidaAtual: 12,
      vidaMaxima: 12,
      energiaAtual: 0,
      energiaMaxima: 0,
      defesa: 8,
      morrendo: false,
      machucado: false,
      inconsciente: false,
    } as FichaResumoDto,
  ];

  interface OpcoesMontar {
    readonly cenas?: readonly CenaResumoDto[];
    readonly documentosCena?: readonly CenaDocumentoResumoDto[];
    readonly documentosBiblioteca?: readonly DocumentoResumoDto[];
    readonly paginasCaderno?: readonly PaginaCadernoResumoDto[];
  }

  function montar(opcoes: OpcoesMontar = {}) {
    const campanhaService = {
      recuperarCampanha: vi.fn(() => of({ ...campanhaBase })),
      listarMembros: vi.fn(() => of(membros)),
      recuperarInventario: vi.fn(() => of({ itens: [] })),
      alterarEstado: vi.fn((_id: number, naBase: boolean) => of({ id: CAMPANHA_ID, naBase })),
      alterarCampanha: vi.fn(() => of({ ...campanhaBase })),
      excluirCampanha: vi.fn(() => of(undefined)),
      removerMembro: vi.fn(() => of({ campanhaId: CAMPANHA_ID, usuarioId: 0 })),
      transferirMestre: vi.fn(() =>
        of({ campanhaId: CAMPANHA_ID, mestreAnteriorUsuarioId: 0, novoMestreUsuarioId: 0 }),
      ),
      alterarPapelMembro: vi.fn((_id: number, usuarioId: number, papel: TipoCampanhaMembroPapelEnum) =>
        of({ campanhaId: CAMPANHA_ID, usuarioId, papel }),
      ),
      regenerarConvite: vi.fn(() => of({ id: CAMPANHA_ID, codigoConvite: 'NOVO' })),
      regenerarConviteEspectador: vi.fn(() => of({ id: CAMPANHA_ID, codigoConviteEspectador: 'NOVOESP' })),
    };
    const fichaService = {
      listarFichas: vi.fn(() => of(fichas)),
      duplicarFicha: vi.fn((id: number) => of({ id: 100, campanhaId: CAMPANHA_ID, usuarioId: 2, nome: `Clone de ${id}` })),
      atribuirCampanha: vi.fn((id: number) => of({ id, campanhaId: null })),
      excluirFicha: vi.fn(() => of(undefined)),
      // `FichaFlutuante`/`FichaFlutuanteConteudo` são componentes reais no template (não
      // mockados) — precisam de um retorno válido assim que `abrir()` é chamado.
      recuperarFicha: vi.fn((id: number) => {
        const ficha = fichas.find((item) => item.id === id);
        return of({
          id,
          campanhaId: CAMPANHA_ID,
          usuarioId: ficha?.usuarioId ?? 0,
          nome: ficha?.nome ?? '',
          dados: {
            nivel: ficha?.nivel ?? 1,
            classe: ficha?.classe ?? ClasseEnum.COMBATENTE,
            arquetipo: ficha?.arquetipo ?? null,
            prestigio: 0,
            atributos: {
              destreza: 1, forca: 1, luta: 1, pontaria: 1, vigor: 1,
              intelecto: 1, medicina: 1, sentidos: 1, social: 1, vontade: 1,
            },
            maestria: null,
            habilidades: [],
            inventario: { itens: [], amplificadores: [] },
            anotacoes: '',
            estado: {
              vidaAtual: ficha?.vidaAtual ?? 0,
              vidaMaxima: ficha?.vidaMaxima,
              energiaAtual: ficha?.energiaAtual ?? 0,
              energiaMaxima: ficha?.energiaMaxima,
              sequelas: [], traumas: [], lesoes: [],
            },
          },
        });
      }),
      recuperarFichaCriatura: vi.fn(() => of({})),
    };
    const rolagemService = {
      listarPorCampanha: vi.fn(() => of([])),
      registrarAvulsaDaCampanha: vi.fn(),
    };
    const sessaoService = { usuario: () => ({ id: 1, login: 'x', nome: 'x' }) };
    const paginaCadernoService = {
      listarPaginas: vi.fn(() => of(paginasCaderno)),
      recuperarPagina: vi.fn(() => of({ conteudoMarkdown: '**Pistas** da sessão 7' })),
      listarPaginasMembro: vi.fn(() => of([])),
      buscarCampanha: vi.fn(() => of({ itens: [], totalItens: 0, paginaAtual: 1, totalPaginas: 0 })),
    };
    const confirmacaoService = { confirmar: vi.fn(() => Promise.resolve(true)) };
    const cenaService = {
      listarPorCampanha: vi.fn(() => of(opcoes.cenas ?? [])),
      listarDocumentos: vi.fn(() => of(opcoes.documentosCena ?? [])),
      abrirCena: vi.fn((id: number) => of({ id })),
    };
    const documentoService = { listar: vi.fn(() => of(opcoes.documentosBiblioteca ?? [])) };
    const paginasCaderno = opcoes.paginasCaderno ?? [];
    const topbarContexto = { definir: vi.fn(), limpar: vi.fn() };

    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn(() => Promise.resolve()) },
      configurable: true,
    });
    const estadoAlterado$ = new Subject<{ id: number; naBase: boolean }>();
    const reconexao$ = new Subject<void>();
    const tempoRealService = {
      campanhaIngressada$: new Subject<number>().asObservable(),
      cenaAlterada$: new Subject().asObservable(),
      cenaDocumentoAlterado$: new Subject<{ campanhaId: number; cenaId: number }>().asObservable(),
      documentoAlterado$: new Subject<{ campanhaId: number }>().asObservable(),
      conectar: vi.fn(),
      entrarSalaCampanha: vi.fn(),
      sairSalaCampanha: vi.fn(),
      entrarSalaFicha: vi.fn(),
      sairSalaFicha: vi.fn(),
      enviarPresencaEsquadrao: vi.fn(),
      fichaCriada$: new Subject().asObservable(),
      membroEntrou$: new Subject().asObservable(),
      fichaAlterada$: new Subject().asObservable(),
      fichaVisibilidadeAlterada$: new Subject().asObservable(),
      fichaRecortesAlterados$: new Subject().asObservable(),
      fichaRemovidaDaCampanha$: new Subject().asObservable(),
      rolagemRegistrada$: new Subject().asObservable(),
      rolagemExcluida$: new Subject().asObservable(),
      acessoRevogado$: new Subject().asObservable(),
      estadoAlterado$: estadoAlterado$.asObservable(),
      inventarioAlterado$: new Subject().asObservable(),
      paginaEsquadraoCriada$: new Subject().asObservable(),
      paginaEsquadraoAlterada$: new Subject().asObservable(),
      paginaEsquadraoExcluida$: new Subject().asObservable(),
      presencaEsquadraoCaderno$: new Subject().asObservable(),
      reconexao: signal(0),
      rolagemRecortesAlterados$: new Subject<{ campanhaId: number }>(),
      reconexao$: reconexao$.asObservable(),
      conectado: () => true,
    };

    TestBed.configureTestingModule({
      imports: [CampanhaDetalheMestre],
      providers: [
        provideRouter([]),
        CampanhaDetalheDadosService,
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => String(CAMPANHA_ID) } } } },
        { provide: CenaService, useValue: cenaService },
        { provide: DocumentoService, useValue: documentoService },
        { provide: CampanhaService, useValue: campanhaService },
        { provide: FichaService, useValue: fichaService },
        { provide: RolagemService, useValue: rolagemService },
        { provide: SessaoService, useValue: sessaoService },
        { provide: TempoRealService, useValue: tempoRealService },
        { provide: TopbarContextoService, useValue: topbarContexto },
        { provide: PaginaCadernoService, useValue: paginaCadernoService },
        { provide: ConfirmacaoService, useValue: confirmacaoService },
      ],
    });

    const dados = TestBed.inject(CampanhaDetalheDadosService);
    dados.inicializar(CAMPANHA_ID);
    TestBed.inject(ApplicationRef).tick();

    const router = TestBed.inject(Router);
    const navegar = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(CampanhaDetalheMestre);
    fixture.detectChanges();
    return {
      fixture,
      raiz: fixture.nativeElement as HTMLElement,
      fichaService,
      campanhaService,
      confirmacaoService,
      dados,
      navegar,
      rolagemService,
      estadoAlterado$,
      reconexao$,
      cenaService,
      documentoService,
      paginaCadernoService,
    };
  }

  function abrirDialogMembros(raiz: HTMLElement, fixture: ReturnType<typeof montar>['fixture']) {
    (Array.from(raiz.querySelectorAll('[app-coluna-acoes-item]')).find((el) => el.textContent?.trim() === 'Membros') as HTMLButtonElement).click();
    fixture.detectChanges();
  }

  function abrirAba(raiz: HTMLElement, fixture: ReturnType<typeof montar>['fixture'], rotulo: string) {
    // ui-45: o rótulo da aba leva a contagem ("Criaturas · 2").
    const aba = Array.from(raiz.querySelectorAll<HTMLButtonElement>('button[app-aba]')).find(
      (el) => el.textContent?.trim().startsWith(rotulo),
    );
    aba!.click();
    fixture.detectChanges();
  }

  /** Item do segmentado "Onde a equipe está" (ui-45) pelo texto. */
  function itemEstadoEquipe(raiz: HTMLElement, rotulo: string): HTMLButtonElement {
    return Array.from(
      raiz.querySelectorAll<HTMLButtonElement>('.detalhe-mestre__estado-equipe [app-segmentado-item]'),
    ).find((el) => el.textContent?.trim() === rotulo)!;
  }

  function estadoEquipeAtivo(raiz: HTMLElement): string | undefined {
    return Array.from(
      raiz.querySelectorAll<HTMLButtonElement>('.detalhe-mestre__estado-equipe [app-segmentado-item]'),
    )
      .find((el) => el.getAttribute('aria-pressed') === 'true')
      ?.textContent?.trim();
  }

  it('enquanto carrega, mostra a casca real com a silhueta de cabeçalho, cartões e painel lateral', () => {
    const { fixture, raiz, dados } = montar();
    dados.carregando.set(true);
    fixture.detectChanges();

    const conteudo = raiz.querySelector('.detalhe-mestre__conteudo');
    expect(conteudo?.getAttribute('role')).toBe('status');
    expect(conteudo?.getAttribute('aria-label')).toBe('Carregando campanha');
    expect(raiz.querySelectorAll('app-coluna-acoes app-esqueleto').length).toBeGreaterThan(0);
    expect(raiz.querySelectorAll('.fichas-abas__esqueleto-card').length).toBeGreaterThan(0);
    expect(raiz.querySelector('app-abas')).toBeNull();
    expect(raiz.querySelector('.detalhe-mestre__painel-lateral app-esqueleto')).not.toBeNull();
    expect(raiz.querySelector('app-espectador-ficha-card')).toBeNull();
  });

  it('ui-46: a coluna tem três andares — Ir para, Nesta tela (Excluir por último, em perigo) e Ferramentas', () => {
    const { raiz, fixture, dados } = montar();
    const item = (rotulo: string) =>
      Array.from(raiz.querySelectorAll<HTMLElement>('[app-coluna-acoes-item]')).find(
        (el) => el.textContent?.trim() === rotulo,
      )!;
    const rotulosDe = (andar: string) =>
      Array.from(raiz.querySelectorAll(`.coluna-acoes__regiao--${andar} [app-coluna-acoes-item]`)).map((el) =>
        el.textContent?.trim(),
      );
    expect(rotulosDe('ir-para')).toEqual(['Campanha', 'Cenas', 'Quadro', 'Biblioteca', 'Calendário']);
    expect(rotulosDe('nesta-tela')).toEqual(['Membros', 'Convites', 'Editar campanha', 'Exportar campanha', 'Excluir campanha']);
    expect(rotulosDe('ferramentas')).toEqual(['Calculadora', 'Caderno']);
    expect(item('Excluir campanha').classList).toContain('coluna-acoes__item--perigo');
    expect(item('Campanha').getAttribute('aria-current')).toBe('page');
    expect(item('Cenas').getAttribute('href')).toMatch(/^\/campanhas\/\d+\/cenas$/);

    // Com cena aberta, entra o item da cena ao vivo, que leva direto à cena.
    dados.cenaAtiva.set({ id: 91, nome: 'Pistas', tipo: CenaTipoEnum.INVESTIGACAO, status: CenaStatusEnum.ATIVA, temEncontro: false });
    fixture.detectChanges();
    expect(raiz.querySelector('.coluna-acoes__regiao--ir-para a[href$="/cenas/91"]')).not.toBeNull();

    // "Biblioteca" (m9-11) abre o painel flutuante em vez de navegar — a página fica no botão dele.
    const biblioteca = item('Biblioteca');
    expect(biblioteca.getAttribute('href')).toBeNull();
    const painel = fixture.debugElement.query(By.directive(BibliotecaFlutuante))
      .componentInstance as BibliotecaFlutuante;
    const alternar = vi.spyOn(painel, 'alternar').mockImplementation(() => undefined);
    biblioteca.click();
    expect(alternar).toHaveBeenCalledTimes(1);
  });

  // === P-086: clicar Na Base/Em Missão aplica a resposta do PUT direto — sem GET de campanha/
  // inventário — e o eco de `estadoAlterado$` (mesmo autor, mesma sala) é idempotente.

  it('escolher Em missão no segmentado aplica a resposta do PUT, sem refazer campanha/inventário', () => {
    const { fixture, raiz, campanhaService } = montar();
    campanhaService.recuperarCampanha.mockClear();
    campanhaService.recuperarInventario.mockClear();
    expect(estadoEquipeAtivo(raiz)).toBe('Na base');

    itemEstadoEquipe(raiz, 'Em missão').click();
    fixture.detectChanges();

    expect(campanhaService.alterarEstado).toHaveBeenCalledWith(CAMPANHA_ID, false);
    expect(estadoEquipeAtivo(raiz)).toBe('Em missão');
    expect(campanhaService.recuperarCampanha).not.toHaveBeenCalled();
    expect(campanhaService.recuperarInventario).not.toHaveBeenCalled();
  });

  it('o eco de estadoAlterado$ da própria mutação é idempotente — não refaz nem desfaz o PUT', () => {
    const { fixture, raiz, campanhaService, estadoAlterado$ } = montar();

    itemEstadoEquipe(raiz, 'Em missão').click();
    fixture.detectChanges();
    campanhaService.recuperarCampanha.mockClear();

    estadoAlterado$.next({ id: CAMPANHA_ID, naBase: false });
    fixture.detectChanges();

    expect(estadoEquipeAtivo(raiz)).toBe('Em missão');
    expect(campanhaService.recuperarCampanha).not.toHaveBeenCalled();
  });

  it('uma leitura de reconexão em voo não restaura o naBase anterior ao PUT (P-086)', () => {
    const respostaLenta$ = new Subject<CampanhaRecuperadaDto>();
    const { fixture, raiz, campanhaService, reconexao$ } = montar();
    campanhaService.recuperarCampanha.mockReturnValue(respostaLenta$);
    reconexao$.next();

    itemEstadoEquipe(raiz, 'Em missão').click();
    fixture.detectChanges();
    expect(estadoEquipeAtivo(raiz)).toBe('Em missão');

    // Resposta antiga da reconexão (pedida antes do PUT) ainda traz o naBase anterior.
    respostaLenta$.next({ ...campanhaBase, naBase: true });
    fixture.detectChanges();

    expect(estadoEquipeAtivo(raiz)).toBe('Em missão');
  });

  it('escolher o estado que já está ativo não chama o PUT (ui-45)', () => {
    const { fixture, raiz, campanhaService } = montar();
    itemEstadoEquipe(raiz, 'Na base').click();
    fixture.detectChanges();
    expect(campanhaService.alterarEstado).not.toHaveBeenCalled();
  });

  it('não renderiza banner de crítico nem coluna "Membros" ao lado do Esquadrão', () => {
    const { raiz } = montar();
    expect(raiz.querySelector('.detalhe-mestre__banner-alerta')).toBeNull();
    expect(raiz.querySelector('.detalhe-mestre__coluna--membros')).toBeNull();
  });

  it('renderiza o Esquadrão com app-espectador-ficha-card em modo interativo', () => {
    const { fixture } = montar();
    const cartao = fixture.debugElement.query(By.directive(EspectadorFichaCard));
    expect(cartao).not.toBeNull();
    expect(cartao.componentInstance.mostrarAcoes()).toBe(true);
  });

  it('o cartão do mestre não repete a última rolagem — ela fica só no histórico, numa linha (ui-45)', () => {
    const { fixture, raiz, dados } = montar();
    dados.rolagensFeed.set([
      {
        id: 77,
        fichaId: 4,
        encontroCombatenteId: null,
        campanhaId: CAMPANHA_ID,
        usuarioId: 2,
        nomeAutor: 'Jogador',
        nomeFicha: 'Vera',
        rotulo: 'Destreza',
        formula: null,
        visibilidade: 'PUBLICA' as never,
        resultado: { dados: [], atributos: [], constante: 19, total: 19 },
        createdDate: new Date().toISOString(),
        corFicha: null,
      },
    ]);
    dados.carregandoRolagens.set(false);
    fixture.detectChanges();

    const cartao = fixture.debugElement.query(By.directive(EspectadorFichaCard));
    expect(cartao.componentInstance.mostrarUltimaRolagem()).toBe(false);
    expect(cartao.componentInstance.compacto()).toBe(true);
    expect(raiz.querySelector('.espectador-ficha__ultima-rolagem')).toBeNull();
    const linha = raiz.querySelector('.detalhe-mestre__rolagens-lista li');
    expect(linha?.classList).toContain('cartao-rolagem--linha');
    expect(linha?.textContent).toContain('Destreza');
  });

  describe('abas Esquadrão · Criaturas · NPCs (m4-15)', () => {
    it('mostra as três abas, com o Esquadrão ativo e sem filtro nem "Criaturas e NPCs"', () => {
      const { raiz } = montar();
      const abas = Array.from(raiz.querySelectorAll<HTMLButtonElement>('button[app-aba]'));
      expect(abas.map((aba) => aba.textContent?.trim())).toEqual([
        'Esquadrão · 1',
        'Criaturas · 2',
        'NPCs · 2',
      ]);
      expect(abas.map((aba) => aba.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
      expect(raiz.querySelector('app-campanha-fichas-especiais')).toBeNull();
      expect(raiz.querySelector('select')).toBeNull();
      expect(raiz.textContent).not.toContain('Criaturas e NPCs');
    });

    it('a contagem vai no rótulo da aba e o botão de criar da aba ativa fica no fim da barra (ui-45)', () => {
      const { raiz, fixture } = montar();
      const barra = () => ({
        aba: raiz.querySelector('button[app-aba][aria-selected="true"]')?.getAttribute('aria-label'),
        botao: raiz.querySelector('.fichas-abas__barra .fichas-abas__secao [app-botao]')?.textContent?.trim(),
      });
      expect(barra()).toEqual({ aba: 'Esquadrão, 1', botao: 'Novo Agente' });
      abrirAba(raiz, fixture, 'Criaturas');
      expect(barra()).toEqual({ aba: 'Criaturas, 2', botao: 'Nova criatura' });
      expect(raiz.querySelector('.fichas-abas__secao a')?.getAttribute('href')).toBe(
        `/campanhas/${CAMPANHA_ID}/criatura/nova`,
      );
      abrirAba(raiz, fixture, 'NPCs');
      expect(barra()).toEqual({ aba: 'NPCs, 2', botao: 'Novo NPC' });
      expect(raiz.querySelector('.fichas-abas__secao a')?.getAttribute('href')).toBe(
        `/campanhas/${CAMPANHA_ID}/npc/novo`,
      );
    });

    it('"Novo Agente" abre o assistente de criação de ficha', () => {
      const { raiz, navegar } = montar();
      (raiz.querySelector('.fichas-abas__secao [app-botao]') as HTMLButtonElement).click();
      expect(navegar).toHaveBeenCalledWith(['/campanhas', CAMPANHA_ID, 'ficha', 'nova']);
    });

    it('Criaturas e NPCs aparecem em ordem A–Z, ignorando acento e caixa', () => {
      const { raiz, fixture } = montar();
      abrirAba(raiz, fixture, 'Criaturas');
      expect(
        Array.from(raiz.querySelectorAll('.criatura-card__nome')).map((el) => el.textContent?.trim()),
      ).toEqual(['Aberração', 'abismo']);
      abrirAba(raiz, fixture, 'NPCs');
      expect(
        Array.from(raiz.querySelectorAll('.espectador-ficha__nome')).map((el) => el.textContent?.trim()),
      ).toEqual(['Álvaro', 'Zélia']);
    });

    it('a criatura usa o cartão de criatura, com registro, classificação, NA, Vida e só a Defesa', () => {
      const { raiz, fixture } = montar();
      abrirAba(raiz, fixture, 'Criaturas');
      expect(fixture.debugElement.queryAll(By.directive(CriaturaEsquadraoCard))).toHaveLength(2);
      expect(fixture.debugElement.queryAll(By.directive(EspectadorFichaCard))).toHaveLength(0);
      const cartoes = raiz.querySelector('.fichas-abas__grade')?.textContent ?? '';
      expect(cartoes).toContain('SCP-049');
      expect(cartoes).toContain('Grande');
      expect(cartoes).toContain('Caçadora');
      expect(cartoes).toContain('Média');
      expect(cartoes).toContain('Def');
      expect(cartoes).not.toContain('Esq');
      expect(cartoes).not.toContain('Blo');
    });

    it('o NPC usa o cartão do Esquadrão com categoria, nível, Vida, Energia e Def/Esq/Blo', () => {
      const { raiz, fixture } = montar();
      abrirAba(raiz, fixture, 'NPCs');
      const cartoes = Array.from(raiz.querySelectorAll('app-espectador-ficha-card'));
      expect(cartoes).toHaveLength(2);
      const zelia = cartoes[1].textContent ?? '';
      expect(zelia).toContain('Veterano');
      expect(zelia).toContain('Nível 4');
      expect(zelia).toContain('Energia');
      expect(zelia).toContain('Def');
      expect(zelia).toContain('Esq');
      expect(zelia).toContain('Blo');
      expect(cartoes[1].querySelector('.espectador-ficha__menu-botao')).not.toBeNull();
    });

    it('o NPC Civil não mostra barra de Energia nem valor fabricado; Def aparece', () => {
      const { raiz, fixture } = montar();
      abrirAba(raiz, fixture, 'NPCs');
      const alvaro = Array.from(raiz.querySelectorAll('app-espectador-ficha-card'))[0];
      expect(alvaro.textContent).toContain('Civil');
      expect(alvaro.textContent).not.toContain('Energia');
      expect(alvaro.querySelectorAll('app-barra-recurso')).toHaveLength(1);
      expect(alvaro.textContent).toContain('Def');
      expect(alvaro.textContent).not.toContain('Esq');
    });

    it('mostra o estado vazio da aba sem criaturas/NPCs, sem perder o botão de criar', () => {
      const { raiz, fixture, dados } = montar();
      dados.fichas.update((lista) => lista.filter((ficha) => ficha.tipo === undefined));
      fixture.detectChanges();
      abrirAba(raiz, fixture, 'Criaturas');
      expect(raiz.querySelector('.fichas-abas__estado')?.textContent).toContain(
        'Nenhuma criatura nesta campanha.',
      );
      expect(raiz.querySelector('button[app-aba][aria-selected="true"]')?.textContent?.trim()).toBe(
        'Criaturas · 0',
      );
      expect(raiz.querySelector('.fichas-abas__secao a')).not.toBeNull();
      abrirAba(raiz, fixture, 'NPCs');
      expect(raiz.querySelector('.fichas-abas__estado')?.textContent).toContain('Nenhum NPC nesta campanha.');
    });

    it('a seta do teclado troca de aba (primitivo app-abas)', () => {
      const { raiz, fixture } = montar();
      const primeira = raiz.querySelector('button[app-aba]') as HTMLButtonElement;
      primeira.focus();
      raiz.querySelector('app-abas')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      fixture.detectChanges();
      expect(raiz.querySelector('button[app-aba][aria-selected="true"]')?.textContent?.trim()).toBe(
        'Criaturas · 2',
      );
      expect(raiz.querySelector('.fichas-abas__secao-titulo')).toBeNull();
    });
  });

  it('abre a ficha flutuante ao emitir abrirFicha do cartão do Esquadrão', () => {
    const { fixture } = montar();
    const spy = vi.spyOn(fixture.componentInstance['fichaFlutuanteRef']()!, 'abrir');
    const cartao = fixture.debugElement.query(By.directive(EspectadorFichaCard));
    cartao.componentInstance.abrirFicha.emit();
    expect(spy).toHaveBeenCalledWith({ fichaId: 4, tipo: TipoFichaEnum.JOGADOR, usuarioIdDono: 2 });
  });

  it('abre a ficha flutuante ao emitir abrirFicha do cartão de criatura', () => {
    const { raiz, fixture } = montar();
    // `mockImplementation` — sem chamar through: `FichaFlutuante.abrir()` real dispara
    // `CriaturaVisualizacao`, que a fixture rasa `recuperarFichaCriatura: () => of({})` deste
    // spec não sustenta (crasha em `.vd` de documento vazio). Só a chamada em si prova o roteamento.
    const spy = vi
      .spyOn(fixture.componentInstance['fichaFlutuanteRef']()!, 'abrir')
      .mockImplementation(() => {});
    abrirAba(raiz, fixture, 'Criaturas');
    const cartao = fixture.debugElement.queryAll(By.directive(CriaturaEsquadraoCard))[0];
    cartao.componentInstance.abrirFicha.emit();
    expect(spy).toHaveBeenCalledWith({ fichaId: 9, tipo: TipoFichaEnum.CRIATURA, usuarioIdDono: 1 });
  });

  it('"Abrir ficha" do NPC abre a ficha completa em nova aba — a janela flutuante não suporta NPC', () => {
    const { raiz, fixture } = montar();
    const flutuante = vi.spyOn(fixture.componentInstance['fichaFlutuanteRef']()!, 'abrir');
    const abrir = vi.spyOn(window, 'open').mockImplementation(() => null);
    abrirAba(raiz, fixture, 'NPCs');
    (raiz.querySelector('.espectador-ficha__abrir-ficha') as HTMLButtonElement).click();
    expect(flutuante).not.toHaveBeenCalled();
    expect(abrir).toHaveBeenCalledWith(
      expect.stringContaining(`/campanhas/${CAMPANHA_ID}/npc/12`),
      '_blank',
      'noopener',
    );
  });

  it('"Abrir ficha completa" do menu "⋯" vai pro acervo (jogador) ou pra rota da campanha (criatura/NPC)', () => {
    const { raiz, fixture } = montar();
    const abrir = vi.spyOn(window, 'open').mockImplementation(() => null);
    const abrirCompleta = () => {
      (raiz.querySelector('.detalhe-mestre__ficha-menu-item') as HTMLButtonElement).click();
    };

    (raiz.querySelector('.espectador-ficha__menu-botao') as HTMLButtonElement).click();
    fixture.detectChanges();
    abrirCompleta();
    expect(abrir).toHaveBeenCalledWith(expect.stringContaining('/fichas/4'), '_blank', 'noopener');

    abrir.mockClear();
    abrirAba(raiz, fixture, 'Criaturas');
    (raiz.querySelector('.criatura-card__menu-botao') as HTMLButtonElement).click();
    fixture.detectChanges();
    abrirCompleta();
    expect(abrir).toHaveBeenCalledWith(
      expect.stringContaining(`/campanhas/${CAMPANHA_ID}/criatura/9`),
      '_blank',
      'noopener',
    );

    abrir.mockClear();
    abrirAba(raiz, fixture, 'NPCs');
    (raiz.querySelector('.espectador-ficha__menu-botao') as HTMLButtonElement).click();
    fixture.detectChanges();
    abrirCompleta();
    expect(abrir).toHaveBeenCalledWith(
      expect.stringContaining(`/campanhas/${CAMPANHA_ID}/npc/12`),
      '_blank',
      'noopener',
    );
  });

  it('o menu "⋯" de criatura e NPC tem "Acesso de jogadores"; o de jogador não', async () => {
    const { raiz, fixture } = montar();
    const itens = () =>
      Array.from(raiz.querySelectorAll('.detalhe-mestre__ficha-menu-item')).map((el) => el.textContent?.trim());

    (raiz.querySelector('.espectador-ficha__menu-botao') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(itens()).toEqual(['Abrir ficha completa', 'Duplicar ficha', 'Remover da campanha', 'Excluir ficha']);

    abrirAba(raiz, fixture, 'NPCs');
    (raiz.querySelector('.espectador-ficha__menu-botao') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(itens()).toEqual([
      'Abrir ficha completa',
      'Acesso de jogadores',
      'Duplicar ficha',
      'Remover da campanha',
      'Excluir ficha',
    ]);

    (Array.from(raiz.querySelectorAll('.detalhe-mestre__ficha-menu-item')).find((el) =>
      el.textContent?.includes('Acesso de jogadores'),
    ) as HTMLButtonElement).click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(raiz.querySelector('.detalhe-mestre__ficha-menu')).toBeNull();
    expect(raiz.querySelector('app-campanha-ficha-acesso app-modal')?.textContent).toContain('Álvaro');
  });

  it('duplica uma criatura pelo mesmo menu "⋯" do cartão, sem exigir dono', () => {
    const { raiz, fixture, fichaService } = montar();
    abrirAba(raiz, fixture, 'Criaturas');
    (raiz.querySelectorAll('.criatura-card__menu-botao')[0] as HTMLButtonElement).click();
    fixture.detectChanges();

    const duplicar = Array.from(raiz.querySelectorAll('.detalhe-mestre__ficha-menu-item')).find((el) =>
      el.textContent?.includes('Duplicar ficha'),
    ) as HTMLButtonElement;
    duplicar.click();
    fixture.detectChanges();
    expect(raiz.querySelector('.dialogo__aviso')?.textContent).not.toContain('de "');

    const confirmar = Array.from(raiz.querySelectorAll('app-modal button')).find((el) =>
      el.textContent?.includes('Confirmar duplicação'),
    ) as HTMLButtonElement;
    confirmar.click();

    expect(fichaService.duplicarFicha).toHaveBeenCalledWith(9);
  });

  it('duplica um NPC pelo menu "⋯" — o clone nasce na mesma campanha', () => {
    const { raiz, fixture, fichaService } = montar();
    abrirAba(raiz, fixture, 'NPCs');
    (raiz.querySelector('.espectador-ficha__menu-botao') as HTMLButtonElement).click();
    fixture.detectChanges();
    (Array.from(raiz.querySelectorAll('.detalhe-mestre__ficha-menu-item')).find((el) =>
      el.textContent?.includes('Duplicar ficha'),
    ) as HTMLButtonElement).click();
    fixture.detectChanges();
    (Array.from(raiz.querySelectorAll('app-modal button')).find((el) =>
      el.textContent?.includes('Confirmar duplicação'),
    ) as HTMLButtonElement).click();
    expect(fichaService.duplicarFicha).toHaveBeenCalledWith(12);
  });

  it('esconde o gatilho flutuante próprio da calculadora e do caderno (consolidados na coluna de ações)', () => {
    const { raiz } = montar();
    expect(raiz.querySelector('.calc-flutuante__gatilho')).toBeNull();
    expect(raiz.querySelector('.caderno__gatilho')).toBeNull();
  });

  it('abre a dialog de duplicar e chama FichaService.duplicarFicha ao confirmar', () => {
    const { fixture, raiz, fichaService } = montar();
    (raiz.querySelector('.espectador-ficha__menu-botao') as HTMLButtonElement).click();
    fixture.detectChanges();

    (Array.from(raiz.querySelectorAll('.detalhe-mestre__ficha-menu-item')).find((el) =>
      el.textContent?.includes('Duplicar'),
    ) as HTMLButtonElement).click();
    fixture.detectChanges();

    const confirmar = Array.from(raiz.querySelectorAll('app-modal button')).find((el) =>
      el.textContent?.includes('Confirmar duplicação'),
    ) as HTMLButtonElement;
    confirmar.click();

    expect(fichaService.duplicarFicha).toHaveBeenCalledWith(4);
  });

  it('a coluna de ações não tem max-width artificial (usa toda a largura restante)', () => {
    const { fixture } = montar();
    const el = fixture.debugElement.query(By.css('.detalhe-mestre__conteudo')).nativeElement as HTMLElement;
    const estilo = getComputedStyle(el);
    expect(estilo.maxWidth === 'none' || estilo.maxWidth === '').toBe(true);
  });

  describe('dialog "Membros"', () => {
    it('abre ao clicar no item da coluna de ações e lista os membros com carteirinha, sem clique', () => {
      const { raiz, fixture } = montar();
      abrirDialogMembros(raiz, fixture);

      expect(raiz.querySelector('app-modal[titulo="Membros"]')?.textContent).toContain('Membros');
      const carteirinhas = raiz.querySelectorAll('.detalhe-mestre__membro-carteirinha');
      expect(carteirinhas.length).toBeGreaterThan(0);
      expect(Array.from(carteirinhas).some((el) => el.tagName === 'BUTTON')).toBe(false);
    });

    it('abre a prévia completa depois do hover sustentado no avatar do Esquadrão e fecha ao sair', () => {
      vi.useFakeTimers();
      try {
        const { fixture } = montar();
        const cartao = fixture.debugElement.query(By.directive(EspectadorFichaCard));
        const avatar = cartao.nativeElement.querySelector('.espectador-ficha__avatar') as HTMLElement;

        avatar.dispatchEvent(Object.assign(new Event('pointerenter'), { pointerType: 'mouse' }));
        vi.advanceTimersByTime(599);
        fixture.detectChanges();
        expect(document.body.querySelector('div[aria-hidden="true"] > img')).toBeNull();

        vi.advanceTimersByTime(1);
        fixture.detectChanges();
        const preview = document.body.querySelector('div[aria-hidden="true"] > img') as HTMLImageElement;
        expect(preview.src).toContain('/uploads/agentes/dev/vera.png');

        avatar.dispatchEvent(new Event('pointerleave'));
        fixture.detectChanges();
        expect(document.body.querySelector('div[aria-hidden="true"] > img')).toBeNull();
      } finally {
        vi.useRealTimers();
      }
    });

    it('mostra a ação "Prévia" só para membros com papel JOGADOR', () => {
      const { raiz, fixture } = montar();
      abrirDialogMembros(raiz, fixture);

      const acoesPrevia = raiz.querySelectorAll('[aria-label^="Pré-visualizar como"]');
      // membros fixture: 1 MESTRE + 1 JOGADOR
      expect(acoesPrevia.length).toBe(1);
    });

    it('"Prévia" navega para a rota de prévia do jogador e fecha a dialog', () => {
      const { raiz, fixture, navegar } = montar();
      abrirDialogMembros(raiz, fixture);

      (raiz.querySelector('[aria-label^="Pré-visualizar como"]') as HTMLButtonElement).click();

      expect(navegar).toHaveBeenCalledWith(['/campanhas', CAMPANHA_ID, 'previa', 2]);
      fixture.detectChanges();
      expect(raiz.querySelector('app-modal[titulo="Membros"]')).toBeNull();
    });

    it('"Remover" pede confirmação e, ao confirmar, chama CampanhaService.removerMembro', async () => {
      const { raiz, fixture, campanhaService } = montar();
      abrirDialogMembros(raiz, fixture);

      const remover = Array.from(raiz.querySelectorAll('.detalhe-mestre__membro-acoes button')).find(
        (el) => el.getAttribute('aria-label')?.startsWith('Remover'),
      ) as HTMLButtonElement;
      remover.click();
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();

      expect(campanhaService.removerMembro).toHaveBeenCalledWith(CAMPANHA_ID, 2);
    });

    it('"Transferir mestre" pede confirmação inline e chama CampanhaService.transferirMestre', () => {
      const { raiz, fixture, campanhaService } = montar();
      abrirDialogMembros(raiz, fixture);

      const transferir = Array.from(raiz.querySelectorAll('.detalhe-mestre__membro-acoes button')).find(
        (el) => el.getAttribute('aria-label')?.startsWith('Transferir'),
      ) as HTMLButtonElement;
      transferir.click();
      fixture.detectChanges();

      expect(raiz.querySelector('.detalhe-mestre__membro-confirmacao')).not.toBeNull();
      (raiz.querySelector('.detalhe-mestre__membro-confirmacao-acoes button') as HTMLButtonElement).click();

      expect(campanhaService.transferirMestre).toHaveBeenCalledWith(CAMPANHA_ID, 2);
    });

    it('é o dobro da largura padrão e organiza os membros em grade de 2 colunas por categoria (mestre | vazio, jogadores, espectadores)', () => {
      const { raiz, fixture } = montar();
      abrirDialogMembros(raiz, fixture);

      const modal = raiz.querySelector('app-modal[titulo="Membros"] .modal') as HTMLElement;
      expect(modal.style.getPropertyValue('--modal-largura')).toBe('960px');

      const grade = raiz.querySelector('.detalhe-mestre__membros-grade') as HTMLElement;
      expect(getComputedStyle(grade).display).toBe('grid');

      const filhos = Array.from(grade.children);
      // 1ª linha: card do Mestre seguido da célula vazia (contrato "mestre | vazio").
      expect(filhos[0].classList.contains('detalhe-mestre__membro')).toBe(true);
      expect(filhos[0].textContent).toContain('Mestre');
      expect(filhos[1].classList.contains('detalhe-mestre__membro-vazio')).toBe(true);

      const categorias = Array.from(grade.querySelectorAll('.detalhe-mestre__membros-categoria')).map(
        (el) => el.textContent?.trim(),
      );
      expect(categorias).toEqual(['Jogadores', 'Espectadores']);
    });
  });

  describe('dialog "Editar campanha"', () => {
    it('abre como dialog (não mais formulário inline) ao clicar em "Editar" na coluna de ações', () => {
      const { raiz, fixture } = montar();
      expect(raiz.querySelector('app-modal[titulo="Editar campanha"]')).toBeNull();

      (Array.from(raiz.querySelectorAll('[app-coluna-acoes-item]')).find((el) => el.textContent?.trim() === 'Editar campanha') as HTMLButtonElement).click();
      fixture.detectChanges();

      expect(raiz.querySelector('app-modal[titulo="Editar campanha"]')?.textContent).toContain('Editar campanha');
      expect((raiz.querySelector('input[formControlName="nome"]') as HTMLInputElement).value).toBe(campanhaBase.nome);
    });

    it('Salvar chama CampanhaService.alterarCampanha e fecha a dialog', () => {
      const { raiz, fixture, campanhaService } = montar();
      (Array.from(raiz.querySelectorAll('[app-coluna-acoes-item]')).find((el) => el.textContent?.trim() === 'Editar campanha') as HTMLButtonElement).click();
      fixture.detectChanges();

      const nome = raiz.querySelector('input[formControlName="nome"]') as HTMLInputElement;
      nome.value = 'Contenção Delta II';
      nome.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      const salvar = Array.from(raiz.querySelectorAll('app-modal button')).find((el) =>
        el.textContent?.includes('Salvar'),
      ) as HTMLButtonElement;
      salvar.click();

      expect(campanhaService.alterarCampanha).toHaveBeenCalledWith(
        CAMPANHA_ID,
        expect.objectContaining({ nome: 'Contenção Delta II' }),
      );
      fixture.detectChanges();
      expect(raiz.querySelector('app-modal[titulo="Editar campanha"]')).toBeNull();
    });
  });

  describe('coluna de ações', () => {
    it('"Exportar campanha" exporta a campanha aberta e fica inerte enquanto roda', () => {
      const emVoo = new Subject<void>();
      const exportar = vi
        .spyOn(CampanhaExportacaoService.prototype, 'exportar')
        .mockReturnValue(emVoo);
      const { raiz, fixture } = montar();
      const item = Array.from(raiz.querySelectorAll('[app-coluna-acoes-item]')).find(
        (el) => el.textContent?.trim() === 'Exportar campanha',
      ) as HTMLButtonElement;

      item.click();
      fixture.detectChanges();

      expect(exportar).toHaveBeenCalledWith(CAMPANHA_ID, campanhaBase.nome);
      expect(item.disabled).toBe(true);
      emVoo.complete();
      fixture.detectChanges();
      expect(item.disabled).toBe(false);
      exportar.mockRestore();
    });

    it('tem separadores categorizando os itens, cada um com um título/subtítulo', () => {
      const { raiz } = montar();
      const categorias = Array.from(raiz.querySelectorAll('.coluna-acoes__categoria'));
      expect(categorias.length).toBeGreaterThan(0);
      expect(categorias.every((el) => el.textContent?.trim().length)).toBe(true);
    });

    it('Calculadora alterna aberta/fechada ao clicar de novo no mesmo item', () => {
      const { raiz, fixture } = montar();
      const itemCalculadora = Array.from(raiz.querySelectorAll('[app-coluna-acoes-item]')).find(
        (el) => el.textContent?.trim() === 'Calculadora',
      ) as HTMLButtonElement;

      expect(itemCalculadora.getAttribute('aria-pressed')).toBe('false');

      itemCalculadora.click();
      fixture.detectChanges();
      expect(raiz.querySelector('app-calculadora-flutuante .painel-flutuante__janela')).not.toBeNull();
      expect(itemCalculadora.getAttribute('aria-pressed')).toBe('true');
      expect(itemCalculadora.classList).toContain('coluna-acoes__item--ativo');

      itemCalculadora.click();
      fixture.detectChanges();
      expect(raiz.querySelector('app-calculadora-flutuante .painel-flutuante__janela')).toBeNull();
      expect(itemCalculadora.getAttribute('aria-pressed')).toBe('false');
    });

    it('Caderno alterna aberto/fechado ao clicar de novo no mesmo item', () => {
      const { raiz, fixture } = montar();
      const itemCaderno = Array.from(raiz.querySelectorAll('[app-coluna-acoes-item]')).find(
        (el) => el.textContent?.trim() === 'Caderno',
      ) as HTMLButtonElement;

      expect(itemCaderno.getAttribute('aria-pressed')).toBe('false');

      itemCaderno.click();
      fixture.detectChanges();
      expect(raiz.querySelector('app-caderno-flutuante .painel-flutuante__janela')).not.toBeNull();
      expect(itemCaderno.getAttribute('aria-pressed')).toBe('true');

      itemCaderno.click();
      fixture.detectChanges();
      expect(raiz.querySelector('app-caderno-flutuante .painel-flutuante__janela')).toBeNull();
      expect(itemCaderno.getAttribute('aria-pressed')).toBe('false');
    });

    function itemColuna(raiz: HTMLElement, rotulo: string): HTMLElement {
      return Array.from(raiz.querySelectorAll<HTMLElement>('[app-coluna-acoes-item]')).find(
        (el) => el.textContent?.trim() === rotulo,
      )!;
    }

    it('Membros, Convites e Editar ficam selecionados enquanto a dialog respectiva está aberta', () => {
      const { raiz, fixture } = montar();
      for (const rotulo of ['Membros', 'Convites', 'Editar campanha']) {
        expect(itemColuna(raiz, rotulo).getAttribute('aria-pressed'), rotulo).toBe('false');
      }

      itemColuna(raiz, 'Membros').click();
      fixture.detectChanges();
      expect(itemColuna(raiz, 'Membros').getAttribute('aria-pressed')).toBe('true');
      expect(itemColuna(raiz, 'Convites').getAttribute('aria-pressed')).toBe('false');
      fixture.componentInstance['dialogMembrosAberta'].set(false);

      itemColuna(raiz, 'Convites').click();
      fixture.detectChanges();
      expect(itemColuna(raiz, 'Convites').getAttribute('aria-pressed')).toBe('true');
      expect(itemColuna(raiz, 'Membros').getAttribute('aria-pressed')).toBe('false');
      fixture.componentInstance['dialogConvitesAberta'].set(false);

      itemColuna(raiz, 'Editar campanha').click();
      fixture.detectChanges();
      expect(itemColuna(raiz, 'Editar campanha').getAttribute('aria-pressed')).toBe('true');
      fixture.componentInstance['cancelarEdicao']();
      fixture.detectChanges();
      expect(itemColuna(raiz, 'Editar campanha').getAttribute('aria-pressed')).toBe('false');
    });

    it('Excluir fica selecionado enquanto a confirmação de exclusão está aberta', async () => {
      const { raiz, fixture, confirmacaoService } = montar();
      let resolver: (valor: boolean) => void = () => undefined;
      confirmacaoService.confirmar.mockImplementation(
        () => new Promise<boolean>((resolve) => (resolver = resolve)),
      );

      itemColuna(raiz, 'Excluir campanha').click();
      fixture.detectChanges();
      expect(itemColuna(raiz, 'Excluir campanha').getAttribute('aria-pressed')).toBe('true');

      resolver(false);
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();
      expect(itemColuna(raiz, 'Excluir campanha').getAttribute('aria-pressed')).toBe('false');
    });
  });

  describe('"Remover da campanha" (menu do cartão da ficha)', () => {
    it('pede confirmação e só desatribui a ficha depois de confirmar', async () => {
      const { fixture, fichaService, confirmacaoService } = montar();

      fixture.componentInstance['pedirRemoverDaCampanha'](3, 'Kane');
      expect(confirmacaoService.confirmar).toHaveBeenCalledWith(
        expect.objectContaining({ titulo: 'Remover da campanha', entidade: 'Kane', severidade: 'padrao' }),
      );
      expect(fichaService.atribuirCampanha).not.toHaveBeenCalled();

      await Promise.resolve();
      await Promise.resolve();
      expect(fichaService.atribuirCampanha).toHaveBeenCalledWith(3, null);
    });

    it('cancelar a confirmação não desatribui a ficha', async () => {
      const { fixture, fichaService, confirmacaoService } = montar();
      confirmacaoService.confirmar.mockResolvedValue(false);

      fixture.componentInstance['pedirRemoverDaCampanha'](3, 'Kane');
      await Promise.resolve();
      await Promise.resolve();

      expect(fichaService.atribuirCampanha).not.toHaveBeenCalled();
    });
  });

  describe('dialog "Convites"', () => {
    function abrirDialogConvites(raiz: HTMLElement, fixture: ReturnType<typeof montar>['fixture']) {
      (Array.from(raiz.querySelectorAll('[app-coluna-acoes-item]')).find((el) => el.textContent?.trim() === 'Convites') as HTMLButtonElement).click();
      fixture.detectChanges();
    }

    it('abre e mostra os dois códigos de convite', () => {
      const { raiz, fixture } = montar();
      abrirDialogConvites(raiz, fixture);

      expect(raiz.querySelector('app-modal[titulo="Convites"]')?.textContent).toContain(campanhaBase.codigoConvite);
      expect(raiz.querySelector('app-modal[titulo="Convites"]')?.textContent).toContain(campanhaBase.codigoConviteEspectador);
    });

    it('copia o código de convite de jogador', async () => {
      const { raiz, fixture } = montar();
      abrirDialogConvites(raiz, fixture);

      const copiar = raiz.querySelector('.detalhe-mestre__convite button') as HTMLButtonElement;
      copiar.click();

      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(campanhaBase.codigoConvite);
    });

    it('pede confirmação antes de regenerar o convite de espectador e chama o serviço ao confirmar', async () => {
      const { raiz, fixture, campanhaService, confirmacaoService } = montar();
      abrirDialogConvites(raiz, fixture);

      const regenerarEspectador = Array.from(raiz.querySelectorAll('button')).find(
        (el) => el.getAttribute('aria-label') === 'Regenerar código de convite de espectador',
      ) as HTMLButtonElement;
      regenerarEspectador.click();

      expect(confirmacaoService.confirmar).toHaveBeenCalledWith(
        expect.objectContaining({ titulo: 'Regenerar convite de espectador' }),
      );
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();

      expect(campanhaService.regenerarConviteEspectador).toHaveBeenCalledWith(CAMPANHA_ID);
    });

    it('tem o link "Painel" para o Painel do espectador em modo de prévia', () => {
      const { raiz, fixture } = montar();
      abrirDialogConvites(raiz, fixture);

      const link = Array.from(raiz.querySelectorAll('a')).find((el) => el.textContent?.includes('Painel'));
      expect(link?.getAttribute('href')).toBe(`/campanhas/${CAMPANHA_ID}/espectador`);
    });
  });

  describe('painel lateral fixo Rolagens ⇆ Inventário', () => {
    it('mantém a rolagem rápida e recolhe só o histórico enquanto a janela externa está aberta', () => {
      const { raiz, fixture } = montar();
      const janela = {
        closed: false,
        opener: window as Window | null,
        location: { replace: vi.fn() },
        close: vi.fn(),
        focus: vi.fn(),
      };
      const abrir = vi.spyOn(window, 'open').mockReturnValue(janela as unknown as Window);
      vi.useFakeTimers();
      try {
        expect(raiz.querySelector('app-rolagem-rapida')).not.toBeNull();
        expect(raiz.querySelector('.detalhe-mestre__historico-cabecalho')).not.toBeNull();

        (raiz.querySelector('.detalhe-mestre__abrir-rolagens') as HTMLElement).click();
        fixture.detectChanges();
        expect(raiz.querySelector('app-rolagem-rapida')).not.toBeNull();
        expect(raiz.querySelector('.detalhe-mestre__historico-cabecalho')).toBeNull();

        janela.closed = true;
        vi.advanceTimersByTime(500);
        fixture.detectChanges();
        expect(raiz.querySelector('.detalhe-mestre__historico-cabecalho')).not.toBeNull();
      } finally {
        abrir.mockRestore();
        vi.useRealTimers();
      }
    });

    it('põe a rolagem rápida avulsa no feed como "autor · Mestre", nunca "null" (P-076)', () => {
      const { raiz, fixture, rolagemService } = montar();
      rolagemService.registrarAvulsaDaCampanha.mockReturnValue(of({
        id: 91,
        fichaId: null,
        encontroCombatenteId: null,
        campanhaId: CAMPANHA_ID,
        usuarioId: 1,
        nomeAutor: "Codex",
        nomeFicha: null,
        rotulo: "1d20",
        formula: "1d20",
        visibilidade: "PUBLICA" as never,
        resultado: { dados: [], atributos: [], constante: 0, total: 14 },
        createdDate: new Date().toISOString(),
        corFicha: null,
      }));

      const rapida = fixture.debugElement.query(By.directive(RolagemRapida));
      rapida.componentInstance.rolagemFeita.emit({
        rotulo: "1d20",
        formula: "1d20",
        resultado: { dados: [], atributos: [], constante: 0, total: 14 },
      });
      fixture.detectChanges();

      expect(rolagemService.registrarAvulsaDaCampanha).toHaveBeenCalledWith(
        CAMPANHA_ID,
        expect.objectContaining({ rotulo: "1d20", visibilidade: "PUBLICA" }),
      );
      const autor = raiz.querySelector(
        ".detalhe-mestre__rolagens-lista li[app-cartao-rolagem] .cartao-rolagem__autor",
      );
      expect(autor?.textContent?.trim()).toBe("Codex · Mestre");
    });

    it('está sempre montado (não é overlay) e começa em Rolagens', () => {
      const { raiz } = montar();
      expect(raiz.querySelector('.detalhe-mestre__painel-lateral')).not.toBeNull();
      expect(
        (raiz.querySelector('.detalhe-mestre__painel-rolagens') as HTMLElement).hidden,
      ).toBe(false);
      expect(
        (raiz.querySelector('.detalhe-mestre__painel-inventario') as HTMLElement).hidden,
      ).toBe(true);
    });

    it('alterna para Inventário mantendo os dois montados no DOM (só [hidden] muda)', () => {
      const { raiz, fixture } = montar();
      const itemInventario = Array.from(raiz.querySelectorAll('[app-segmentado-item]')).find((el) =>
        el.textContent?.includes('Inventário'),
      ) as HTMLButtonElement;
      itemInventario.click();
      fixture.detectChanges();

      expect(
        (raiz.querySelector('.detalhe-mestre__painel-rolagens') as HTMLElement).hidden,
      ).toBe(true);
      expect(
        (raiz.querySelector('.detalhe-mestre__painel-inventario') as HTMLElement).hidden,
      ).toBe(false);
      expect(raiz.querySelector('app-inventario-esquadrao')).not.toBeNull();
    });

    // === requests-inventario-sob-demanda: o painel de inventário só busca ao ser aberto.

    it('não busca inventário na carga inicial (Rolagens é a aba padrão)', () => {
      const { campanhaService } = montar();
      expect(campanhaService.recuperarInventario).not.toHaveBeenCalled();
    });

    it('abrir "Inventário" dispara exatamente um GET; alternar de volta e reabrir sem mudança não duplica', () => {
      const { raiz, fixture, campanhaService } = montar();
      const itemRolagens = Array.from(raiz.querySelectorAll('[app-segmentado-item]')).find((el) =>
        el.textContent?.includes('Rolagens'),
      ) as HTMLButtonElement;
      const itemInventario = Array.from(raiz.querySelectorAll('[app-segmentado-item]')).find((el) =>
        el.textContent?.includes('Inventário'),
      ) as HTMLButtonElement;

      itemInventario.click();
      fixture.detectChanges();
      expect(campanhaService.recuperarInventario).toHaveBeenCalledTimes(1);

      itemRolagens.click();
      fixture.detectChanges();
      itemInventario.click();
      fixture.detectChanges();

      expect(campanhaService.recuperarInventario).toHaveBeenCalledTimes(1);
    });
  });

  describe('roteiro da sessão e mesa do mestre (ui-45)', () => {
    const cena = (
      id: number,
      nome: string,
      status: CenaStatusEnum,
      tipo: CenaTipoEnum = CenaTipoEnum.COMBATE,
    ): CenaResumoDto => ({ id, nome, tipo, status, temEncontro: false });

    const investigacao = cena(11, 'Estação 03:17', CenaStatusEnum.ATIVA, CenaTipoEnum.INVESTIGACAO);
    const documentosCena: CenaDocumentoResumoDto[] = [
      { documentoId: 1, titulo: 'Relatório Sigma', tipo: TipoDocumentoEnum.TEXTO, revelado: true, ordem: 0, emFoco: true, noPalco: true, imagemUrl: null },
      { documentoId: 2, titulo: 'Foto do vagão', tipo: TipoDocumentoEnum.IMAGEM, revelado: true, ordem: 1, emFoco: false, noPalco: false, imagemUrl: null },
      { documentoId: 3, titulo: 'Manifesto', tipo: TipoDocumentoEnum.TEXTO, revelado: false, ordem: 2, emFoco: false, noPalco: false, imagemUrl: null },
    ];
    const documento = (id: number, titulo: string, revelado: boolean, updatedDate: string): DocumentoResumoDto => ({
      id, campanhaId: CAMPANHA_ID, titulo, tipo: TipoDocumentoEnum.TEXTO, imagemUrl: null, revelado, ordem: id, updatedDate,
    });
    const pagina = (id: number, titulo: string, updatedDate: string): PaginaCadernoResumoDto => ({
      id, campanhaId: CAMPANHA_ID, usuarioAutorId: 1, autorNome: 'Mestre', tipo: TipoPaginaCadernoEnum.PRIVADA, titulo, updatedDate,
    });

    function estabilizar(fixture: ReturnType<typeof montar>['fixture']) {
      fixture.detectChanges();
      fixture.detectChanges();
    }

    const texto = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

    it('com Investigação ativa: destaque com Conduzir, documentos e foco; encerradas contadas', () => {
      const { fixture, raiz } = montar({
        cenas: [
          cena(1, 'Abertura', CenaStatusEnum.ENCERRADA),
          cena(2, 'Briefing', CenaStatusEnum.ENCERRADA),
          investigacao,
          cena(12, 'O vagão de arquivo', CenaStatusEnum.PLANEJADA),
        ],
        documentosCena,
      });
      estabilizar(fixture);

      expect(texto(raiz.querySelector('.roteiro__encerradas-numero'))).toBe('2');
      const destaque = raiz.querySelector('.roteiro__destaque--ativa');
      expect(texto(destaque)).toContain('Estação 03:17');
      expect(texto(destaque)).toContain('3 documentos · “Relatório Sigma” em foco no palco');
      expect(destaque?.querySelector('a[app-botao]')?.getAttribute('href')).toBe(`/campanhas/${CAMPANHA_ID}/cenas/11`);
      expect(Array.from(raiz.querySelectorAll('.roteiro__cartao-nome')).map(texto)).toEqual(['O vagão de arquivo']);

      expect(texto(raiz.querySelector('.mesa__secao-titulo'))).toBe('Documentos da cena');
      expect(
        Array.from(raiz.querySelectorAll('.mesa__documento')).map((linha) => [
          texto(linha.querySelector('.mesa__documento-titulo')),
          texto(linha.querySelector('app-chip')),
        ]),
      ).toEqual([
        ['Relatório Sigma', 'No palco'],
        ['Foto do vagão', 'Revelado'],
        ['Manifesto', 'Oculto'],
      ]);
    });

    it('o foco de navegação do mestre não aparece como "no palco" no roteiro (só noPalco)', () => {
      const { fixture, raiz } = montar({
        cenas: [investigacao],
        documentosCena: documentosCena.map((item) => ({ ...item, noPalco: false })),
      });
      estabilizar(fixture);
      const destaque = raiz.querySelector('.roteiro__destaque--ativa');
      expect(texto(destaque)).toContain('3 documentos');
      expect(texto(destaque)).not.toContain('no palco');
    });

    it('sem cena aberta: a primeira planejada vira "Próxima" e Abrir cena abre e entra nela', () => {
      const { fixture, raiz, cenaService, navegar } = montar({
        cenas: [
          cena(12, 'O vagão de arquivo', CenaStatusEnum.PLANEJADA),
          cena(13, 'Fuga pela linha', CenaStatusEnum.PLANEJADA, CenaTipoEnum.PERSEGUICAO),
        ],
      });
      estabilizar(fixture);

      expect(raiz.querySelector('.roteiro__encerradas')).toBeNull();
      const destaque = raiz.querySelector('.roteiro__destaque--vazio');
      expect(texto(destaque)).toContain('Nenhuma cena aberta');
      expect(texto(destaque)).toContain('Próxima: O vagão de arquivo');
      expect(Array.from(raiz.querySelectorAll('.roteiro__cartao-nome')).map(texto)).toEqual(['Fuga pela linha']);

      (destaque?.querySelector('button[app-botao]') as HTMLButtonElement).click();
      expect(cenaService.abrirCena).toHaveBeenCalledWith(12);
      expect(navegar).toHaveBeenCalledWith(['/campanhas', CAMPANHA_ID, 'cenas', 12]);
    });

    it('sem nenhuma cena: "Nenhuma cena planejada" e Nova cena leva ao hub com o dialog aberto', () => {
      const { fixture, raiz } = montar({ cenas: [] });
      estabilizar(fixture);

      const destaque = raiz.querySelector('.roteiro__destaque--vazio');
      expect(texto(destaque)).toContain('Nenhuma cena planejada');
      expect(destaque?.querySelector('a[app-botao]')?.getAttribute('href')).toBe(
        `/campanhas/${CAMPANHA_ID}/cenas?nova=1`,
      );
      expect(raiz.querySelector('.roteiro__nova')).toBeNull();
    });

    it('sem Investigação ativa: a mesa lista os revelados mais recentes da Biblioteca, sem os ocultos', () => {
      const { fixture, raiz, cenaService } = montar({
        cenas: [cena(5, 'Tiroteio', CenaStatusEnum.ATIVA)],
        documentosBiblioteca: [
          documento(1, 'Antigo', true, '2026-11-01T10:00:00Z'),
          documento(2, 'Oculto', false, '2026-11-28T10:00:00Z'),
          documento(3, 'Recente', true, '2026-11-27T10:00:00Z'),
        ],
      });
      estabilizar(fixture);

      expect(cenaService.listarDocumentos).not.toHaveBeenCalled();
      expect(texto(raiz.querySelector('.mesa__secao-titulo'))).toBe('Revelados na Biblioteca');
      expect(Array.from(raiz.querySelectorAll('.mesa__documento-titulo')).map(texto)).toEqual(['Recente', 'Antigo']);
      // Combate ativo: o destaque não fala de documentos.
      expect(texto(raiz.querySelector('.roteiro__destaque--ativa'))).not.toContain('documento');
    });

    it('Caderno: mostra a página editada por último com o trecho e abre ela no painel', () => {
      const { fixture, raiz, paginaCadernoService } = montar({
        paginasCaderno: [
          pagina(1, 'Antiga', '2026-11-01T10:00:00Z'),
          pagina(2, 'Pistas da sessão 7', '2026-11-28T10:00:00Z'),
        ],
      });
      estabilizar(fixture);

      expect(paginaCadernoService.recuperarPagina).toHaveBeenCalledWith(2);
      expect(texto(raiz.querySelector('.mesa__pagina-titulo'))).toContain('Pistas da sessão 7');
      expect(texto(raiz.querySelector('.mesa__pagina-trecho'))).toBe('Pistas da sessão 7');

      const caderno = fixture.debugElement.query(By.directive(CadernoFlutuante)).componentInstance as CadernoFlutuante;
      const abrirPagina = vi.spyOn(caderno, 'abrirPagina').mockImplementation(() => undefined);
      (raiz.querySelector('.mesa__pagina') as HTMLButtonElement).click();
      expect(abrirPagina).toHaveBeenCalledWith(2);
    });

    it('Caderno vazio: estado vazio com "Nova página", que abre o painel numa página nova', () => {
      const { fixture, raiz } = montar();
      estabilizar(fixture);

      const bloco = raiz.querySelector('[aria-label="Caderno"]');
      expect(texto(bloco)).toContain('O caderno está vazio.');
      const caderno = fixture.debugElement.query(By.directive(CadernoFlutuante)).componentInstance as CadernoFlutuante;
      const abrirNova = vi.spyOn(caderno, 'abrirNovaPagina').mockImplementation(() => undefined);
      (bloco?.querySelector('button[app-botao]') as HTMLButtonElement).click();
      expect(abrirNova).toHaveBeenCalledTimes(1);
    });

    it('a missão é uma linha só; "Ler missão" abre o texto inteiro no lugar', () => {
      const { fixture, raiz } = montar();
      expect(texto(raiz.querySelector('.detalhe-mestre__missao-linha'))).toBe('Operação em curso');
      expect(raiz.querySelector('#detalhe-mestre-missao')).toBeNull();

      const alternar = raiz.querySelector('.detalhe-mestre__missao-alternar') as HTMLButtonElement;
      expect(alternar.getAttribute('aria-expanded')).toBe('false');
      alternar.click();
      fixture.detectChanges();

      expect(texto(raiz.querySelector('#detalhe-mestre-missao'))).toBe('Operação em curso');
      expect(alternar.getAttribute('aria-expanded')).toBe('true');
      expect(texto(alternar)).toBe('Recolher missão');
    });
  });
});
