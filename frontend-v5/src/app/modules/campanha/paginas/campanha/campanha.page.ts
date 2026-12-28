import {
  Component, computed, DestroyRef, effect, inject, input, numberAttribute, signal, untracked,
  viewChild,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { firstValueFrom } from "rxjs";

import { TopbarContextoService } from "../../../../core/services/topbar-contexto.service";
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
  CartaoAgente,
} from "../../../ficha/componentes/cartao-agente/cartao-agente.component";
import {
  type AgenteDaCampanha, CampanhaAberta, type ParteDaCampanha,
} from "../../campanha-aberta";
import { CampanhaService } from "../../campanha.service";
import {
  CampanhaFechada,
} from "../../componentes/campanha-fechada/campanha-fechada.component";
import { Carteirinha } from "../../componentes/carteirinha/carteirinha.component";
import { JanelaCampanha } from "../../componentes/janela-campanha/janela-campanha.component";
import { JanelaConvites } from "../../componentes/janela-convites/janela-convites.component";
import {
  JanelaLigarFicha,
} from "../../componentes/janela-ligar-ficha/janela-ligar-ficha.component";
import { JanelaMembros } from "../../componentes/janela-membros/janela-membros.component";

type Janela = "MEMBROS" | "CONVITES" | "EDITAR" | "LIGAR";

/** Uma campanha 5.0.0, para o Mestre e para os jogadores. */
@Component({
  selector: "app-campanha-page",
  imports: [
    Botao, BotaoIcone, CampanhaFechada, Cartao, CartaoAgente, Carteirinha, ColunaAcoes, ColunaAcoesItem,
    ColunaAcoesRegiao, Esqueleto, EstadoVazio, Icone, JanelaCampanha, JanelaConvites,
    JanelaLigarFicha, JanelaMembros, MenuAcoes, RouterLink, Tooltip,
  ],
  providers: [CampanhaAberta],
  templateUrl: "./campanha.page.html",
  styleUrl: "./campanha.page.scss",
})
export class CampanhaPage {
  private readonly aberta = inject(CampanhaAberta);
  private readonly servico = inject(CampanhaService);
  private readonly confirmacao = inject(ConfirmacaoService);
  private readonly router = inject(Router);

  readonly id = input.required({ transform: numberAttribute });

  protected readonly campanha = this.aberta.campanha;
  protected readonly membros = this.aberta.membros;
  protected readonly agentes = this.aberta.agentes;
  protected readonly ehMestre = this.aberta.ehMestre;
  protected readonly falha = this.aberta.falha;
  protected readonly janela = signal<Janela | null>(null);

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
      untracked(() => this.aberta.abrir(id));
    });
    effect(() => topbar.definir(this.campanha()?.nome ?? null));
    inject(DestroyRef).onDestroy(() => topbar.limpar());
  }

  protected tentarDeNovo(): void {
    this.aberta.abrir(this.id());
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
