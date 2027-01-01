import { Component, computed, inject, signal } from "@angular/core";
import { ehCondicaoDeDano } from "@contratados-rpg/shared/motores/v5/dano";
import {
  CondicaoEnum, MaestriaEnum, TipoDanoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import { NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import { CONDICOES, GRUPOS_CONDICOES } from "@contratados-rpg/shared/motores/v5/estado";
import { NOME_TIPO_DANO } from "@contratados-rpg/shared/motores/v5/ficha";
import type { AgenteCondicaoDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { SegmentadoItem } from "../../../../shared/ui/segmentado/segmentado-item.component";
import { Segmentado } from "../../../../shared/ui/segmentado/segmentado.component";
import { StepInput } from "../../../../shared/ui/stepper/step-input.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { Escolha } from "../escolha/escolha.component";
import { ItemLista } from "../item-lista/item-lista.component";
import { PainelLista } from "../painel-lista/painel-lista.component";

type CondicaoSofrida = AgenteCondicaoDto["condicao"];

const FACES = [3, 4, 6, 8, 10, 12, 20].map((faces) => ({
  valor: String(faces), rotulo: `1D${faces}`,
}));
const TIPOS_DANO = Object.values(TipoDanoEnum)
  .map((tipo) => ({ valor: tipo, rotulo: NOME_TIPO_DANO[tipo] }));
/** Estas a ficha põe e tira sozinha, ou têm o próprio lugar na Saúde. */
const FORA_DA_ESCOLHA: readonly CondicaoEnum[] = [
  CondicaoEnum.MACHUCADO, CondicaoEnum.SOBRECARREGADO, CondicaoEnum.MORRENDO,
];

/** Os atributos do teste dela, ou vazio quando não há teste. */
function nomearTeste(condicao: CondicaoEnum): string {
  return CONDICOES[condicao].resiste.map((atributo) => NOME_ATRIBUTO[atributo]).join(" ou ");
}

/**
 * As condições do agente. As que o jogador pôs podem mudar e sair; as que vêm de outra, ou da
 * própria ficha, aparecem com a causa.
 */
@Component({
  selector: "app-condicoes",
  imports: [
    AvisoFicha, Botao, Campo, Escolha, Icone, ItemLista, Modal, PainelLista, Segmentado,
    SegmentadoItem, StepInput,
  ],
  templateUrl: "./condicoes.component.html",
  styleUrls: ["../formulario-ficha.scss", "./condicoes.component.scss"],
})
export class Condicoes {
  private readonly store = inject(FichaAgenteStore);

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly FACES = FACES;
  protected readonly TIPOS_DANO = TIPOS_DANO;

  private readonly sofridas = computed(() => this.store.ficha()?.estado.condicoes ?? []);
  protected readonly linhas = computed(() => this.sofridas().map((sofrida) => {
    const { ateFimDaCena, condicao, dt, faces, tipoDano, turnos } = sofrida;
    const { nome, efeito } = CONDICOES[condicao];
    return {
      sofrida,
      nome: tipoDano ? `${nome} (${NOME_TIPO_DANO[tipoDano]})` : nome,
      efeito,
      deDano: ehCondicaoDeDano(condicao),
      acumulos: sofrida.acumulos ?? 1,
      etiqueta: [
        faces && `1D${faces} por acúmulo`, dt && `DT ${dt}`,
        turnos && (turnos === 1 ? "até o fim do turno" : `mais ${turnos} turnos`),
        ateFimDaCena && "até o fim da cena",
      ].filter(Boolean).join(", "),
      daSaude: condicao === CondicaoEnum.MORRENDO,
      editavel: true,
    };
  }));
  protected readonly derivadas = computed(() => {
    const sofridas = new Set<CondicaoEnum>(this.sofridas().map(({ condicao }) => condicao));
    return (this.store.agente()?.condicoes ?? [])
      .filter(({ condicao }) => !sofridas.has(condicao))
      .map(({ condicao, causa }) => ({
        condicao,
        nome: CONDICOES[condicao].nome,
        efeito: CONDICOES[condicao].efeito,
        etiqueta: causa ? `Vem de ${CONDICOES[causa].nome}` : "A ficha põe sozinha",
      }));
  });
  /** A condição sofrida de que o Organismo Teimoso deixa o agente imune. */
  protected readonly imune = computed(() => {
    const escolhas = this.store.ficha()?.escolhas;
    const condicao = escolhas?.maestria === MaestriaEnum.ORGANISMO_TEIMOSO
      ? escolhas.condicaoMaestria : null;
    return condicao && this.sofridas().some((sofrida) => sofrida.condicao === condicao)
      ? CONDICOES[condicao].nome : "";
  });
  protected readonly contagem = computed(
    () => String(this.linhas().length + this.derivadas().length),
  );

  /** O que está no formulário; `null` com ele fechado. */
  protected readonly rascunho = signal<Partial<AgenteCondicaoDto> | null>(null);
  protected readonly escolhida = computed(() => {
    const condicao = this.rascunho()?.condicao;
    if (!condicao) return null;
    return {
      ...CONDICOES[condicao],
      resisteCom: nomearTeste(condicao),
      deDano: ehCondicaoDeDano(condicao),
      corroido: condicao === CondicaoEnum.CORROIDO,
      temTeste: CONDICOES[condicao].resiste.length > 0,
    };
  });
  /** As condições como o livro as separa; só o Corroído se repete, um por tipo de dano. */
  protected readonly grupos = computed(() => {
    const sofridas = new Set<CondicaoEnum>(this.sofridas().map(({ condicao }) => condicao));
    return GRUPOS_CONDICOES.map(({ nome, condicoes }) => ({
      nome,
      opcoes: condicoes
        .filter((condicao) => !FORA_DA_ESCOLHA.includes(condicao))
        .map((condicao) => ({
          valor: condicao,
          rotulo: CONDICOES[condicao].nome,
          efeito: CONDICOES[condicao].efeito,
          resisteCom: nomearTeste(condicao),
          naFicha: condicao !== CondicaoEnum.CORROIDO && sofridas.has(condicao),
        })),
    }));
  });

  protected abrirNova(): void {
    this.rascunho.set({});
  }

  protected escolher(condicao: string): void {
    this.rascunho.set({
      condicao: condicao as CondicaoSofrida,
      ...(ehCondicaoDeDano(condicao as CondicaoEnum) && { acumulos: 1, faces: 6, turnos: 3 }),
    });
  }

  /** Volta à lista para trocar a condição escolhida. */
  protected voltarALista(): void {
    this.rascunho.set({});
  }

  protected preencher(campos: Partial<AgenteCondicaoDto>): void {
    this.rascunho.update((atual) => ({ ...atual, ...campos }));
  }

  protected lerDt(evento: Event): void {
    const valor = Math.trunc(Number((evento.target as HTMLInputElement).value));
    this.preencher({ dt: valor > 0 ? Math.min(valor, 999) : undefined });
  }

  /** Vazio, ela fica até alguém tirar. */
  protected lerTurnos(evento: Event): void {
    const valor = Math.trunc(Number((evento.target as HTMLInputElement).value));
    this.preencher({ turnos: valor > 0 ? Math.min(valor, 99) : undefined });
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    const rascunho = this.rascunho();
    if (!rascunho?.condicao) return;
    const { id, condicao, acumulos, tipoDano, faces, dt, turnos } = rascunho;
    if (id) {
      // O acúmulo muda na linha, como diferença.
      this.store.mudar({
        tipo: "ALTERAR",
        parte: "estado.condicoes",
        id,
        campos: {
          tipoDano: tipoDano ?? null, faces: faces ?? null, dt: dt ?? null, turnos: turnos ?? null,
        },
      });
    } else {
      const elemento: AgenteCondicaoDto = {
        id: crypto.randomUUID(),
        condicao,
        ...(acumulos !== undefined && { acumulos }),
        ...(tipoDano !== undefined && { tipoDano }),
        ...(faces !== undefined && { faces }),
        ...(dt !== undefined && { dt }),
        ...(turnos !== undefined && { turnos }),
      };
      this.store.mudar({ tipo: "POR", parte: "estado.condicoes", elemento });
    }
    this.rascunho.set(null);
  }

  protected mudarAcumulos({ id, acumulos = 1 }: AgenteCondicaoDto, novos: number): void {
    if (novos === acumulos) return;
    this.store.mudar({
      tipo: "SOMAR", parte: "estado.condicoes", id, campo: "acumulos", diferenca: novos - acumulos,
    });
  }

  protected tirar({ id }: AgenteCondicaoDto): void {
    this.store.mudar({ tipo: "TIRAR", parte: "estado.condicoes", id });
  }

  protected comoFaces(faces: string): number {
    return Number(faces);
  }

  protected comoTipo(tipo: string): TipoDanoEnum {
    return tipo as TipoDanoEnum;
  }
}
