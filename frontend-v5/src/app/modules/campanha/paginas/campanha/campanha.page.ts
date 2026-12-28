import {
  Component, computed, DestroyRef, effect, inject, input, numberAttribute, signal, untracked,
  viewChild,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Router, RouterLink } from "@angular/router";
import type { CampanhaMembroFichaResumoDto } from "@contratados-rpg/shared/dtos/campanha";
import { filter, firstValueFrom } from "rxjs";

import { SessaoService } from "../../../../core/services/sessao.service";
import { TempoRealService } from "../../../../core/services/tempo-real.service";
import { TopbarContextoService } from "../../../../core/services/topbar-contexto.service";
import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { ColunaAcoes } from "../../../../shared/ui/coluna-acoes/coluna-acoes.component";
import { ColunaAcoesItem } from "../../../../shared/ui/coluna-acoes/coluna-acoes-item.component";
import {
  ColunaAcoesRegiao,
} from "../../../../shared/ui/coluna-acoes/coluna-acoes-regiao.component";
import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import { MenuAcoes } from "../../../../shared/ui/menu-acoes/menu-acoes.component";
import { NotificacaoService } from "../../../../shared/ui/notificacao/notificacao.service";
import {
  BibliotecaFlutuante,
} from "../../../documento/componentes/biblioteca-flutuante/biblioteca-flutuante.component";
import { abrirFichaEmAba } from "../../../ficha/abrir-ficha";
import { AcoesFichaService } from "../../../ficha/acoes-ficha.service";
import { COMBATE_DA_FICHA, type PedidoAFicha } from "../../../ficha/combate-da-ficha";
import {
  FichaFlutuante,
} from "../../../ficha/componentes/ficha-flutuante/ficha-flutuante.component";
import { CadernoFlutuante } from "../../../pagina-caderno/caderno-flutuante.component";
import type { AgenteDaCampanha } from "../../agentes-da-campanha";
import { CampanhaAberta, type ParteDaCampanha } from "../../campanha-aberta";
import { CampanhaService } from "../../campanha.service";
import { CombateDaCampanha } from "../../combate-da-campanha";
import {
  CampanhaFechada,
} from "../../componentes/campanha-fechada/campanha-fechada.component";
import {
  CampanhaIrPara,
} from "../../componentes/campanha-ir-para/campanha-ir-para.component";
import { CombateJogador } from "../../componentes/combate-jogador/combate-jogador.component";
import { CombateMestre } from "../../componentes/combate-mestre/combate-mestre.component";
import {
  DocumentosECaderno,
} from "../../componentes/documentos-e-caderno/documentos-e-caderno.component";
import type { MenuDoAgente } from "../../componentes/esquadrao/esquadrao.component";
import { JanelaAcesso } from "../../componentes/janela-acesso/janela-acesso.component";
import { JanelaCampanha } from "../../componentes/janela-campanha/janela-campanha.component";
import { JanelaConvites } from "../../componentes/janela-convites/janela-convites.component";
import {
  JanelaLigarFicha,
} from "../../componentes/janela-ligar-ficha/janela-ligar-ficha.component";
import { JanelaMembros } from "../../componentes/janela-membros/janela-membros.component";
import { JanelaRolar } from "../../componentes/janela-rolar/janela-rolar.component";
import { MesaCampanha } from "../../componentes/mesa-campanha/mesa-campanha.component";
import { RolagensDaCampanha } from "../../rolagens-da-campanha";

/** O lugar que as cinco ações pedem no celular, onde cada uma é mais alta. */
const ALTURA_DO_MENU = 250;

type Janela = "ACESSO" | "CONVITES" | "EDITAR" | "LIGAR" | "MEMBROS" | "ROLAR";

/** Uma campanha 5.0.0, para o Mestre e para os jogadores. */
@Component({
  selector: "app-campanha-page",
  imports: [
    BibliotecaFlutuante, BotaoIcone, CadernoFlutuante, CampanhaFechada, CampanhaIrPara, ColunaAcoes,
    ColunaAcoesItem, ColunaAcoesRegiao, CombateJogador, CombateMestre, DocumentosECaderno, Esqueleto,
    FichaFlutuante, Icone, JanelaAcesso, JanelaCampanha, JanelaConvites, JanelaLigarFicha,
    JanelaMembros, JanelaRolar, MenuAcoes, MesaCampanha, RouterLink, Tooltip,
  ],
  providers: [
    CampanhaAberta, CombateDaCampanha, RolagensDaCampanha,
    { provide: COMBATE_DA_FICHA, useExisting: CombateDaCampanha },
  ],
  templateUrl: "./campanha.page.html",
  styleUrl: "./campanha.page.scss",
})
export class CampanhaPage {
  private readonly aberta = inject(CampanhaAberta);
  private readonly servico = inject(CampanhaService);
  private readonly confirmacao = inject(ConfirmacaoService);
  private readonly acoesFicha = inject(AcoesFichaService);
  private readonly router = inject(Router);
  private readonly notificacoes = inject(NotificacaoService);

  private readonly rolagens = inject(RolagensDaCampanha);
  private readonly estadoDoCombate = inject(CombateDaCampanha);
  protected readonly usuarioId = inject(SessaoService).usuario()?.id ?? 0;

  readonly id = input.required({ transform: numberAttribute });

  protected readonly campanha = this.aberta.campanha;
  protected readonly membros = this.aberta.membros;
  protected readonly agentes = this.aberta.agentes;
  protected readonly ehMestre = this.aberta.ehMestre;
  protected readonly papel = this.aberta.papel;
  protected readonly falha = this.aberta.falha;
  protected readonly combate = this.estadoDoCombate.combate;
  protected readonly combateEsperando = this.estadoDoCombate.emOperacao;
  protected readonly minhasFichas = computed(() => new Set(this.agentes()
    .filter((agente) => this.aberta.ehMeu(agente)).map(({ resumo }) => resumo.id)));
  protected readonly janela = signal<Janela | null>(null);

  protected readonly historico = this.rolagens.itens;
  protected readonly historicoCarregando = this.rolagens.carregando;
  private readonly mesa = viewChild(MesaCampanha);
  protected readonly historicoAVista = computed(() => this.mesa()?.rolagensAVista() ?? false);

  private readonly flutuante = viewChild(FichaFlutuante);
  private readonly pedida = signal<number | null>(null);
  /** A ficha na janela do Mestre. Sem acesso a ela, a janela fecha sozinha. */
  protected readonly fichaFlutuante = computed(() => (this.ehMestre()
    && this.agentes().some(({ aberto }) => aberto?.id === this.pedida()) ? this.pedida() : null));

  private readonly caderno = viewChild(CadernoFlutuante);
  private readonly biblioteca = viewChild(BibliotecaFlutuante);
  protected readonly cadernoAberto = computed(() => this.caderno()?.aberto() ?? false);
  protected readonly bibliotecaAberta = computed(() => this.biblioteca()?.aberto() ?? false);

  private readonly menu = viewChild.required(MenuAcoes);
  protected readonly alvo = signal<AgenteDaCampanha | null>(null);
  protected readonly acoes = [
    { id: "completa", rotulo: "Abrir a ficha completa" },
    { id: "acesso", rotulo: "Quem pode ver" },
    { id: "duplicar", rotulo: "Duplicar ficha" },
    { id: "tirar", rotulo: "Tirar da campanha" },
    { id: "excluir", rotulo: "Excluir ficha", perigo: true },
  ];
  /** O menu é de quem pode mudar a ficha: o Mestre e quem joga com ela. */
  protected readonly podeMudar = (agente: AgenteDaCampanha): boolean =>
    this.ehMestre() || this.aberta.ehMeu(agente);

  constructor() {
    const topbar = inject(TopbarContextoService);
    effect(() => {
      const id = this.id();
      untracked(() => {
        this.aberta.abrir(id);
        this.rolagens.abrir(id);
        this.estadoDoCombate.abrir(id);
      });
    });
    effect(() => {
      if (!this.aberta.soAssiste()) return;
      void this.router.navigate(["/campanhas", this.id(), "espectador"], { replaceUrl: true });
    });
    effect(() => topbar.definir(this.campanha()?.nome ?? null));
    inject(TempoRealService).encontroIniciativaPedido$.pipe(
      filter(({ campanhaId }) => campanhaId === this.id()), takeUntilDestroyed(),
    ).subscribe(() => this.avisarIniciativa());
    inject(DestroyRef).onDestroy(() => topbar.limpar());
  }

  protected tentarDeNovo(): void {
    this.aberta.abrir(this.id());
  }

  protected alternarCaderno(): void {
    this.caderno()?.alternar();
  }

  protected alternarBiblioteca(): void {
    this.biblioteca()?.alternar();
  }

  protected comecarCombate(): void {
    this.estadoDoCombate.comecar("Combate");
  }

  protected passarVez(): void {
    this.estadoDoCombate.passarVez();
  }

  /** Mostra a ficha do agente, que abre a janela pedida assim que estiver pronta. */
  protected pedirAFicha(pedido: PedidoAFicha): void {
    this.estadoDoCombate.pedir(pedido);
    if (this.ehMestre()) this.abrirFlutuante(pedido.fichaId);
    else this.mesa()?.mostrarFicha(pedido.fichaId);
  }

  protected alternarHistorico(): void {
    this.mesa()?.alternarRolagens();
  }

  protected abrirPagina(id: number): void {
    this.caderno()?.abrirPagina(id);
  }

  protected abrirPaginaNova(): void {
    this.caderno()?.abrirNovaPagina();
  }

  protected abrirFlutuante(fichaId: number): void {
    this.pedida.set(fichaId);
    this.flutuante()?.mostrar();
  }

  protected fecharFlutuante(): void {
    this.pedida.set(null);
  }

  protected abrirFicha(fichaId: number): void {
    abrirFichaEmAba(fichaId, this.id());
  }

  protected abrirMenu({ agente, lugar }: MenuDoAgente): void {
    this.alvo.set(agente);
    const maisBaixo = window.innerHeight - ALTURA_DO_MENU;
    this.menu().abrirContextual(lugar.right, Math.min(lugar.bottom, maisBaixo));
  }

  protected agir(acao: string): void {
    const resumo = this.alvo()?.resumo;
    if (!resumo) return;
    switch (acao) {
      case "completa":
        void this.router.navigate(["/fichas", resumo.id], { queryParams: { campanha: this.id() } });
        break;
      case "acesso":
        this.janela.set("ACESSO");
        break;
      case "duplicar":
        void this.duplicar(resumo);
        break;
      case "tirar":
        void this.tirar(resumo);
        break;
      default:
        void this.excluirFicha(resumo);
    }
  }

  protected concluir(...partes: readonly ParteDaCampanha[]): void {
    this.janela.set(null);
    this.aberta.reler(...partes);
  }

  protected reler(): void {
    this.aberta.reler();
  }

  protected async excluir(): Promise<void> {
    const nome = this.campanha()?.nome ?? "";
    const excluiu = await this.confirmacao.confirmar({
      titulo: "Excluir campanha",
      mensagem: `Excluir ${nome}? Esta ação não pode ser desfeita.`,
      entidade: nome,
      rotuloConfirmar: "Excluir",
      aoConfirmar: () => firstValueFrom(this.servico.excluir(this.id())),
    });
    if (excluiu) void this.router.navigate(["/campanhas"]);
  }

  /** O pedido chega à mesa inteira; o aviso é só para quem tem agente sem Iniciativa. */
  private avisarIniciativa(): void {
    const falta = [...this.minhasFichas()]
      .some((fichaId) => this.estadoDoCombate.achar(fichaId)?.semIniciativa);
    if (this.ehMestre() || !falta) return;
    this.notificacoes.notificar({
      severidade: "informacao", resumo: "O Mestre pediu a Iniciativa",
      detalhe: "Role a do seu agente em Combate.",
    });
  }

  private async duplicar({ id, nome }: CampanhaMembroFichaResumoDto): Promise<void> {
    const nova = await this.acoesFicha.duplicar(id, nome);
    if (nova !== null) void this.router.navigate(["/fichas", nova]);
  }

  private async excluirFicha({ id, nome }: CampanhaMembroFichaResumoDto): Promise<void> {
    if (await this.acoesFicha.excluir(id, nome)) this.aberta.reler("MEMBROS", "AGENTES");
  }

  private async tirar({ id, nome }: CampanhaMembroFichaResumoDto): Promise<void> {
    const tirou = await this.confirmacao.confirmar({
      titulo: "Tirar da campanha",
      mensagem: `Tirar ${nome} desta campanha? A ficha continua com quem joga com ela.`,
      entidade: nome,
      severidade: "padrao",
      rotuloConfirmar: "Tirar",
      aoConfirmar: () => firstValueFrom(this.servico.ligarFicha(id, null)),
    });
    if (tirou) this.aberta.reler("MEMBROS", "AGENTES");
  }
}
