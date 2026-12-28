import { Component, computed, inject, input, linkedSignal, output, untracked } from "@angular/core";
import { CategoriaItemEnum, ItemEnum, SubtipoDanoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import {
  contarUsosItem, estaFuncionando, ITENS, type ItemAgenteDto,
} from "@contratados-rpg/shared/motores/v5/equipamento";
import { NOME_SUBTIPO_DANO } from "@contratados-rpg/shared/motores/v5/ficha";
import type { AgenteItemDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { StepInput } from "../../../../shared/ui/stepper/step-input.component";
import {
  chamarItem, InventarioAgente, nomearItem, type CamposItem,
} from "../../inventario-agente";
import { Escolha } from "../escolha/escolha.component";

const NENHUM = "NENHUM";
/** A Pochete guarda 4 itens de até 1 de peso. */
const LUGARES_POCHETE = 4;
const CAMPOS = [
  "apelido", "quantidade", "gastos", "quebrado", "duasMaos", "subtipo", "armaId", "naPochete",
  "alvos", "montado", "heranca",
] as const;

type ItemLivro = AgenteItemDto & ItemAgenteDto;
type Marca = "quebrado" | "duasMaos" | "montado" | "heranca";

/** O que se escolhe num item do livro, fora as modificações. Mostra só o que cabe a ele. */
@Component({
  selector: "app-editar-item",
  imports: [Botao, Campo, Escolha, Modal, StepInput],
  templateUrl: "./editar-item.component.html",
  styleUrls: ["../formulario-ficha.scss", "./editar-item.component.scss"],
})
export class EditarItem {
  private readonly inventario = inject(InventarioAgente);

  /** O item como está na ficha; `null` com a janela fechada. */
  readonly item = input.required<ItemLivro | null>();
  readonly fechou = output<void>();

  protected readonly rascunho = linkedSignal<string | null, ItemLivro | null>({
    source: () => this.item()?.id ?? null, computation: () => untracked(this.item),
  });

  protected readonly SUBTIPOS = [
    { valor: NENHUM, rotulo: "Escolha" },
    ...[SubtipoDanoEnum.CORTE, SubtipoDanoEnum.IMPACTO, SubtipoDanoEnum.PERFURACAO]
      .map((subtipo) => ({ valor: subtipo, rotulo: NOME_SUBTIPO_DANO[subtipo] })),
  ];
  protected readonly NENHUM = NENHUM;
  protected readonly titulo = computed(() => {
    const item = this.item();
    return item ? chamarItem(item) : "";
  });

  protected readonly vista = computed(() => {
    const item = this.rascunho();
    if (!item) return null;
    const { categoria } = ITENS[item.item];
    const usos = contarUsosItem(item) ?? 1;
    return {
      nome: nomearItem(item),
      usos,
      /** O Forjado é um só, preso ao fragmento. */
      contavel: !item.forjado,
      rotuloGastos: categoria === CategoriaItemEnum.MUNICAO ? "Cenas já gastas" : "Usos já gastos",
      marcas: this.listarMarcas(item),
      subtipo: categoria === CategoriaItemEnum.CORPO_A_CORPO
        && item.item !== ItemEnum.ACESSORIO_DE_COMBATE,
      armas: categoria !== CategoriaItemEnum.MUNICAO ? null : [
        { valor: NENHUM, rotulo: "Em nenhuma" },
        ...this.inventario.listarArmas(item.item)
          .map((arma) => ({ valor: arma.id, rotulo: chamarItem(arma) })),
      ],
      pochete: this.cabeNaPochete(item) ? Math.min(LUGARES_POCHETE, item.quantidade) : null,
      compartimentos: this.listarCompartimentos(item),
    };
  });

  protected preencher(campos: CamposItem): void {
    this.rascunho.update((atual) => atual && { ...atual, ...campos } as ItemLivro);
  }

  protected alternar({ campo, ativa }: { readonly campo: Marca; readonly ativa: boolean }): void {
    this.preencher({ [campo]: !ativa });
  }

  protected lerApelido(evento: Event): void {
    this.preencher({ apelido: (evento.target as HTMLInputElement).value });
  }

  protected escolherSubtipo(subtipo: string): void {
    this.preencher({ subtipo: subtipo === NENHUM ? null : subtipo as SubtipoDanoEnum });
  }

  protected escolherArma(arma: string): void {
    this.preencher({ armaId: arma === NENHUM ? null : arma });
  }

  /** Cada Compartimento escolhe um item da categoria dele. */
  protected escolherAlvo(categoria: CategoriaItemEnum, alvo: string): void {
    const outros = (this.rascunho()?.alvos ?? [])
      .filter((codigo) => ITENS[codigo].categoria !== categoria);
    const alvos = alvo === NENHUM ? outros : [...outros, alvo as ItemEnum];
    this.preencher({ alvos: alvos.length > 0 ? alvos : null });
  }

  protected separar(): void {
    const item = this.item();
    if (item) this.inventario.separar(item);
    this.fechou.emit();
  }

  /** Vai só o que mudou: outra pessoa pode estar mexendo no resto. */
  protected salvar(evento: Event): void {
    evento.preventDefault();
    const [antes, atual] = [this.item(), this.rascunho()];
    if (!antes || !atual) return;
    const novo = {
      ...atual,
      apelido: atual.apelido?.trim() || undefined,
      naPochete: Math.min(atual.naPochete ?? 0, atual.quantidade) || undefined,
    };
    const escrever = (item: AgenteItemDto, campo: typeof CAMPOS[number]) =>
      JSON.stringify(item[campo] || null);
    const campos = Object.fromEntries(CAMPOS
      .filter((campo) => escrever(novo, campo) !== escrever(antes, campo))
      .map((campo) => [campo, novo[campo] || null]));
    this.inventario.alterar(antes.id, campos);
    this.fechou.emit();
  }

  private listarMarcas(
    item: ItemLivro,
  ): readonly { readonly campo: Marca; readonly nome: string; readonly ativa: boolean }[] {
    const { categoria } = ITENS[item.item];
    const marcas: readonly (readonly [Marca, string, boolean])[] = [
      ["quebrado", "Quebrado", contarUsosItem(item) === null],
      ["duasMaos", "Com as duas mãos", item.item === ItemEnum.ACESSORIO_DE_COMBATE],
      ["montado", "Montado com sucata", categoria === CategoriaItemEnum.EXPLOSIVO
        && item.item !== ItemEnum.SUCATA_DE_EXPLOSIVOS],
      ["heranca", "Item de herança", contarUsosItem(item) === null && !item.forjado],
    ];
    return marcas.filter(([campo, , cabe]) => cabe || item[campo])
      .map(([campo, nome]) => ({ campo, nome, ativa: Boolean(item[campo]) }));
  }

  private cabeNaPochete(item: ItemLivro): boolean {
    if ((item.naPochete ?? 0) > 0) return true;
    const temPochete = this.inventario.doLivro().some((outro) =>
      outro.item === ItemEnum.POCHETE && estaFuncionando(outro));
    return temPochete && item.item !== ItemEnum.POCHETE && this.inventario.pesar(item).total <= 1;
  }

  private listarCompartimentos({ alvos, modificacoes }: ItemLivro) {
    const carregados = new Set(this.inventario.doLivro().map(({ item }) => item));
    return ([
      ["COMPARTIMENTO_MEDICO", CategoriaItemEnum.MEDICINAL, "Compartimento Médico"],
      ["COMPARTIMENTO_OPERACIONAL", CategoriaItemEnum.OPERACIONAL, "Compartimento Operacional"],
    ] as const).filter(([modificacao]) => modificacoes[modificacao])
      .map(([, categoria, rotulo]) => ({
        categoria, rotulo,
        valor: alvos?.find((alvo) => ITENS[alvo].categoria === categoria) ?? NENHUM,
        opcoes: [
          { valor: NENHUM, rotulo: "Nenhum item" },
          ...Object.values(ItemEnum)
            .filter((codigo) => ITENS[codigo].categoria === categoria && ITENS[codigo].peso >= 1)
            .map((codigo) => ({
              valor: codigo,
              rotulo: ITENS[codigo].nome + (carregados.has(codigo) ? " (na ficha)" : ""),
            })),
        ],
      }));
  }
}
