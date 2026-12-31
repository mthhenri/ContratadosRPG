import {
  booleanAttribute, Component, computed, DestroyRef, effect, inject, input, numberAttribute,
  signal, untracked, viewChild,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { CenaTipoEnum, TipoCampanhaMembroPapelEnum } from "@contratados-rpg/shared/enums";

import { TopbarContextoService } from "../../../../core/services/topbar-contexto.service";
import {
  HistoricoRolagensJanelaService,
} from "../../../../shared/historico-rolagens-sidebar/historico-rolagens-janela.service";
import {
  HistoricoRolagensSidebar,
} from "../../../../shared/historico-rolagens-sidebar/historico-rolagens-sidebar.component";
import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { Chip } from "../../../../shared/ui/chip/chip.component";
import { ColunaAcoes } from "../../../../shared/ui/coluna-acoes/coluna-acoes.component";
import { ColunaAcoesItem } from "../../../../shared/ui/coluna-acoes/coluna-acoes-item.component";
import {
  ColunaAcoesRegiao,
} from "../../../../shared/ui/coluna-acoes/coluna-acoes-regiao.component";
import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import {
  Investigacao,
} from "../../../cena/componentes/investigacao/investigacao.component";
import { acharIconeCena, rotularTipoCena } from "../../../cena/rotulos-cena";
import {
  BibliotecaFlutuante,
} from "../../../documento/componentes/biblioteca-flutuante/biblioteca-flutuante.component";
import {
  CampanhaFechada,
} from "../../componentes/campanha-fechada/campanha-fechada.component";
import {
  CampanhaIrPara, type CampanhaIrParaPrevia,
} from "../../componentes/campanha-ir-para/campanha-ir-para.component";
import { CombateJogador } from "../../componentes/combate-jogador/combate-jogador.component";
import { Esquadrao } from "../../componentes/esquadrao/esquadrao.component";
import { MesaCampanha } from "../../componentes/mesa-campanha/mesa-campanha.component";
import { ProjecaoDaCampanha } from "../../projecao-da-campanha";

/** O painel do espectador e, para o Mestre, a campanha como um jogador a vê. Só leitura. */
@Component({
  selector: "app-projecao-page",
  imports: [
    BibliotecaFlutuante, BotaoIcone, CampanhaFechada, CampanhaIrPara, Cartao, Chip, ColunaAcoes,
    ColunaAcoesItem, ColunaAcoesRegiao, CombateJogador, Esquadrao, Esqueleto, EstadoVazio,
    HistoricoRolagensSidebar, Icone, Investigacao, MesaCampanha, RouterLink, Tooltip,
  ],
  providers: [ProjecaoDaCampanha],
  templateUrl: "./projecao.page.html",
  styleUrl: "./projecao.page.scss",
})
export class ProjecaoPage {
  private readonly projecao = inject(ProjecaoDaCampanha);
  private readonly janelaHistorico = inject(HistoricoRolagensJanelaService);

  readonly id = input.required({ transform: numberAttribute });
  /** O jogador cuja visão o Mestre confere. Sem ele, a visão é a do espectador. */
  readonly usuarioAlvoId = input(null, {
    transform: (valor: unknown) => (valor == null ? null : numberAttribute(valor)),
  });

  /** A cena em andamento como o jogador a vê. Sem isto, a prévia é a da página da campanha. */
  readonly naCena = input(false, { transform: booleanAttribute });

  protected readonly campanha = this.projecao.campanha;
  protected readonly agentes = this.projecao.agentes;
  protected readonly rolagens = this.projecao.rolagens;
  protected readonly membros = this.projecao.membros;
  protected readonly combate = this.projecao.combate;
  protected readonly ESPECTADOR = TipoCampanhaMembroPapelEnum.ESPECTADOR;
  protected readonly acharIcone = acharIconeCena;
  protected readonly rotularTipo = rotularTipoCena;
  /** O espectador vê a cena na página dele; na prévia de um jogador ela tem página própria. */
  protected readonly cena = computed(() =>
    (this.ehDoEspectador() || this.naCena() ? this.projecao.cena() : null));
  protected readonly investigacao = computed(() => {
    const cena = this.cena();
    return cena?.tipo === CenaTipoEnum.INVESTIGACAO ? cena : null;
  });
  protected readonly minhasFichas = computed(() => new Set(this.agentes()
    .filter(({ membro }) => membro.usuarioId === this.usuarioAlvoId())
    .map(({ resumo }) => resumo.id)));
  protected readonly temMais = this.projecao.temMais;
  protected readonly falha = this.projecao.falha;
  private readonly comRolagens = signal(true);

  protected readonly ehDoEspectador = computed(() => this.usuarioAlvoId() === null);
  protected readonly previa = computed((): CampanhaIrParaPrevia | null => {
    if (!this.projecao.ehPrevia()) return null;
    const usuarioAlvoId = this.usuarioAlvoId();
    return usuarioAlvoId === null
      ? { tipo: "espectador" } : { tipo: "jogador", usuarioAlvoId };
  });
  protected readonly selo = computed(() => {
    if (!this.ehDoEspectador()) return `Prévia de ${this.projecao.nomeAlvo()}`;
    return this.previa() ? "Prévia do espectador" : "Modo espectador";
  });
  protected readonly tituloRolagens = computed(() =>
    (this.ehDoEspectador() ? "Rolagens públicas" : "Histórico de rolagens"));
  protected readonly colunaDeRolagens = computed(() =>
    this.comRolagens() && !this.janelaHistorico.estaAbertaCampanha(this.id()));

  private readonly mesa = viewChild(MesaCampanha);
  protected readonly rolagensAVista = computed(() =>
    (this.ehDoEspectador() ? this.comRolagens() : this.mesa()?.rolagensAVista() ?? false));

  private readonly biblioteca = viewChild(BibliotecaFlutuante);
  protected readonly bibliotecaAberta = computed(() => this.biblioteca()?.aberto() ?? false);

  constructor() {
    const topbar = inject(TopbarContextoService);
    const router = inject(Router);
    effect(() => {
      const [id, alvo] = [this.id(), this.usuarioAlvoId()];
      untracked(() => this.projecao.abrir(id, alvo));
    });
    effect(() => {
      const campanha = this.campanha();
      const previa = this.previa();
      topbar.definirCampanha(
        campanha
          ? {
            id: this.id(),
            nome: campanha.nome,
            papel: previa ? "MESTRE" : "ESPECTADOR",
            previa,
          }
          : null,
      );
    });
    // Quem deixou de só assistir tem a página da campanha; ela diz o que houve, se não tiver.
    effect(() => {
      if (this.falha() !== "SEM_ACESSO") return;
      void router.navigate(["/campanhas", this.id()], { replaceUrl: true });
    });
    inject(DestroyRef).onDestroy(() => topbar.limpar());
  }

  protected alternarRolagens(): void {
    if (this.ehDoEspectador()) this.comRolagens.update((com) => !com);
    else this.mesa()?.alternarRolagens();
  }

  protected alternarBiblioteca(): void {
    this.biblioteca()?.alternar();
  }

  protected carregarMais(): void {
    this.projecao.carregarMais();
  }

  protected tentarDeNovo(): void {
    this.projecao.abrir(this.id(), this.usuarioAlvoId());
  }
}
