import {
  Component, computed, DestroyRef, effect, inject, input, numberAttribute, signal, untracked,
  viewChild,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { firstValueFrom } from "rxjs";

import { SessaoService } from "../../../../core/services/sessao.service";
import { TopbarContextoService } from "../../../../core/services/topbar-contexto.service";
import {
  HistoricoRolagensJanelaService,
} from "../../../../shared/historico-rolagens-sidebar/historico-rolagens-janela.service";
import {
  HistoricoRolagensSidebar,
} from "../../../../shared/historico-rolagens-sidebar/historico-rolagens-sidebar.component";
import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { ColunaAcoes } from "../../../../shared/ui/coluna-acoes/coluna-acoes.component";
import { ColunaAcoesItem } from "../../../../shared/ui/coluna-acoes/coluna-acoes-item.component";
import {
  ColunaAcoesRegiao,
} from "../../../../shared/ui/coluna-acoes/coluna-acoes-regiao.component";
import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { MenuAcoes } from "../../../../shared/ui/menu-acoes/menu-acoes.component";
import {
  BibliotecaFlutuante,
} from "../../../documento/componentes/biblioteca-flutuante/biblioteca-flutuante.component";
import { abrirFichaEmAba } from "../../../ficha/abrir-ficha";
import {
  CartaoAgente,
} from "../../../ficha/componentes/cartao-agente/cartao-agente.component";
import { CadernoFlutuante } from "../../../pagina-caderno/caderno-flutuante.component";
import type { AgenteDaCampanha } from "../../agentes-da-campanha";
import { CampanhaAberta, type ParteDaCampanha } from "../../campanha-aberta";
import { CampanhaService } from "../../campanha.service";
import {
  CampanhaFechada,
} from "../../componentes/campanha-fechada/campanha-fechada.component";
import {
  CampanhaIrPara,
} from "../../componentes/campanha-ir-para/campanha-ir-para.component";
import { Carteirinha } from "../../componentes/carteirinha/carteirinha.component";
import { JanelaCampanha } from "../../componentes/janela-campanha/janela-campanha.component";
import { JanelaConvites } from "../../componentes/janela-convites/janela-convites.component";
import {
  JanelaLigarFicha,
} from "../../componentes/janela-ligar-ficha/janela-ligar-ficha.component";
import { JanelaMembros } from "../../componentes/janela-membros/janela-membros.component";
import { RolagensDaCampanha } from "../../rolagens-da-campanha";

type Janela = "MEMBROS" | "CONVITES" | "EDITAR" | "LIGAR";

/** Uma campanha 5.0.0, para o Mestre e para os jogadores. */
@Component({
  selector: "app-campanha-page",
  imports: [
    BibliotecaFlutuante, Botao, BotaoIcone, CadernoFlutuante, CampanhaFechada, CampanhaIrPara, Cartao,
    CartaoAgente, Carteirinha, ColunaAcoes, ColunaAcoesItem, ColunaAcoesRegiao, Esqueleto,
    EstadoVazio, HistoricoRolagensSidebar, Icone, JanelaCampanha, JanelaConvites, JanelaLigarFicha,
    JanelaMembros, MenuAcoes, RouterLink, Tooltip,
  ],
  providers: [CampanhaAberta, RolagensDaCampanha],
  templateUrl: "./campanha.page.html",
  styleUrl: "./campanha.page.scss",
})
export class CampanhaPage {
  private readonly aberta = inject(CampanhaAberta);
  private readonly servico = inject(CampanhaService);
  private readonly confirmacao = inject(ConfirmacaoService);
  private readonly router = inject(Router);

  private readonly rolagens = inject(RolagensDaCampanha);
  private readonly janelaHistorico = inject(HistoricoRolagensJanelaService);
  protected readonly usuarioId = inject(SessaoService).usuario()?.id ?? 0;

  readonly id = input.required({ transform: numberAttribute });

  protected readonly campanha = this.aberta.campanha;
  protected readonly membros = this.aberta.membros;
  protected readonly agentes = this.aberta.agentes;
  protected readonly ehMestre = this.aberta.ehMestre;
  protected readonly papel = this.aberta.papel;
  protected readonly falha = this.aberta.falha;
  protected readonly janela = signal<Janela | null>(null);

  protected readonly historico = this.rolagens.itens;
  protected readonly historicoCarregando = this.rolagens.carregando;
  protected readonly historicoAberto = signal(false);

  private readonly caderno = viewChild(CadernoFlutuante);
  private readonly biblioteca = viewChild(BibliotecaFlutuante);
  protected readonly cadernoAberto = computed(() => this.caderno()?.aberto() ?? false);
  protected readonly bibliotecaAberta = computed(() => this.biblioteca()?.aberto() ?? false);

  private readonly menu = viewChild.required(MenuAcoes);
  private readonly alvoDoMenu = signal<AgenteDaCampanha | null>(null);
  protected readonly acoes = [{ id: "tirar", rotulo: "Tirar da campanha" }];
  protected readonly vazio = computed(() => (this.ehMestre()
    ? "Mande o convite de jogador e espere cada um ligar a ficha."
    : "Ligue uma ficha sua para jogar nesta campanha."));

  constructor() {
    const topbar = inject(TopbarContextoService);
    effect(() => {
      const id = this.id();
      untracked(() => {
        this.aberta.abrir(id);
        this.rolagens.abrir(id);
      });
    });
    effect(() => {
      if (!this.aberta.soAssiste()) return;
      void this.router.navigate(["/campanhas", this.id(), "espectador"], { replaceUrl: true });
    });
    effect(() => topbar.definir(this.campanha()?.nome ?? null));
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

  /** Com o histórico já em outra janela, o item a traz para a frente em vez de abrir outro aqui. */
  protected alternarHistorico(): void {
    if (this.janelaHistorico.estaAbertaCampanha(this.id())) {
      this.janelaHistorico.abrirCampanha(this.id());
    } else {
      this.historicoAberto.update((aberto) => !aberto);
    }
  }

  protected abrirFicha(fichaId: number): void {
    abrirFichaEmAba(fichaId, this.id());
  }

  protected podeTirar(agente: AgenteDaCampanha): boolean {
    return this.ehMestre() || this.aberta.ehMeu(agente);
  }

  protected abrirMenu(agente: AgenteDaCampanha, { right, bottom }: DOMRect): void {
    this.alvoDoMenu.set(agente);
    this.menu().abrirContextual(right, bottom);
  }

  protected concluir(...partes: readonly ParteDaCampanha[]): void {
    this.janela.set(null);
    this.aberta.reler(...partes);
  }

  protected reler(): void {
    this.aberta.reler();
  }

  protected async tirar(): Promise<void> {
    const resumo = this.alvoDoMenu()?.resumo;
    if (!resumo) return;
    const tirou = await this.confirmacao.confirmar({
      titulo: "Tirar da campanha",
      mensagem: `Tirar ${resumo.nome} desta campanha? A ficha continua com quem joga com ela.`,
      entidade: resumo.nome,
      severidade: "padrao",
      rotuloConfirmar: "Tirar",
      aoConfirmar: () => firstValueFrom(this.servico.ligarFicha(resumo.id, null)),
    });
    if (tirou) this.aberta.reler("MEMBROS", "AGENTES");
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
}
