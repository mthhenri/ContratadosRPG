import {
  Component, computed, DestroyRef, inject, input, numberAttribute, type OnInit,
} from "@angular/core";

import { TempoRealService } from "../../../../core/services/tempo-real.service";
import {
  HistoricoRolagensSidebar,
} from "../../../../shared/historico-rolagens-sidebar/historico-rolagens-sidebar.component";
import {
  JanelaExternaCabecalho,
} from "../../../../shared/ui/janela-externa-cabecalho/janela-externa-cabecalho.component";
import {
  CampanhaFechada,
} from "../../componentes/campanha-fechada/campanha-fechada.component";
import { ProjecaoDaCampanha } from "../../projecao-da-campanha";
import { RolagensDaCampanha } from "../../rolagens-da-campanha";

/**
 * O histórico de rolagens em outra janela. Aberta por um painel de espectador, ela lê o que o
 * espectador lê, mesmo que quem a abriu seja o Mestre.
 */
@Component({
  selector: "app-historico-rolagens-janela-page",
  imports: [CampanhaFechada, HistoricoRolagensSidebar, JanelaExternaCabecalho],
  providers: [ProjecaoDaCampanha, RolagensDaCampanha],
  templateUrl: "./historico-rolagens-janela.page.html",
  styleUrl: "./historico-rolagens-janela.page.scss",
})
export class HistoricoRolagensJanelaPage implements OnInit {
  private readonly projecao = inject(ProjecaoDaCampanha);
  private readonly rolagens = inject(RolagensDaCampanha);
  private readonly tempoReal = inject(TempoRealService);
  private readonly destroyRef = inject(DestroyRef);

  readonly campanhaId = input.required({ transform: numberAttribute });
  readonly origem = input<string>();

  private readonly doEspectador = computed(() => this.origem() === "espectador");
  protected readonly voltarPara = computed(() =>
    `/campanhas/${this.campanhaId()}${this.doEspectador() ? "/espectador" : ""}`);
  protected readonly falha = this.projecao.falha;
  protected readonly itens = computed(() =>
    (this.doEspectador() ? this.projecao.rolagens() : this.rolagens.itens()));
  protected readonly temMais = computed(() =>
    (this.doEspectador() ? this.projecao.temMais() : this.rolagens.temMais()));
  protected readonly carregandoMais = computed(() => !this.doEspectador() && this.rolagens.carregandoMais());
  protected readonly carregando = computed(() =>
    (this.doEspectador() ? !this.projecao.campanha() : this.rolagens.carregando()));

  ngOnInit(): void {
    this.abrir();
  }

  protected abrir(): void {
    const id = this.campanhaId();
    if (this.doEspectador()) {
      this.projecao.abrir(id, null);
      return;
    }
    this.tempoReal.conectar();
    this.tempoReal.entrarSalaCampanha(id);
    this.destroyRef.onDestroy(() => this.tempoReal.sairSalaCampanha(id));
    this.rolagens.abrir(id);
  }

  protected carregarMais(): void {
    if (this.doEspectador()) {
      this.projecao.carregarMais();
      return;
    }
    this.rolagens.carregarMais();
  }
}
