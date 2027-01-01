import { Component, computed, inject, signal } from "@angular/core";
import type { AgenteRolagemSalvaDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { MenuAcoes, type MenuAcoesItem } from "../../../../shared/ui/menu-acoes/menu-acoes.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { criarCodigo, JogoAgente, MAXIMO_SALVAS } from "../../jogo-agente";
import { ItemLista } from "../item-lista/item-lista.component";

const PARTE = "escolhas.rolagensSalvas";

/** O que o agente rola sempre, guardado com um nome. */
@Component({
  selector: "app-rolagens-salvas",
  imports: [Botao, Cartao, EstadoVazio, ItemLista, MenuAcoes],
  templateUrl: "./rolagens-salvas.component.html",
  styleUrls: ["../formulario-ficha.scss", "./rolagens-salvas.component.scss"],
})
export class RolagensSalvas {
  private readonly store = inject(FichaAgenteStore);
  protected readonly jogo = inject(JogoAgente);

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly salvas = computed(() => this.store.ficha()?.escolhas.rolagensSalvas ?? []);
  protected readonly cheio = computed(() => this.salvas().length >= MAXIMO_SALVAS);
  /** A combinação que não se leu, e por quê. */
  protected readonly falha = signal("");

  protected readonly ACOES: readonly MenuAcoesItem[] = [
    { id: "editar", rotulo: "Editar" },
    { id: "duplicar", rotulo: "Duplicar" },
    { id: "remover", rotulo: "Remover", perigo: true, confirmar: true },
  ];

  protected rolar({ nome, expressao }: AgenteRolagemSalvaDto): void {
    const motivo = this.jogo.rolarFormulaLivre(nome, expressao);
    this.falha.set(motivo && `${nome}: ${motivo}`);
  }

  protected agir(acao: string, salva: AgenteRolagemSalvaDto): void {
    if (acao === "editar") this.jogo.montarCombinacao(salva);
    if (acao === "remover") this.store.mudar({ tipo: "TIRAR", parte: PARTE, id: salva.id });
    if (acao === "duplicar" && !this.cheio()) {
      this.por({ ...salva, id: criarCodigo(), nome: `${salva.nome}, cópia` });
    }
  }

  private por(elemento: AgenteRolagemSalvaDto): void {
    this.store.mudar({ tipo: "POR", parte: PARTE, elemento });
  }
}
