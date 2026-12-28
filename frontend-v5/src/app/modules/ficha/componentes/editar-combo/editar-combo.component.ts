import { Component, computed, inject, input, linkedSignal, output } from "@angular/core";
import { MomentoHabilidadeEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type { AgenteComboDto, AgenteGolpeDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import { cabeNoAtaque } from "@contratados-rpg/shared/motores/v5/habilidades";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { listarAtaques, montarAtaque } from "../../ataques-agente";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { InventarioAgente } from "../../inventario-agente";
import { criarCodigo, JogoAgente } from "../../jogo-agente";
import type { HabilidadeUsavel } from "../../usos-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { Escolha } from "../escolha/escolha.component";
import { Marcas } from "../marcas/marcas.component";

const SOCO = "SOCO";
const ARREMESSO = "ARREMESSO:";
const MAXIMO_DE_GOLPES = 10;
const ANTES_DE_ROLAR: readonly (MomentoHabilidadeEnum | null)[] = [
  MomentoHabilidadeEnum.PREPARACAO, MomentoHabilidadeEnum.INTENSIFICACAO,
];

/** Uma sequência de golpes: com o que é cada um e as habilidades que já entram marcadas. */
@Component({
  selector: "app-editar-combo",
  imports: [AvisoFicha, Botao, Campo, Escolha, Marcas, Modal],
  templateUrl: "./editar-combo.component.html",
  styleUrl: "../formulario-ficha.scss",
})
export class EditarCombo {
  private readonly store = inject(FichaAgenteStore);
  private readonly inventario = inject(InventarioAgente);
  private readonly jogo = inject(JogoAgente);

  /** O combo aberto, com `id` nulo quando ele é novo; `null` com a janela fechada. */
  readonly inicial = input.required<
    (Omit<AgenteComboDto, "id"> & { readonly id: string | null }) | null
  >();
  readonly fechou = output<void>();

  protected readonly nome = linkedSignal(() => this.inicial()?.nome ?? "");
  protected readonly golpes = linkedSignal<readonly AgenteGolpeDto[]>(() => {
    const golpes = this.inicial()?.golpes ?? [];
    return golpes.length > 0 ? golpes : [{ id: criarCodigo(), habilidades: [] }];
  });

  protected readonly armas = computed(() => listarAtaques(this.inventario.itens())
    .map((opcao) => ({ valor: this.codificar(opcao), rotulo: opcao.nome })));
  protected readonly linhas = computed(() => this.golpes().map((golpe, indice) => {
    const marcadas = new Set<string>(golpe.habilidades.map(({ habilidade }) => habilidade));
    return {
      id: golpe.id, rotulo: `Golpe ${indice + 1}`, valor: this.codificar(golpe),
      habilidades: this.jogo.usaveis()
        .filter((usavel) => this.cabe(golpe, usavel))
        .map(({ codigo, custo, nome }) => ({
          codigo, rotulo: custo ? `${nome} (${custo} E)` : nome, ligado: marcadas.has(codigo),
        })),
    };
  }));
  protected readonly custo = computed(() => {
    const usaveis = this.jogo.usaveis();
    return this.golpes().flatMap(({ habilidades }) => habilidades).reduce((soma, { habilidade }) =>
      soma + (usaveis.find(({ codigo }) => codigo === habilidade)?.custo ?? 0), 0);
  });
  protected readonly aviso = computed(() => {
    const limite = this.store.agente()?.limiteGasto.total ?? 0;
    const usadas = this.golpes().flatMap(({ habilidades }) =>
      habilidades.map(({ habilidade }) => habilidade));
    return [
      this.custo() > limite && `Custa ${this.custo()} E, e o limite de gasto do turno é ${limite}.`,
      new Set(usadas).size < usadas.length
        && "A mesma habilidade só vale uma vez por turno, e aparece em mais de um golpe.",
    ].filter(Boolean).join(" ");
  });
  protected readonly cabeMais = computed(() => this.golpes().length < MAXIMO_DE_GOLPES);

  protected lerNome(evento: Event): void {
    this.nome.set((evento.target as HTMLInputElement).value);
  }

  protected escolherArma(id: string, valor: string): void {
    const itemId = valor === SOCO ? {} : valor.startsWith(ARREMESSO)
      ? { itemId: valor.slice(ARREMESSO.length), arremesso: true } : { itemId: valor };
    this.golpes.update((golpes) => golpes.map((golpe) => (golpe.id === id
      ? { id, habilidades: golpe.habilidades, ...itemId } : golpe)));
  }

  protected alternar(id: string, codigo: string): void {
    this.golpes.update((golpes) => golpes.map((golpe) => {
      if (golpe.id !== id) return golpe;
      const sem = golpe.habilidades.filter(({ habilidade }) => habilidade !== codigo);
      const { habilidade } = this.jogo.usaveis().find((usavel) => usavel.codigo === codigo)!;
      return {
        ...golpe, habilidades: sem.length < golpe.habilidades.length || !habilidade
          ? sem : [...sem, { habilidade }],
      };
    }));
  }

  protected somarGolpe(): void {
    this.golpes.update((golpes) => {
      const { arremesso, itemId } = golpes.at(-1)!;
      return [...golpes, {
        id: criarCodigo(), habilidades: [], ...(itemId && { itemId }),
        ...(arremesso && { arremesso }),
      }];
    });
  }

  protected tirarGolpe(): void {
    this.golpes.update((golpes) => golpes.slice(0, -1));
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    const inicial = this.inicial();
    const nome = this.nome().trim();
    if (!inicial || !nome) return;
    const golpes = this.golpes();
    const parte = "escolhas.combos";
    this.store.mudar(inicial.id === null
      ? { tipo: "POR", parte, elemento: { id: criarCodigo(), nome, golpes } as AgenteComboDto }
      : { tipo: "ALTERAR", parte, id: inicial.id, campos: { nome, golpes } });
    this.fechou.emit();
  }

  /** Só o que se escolhe antes de rolar: o resto depende do que sair nos dados. */
  private cabe({ arremesso, itemId }: AgenteGolpeDto, { habilidade, momento }: HabilidadeUsavel) {
    const [entrada, calculado] = [this.store.entrada(), this.store.agente()];
    if (!habilidade || !entrada || !calculado || !ANTES_DE_ROLAR.includes(momento)) return false;
    const ataque = montarAtaque({
      entrada, calculado, itens: this.inventario.itens(), itemId, arremesso, usadas: [],
    });
    return ataque !== null && !ataque.torreta && cabeNoAtaque(habilidade, {
      ...ataque, atributo: ataque.teste.atributo, furtivo: true, critico: true,
    });
  }

  private codificar({ arremesso, itemId }: Pick<AgenteGolpeDto, "arremesso" | "itemId">): string {
    if (!itemId) return SOCO;
    return arremesso ? ARREMESSO + itemId : itemId;
  }
}
