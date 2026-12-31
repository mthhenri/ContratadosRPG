import { Component, computed, inject, input, linkedSignal, signal } from "@angular/core";

import { Icone, type IconeNome } from "../../../../shared/icone/icone.component";
import { Aba } from "../../../../shared/ui/abas/aba.component";
import { AbaPainel } from "../../../../shared/ui/abas/aba-painel.directive";
import { Abas } from "../../../../shared/ui/abas/abas.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { RegistroRolagens } from "../../registro-rolagens";
import { Amplificadores } from "../amplificadores/amplificadores.component";
import { Ataques } from "../ataques/ataques.component";
import { Condicoes } from "../condicoes/condicoes.component";
import { ContaAberta } from "../conta-aberta/conta-aberta.component";
import { Defesas } from "../defesas/defesas.component";
import { EnergiaTurno } from "../energia-turno/energia-turno.component";
import { Fragmentos } from "../fragmentos/fragmentos.component";
import { Habilidades } from "../habilidades/habilidades.component";
import { Historia } from "../historia/historia.component";
import { Identidade } from "../identidade/identidade.component";
import { Inventario } from "../inventario/inventario.component";
import { JanelasJogo } from "../janelas-jogo/janelas-jogo.component";
import { Lesoes } from "../lesoes/lesoes.component";
import { MochilaRapida } from "../mochila-rapida/mochila-rapida.component";
import { NiveisHabilidades } from "../niveis-habilidades/niveis-habilidades.component";
import { NumerosJogo } from "../numeros-jogo/numeros-jogo.component";
import { Origem } from "../origem/origem.component";
import { Sanidade } from "../sanidade/sanidade.component";
import { Testes } from "../testes/testes.component";
import { TopoFicha } from "../topo-ficha/topo-ficha.component";
import { Turno } from "../turno/turno.component";
import { UltimasRolagens } from "../ultimas-rolagens/ultimas-rolagens.component";

type AbaFicha =
  | "FICHA" | "HABILIDADES" | "MOCHILA" | "QUEM" | "LESOES" | "ROLAGENS" | "ANOTACOES";

interface OpcaoAba {
  readonly valor: AbaFicha;
  readonly rotulo: string;
  readonly icone: IconeNome;
}

const ABAS: readonly OpcaoAba[] = [
  { valor: "FICHA", rotulo: "Ficha", icone: "visao-geral" },
  { valor: "HABILIDADES", rotulo: "Habilidades", icone: "habilidades" },
  { valor: "MOCHILA", rotulo: "Mochila", icone: "inventario" },
  { valor: "QUEM", rotulo: "Quem é", icone: "agente" },
  { valor: "LESOES", rotulo: "Lesões", icone: "machucado" },
  { valor: "ROLAGENS", rotulo: "Rolagens", icone: "d20" },
  { valor: "ANOTACOES", rotulo: "Anotações", icone: "anotacoes" },
];

/** As partes da ficha aberta, na página dela ou dentro de uma campanha. */
@Component({
  selector: "app-partes-ficha",
  imports: [
    Aba, AbaPainel, Abas, Amplificadores, Ataques, Condicoes, ContaAberta, Defesas,
    Fragmentos, Habilidades, Historia, Icone, Identidade, Inventario, JanelasJogo, Lesoes,
    NiveisHabilidades, NumerosJogo, Origem, Sanidade, Testes, TopoFicha, Turno,
    UltimasRolagens, EnergiaTurno, MochilaRapida,
  ],
  templateUrl: "./partes-ficha.component.html",
  styleUrl: "./partes-ficha.component.scss",
})
export class PartesFicha {
  /** Quem hospeda pede a aba Ficha em uma coluna só, mesmo com largura para mais. */
  readonly umaColuna = input.required<boolean>();

  protected readonly podeEditar = inject(FichaAgenteStore).podeEditar;
  /** As Anotações são só de quem pode mudar a ficha. */
  protected readonly abas = computed(
    () => ABAS.filter(({ valor }) => valor !== "ANOTACOES" || this.podeEditar()),
  );
  private readonly escolhida = signal<AbaFicha | null>(null);
  protected readonly aba = computed(() => {
    const escolhida = this.escolhida();
    return this.abas().find(({ valor }) => valor === escolhida)?.valor ?? this.abas()[0].valor;
  });
  /** Uma aba já aberta continua montada: trocar de aba não perde o que estava sendo escrito. */
  protected readonly visitadas = linkedSignal<AbaFicha, ReadonlySet<AbaFicha>>({
    source: this.aba,
    computation: (aba, antes) => new Set([...(antes?.value ?? []), aba]),
  });

  constructor() {
    inject(RegistroRolagens);
  }

  abrirAba(valor: string): void {
    this.escolhida.set(valor as AbaFicha);
  }

  /** A aba à vista continua sendo ela quando mudar quantas colunas cabem. */
  fixarAba(): void {
    this.escolhida.set(this.aba());
  }
}
