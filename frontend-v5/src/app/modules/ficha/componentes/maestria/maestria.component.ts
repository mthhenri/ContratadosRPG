import { Component, computed, inject, signal } from "@angular/core";
import { NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import { MaestriaEnum, type CondicaoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { CONDICOES } from "@contratados-rpg/shared/motores/v5/estado";
import {
  CONDICOES_ORGANISMO_TEIMOSO,
  MAESTRIAS,
  validarMaestria,
} from "@contratados-rpg/shared/motores/v5/maestrias";
import { TEXTOS_MAESTRIAS } from "@contratados-rpg/shared/motores/v5/textos";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { Escolha } from "../escolha/escolha.component";
import { GrupoLista } from "../grupo-lista/grupo-lista.component";
import { ItemLista } from "../item-lista/item-lista.component";
import { TextoRegra } from "../texto-regra/texto-regra.component";

/** A Maestria do agente: uma só, passiva, de um atributo com 6. */
@Component({
  selector: "app-maestria",
  imports: [AvisoFicha, Botao, Escolha, GrupoLista, ItemLista, Modal, TextoRegra],
  templateUrl: "./maestria.component.html",
  styleUrls: ["../formulario-ficha.scss", "./maestria.component.scss"],
})
export class Maestria {
  private readonly store = inject(FichaAgenteStore);

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly escolhendo = signal(false);
  protected readonly CONDICOES = CONDICOES_ORGANISMO_TEIMOSO
    .map((condicao) => ({ valor: condicao, rotulo: CONDICOES[condicao].nome }));

  protected readonly atual = computed(() => {
    const escolhas = this.store.ficha()?.escolhas;
    if (!escolhas?.maestria) return null;
    const { maestria, condicaoMaestria } = escolhas;
    const { nome, atributo } = MAESTRIAS[maestria];
    const teimoso = maestria === MaestriaEnum.ORGANISMO_TEIMOSO;
    return {
      nome,
      etiqueta: NOME_ATRIBUTO[atributo],
      texto: TEXTOS_MAESTRIAS[maestria],
      teimoso,
      condicao: condicaoMaestria ?? "",
      imune: teimoso && condicaoMaestria ? CONDICOES[condicaoMaestria].nome : "",
    };
  });
  protected readonly avisos = computed(() => {
    const escolhas = this.store.ficha()?.escolhas;
    if (!escolhas?.maestria) return "";
    const { atributos, maestria } = escolhas;
    return validarMaestria({ maestria, atributos }).join(" ");
  });
  /** As que o agente pode ter agora vêm primeiro. */
  protected readonly opcoes = computed(() => {
    const escolhas = this.store.ficha()?.escolhas;
    if (!escolhas || !this.escolhendo()) return [];
    return Object.values(MaestriaEnum).map((maestria) => ({
      maestria,
      nome: MAESTRIAS[maestria].nome,
      etiqueta: NOME_ATRIBUTO[MAESTRIAS[maestria].atributo],
      texto: TEXTOS_MAESTRIAS[maestria],
      escolhida: maestria === escolhas.maestria,
      problema: validarMaestria({ maestria, atributos: escolhas.atributos })[0] ?? "",
    })).sort((uma, outra) => Number(!!uma.problema) - Number(!!outra.problema));
  });

  protected escolher(maestria: MaestriaEnum): void {
    this.definir(maestria);
    this.escolhendo.set(false);
  }

  protected tirar(): void {
    this.definir(null);
  }

  protected escolherCondicao(condicao: string): void {
    this.store.mudar({
      tipo: "DEFINIR", parte: "escolhas.condicaoMaestria", valor: condicao as CondicaoEnum,
    });
  }

  private definir(maestria: MaestriaEnum | null): void {
    this.store.mudar(
      { tipo: "DEFINIR", parte: "escolhas.maestria", valor: maestria },
      { tipo: "DEFINIR", parte: "escolhas.condicaoMaestria", valor: null },
    );
  }
}
