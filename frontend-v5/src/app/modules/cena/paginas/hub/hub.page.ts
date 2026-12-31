import { NgTemplateOutlet } from "@angular/common";
import {
  Component, computed, DestroyRef, effect, inject, input, numberAttribute, signal, untracked,
  viewChild,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import type { CenaCriadaDto } from "@contratados-rpg/shared/dtos/cena";
import { CenaStatusEnum } from "@contratados-rpg/shared/enums";

import { TopbarContextoService } from "../../../../core/services/topbar-contexto.service";
import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Chip } from "../../../../shared/ui/chip/chip.component";
import { ColunaAcoes } from "../../../../shared/ui/coluna-acoes/coluna-acoes.component";
import { ColunaAcoesItem } from "../../../../shared/ui/coluna-acoes/coluna-acoes-item.component";
import {
  ColunaAcoesRegiao,
} from "../../../../shared/ui/coluna-acoes/coluna-acoes-regiao.component";
import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { NotificacaoService } from "../../../../shared/ui/notificacao/notificacao.service";
import { CampanhaAberta } from "../../../campanha/campanha-aberta";
import {
  CampanhaFechada,
} from "../../../campanha/componentes/campanha-fechada/campanha-fechada.component";
import {
  CampanhaIrPara,
} from "../../../campanha/componentes/campanha-ir-para/campanha-ir-para.component";
import {
  JanelasMesa,
} from "../../../campanha/componentes/janelas-mesa/janelas-mesa.component";
import { CenasDaCampanha, type CenaNomeada } from "../../cenas-da-campanha";
import { JanelaCena } from "../../componentes/janela-cena/janela-cena.component";
import { acharIconeCena, rotularTipoCena } from "../../rotulos-cena";

/**
 * As cenas da campanha. O Mestre planeja, ordena, abre e encerra. Quem joga só passa por aqui: vai
 * direto para a cena em andamento, ou espera até o Mestre abrir uma.
 */
@Component({
  selector: "app-hub-cenas-page",
  imports: [
    Botao, BotaoIcone, CampanhaFechada, CampanhaIrPara, Chip, ColunaAcoes, ColunaAcoesItem,
    ColunaAcoesRegiao, Esqueleto, EstadoVazio, Icone, JanelaCena, JanelasMesa, NgTemplateOutlet,
    RouterLink, Tooltip,
  ],
  providers: [CampanhaAberta, CenasDaCampanha],
  templateUrl: "./hub.page.html",
  styleUrl: "./hub.page.scss",
})
export class HubCenasPage {
  private readonly aberta = inject(CampanhaAberta);
  protected readonly estado = inject(CenasDaCampanha);
  private readonly router = inject(Router);
  private readonly notificacoes = inject(NotificacaoService);

  readonly campanhaId = input.required({ transform: numberAttribute });
  /** O “Nova cena” de outra tela chega aqui com a janela já aberta. */
  readonly nova = input<string>();

  protected readonly campanha = this.aberta.campanha;
  protected readonly ehMestre = this.aberta.ehMestre;
  protected readonly falha = this.aberta.falha;
  protected readonly janelas = viewChild(JanelasMesa);
  protected readonly criando = signal(false);
  protected readonly acharIcone = acharIconeCena;
  protected readonly rotularTipo = rotularTipoCena;
  /** Com uma cena em andamento, o jogador já está a caminho dela. */
  protected readonly carregando = computed(() => this.campanha() === null
    || this.estado.cenas() === null || (!this.ehMestre() && this.estado.ativa() !== null));

  constructor() {
    const topbar = inject(TopbarContextoService);
    effect(() => {
      const id = this.campanhaId();
      untracked(() => {
        this.aberta.abrir(id);
        this.estado.abrir(id);
      });
    });
    effect(() => {
      if (this.nova() === undefined) return;
      untracked(() => this.criando.set(true));
      // Sai do endereço para que recarregar a página não abra a janela de novo.
      void this.router.navigate(["/campanhas", this.campanhaId(), "cenas"], { replaceUrl: true });
    });
    effect(() => {
      if (this.aberta.soAssiste()) {
        void this.router.navigate(
          ["/campanhas", this.campanhaId(), "espectador"], { replaceUrl: true },
        );
      }
    });
    effect(() => {
      const ativa = this.estado.ativa();
      if (this.campanha() && !this.ehMestre() && ativa) this.irPara(ativa.id, true);
    });
    effect(() => {
      const campanha = this.campanha();
      topbar.definirCampanha(
        campanha
          ? {
            id: this.campanhaId(),
            nome: campanha.nome,
            papel: this.ehMestre() ? "MESTRE" : "JOGADOR",
          }
          : null,
      );
    });
    inject(DestroyRef).onDestroy(() => topbar.limpar());
  }

  protected tentarDeNovo(): void {
    this.aberta.abrir(this.campanhaId());
    this.estado.abrir(this.campanhaId());
  }

  protected concluir({ id, nome, status }: CenaCriadaDto): void {
    this.criando.set(false);
    if (status === CenaStatusEnum.ATIVA) {
      this.irPara(id);
      return;
    }
    this.estado.reler();
    this.notificacoes.notificar({
      severidade: "sucesso", resumo: "Cena planejada",
      detalhe: `${nome} fica só com você até ser aberta.`,
    });
  }

  protected async abrir(cena: CenaNomeada): Promise<void> {
    if (await this.estado.abrirCena(cena)) this.irPara(cena.id);
  }

  protected encerrar(cena: CenaNomeada): void {
    void this.estado.encerrarCena(cena);
  }

  private irPara(cenaId: number, replaceUrl = false): void {
    void this.router.navigate(["/campanhas", this.campanhaId(), "cenas", cenaId], { replaceUrl });
  }
}
