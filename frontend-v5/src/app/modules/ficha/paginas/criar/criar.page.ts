import {
  Component, computed, DestroyRef, ElementRef, inject, input, viewChild,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { PassoCriacaoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { firstValueFrom } from "rxjs";

import { TopbarContextoService } from "../../../../core/services/topbar-contexto.service";
import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import { CampanhaService } from "../../../campanha/campanha.service";
import { AvisoFicha } from "../../componentes/aviso-ficha/aviso-ficha.component";
import { Escolha } from "../../componentes/escolha/escolha.component";
import { ContaAberta } from "../../componentes/conta-aberta/conta-aberta.component";
import { ContasAbertasService } from "../../componentes/conta-aberta/contas-abertas.service";
import { Habilidades } from "../../componentes/habilidades/habilidades.component";
import { Historia } from "../../componentes/historia/historia.component";
import {
  NiveisHabilidades,
} from "../../componentes/niveis-habilidades/niveis-habilidades.component";
import { Origem } from "../../componentes/origem/origem.component";
import { PassoAgente } from "../../componentes/passo-agente/passo-agente.component";
import { PassoAtributos } from "../../componentes/passo-atributos/passo-atributos.component";
import { PassoComeco } from "../../componentes/passo-comeco/passo-comeco.component";
import { PassoEquipamento } from "../../componentes/passo-equipamento/passo-equipamento.component";
import { PassoRevisao } from "../../componentes/passo-revisao/passo-revisao.component";
import { ResumoCriacao } from "../../componentes/resumo-criacao/resumo-criacao.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { CombinacoesAgente } from "../../combinacoes-agente";
import { HabilidadesAgente } from "../../habilidades-agente";
import { InventarioAgente } from "../../inventario-agente";
import { JogoAgente } from "../../jogo-agente";
import { MarcasHabilidade } from "../../marcas-habilidade";
import { DICA_PASSO, NOME_PASSO, PASSOS } from "../../passos-criacao";
import { RascunhoAgenteStore } from "../../rascunho-agente.store";

const PASSO = PassoCriacaoEnum;

/** A criação de um agente, passo a passo. Todos abrem a qualquer hora, e só o nome é exigido. */
@Component({
  selector: "app-criar-page",
  imports: [
    AvisoFicha, Botao, BotaoIcone, ContaAberta, Escolha, Habilidades, Historia, Icone, NiveisHabilidades,
    Origem, PassoAgente, PassoAtributos, PassoComeco, PassoEquipamento, PassoRevisao,
    ResumoCriacao, RouterLink, Tooltip,
  ],
  providers: [
    CombinacoesAgente, ContasAbertasService, HabilidadesAgente, InventarioAgente, JogoAgente, MarcasHabilidade, RascunhoAgenteStore,
    { provide: FichaAgenteStore, useExisting: RascunhoAgenteStore },
  ],
  templateUrl: "./criar.page.html",
  styleUrl: "./criar.page.scss",
})
export class CriarPage {
  private readonly confirmacao = inject(ConfirmacaoService);
  private readonly router = inject(Router);
  private readonly campanhas = inject(CampanhaService);
  protected readonly store = inject(RascunhoAgenteStore);

  /** A campanha em que o agente vai jogar, quando a criação começou nela (`?campanha=`). */
  readonly campanha = input<string>();
  private readonly campanhaId = computed(() => Number(this.campanha()) || null);
  protected readonly voltar = computed(() => (this.campanhaId()
    ? { rota: ["/campanhas", this.campanhaId()], rotulo: "Voltar à campanha" }
    : { rota: ["/fichas"], rotulo: "Voltar às fichas" }));

  private readonly titulo = viewChild.required<ElementRef<HTMLElement>>("titulo");

  protected readonly PASSO = PASSO;
  protected readonly total = PASSOS.length;
  protected readonly indice = computed(() => PASSOS.indexOf(this.store.passo()));
  protected readonly nome = computed(() => NOME_PASSO[this.store.passo()]);
  protected readonly dica = computed(() => DICA_PASSO[this.store.passo()]);
  protected readonly opcoes = PASSOS.map((passo, indice) =>
    ({ valor: passo as string, rotulo: `${indice + 1}. ${NOME_PASSO[passo]}` }));
  /** O que ainda falta no passo aberto, ao lado dos botões. */
  protected readonly falta = computed(() => {
    const revisao = this.store.passo() === PASSO.REVISAO;
    if (revisao) return this.podeCriar() ? "" : "Falta o nome do agente.";
    // Atributos já escreve o que falta num aviso dentro do próprio passo.
    if (this.store.passo() === PASSO.ATRIBUTOS) return "";
    return this.store.pendencias().filter(({ passo }) => passo === this.store.passo())
      .map(({ texto }) => texto).join(" ");
  });
  protected readonly passos = computed(() => {
    const comPendencia = new Set(this.store.pendencias().map(({ passo }) => passo));
    const vistos = new Set(this.store.vistos());
    return PASSOS.map((passo, indice) => {
      const visto = vistos.has(passo) && passo !== PASSO.REVISAO;
      const falta = comPendencia.has(passo);
      return {
        passo, indice,
        nome: NOME_PASSO[passo],
        pronto: visto && !falta,
        situacao: !visto ? "" : falta ? "Falta algo" : "Pronto",
      };
    });
  });
  protected readonly podeCriar = computed(() => (this.store.ficha()?.nome ?? "").trim() !== "");

  constructor() {
    const topbar = inject(TopbarContextoService);
    topbar.definirFicha("Novo agente");
    inject(DestroyRef).onDestroy(() => topbar.limpar());
  }

  protected irPara(passo: PassoCriacaoEnum): void {
    this.store.irPara(passo);
    const titulo = this.titulo().nativeElement;
    titulo.focus({ preventScroll: true });
    titulo.scrollIntoView?.({ block: "nearest" });
  }

  protected escolherPasso(valor: string): void {
    const passo = PASSOS.find((candidato) => candidato === valor);
    if (passo && passo !== this.store.passo()) this.irPara(passo);
  }

  protected andar(passos: number): void {
    this.irPara(PASSOS[this.indice() + passos]);
  }

  protected async recomecar(): Promise<void> {
    const apagou = await this.confirmacao.confirmar({
      titulo: "Começar de novo",
      mensagem: "Apagar o que foi escolhido até aqui e começar outro agente?",
      rotuloConfirmar: "Começar de novo",
    });
    if (apagou) this.store.recomecar();
  }

  protected async criar(): Promise<void> {
    if (!this.podeCriar() || this.store.enviando()) return;
    const id = await this.store.criar();
    if (id === null) return;
    const campanhaId = this.campanhaId();
    const rota = campanhaId && await this.ligar(id, campanhaId)
      ? ["/campanhas", campanhaId] : ["/fichas", id];
    await this.router.navigate(rota, { replaceUrl: true });
    window.scrollTo(0, 0);
  }

  /** Se a campanha não aceitar, a ficha já existe e abre sozinha; dá para ligar depois. */
  private ligar(id: number, campanhaId: number): Promise<boolean> {
    return firstValueFrom(this.campanhas.ligarFicha(id, campanhaId)).then(() => true, () => false);
  }
}
