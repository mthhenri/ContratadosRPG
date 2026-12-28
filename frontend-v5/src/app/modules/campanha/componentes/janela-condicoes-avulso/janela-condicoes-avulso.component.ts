import { Component, computed, inject, input, output, signal } from "@angular/core";
import { ehCondicaoDeDano } from "@contratados-rpg/shared/motores/v5/dano";
import { CondicaoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { CONDICOES } from "@contratados-rpg/shared/motores/v5/estado";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { Escolha } from "../../../ficha/componentes/escolha/escolha.component";
import { ItemLista } from "../../../ficha/componentes/item-lista/item-lista.component";
import { Passo } from "../../../ficha/componentes/passo/passo.component";
import { CombateDaCampanha } from "../../combate-da-campanha";
import { CombateService } from "../../combate.service";
import { descreverCondicao } from "../../descrever-condicao";
import type { Combatente } from "../../ler-combate";

const FACES = [3, 4, 6, 8, 10, 12, 20].map((faces) => ({
  valor: String(faces), rotulo: `1D${faces}`,
}));
/** A Vida e a carga do agente é que põem estas. */
const SO_DO_AGENTE: ReadonlySet<CondicaoEnum> = new Set([
  CondicaoEnum.MACHUCADO, CondicaoEnum.SOBRECARREGADO, CondicaoEnum.MORRENDO,
]);
const OPCOES = Object.values(CondicaoEnum)
  .filter((condicao) => !SO_DO_AGENTE.has(condicao))
  .map((condicao) => ({ valor: condicao, rotulo: CONDICOES[condicao].nome }))
  .sort((uma, outra) => uma.rotulo.localeCompare(outra.rotulo, "pt-BR"));
const TURNOS_DE_DANO = 3;

/** As condições de um inimigo sem ficha: tirar, e pôr uma do livro. */
@Component({
  selector: "app-janela-condicoes-avulso",
  imports: [Botao, Escolha, ItemLista, Modal, Passo],
  templateUrl: "./janela-condicoes-avulso.component.html",
  styleUrl: "../../../ficha/componentes/formulario-ficha.scss",
  styles: ".condicoes { display: flex; flex-direction: column; margin: 0; padding: 0; }",
})
export class JanelaCondicoesAvulso {
  private readonly servico = inject(CombateService);
  private readonly estado = inject(CombateDaCampanha);

  readonly combatente = input.required<Combatente>();
  readonly fechou = output<void>();

  protected readonly FACES = FACES;
  protected readonly OPCOES = OPCOES;
  protected readonly emOperacao = this.estado.emOperacao;
  protected readonly linhas = computed(() => this.combatente().condicoes.map((condicao) => ({
    nome: condicao.nome,
    etiqueta: descreverCondicao(condicao).split(", ").slice(1).join(", ") || "até alguém tirar",
    efeito: CONDICOES[condicao.condicao as CondicaoEnum]?.efeito ?? "",
  })));

  protected readonly escolhida = signal<CondicaoEnum | null>(null);
  protected readonly faces = signal(6);
  protected readonly acumulos = signal(1);
  /** 0 é até alguém tirar. */
  protected readonly turnos = signal(0);
  protected readonly deDano = computed(() => {
    const escolhida = this.escolhida();
    return escolhida !== null && ehCondicaoDeDano(escolhida);
  });
  protected readonly efeito = computed(() => {
    const escolhida = this.escolhida();
    return escolhida ? CONDICOES[escolhida].efeito : "";
  });

  protected escolher(valor: string): void {
    this.escolhida.set(valor as CondicaoEnum);
    this.turnos.set(this.deDano() ? TURNOS_DE_DANO : 0);
  }

  protected lerFaces(valor: string): void {
    this.faces.set(Number(valor));
  }

  protected por(): void {
    const condicao = this.escolhida();
    if (!condicao) return;
    this.estado.mudar(() => this.servico.porCondicao(this.combatente().id, {
      nome: CONDICOES[condicao].nome, condicao, perdeTurno: false,
      rodadasRestantes: this.turnos() || null,
      ...(this.deDano() && { acumulos: this.acumulos(), faces: this.faces() }),
    }), () => this.escolhida.set(null));
  }

  protected tirar(nome: string): void {
    this.estado.mudar(() => this.servico.tirarCondicao(this.combatente().id, nome));
  }
}
