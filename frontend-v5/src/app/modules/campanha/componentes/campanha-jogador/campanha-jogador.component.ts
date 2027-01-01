import { NgTemplateOutlet } from "@angular/common";
import { Component, computed, inject, input, output, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { CampanhaMembroResumoDto } from "@contratados-rpg/shared/dtos/campanha";
import type { RolagemResumoDto } from "@contratados-rpg/shared/dtos/rolagem";
import { TipoCampanhaMembroPapelEnum } from "@contratados-rpg/shared/enums";

import {
  HistoricoRolagensJanelaService,
} from "../../../../shared/historico-rolagens-sidebar/historico-rolagens-janela.service";
import {
  HistoricoRolagensSidebar,
} from "../../../../shared/historico-rolagens-sidebar/historico-rolagens-sidebar.component";
import { Icone, type IconeNome } from "../../../../shared/icone/icone.component";
import { Aba } from "../../../../shared/ui/abas/aba.component";
import { AbaPainel } from "../../../../shared/ui/abas/aba-painel.directive";
import { Abas } from "../../../../shared/ui/abas/abas.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import type { AgenteDaCampanha } from "../../agentes-da-campanha";
import { CampanhaTopo } from "../campanha-topo/campanha-topo.component";
import { CartaoMesa } from "../cartao-mesa/cartao-mesa.component";
import {
  DocumentosECaderno,
} from "../documentos-e-caderno/documentos-e-caderno.component";
import { Esquadrao, type MenuDoAgente } from "../esquadrao/esquadrao.component";
import { ListaMembros } from "../lista-membros/lista-membros.component";

type Parte = "MESA" | "ESQUADRAO" | "ROLAGENS" | "MEMBROS";

/** Quem olha: quem joga, o Mestre conferindo o que um jogador vê, ou quem só assiste. */
export type VistaDaCampanha = "JOGADOR" | "PREVIA" | "ESPECTADOR";

/** A cena em andamento, e o caminho até ela. */
export interface CenaNoAr {
  readonly rotulo: string;
  readonly nome: string;
  readonly icone: IconeNome;
  readonly rota: (string | number)[];
}

const PARTES = [
  { valor: "MESA", rotulo: "Mesa", icone: "visao-geral" },
  { valor: "ESQUADRAO", rotulo: "Esquadrão", icone: "agente" },
  { valor: "ROLAGENS", rotulo: "Rolagens", icone: "d20" },
  { valor: "MEMBROS", rotulo: "Membros", icone: "membros" },
] as const;

/** A campanha para quem não a mestra: a própria ficha em destaque e as partes em forma de pasta. */
@Component({
  selector: "app-campanha-jogador",
  imports: [
    Aba, AbaPainel, Abas, Botao, CampanhaTopo, Cartao, CartaoMesa, DocumentosECaderno, Esquadrao,
    EstadoVazio, HistoricoRolagensSidebar, Icone, ListaMembros, NgTemplateOutlet, RouterLink,
  ],
  templateUrl: "./campanha-jogador.component.html",
  styleUrls: ["../campanha-pastas.scss", "./campanha-jogador.component.scss"],
})
export class CampanhaJogador {
  private readonly janelaHistorico = inject(HistoricoRolagensJanelaService);

  readonly campanhaId = input.required<number>();
  readonly campanha = input.required<{ readonly nome: string; readonly descricao?: string | null }>();
  readonly membros = input.required<readonly CampanhaMembroResumoDto[]>();
  readonly agentes = input.required<readonly AgenteDaCampanha[]>();
  readonly rolagens = input.required<readonly RolagemResumoDto[]>();
  readonly carregandoRolagens = input(false);
  readonly vista = input<VistaDaCampanha>("JOGADOR");
  /** Sem a janela da Biblioteca na tela, o cartão dela não tem o que abrir. */
  readonly comBiblioteca = input(true);
  /** De quem é a tela. Quem só assiste não tem ficha. */
  readonly usuarioId = input<number | null>(null);
  readonly cena = input<CenaNoAr | null>(null);
  readonly comMenu = input<((agente: AgenteDaCampanha) => boolean) | null>(null);
  readonly fichaAberta = input<number | null>(null);
  readonly cadernoAberto = input(false);
  readonly tituloRolagens = input("Histórico de rolagens");
  readonly temMais = input(false);
  readonly carregandoMais = input(false);
  readonly origemJanela = input<"campanha" | "espectador">("campanha");

  readonly abriuFicha = output<number>();
  readonly menu = output<MenuDoAgente>();
  readonly mudou = output<void>();
  readonly ligar = output<void>();
  readonly carregarMais = output<void>();
  readonly alternarBiblioteca = output<void>();
  readonly alternarCaderno = output<void>();
  readonly abrirPagina = output<number>();
  readonly abrirPaginaNova = output<void>();

  protected readonly joga = computed(() => this.vista() === "JOGADOR");
  protected readonly assiste = computed(() => this.vista() === "ESPECTADOR");
  protected readonly partes = computed(() =>
    PARTES.filter(({ valor }) => this.joga() || valor !== "MEMBROS"));
  protected readonly parte = signal<Parte>("MESA");
  protected readonly agora = signal(Date.now());

  private readonly meus = computed(() => (this.assiste() ? []
    : this.agentes().filter(({ membro }) => membro.usuarioId === this.usuarioId())));
  protected readonly minhasFichas = computed(() =>
    this.meus().flatMap((agente) => (agente.aberto ? [{ agente, aberto: agente.aberto }] : [])));
  protected readonly outros = computed(() => {
    const meus = new Set(this.minhasFichas().map(({ agente }) => agente));
    return this.agentes().filter((agente) => !meus.has(agente));
  });
  protected readonly linha = computed(() => {
    const nomeDe = (papel: TipoCampanhaMembroPapelEnum) =>
      this.membros().find((membro) => membro.papel === papel)?.nome;
    const mestre = nomeDe(TipoCampanhaMembroPapelEnum.MESTRE);
    const quemConduz = mestre ? `${mestre} é o Mestre.` : "";
    if (this.assiste()) return `Você só assiste. ${quemConduz}`.trim();
    const fichas = this.meus().map(({ resumo }) => resumo.nome).join(" e ");
    if (!fichas) return quemConduz;
    const sujeito = this.joga() ? "Você"
      : this.membros().find(({ usuarioId }) => usuarioId === this.usuarioId())?.nome;
    return `${sujeito} joga com ${fichas}. ${quemConduz}`.trim();
  });
  protected readonly emJanela = computed(() =>
    this.janelaHistorico.estaAbertaCampanha(this.campanhaId()));

  protected abrirParte(valor: string): void {
    this.parte.set(valor as Parte);
  }

  protected trazerJanela(): void {
    this.janelaHistorico.abrirCampanha(this.campanhaId());
  }
}
