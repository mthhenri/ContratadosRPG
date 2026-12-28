import { Component, computed, inject, signal } from "@angular/core";
import { escreverFormula } from "@contratados-rpg/shared/motores/v5/comum";
import { HABILIDADES } from "@contratados-rpg/shared/motores/v5/habilidades";
import type { AgenteComboDto, AgenteGolpeDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { listarAtaques, montarAtaque, type OpcaoAtaque } from "../../ataques-agente";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { InventarioAgente } from "../../inventario-agente";
import { JogoAgente } from "../../jogo-agente";
import { escreverTipoDano } from "../../tipos-dano";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { EditarCombo } from "../editar-combo/editar-combo.component";
import { GrupoLista } from "../grupo-lista/grupo-lista.component";
import { ItemLista } from "../item-lista/item-lista.component";

/** Um combo novo ainda não tem código. */
export type RascunhoCombo = Omit<AgenteComboDto, "id"> & { readonly id: string | null };

/** Com o que o agente ataca agora e as sequências de golpes que ele guardou. */
@Component({
  selector: "app-ataques",
  imports: [AvisoFicha, Botao, Cartao, EditarCombo, GrupoLista, ItemLista],
  templateUrl: "./ataques.component.html",
  styleUrls: ["../formulario-ficha.scss", "../rolagens.scss"],
})
export class Ataques {
  private readonly store = inject(FichaAgenteStore);
  private readonly inventario = inject(InventarioAgente);
  private readonly jogo = inject(JogoAgente);

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly rascunho = signal<RascunhoCombo | null>(null);

  private readonly opcoes = computed(() => listarAtaques(this.inventario.itens()));
  protected readonly impedido = computed(() =>
    this.store.agente()?.restricoes.podeAtacar === false);
  protected readonly grupos = computed(() => ([
    { titulo: "Em mãos", marca: "acento" as const, grupo: "ARMA" },
    { titulo: "Explosivos", marca: "aviso" as const, grupo: "EXPLOSIVO" },
  ]).map(({ grupo, ...cabecalho }) => ({
    ...cabecalho,
    linhas: this.opcoes().filter((opcao) => opcao.grupo === grupo)
      .map((opcao) => ({ opcao, ...this.descrever(opcao) })),
  })).filter(({ linhas }) => linhas.length > 0));

  protected readonly combos = computed(() => {
    const conhecidas = this.jogo.conhecidas();
    return (this.store.ficha()?.escolhas.combos ?? []).map((combo) => {
      const golpes = combo.golpes.map((golpe) => ({ golpe, opcao: this.achar(golpe) }));
      const esquecidas = [...new Set(combo.golpes.flatMap(({ habilidades }) => habilidades)
        .map(({ habilidade }) => habilidade))].filter((codigo) => !conhecidas.has(codigo))
        .map((codigo) => HABILIDADES[codigo].nome);
      return {
        combo,
        texto: golpes.map(({ golpe, opcao }) => [
          opcao?.nome ?? "Item que não está em mãos",
          ...golpe.habilidades.map(({ habilidade }) => HABILIDADES[habilidade].nome),
        ].join(" + ")).join(", depois "),
        falta: [
          golpes.some(({ opcao }) => !opcao) && "Uma arma deste combo não está em mãos.",
          esquecidas.length > 0 && `O agente não tem mais: ${esquecidas.join(", ")}.`,
        ].filter(Boolean).join(" "),
        pode: golpes.every(({ opcao }) => opcao),
      };
    });
  });

  protected atacar({ arremesso, itemId }: OpcaoAtaque): void {
    this.jogo.abrir({ janela: "ATAQUE", itemId, arremesso, habilidades: [] });
  }

  protected usar({ golpes: [primeiro, ...depois] }: AgenteComboDto): void {
    this.jogo.abrir({ janela: "ATAQUE", ...primeiro, depois });
  }

  protected tirar({ id }: AgenteComboDto): void {
    this.store.mudar({ tipo: "TIRAR", parte: "escolhas.combos", id });
  }

  private achar({ arremesso, itemId }: AgenteGolpeDto): OpcaoAtaque | null {
    return this.opcoes().find((opcao) => opcao.itemId === itemId
      && Boolean(opcao.arremesso) === Boolean(arremesso)) ?? null;
  }

  private descrever({ arremesso, itemId }: OpcaoAtaque) {
    const [entrada, calculado] = [this.store.entrada(), this.store.agente()];
    const ataque = entrada && calculado && montarAtaque({
      entrada, calculado, itens: this.inventario.itens(), itemId, arremesso, usadas: [],
    });
    const { dano } = ataque || { dano: null };
    const tipo = dano?.troca && !dano.tipo ? null : dano?.tipo;
    return {
      dano: dano
        ? `Dano ${escreverFormula(dano.formula)}${tipo ? ` ${escreverTipoDano(tipo)}` : ""}` : "",
      etiqueta: ataque?.notas.join(", ") ?? "",
    };
  }
}
