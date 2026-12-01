import { NgTemplateOutlet } from '@angular/common';
import { iconeTipoCena } from "../../../../shared/icone/icones-dominio";
import { Component, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';

import type { CenaDocumentoResumoDto } from '@contratados-rpg/shared/dtos/cena';
import type { DocumentoResumoDto } from '@contratados-rpg/shared/dtos/documento';
import type { FichaResumoDto } from '@contratados-rpg/shared/dtos/ficha';
import {
  CenaStatusEnum,
  CenaTipoEnum,
  TipoCampanhaMembroPapelEnum,
  TipoFichaEnum,
  TipoQuadroEnum,
} from '@contratados-rpg/shared/enums';

import { CalculadoraFlutuante } from '../../../../shared/calculadora-flutuante/calculadora-flutuante.component';
import { HistoricoRolagensSidebar } from '../../../../shared/historico-rolagens-sidebar/historico-rolagens-sidebar.component';
import { HistoricoRolagensJanelaService } from '../../../../shared/historico-rolagens-sidebar/historico-rolagens-janela.service';
import { OverflowFade } from '../../../../shared/overflow-fade/overflow-fade.directive';
import { Icone } from '../../../../shared/icone/icone.component';
import { Tooltip } from '../../../../shared/tooltip/tooltip.directive';
import { BotaoIcone } from '../../../../shared/ui/botao-icone/botao-icone.component';
import { Chip } from '../../../../shared/ui/chip/chip.component';
import { ColunaAcoes } from '../../../../shared/ui/coluna-acoes/coluna-acoes.component';
import { ColunaAcoesItem } from '../../../../shared/ui/coluna-acoes/coluna-acoes-item.component';
import { ColunaAcoesRegiao } from '../../../../shared/ui/coluna-acoes/coluna-acoes-regiao.component';
import { CampanhaIrPara } from '../../../campanha/componentes/campanha-ir-para/campanha-ir-para.component';
import { ConfirmacaoService } from '../../../../shared/ui/confirmacao/confirmacao.service';
import { NotificacaoService } from '../../../../shared/ui/notificacao/notificacao.service';
import { Esqueleto } from '../../../../shared/ui/esqueleto/esqueleto.component';
import { EstadoVazio } from '../../../../shared/ui/estado-vazio/estado-vazio.component';
import { Modal } from '../../../../shared/ui/modal/modal.component';
import { agruparFichasPorMembro, ordenarMembros } from '../../../campanha/campanha-equipe.util';
import {
  EspectadorFichaCard,
  type EspectadorFichaCardDados,
} from '../../../campanha/componentes/espectador-ficha-card/espectador-ficha-card.component';
import { DocumentoCartao } from '../../../documento/componentes/documento-cartao/documento-cartao.component';
import { DocumentoService } from '../../../documento/documento.service';
import { resolverFichaParaAbrir } from '../../../encontro/encontro-leitura.util';
import { EncontroPainelDadosService } from '../../../encontro/paginas/painel/encontro-painel-dados.service';
import { FichaFlutuante } from '../../../ficha/componentes/ficha-flutuante/ficha-flutuante.component';
import { CadernoFlutuante } from '../../../pagina-caderno/caderno-flutuante.component';
import { BibliotecaFlutuante } from '../../../documento/componentes/biblioteca-flutuante/biblioteca-flutuante.component';
import { CenaService } from '../../cena.service';
import { RolagemMestre } from '../../componentes/rolagem-mestre/rolagem-mestre.component';
import { CenaDocumentoLeituraService } from "../../cena-documento-leitura.service";
import { rotuloStatusCena, rotuloTipoCena } from '../../rotulos-cena';
import { SessaoService } from '../../../../core/services/sessao.service';
import { CenaDocumentosColuna } from '../../componentes/cena-documentos-coluna/cena-documentos-coluna.component';
import { CenaInvestigacao } from '../../componentes/cena-investigacao/cena-investigacao.component';
import { CenaPalco } from '../../componentes/cena-palco/cena-palco.component';
import { QuadroTela } from '../../../quadro/componentes/quadro-tela/quadro-tela.component';
import { QuadroStore } from '../../../quadro/quadro.store';
import { CenaTrocarTipoDialog } from '../../componentes/cena-trocar-tipo-dialog/cena-trocar-tipo-dialog.component';

/** Defesas nos retratos dos agentes: lembrado no navegador do mestre. */
const CHAVE_DEFESAS = 'contratados-rpg:investigacao-defesas';

/**
 * Painel de uma cena **sem iniciativa** — visão do mestre (m7-24). Resistência e Investigação não
 * têm ordem de ação, então a composição da `ui-37` perde a trilha: **coluna de ações | Rolagens |
 * palco**, em que o palco é a grade de agentes da campanha (os cards do Esquadrão, sem lista de
 * participantes própria da cena). A `m7-25` acrescenta a coluna de Documentos à Investigação sem
 * trocar de componente.
 *
 * Quem a monta é `PainelCenaShell`; o dado e o tempo real vêm de `EncontroPainelDadosService`, que
 * no ramo sem iniciativa também mantém as fichas da grade ao vivo (salas `ficha:<id>`). Abrir e
 * encerrar seguem o padrão do `PainelEncontroMestre`: confirmação, endpoint da cena e `definirCena`.
 * **Nenhuma regra vive aqui** — a mecânica da Resistência (Limiar, DT móvel) está fora de escopo.
 */
@Component({
  selector: 'app-painel-cena-sem-iniciativa-mestre',
  imports: [
    RouterLink,
    OverflowFade,
    NgTemplateOutlet,
    Icone,
    Tooltip,
    BotaoIcone,
    Chip,
    ColunaAcoes,
    ColunaAcoesItem,
    Esqueleto,
    EstadoVazio,
    Modal,
    DocumentoCartao,
    CenaDocumentosColuna,
    CenaInvestigacao,
    CenaPalco,
    QuadroTela,
    CalculadoraFlutuante,
    CadernoFlutuante,
    BibliotecaFlutuante,
    HistoricoRolagensSidebar,
    RolagemMestre,
    EspectadorFichaCard,
    FichaFlutuante,
    CenaTrocarTipoDialog,
    ColunaAcoesRegiao, CampanhaIrPara,
  ],
  templateUrl: './painel-sem-iniciativa-mestre.page.html',
  styleUrl: './painel-sem-iniciativa-mestre.page.scss',
  providers: [CenaDocumentoLeituraService, QuadroStore],
})
export class PainelCenaSemIniciativaMestre {
  protected readonly iconeTipoCena = iconeTipoCena;
  protected readonly leitura = inject(CenaDocumentoLeituraService);
  protected readonly dados = inject(EncontroPainelDadosService);
  protected readonly janelaHistorico = inject(HistoricoRolagensJanelaService);
  private readonly cenaService = inject(CenaService);
  private readonly confirmacaoService = inject(ConfirmacaoService);
  private readonly documentoService = inject(DocumentoService);
  private readonly sessaoService = inject(SessaoService);
  private readonly quadroStore = inject(QuadroStore);
  private readonly notificacao = inject(NotificacaoService);

  private readonly fichaFlutuanteRef = viewChild<FichaFlutuante>('fichaFlutuante');
  private readonly calculadoraRef = viewChild<CalculadoraFlutuante>('calculadora');
  private readonly cadernoRef = viewChild<CadernoFlutuante>('caderno');
  /** Caderno aberto (mesmo minimizado) — marca o item "Caderno" da coluna de ações. */
  protected readonly cadernoAberto = computed(() => this.cadernoRef()?.aberto() ?? false);
  private readonly bibliotecaRef = viewChild<BibliotecaFlutuante>('biblioteca');
  /** Biblioteca aberta (mesmo minimizada) — marca o item "Biblioteca" da coluna (m9-11). */
  protected readonly bibliotecaAberta = computed(() => this.bibliotecaRef()?.aberto() ?? false);
  /** Janela da calculadora aberta — marca o item "Calculadora" da coluna de ações. */
  protected readonly calculadoraAberta = signal(false);

  protected readonly mostrarDefesas = signal(lerDefesas());

  protected readonly CenaStatusEnum = CenaStatusEnum;
  protected readonly CenaTipoEnum = CenaTipoEnum;
  protected readonly rotuloTipoCena = rotuloTipoCena;
  protected readonly rotuloStatusCena = rotuloStatusCena;

  /**
   * A grade "Agentes" — as fichas de jogador da campanha, na ordem dos membros e com o nome do dono
   * anexado: a mesma derivação do Esquadrão de `detalhe-mestre` (`campanha-equipe.util.ts`).
   * Criaturas e NPCs não entram.
   */
  protected readonly agentes = computed<readonly EspectadorFichaCardDados[]>(() => {
    const porMembro = agruparFichasPorMembro(
      this.dados.fichasCampanha().filter((ficha) => ficha.tipo === TipoFichaEnum.JOGADOR),
    );
    const lista: EspectadorFichaCardDados[] = [];
    for (const membro of ordenarMembros(this.dados.membrosDaCampanha())) {
      for (const ficha of porMembro.get(membro.usuarioId) ?? []) {
        lista.push({ ...ficha, donoNome: membro.nome });
      }
    }
    return lista;
  });

  /** A lista do feed já vem em ordem decrescente; o primeiro item da ficha é sua última rolagem. */
  protected ultimaRolagemFicha(fichaId: number) {
    return this.dados.rolagensFeed().find((rolagem) => rolagem.fichaId === fichaId) ?? null;
  }

  // ── Coluna Documentos — Investigação (m7-25) ───────────────────────────────

  /** O documento completo do palco (`quadro-07`), para o cartão que flutua sobre o quadro. */
  protected readonly documentoPalco = this.leitura.documento;
  protected readonly carregandoDocumentoPalco = this.leitura.carregando;
  /** "Quadro" numa linha da coluna: o `QuadroTela` prende o documento no quadro do mestre. */
  protected readonly prenderDocumentoId = signal<number | null>(null);
  protected readonly mostrarDocumentoId = signal<number | null>(null);
  protected readonly noQuadroJogadores = computed<ReadonlySet<number>>(
    () =>
      new Set(
        (this.quadroStore.quadroCarregado(TipoQuadroEnum.JOGADOR)?.lugares ?? []).flatMap((lugar) =>
          lugar.documento ? [lugar.documento.id] : [],
        ),
      ),
  );
  protected readonly modalAnexarAberto = signal(false);
  /** Dialog "Trocar tipo" aberto (`cena-trocar-tipo`). */
  protected readonly trocandoTipo = signal(false);
  protected readonly bibliotecaCarregando = signal(false);
  private readonly bibliotecaDocumentos = signal<readonly DocumentoResumoDto[]>([]);

  /** Documentos da biblioteca ainda não anexados a esta cena — o que o modal "Anexar" oferece. */
  protected readonly bibliotecaDisponivel = computed<readonly DocumentoResumoDto[]>(() => {
    const anexados = new Set(this.dados.documentosCena().map((documento) => documento.documentoId));
    return this.bibliotecaDocumentos().filter((documento) => !anexados.has(documento.id));
  });

  constructor() {
    this.leitura.iniciar(this.dados.campanhaId, true);
    // O quadro só existe na Investigação; a cena chega depois do construtor, então espera o tipo.
    let quadroIniciado = false;
    effect(() => {
      if (!this.dados.ehInvestigacao() || quadroIniciado) return;
      quadroIniciado = true;
      untracked(() => {
        this.quadroStore.iniciar({
          campanhaId: this.dados.campanhaId,
          leitor: {
            usuarioId: this.sessaoService.usuario()?.id ?? 0,
            papel: TipoCampanhaMembroPapelEnum.MESTRE,
          },
          rotaEspectador: false,
        });
      });
    });
    // Busca o documento completo (conteúdo/imagem) sempre que o palco muda — a coluna só carrega o
    // resumo (`CenaDocumentoResumoDto`); o cartão do palco precisa do corpo inteiro.
    effect(() => {
      const noPalco = this.dados.documentoNoPalco();
      const cenaId = this.dados.cena()?.id;
      untracked(() => this.carregarDocumentoFoco(
        cenaId === undefined ? null : noPalco?.documentoId ?? null));
    });
  }

  private carregarDocumentoFoco(documentoId: number | null): void {
    if (documentoId === null) {
      this.leitura.fechar();
      return;
    }
    this.leitura.abrir(documentoId);
  }

  /** "Apresentar" — revela o documento à mesa (M9) e o põe no palco de todos. */
  protected apresentarDocumento(documento: CenaDocumentoResumoDto): void {
    if (this.dados.emOperacao()) {
      return;
    }
    this.dados.apresentarDocumento(documento.documentoId);
  }

  /** "Tirar" — limpa o palco para a mesa; não oculta nem remove o documento. */
  protected tirarDoPalco(): void {
    if (this.dados.emOperacao()) {
      return;
    }
    this.dados.limparFocoDocumento();
  }

  protected prenderNoQuadro(documento: CenaDocumentoResumoDto): void {
    this.prenderDocumentoId.set(documento.documentoId);
  }

  protected revelarNoQuadro(documento: CenaDocumentoResumoDto): void {
    this.quadroStore.revelarNoQuadro(documento.documentoId).subscribe(() => {
      this.notificacao.notificar({
        severidade: 'sucesso',
        resumo: `"${documento.titulo}" está no quadro dos jogadores.`,
      });
    });
  }

  /** Remove o vínculo com a cena — o documento continua na biblioteca. */
  protected removerDocumentoDaCena(documento: CenaDocumentoResumoDto): void {
    if (this.dados.emOperacao()) {
      return;
    }
    this.dados.removerDocumentoDaCena(documento.documentoId);
  }

  /** Sobe (`-1`) ou desce (`+1`) um documento — a lista inteira vai reordenada (mesmo padrão do hub). */
  protected moverDocumento(pedido: {
    readonly documento: CenaDocumentoResumoDto;
    readonly deslocamento: -1 | 1;
  }): void {
    const { documento, deslocamento } = pedido;
    const ordem = [...this.dados.documentosCena()]
      .sort((a, b) => a.ordem - b.ordem)
      .map((item) => item.documentoId);
    const origem = ordem.indexOf(documento.documentoId);
    const destino = origem + deslocamento;
    if (origem < 0 || destino < 0 || destino >= ordem.length || this.dados.emOperacao()) {
      return;
    }
    [ordem[origem], ordem[destino]] = [ordem[destino], ordem[origem]];
    this.dados.reordenarDocumentosCena(ordem);
  }

  protected abrirModalAnexar(): void {
    this.modalAnexarAberto.set(true);
    this.bibliotecaCarregando.set(true);
    this.documentoService.listar(this.dados.campanhaId).subscribe({
      next: (documentos) => {
        this.bibliotecaDocumentos.set(documentos);
        this.bibliotecaCarregando.set(false);
      },
      error: () => this.bibliotecaCarregando.set(false),
    });
  }

  protected fecharModalAnexar(): void {
    this.modalAnexarAberto.set(false);
  }

  protected anexarDocumento(documento: DocumentoResumoDto): void {
    if (this.dados.emOperacao()) {
      return;
    }
    this.dados.anexarDocumento(documento.id);
  }

  /** Abre a ficha do agente clicado na janela flutuante (o mestre olhando qualquer um). */
  protected abrirFichaFlutuante(agente: EspectadorFichaCardDados): void {
    this.fichaFlutuanteRef()?.abrir({
      fichaId: agente.id,
      tipo: TipoFichaEnum.JOGADOR,
      usuarioIdDono: agente.usuarioId,
    });
  }

  /** "Ver ficha" disparado de dentro das Anotações (`app-caderno-flutuante`) — só o `fichaId`. */
  protected abrirFichaFlutuanteDeAnotacoes(fichaId: number): void {
    const fichas: readonly FichaResumoDto[] = this.dados.fichasCampanha();
    const tipo = fichas.find((ficha) => ficha.id === fichaId)?.tipo ?? null;
    const alvo = resolverFichaParaAbrir(fichaId, tipo, fichas);
    if (alvo) {
      this.fichaFlutuanteRef()?.abrir(alvo);
    }
  }

  protected alternarDefesas(): void {
    const proximo = !this.mostrarDefesas();
    this.mostrarDefesas.set(proximo);
    try {
      globalThis.localStorage?.setItem(CHAVE_DEFESAS, String(proximo));
    } catch {
      // Sem armazenamento, a escolha vale só até sair da tela.
    }
  }

  /** Mesmo racional do `PainelEncontroMestre`: só o `alternar()` do componente restaura a minimizada. */
  protected alternarCalculadora(): void {
    this.calculadoraRef()?.alternar();
  }

  protected alternarCaderno(): void {
    this.cadernoRef()?.alternar();
  }

  /** Alterna a Biblioteca flutuante (m9-11) — `alternar()` restaura se estiver minimizada. */
  protected alternarBiblioteca(): void {
    this.bibliotecaRef()?.alternar();
  }

  /**
   * Abre a cena planejada para a mesa (`PLANEJADA → ATIVA`). Havendo outra cena em andamento, o
   * backend a encerra (m7-22) — a confirmação avisa.
   */
  protected abrirCena(): void {
    const cena = this.dados.cena();
    if (!cena || this.dados.emOperacao()) {
      return;
    }
    this.confirmacaoService
      .confirmar({
        titulo: 'Abrir cena',
        mensagem: `Abrir ${cena.nome} para a mesa? Se houver outra cena em andamento, ela será encerrada.`,
        entidade: cena.nome,
        rotuloConfirmar: 'Abrir',
      })
      .then((confirmado) => {
        if (confirmado) {
          this.dados.executar(this.cenaService.abrirCena(cena.id), (aberta) =>
            this.dados.definirCena(aberta),
          );
        }
      });
  }

  /**
   * Troca o tipo da cena. O dialog fecha antes da chamada: com um tipo de iniciativa a casca troca
   * este painel pelo de Iniciativa, e nada daqui sobrevive.
   */
  protected trocarTipo(tipo: CenaTipoEnum): void {
    this.trocandoTipo.set(false);
    this.dados.alterarTipoCena(tipo);
  }

  /** Encerra a cena — depois disso ela fica só de leitura e vai para as encerradas do hub. */
  protected encerrarCena(): void {
    const cena = this.dados.cena();
    if (!cena || this.dados.emOperacao()) {
      return;
    }
    this.confirmacaoService
      .confirmar({
        titulo: 'Encerrar cena',
        mensagem: `Encerrar ${cena.nome}? Ela passa a ficar só de leitura.`,
        entidade: cena.nome,
        rotuloConfirmar: 'Encerrar',
      })
      .then((confirmado) => {
        if (confirmado) {
          this.dados.executar(this.cenaService.encerrarCena(cena.id), (encerrada) =>
            this.dados.definirCena(encerrada),
          );
        }
      });
  }
}

function lerDefesas(): boolean {
  try {
    return globalThis.localStorage?.getItem(CHAVE_DEFESAS) === 'true';
  } catch {
    return false;
  }
}
