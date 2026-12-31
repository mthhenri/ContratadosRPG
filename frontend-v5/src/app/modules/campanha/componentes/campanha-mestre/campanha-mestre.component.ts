import { NgTemplateOutlet } from "@angular/common";
import { Component, computed, inject, input, output, signal, viewChild } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import type {
  CampanhaMembroResumoDto, CampanhaRecuperadaDto,
} from "@contratados-rpg/shared/dtos/campanha";
import type { RolagemResumoDto } from "@contratados-rpg/shared/dtos/rolagem";

import {
  HistoricoRolagensJanelaService,
} from "../../../../shared/historico-rolagens-sidebar/historico-rolagens-janela.service";
import {
  HistoricoRolagensSidebar,
} from "../../../../shared/historico-rolagens-sidebar/historico-rolagens-sidebar.component";
import { Icone } from "../../../../shared/icone/icone.component";
import { Aba } from "../../../../shared/ui/abas/aba.component";
import { AbaPainel } from "../../../../shared/ui/abas/aba-painel.directive";
import { Abas } from "../../../../shared/ui/abas/abas.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { MenuAcoes, type MenuAcoesItem } from "../../../../shared/ui/menu-acoes/menu-acoes.component";
import { Roteiro } from "../../../cena/componentes/roteiro/roteiro.component";
import type { AgenteDaCampanha } from "../../agentes-da-campanha";
import { Convites } from "../convites/convites.component";
import {
  DocumentosECaderno,
} from "../documentos-e-caderno/documentos-e-caderno.component";
import { Esquadrao, type MenuDoAgente } from "../esquadrao/esquadrao.component";
import { ListaMembros } from "../lista-membros/lista-membros.component";

type Parte = "MESA" | "ESQUADRAO" | "ROLAGENS" | "MEMBROS";

const PARTES = [
  { valor: "MESA", rotulo: "Mesa", icone: "visao-geral" },
  { valor: "ESQUADRAO", rotulo: "Esquadrão", icone: "agente" },
  { valor: "ROLAGENS", rotulo: "Rolagens", icone: "d20" },
  { valor: "MEMBROS", rotulo: "Membros", icone: "membros" },
] as const;

/** A partir de quantas letras a missão vem recolhida. */
const MISSAO_LONGA = 240;

/** A campanha pelos olhos do Mestre: o topo e as quatro partes em forma de pasta. */
@Component({
  selector: "app-campanha-mestre",
  imports: [
    Aba, AbaPainel, Abas, Botao, BotaoIcone, Cartao, Convites, DocumentosECaderno, Esquadrao,
    EstadoVazio, HistoricoRolagensSidebar, Icone, ListaMembros, MenuAcoes, NgTemplateOutlet,
    Roteiro, RouterLink,
  ],
  templateUrl: "./campanha-mestre.component.html",
  styleUrl: "./campanha-mestre.component.scss",
})
export class CampanhaMestre {
  private readonly router = inject(Router);
  private readonly janelaHistorico = inject(HistoricoRolagensJanelaService);

  readonly campanha = input.required<CampanhaRecuperadaDto>();
  readonly membros = input.required<readonly CampanhaMembroResumoDto[]>();
  readonly agentes = input.required<readonly AgenteDaCampanha[]>();
  readonly rolagens = input.required<readonly RolagemResumoDto[]>();
  readonly carregandoRolagens = input(false);
  readonly comMenu = input<((agente: AgenteDaCampanha) => boolean) | null>(null);
  readonly fichaAberta = input<number | null>(null);
  readonly cadernoAberto = input(false);

  readonly abriuFicha = output<number>();
  readonly menu = output<MenuDoAgente>();
  readonly mudou = output<void>();
  readonly ligar = output<void>();
  readonly rolar = output<void>();
  readonly editar = output<void>();
  readonly excluir = output<void>();
  readonly alternarBiblioteca = output<void>();
  readonly alternarCaderno = output<void>();
  readonly abrirPagina = output<number>();
  readonly abrirPaginaNova = output<void>();

  protected readonly partes = PARTES;
  protected readonly parte = signal<Parte>("MESA");
  protected readonly missaoAberta = signal(false);
  protected readonly missaoLonga = computed(() =>
    (this.campanha().descricao?.length ?? 0) > MISSAO_LONGA);
  protected readonly linha = computed(() => {
    const [membros, fichas] = [this.membros().length, this.agentes().length];
    return `Você é o Mestre. ${membros} ${membros === 1 ? "membro" : "membros"}, `
      + `${fichas} ${fichas === 1 ? "ficha" : "fichas"}.`;
  });
  protected readonly emJanela = computed(() =>
    this.janelaHistorico.estaAbertaCampanha(this.campanha().id));

  private readonly menuCampanha = viewChild.required(MenuAcoes);
  protected readonly acoes: readonly MenuAcoesItem[] = [
    { id: "editar", rotulo: "Editar campanha" },
    { id: "espectador", rotulo: "Ver como espectador" },
    { id: "excluir", rotulo: "Excluir campanha", perigo: true },
  ];

  protected abrirMenu(evento: Event): void {
    const lugar = (evento.currentTarget as HTMLElement).getBoundingClientRect();
    this.menuCampanha().abrirContextual(lugar.left, lugar.bottom);
  }

  protected agir(acao: string): void {
    if (acao === "editar") this.editar.emit();
    else if (acao === "excluir") this.excluir.emit();
    else void this.router.navigate(["/campanhas", this.campanha().id, "espectador"]);
  }

  protected abrirParte(valor: string): void {
    this.parte.set(valor as Parte);
  }

  protected trazerJanela(): void {
    this.janelaHistorico.abrirCampanha(this.campanha().id);
  }
}
