import { NgTemplateOutlet } from "@angular/common";
import { Component, computed, inject, input, linkedSignal, output, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { RolagemResumoDto } from "@contratados-rpg/shared/dtos/rolagem";

import {
  HistoricoRolagensJanelaService,
} from "../../../../shared/historico-rolagens-sidebar/historico-rolagens-janela.service";
import {
  HistoricoRolagensSidebar,
} from "../../../../shared/historico-rolagens-sidebar/historico-rolagens-sidebar.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { Segmentado } from "../../../../shared/ui/segmentado/segmentado.component";
import { SegmentadoItem } from "../../../../shared/ui/segmentado/segmentado-item.component";
import {
  FichaNaMesa,
} from "../../../ficha/componentes/ficha-na-mesa/ficha-na-mesa.component";
import { criarTelaEstreita, TELA_DE_NOTEBOOK } from "../../../ficha/tela-estreita";
import type { AgenteDaCampanha } from "../../agentes-da-campanha";
import { Esquadrao, type MenuDoAgente } from "../esquadrao/esquadrao.component";

type Secao = "FICHA" | "ESQUADRAO" | "ROLAGENS";

const ROTULOS: Readonly<Record<Secao, string>> = {
  FICHA: "Ficha", ESQUADRAO: "Esquadrão", ROLAGENS: "Rolagens",
};

/**
 * O corpo da campanha. O Mestre tem o Esquadrão e o que a página puser embaixo dele; o jogador, a
 * própria ficha. As rolagens ficam ao lado e, na tela estreita, cada parte é uma seção.
 */
@Component({
  selector: "app-mesa-campanha",
  imports: [
    Botao, Cartao, Esquadrao, EstadoVazio, FichaNaMesa, HistoricoRolagensSidebar, NgTemplateOutlet,
    RouterLink, Segmentado, SegmentadoItem,
  ],
  templateUrl: "./mesa-campanha.component.html",
  styleUrl: "./mesa-campanha.component.scss",
})
export class MesaCampanha {
  private readonly janelaHistorico = inject(HistoricoRolagensJanelaService);

  // Com valor inicial porque a página lê `rolagensAVista` antes de estes dois chegarem.
  readonly campanhaId = input(0);
  readonly ehMestre = input(false);
  /** De quem é a tela: na prévia, o jogador que o Mestre escolheu. */
  readonly usuarioId = input.required<number>();
  readonly agentes = input.required<readonly AgenteDaCampanha[]>();
  readonly rolagens = input.required<readonly RolagemResumoDto[]>();
  readonly carregandoRolagens = input(false);
  readonly temMais = input(false);
  readonly carregandoMais = input(false);
  /** O Mestre conferindo o que um jogador vê: nada aqui muda. */
  readonly soLeitura = input(false);
  readonly comMenu = input<((agente: AgenteDaCampanha) => boolean) | null>(null);
  /** A ficha aberta na janela do Mestre. */
  readonly fichaFlutuante = input<number | null>(null);

  readonly abriuFicha = output<number>();
  readonly carregarMais = output<void>();
  readonly menu = output<MenuDoAgente>();
  readonly pediuConvites = output<void>();
  readonly pediuLigar = output<void>();

  protected readonly rotulos = ROTULOS;
  protected readonly estreita = criarTelaEstreita();
  private readonly notebook = criarTelaEstreita(TELA_DE_NOTEBOOK);

  private readonly principal = computed<Secao>(() => (this.ehMestre() ? "ESQUADRAO" : "FICHA"));
  private readonly laterais = computed<readonly Secao[]>(() =>
    (this.ehMestre() ? ["ROLAGENS"] : ["ROLAGENS", "ESQUADRAO"]));
  private readonly secao = linkedSignal<Secao>(this.principal);
  private readonly lateralAberta = signal(true);

  /** Na tela larga, a seção escolhida é a da coluna do lado. */
  protected readonly secaoLateral = computed<Secao>(() =>
    (this.secao() === this.principal() ? "ROLAGENS" : this.secao()));
  protected readonly comPrincipal = computed(() =>
    !this.estreita() || this.secao() === this.principal());
  protected readonly comLateral = computed(() =>
    (this.estreita() ? this.secao() !== this.principal() : this.lateralAberta()));
  protected readonly secoes = computed(() => {
    const naTela = this.estreita()
      ? (this.ehMestre() ? [this.principal(), ...this.laterais()]
        : (["FICHA", "ESQUADRAO", "ROLAGENS"] as const))
      : this.laterais();
    const ativa = this.estreita() ? this.secao() : this.secaoLateral();
    return naTela.length < 2 ? []
      : naTela.map((valor) => ({ valor, rotulo: ROTULOS[valor], ativa: valor === ativa }));
  });
  /** As rolagens estão na tela, aqui ou na janela delas. */
  readonly rolagensAVista = computed(() =>
    this.emJanela() || (this.comLateral() && this.secaoLateral() === "ROLAGENS"));

  protected readonly emJanela = computed(() =>
    this.janelaHistorico.estaAbertaCampanha(this.campanhaId()));

  private readonly escolhida = signal<number | null>(null);
  /** A ficha escolhida no Esquadrão, enquanto der para vê-la; senão, a primeira da própria pessoa. */
  protected readonly ficha = computed(() => {
    if (this.ehMestre()) return null;
    const abertas = this.agentes().filter(({ aberto }) => aberto);
    const agente = abertas.find(({ resumo }) => resumo.id === this.escolhida())
      ?? abertas.find(({ membro }) => membro.usuarioId === this.usuarioId());
    return agente?.resumo.id ?? null;
  });
  protected readonly fichaAberta = computed(() => this.fichaFlutuante() ?? this.ficha());
  /** Com as rolagens ao lado, as duas colunas da ficha só cabem na tela maior que a de notebook. */
  protected readonly umaColuna = computed(() =>
    this.estreita() || (this.notebook() && this.comLateral()));

  protected ir(secao: Secao): void {
    this.secao.set(secao);
  }

  /** O item da coluna de ações: mostra as rolagens, ou as tira se já estavam na tela. */
  alternarRolagens(): void {
    if (this.emJanela()) {
      this.trazerJanela();
    } else if (this.estreita()) {
      this.secao.set(this.rolagensAVista() ? this.principal() : "ROLAGENS");
    } else {
      this.lateralAberta.set(!this.rolagensAVista());
      this.secao.set("ROLAGENS");
    }
  }

  protected trazerJanela(): void {
    this.janelaHistorico.abrirCampanha(this.campanhaId());
  }

  /** Põe à vista a ficha de um agente da pessoa. */
  mostrarFicha(fichaId: number): void {
    this.abrir(fichaId);
  }

  protected abrir(fichaId: number): void {
    if (this.ehMestre()) {
      this.abriuFicha.emit(fichaId);
      return;
    }
    this.escolhida.set(fichaId);
    if (this.estreita()) this.secao.set("FICHA");
  }
}
