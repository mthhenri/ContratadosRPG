import { Component, computed, effect, inject, input, output, signal } from "@angular/core";
import { ATRIBUTOS, NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import {
  AlcanceEnum, AtributoEnum, SubtipoDanoEnum, TipoDanoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import type { TipoDanoCompletoDto } from "@contratados-rpg/shared/motores/v5/equipamento";
import { NOME_ALCANCE, nomearTipoDano } from "@contratados-rpg/shared/motores/v5/ficha";
import type { AgenteItemDto, ItemPersonalizadoDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { StepInput } from "../../../../shared/ui/stepper/step-input.component";
import { InventarioAgente } from "../../inventario-agente";
import { BonusMesa } from "../bonus-mesa/bonus-mesa.component";
import { Escolha } from "../escolha/escolha.component";

type AtaqueMesa = NonNullable<ItemPersonalizadoDto["ataque"]>;

/** O que o formulário abre: um item que já existe ou um novo, sem código. */
export type RascunhoItem = Pick<AgenteItemDto, "quantidade" | "quebrado"> & {
  readonly id: string | null; readonly personalizado: ItemPersonalizadoDto;
};

export function criarRascunhoItem(): RascunhoItem {
  return {
    id: null, quantidade: 1, personalizado: { nome: "", texto: "", peso: 1, custo: 0, bonus: [] },
  };
}

const SEM_TIPO = "SEM_TIPO";
const { CORTE, IMPACTO, PERFURACAO, ...DO_QUIMICO } = SubtipoDanoEnum;
const TIPOS: readonly TipoDanoCompletoDto[] = [
  ...Object.values(TipoDanoEnum).map((tipo) => ({ tipo })),
  ...[CORTE, IMPACTO, PERFURACAO].map((subtipo) => ({ tipo: TipoDanoEnum.FISICO, subtipo })),
  ...Object.values(DO_QUIMICO).map((subtipo) => ({ tipo: TipoDanoEnum.QUIMICO, subtipo })),
];
const ATAQUE_NOVO: AtaqueMesa = {
  atributo: AtributoEnum.LUTA, dano: { dados: [{ quantidade: 1, faces: 6 }], fixo: 0 },
  tipo: { tipo: TipoDanoEnum.FISICO }, alcance: AlcanceEnum.CORPO_A_CORPO,
};

/** O formulário de um item inventado na mesa. */
@Component({
  selector: "app-item-mesa",
  imports: [BonusMesa, Botao, Campo, Escolha, Modal, StepInput],
  templateUrl: "./item-mesa.component.html",
  styleUrl: "../formulario-ficha.scss",
})
export class ItemMesa {
  private readonly inventario = inject(InventarioAgente);

  readonly inicial = input.required<RascunhoItem | null>();
  readonly fechou = output<void>();

  protected readonly rascunho = signal<RascunhoItem | null>(null);
  protected readonly dado = computed(() =>
    this.rascunho()?.personalizado.ataque?.dano.dados[0] ?? { quantidade: 0, faces: 6 });
  protected readonly tipo = computed(() => {
    const tipo = this.rascunho()?.personalizado.ataque?.tipo;
    return tipo ? nomearTipoDano(tipo) : SEM_TIPO;
  });

  protected readonly ATRIBUTOS = ATRIBUTOS.map((atributo) =>
    ({ valor: atributo, rotulo: NOME_ATRIBUTO[atributo] }));
  protected readonly ALCANCES = Object.values(AlcanceEnum).map((alcance) =>
    ({ valor: alcance, rotulo: NOME_ALCANCE[alcance] }));
  protected readonly FACES = [4, 6, 8, 10, 12, 20].map((faces) =>
    ({ valor: String(faces), rotulo: `D${faces}` }));
  protected readonly TIPOS = [
    { valor: SEM_TIPO, rotulo: "Sem tipo" },
    ...TIPOS.map(nomearTipoDano).map((nome) => ({ valor: nome, rotulo: nome })),
  ];

  constructor() {
    effect(() => this.rascunho.set(this.inicial()));
  }

  protected mudar(campos: Partial<Pick<RascunhoItem, "quantidade" | "quebrado">>): void {
    this.rascunho.update((atual) => atual && { ...atual, ...campos });
  }

  protected preencher(campos: Partial<ItemPersonalizadoDto>): void {
    this.rascunho.update((atual) =>
      atual && { ...atual, personalizado: { ...atual.personalizado, ...campos } });
  }

  protected ler(campo: "nome" | "texto", evento: Event): void {
    this.preencher({ [campo]: (evento.target as HTMLInputElement | HTMLTextAreaElement).value });
  }

  protected lerPeso(evento: Event): void {
    const peso = Number((evento.target as HTMLInputElement).value.replace(",", "."));
    if (Number.isFinite(peso)) {
      this.preencher({ peso: Math.min(999, Math.max(0, Math.round(peso * 10) / 10)) });
    }
  }

  protected alternarAtaque(): void {
    const { ataque } = this.rascunho()?.personalizado ?? {};
    this.preencher({ ataque: ataque ? undefined : ATAQUE_NOVO });
  }

  protected mudarAtaque(campos: Partial<AtaqueMesa>): void {
    const { ataque } = this.rascunho()?.personalizado ?? {};
    if (ataque) this.preencher({ ataque: { ...ataque, ...campos } });
  }

  protected escolherAtributo(atributo: string): void {
    this.mudarAtaque({ atributo: atributo as AtributoEnum });
  }

  protected escolherAlcance(alcance: string): void {
    this.mudarAtaque({ alcance: alcance as AlcanceEnum });
  }

  protected escolherTipo(nome: string): void {
    this.mudarAtaque({ tipo: TIPOS.find((tipo) => nomearTipoDano(tipo) === nome) ?? null });
  }

  /** Um dado só; os outros que o item já tiver ficam. */
  protected mudarDado(campos: Partial<{ quantidade: number; faces: number }>): void {
    const dano = this.rascunho()?.personalizado.ataque?.dano;
    if (!dano) return;
    const dado = { ...this.dado(), ...campos };
    this.mudarAtaque({
      dano: { ...dano, dados: [...(dado.quantidade > 0 ? [dado] : []), ...dano.dados.slice(1)] },
    });
  }

  protected mudarFixo(fixo: number): void {
    const dano = this.rascunho()?.personalizado.ataque?.dano;
    if (dano) this.mudarAtaque({ dano: { ...dano, fixo } });
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    const rascunho = this.rascunho();
    if (!rascunho?.personalizado.nome.trim()) return;
    const { id, quantidade, quebrado } = rascunho;
    const { ataque, nome, texto, ...resto } = rascunho.personalizado;
    this.inventario.salvarPersonalizado(id, {
      ...resto, nome: nome.trim(), texto: texto.trim(), ...(ataque && { ataque }),
    }, { quantidade, quebrado: quebrado || null });
    this.fechou.emit();
  }
}
