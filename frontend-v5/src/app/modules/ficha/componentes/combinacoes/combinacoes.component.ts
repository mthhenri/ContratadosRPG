import { Component, computed, inject, signal } from "@angular/core";
import type { AgenteCombinacaoDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { MenuAcoes, type MenuAcoesItem } from "../../../../shared/ui/menu-acoes/menu-acoes.component";
import { CombinacoesAgente } from "../../combinacoes-agente";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { criarCodigo } from "../../jogo-agente";
import { EditarCombinacao, type RascunhoCombinacao } from "../editar-combinacao/editar-combinacao.component";
import { PassosCombinacao } from "../passos-combinacao/passos-combinacao.component";

/** O que o agente faz sempre, guardado com um nome e feito passo a passo. */
@Component({
  selector: "app-combinacoes",
  imports: [
    Botao, Cartao, EditarCombinacao, EstadoVazio, Icone, MenuAcoes, PassosCombinacao,
  ],
  templateUrl: "./combinacoes.component.html",
  styleUrl: "./combinacoes.component.scss",
})
export class Combinacoes {
  private readonly store = inject(FichaAgenteStore);
  protected readonly combinacoes = inject(CombinacoesAgente);

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly rascunho = signal<RascunhoCombinacao | null>(null);

  protected readonly linhas = computed(() => this.combinacoes.lista().map((combinacao) => ({
    combinacao,
    custo: combinacao.passos
      .reduce((soma, passo) => soma + this.combinacoes.descrever(passo).custo, 0),
  })));

  protected readonly ACOES: readonly MenuAcoesItem[] = [
    { id: "editar", rotulo: "Editar" },
    { id: "duplicar", rotulo: "Duplicar" },
    { id: "remover", rotulo: "Remover", perigo: true, confirmar: true },
  ];

  protected nova(): void {
    this.rascunho.set({ id: null, nome: "", passos: [] });
  }

  protected agir(acao: string, combinacao: AgenteCombinacaoDto): void {
    if (acao === "editar") this.rascunho.set(combinacao);
    if (acao === "remover") this.combinacoes.tirar(combinacao.id);
    if (acao === "duplicar" && !this.combinacoes.cheio()) {
      this.combinacoes.guardar({
        ...combinacao, id: criarCodigo(), nome: `${combinacao.nome}, cópia`,
      });
    }
  }
}
