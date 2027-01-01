import { Component, computed, inject, signal } from "@angular/core";
import { ATRIBUTOS, NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import { AtributoEnum, TipoDanoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { NOME_TIPO_DANO } from "@contratados-rpg/shared/motores/v5/ficha";
import type { ComCodigoDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import {
  validarMutacoes,
  type MutacaoDto,
} from "@contratados-rpg/shared/motores/v5/habilidades";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { Escolha } from "../escolha/escolha.component";
import { ConfirmarClique } from "../../../../shared/ui/confirmar-clique/confirmar-clique.directive";

const PARTE = "escolhas.mutacoes";
const NOVAS: Readonly<Record<MutacaoDto["tipo"], MutacaoDto>> = {
  MENTE: { tipo: "MENTE", ganho: AtributoEnum.DESTREZA, perda: AtributoEnum.FORCA },
  CORPO: { tipo: "CORPO", ganho: TipoDanoEnum.FISICO, perda: TipoDanoEnum.EXPLOSAO },
};

/** As mutações do Mutável, que o Híbrido escolhe no início da missão. */
@Component({
  selector: "app-mutacoes",
  imports: [AvisoFicha, Botao, BotaoIcone, Escolha, Icone, Modal, ConfirmarClique],
  templateUrl: "./mutacoes.component.html",
  styleUrls: ["../formulario-ficha.scss", "./mutacoes.component.scss"],
})
export class Mutacoes {
  private readonly store = inject(FichaAgenteStore);

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly TIPOS = [
    { valor: "MENTE", rotulo: "Mente" }, { valor: "CORPO", rotulo: "Corpo" },
  ];
  private readonly mutacoes = computed(() => this.store.ficha()?.escolhas.mutacoes ?? []);
  protected readonly problemas = computed(() => validarMutacoes(this.mutacoes()));
  protected readonly linhas = computed(() => {
    const vigor = Math.max(0, (this.store.agente()?.atributos.VIGOR ?? 0) * 2);
    return this.mutacoes().map((mutacao) => ({ id: mutacao.id, texto: escrever(mutacao, vigor) }));
  });

  protected readonly rascunho = signal<MutacaoDto | null>(null);
  protected readonly alvos = computed(() => (this.rascunho()?.tipo === "CORPO"
    ? Object.values(TipoDanoEnum).map((tipo) => ({ valor: tipo, rotulo: NOME_TIPO_DANO[tipo] }))
    : ATRIBUTOS.map((atributo) => ({ valor: atributo, rotulo: NOME_ATRIBUTO[atributo] }))));

  protected abrir(): void {
    this.rascunho.set(NOVAS.MENTE);
  }

  protected escolherTipo(tipo: string): void {
    this.rascunho.set(NOVAS[tipo as MutacaoDto["tipo"]]);
  }

  protected escolherAlvo(lado: "ganho" | "perda", alvo: string): void {
    this.rascunho.update((atual) => atual && { ...atual, [lado]: alvo } as MutacaoDto);
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    const rascunho = this.rascunho();
    if (!rascunho) return;
    const elemento: ComCodigoDto & MutacaoDto = { id: crypto.randomUUID(), ...rascunho };
    this.store.mudar({ tipo: "POR", parte: PARTE, elemento });
    this.rascunho.set(null);
  }

  protected tirar(id: string): void {
    this.store.mudar({ tipo: "TIRAR", parte: PARTE, id });
  }
}

function escrever(mutacao: MutacaoDto, valor: number): string {
  return mutacao.tipo === "MENTE"
    ? `Mente: +1 dado em ${NOME_ATRIBUTO[mutacao.ganho]}, −1 em ${NOME_ATRIBUTO[mutacao.perda]}`
    : `Corpo: resistência ${valor} a ${NOME_TIPO_DANO[mutacao.ganho]}, `
      + `Fraqueza ${valor} a ${NOME_TIPO_DANO[mutacao.perda]}`;
}
