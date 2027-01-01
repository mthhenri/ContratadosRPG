import { Component, computed, inject, signal } from "@angular/core";
import { ehExperimento } from "@contratados-rpg/shared/motores/v5/classes";
import { CicatrizEnum, NumeroAgenteEnum, PesoCenaEnum } from "@contratados-rpg/shared/motores/v5/enums";
import {
  calcularEfeitoSanidade,
  contarTraumasSemTratamento,
  type MarcaSanidadeDto,
  PESOS_CENA,
} from "@contratados-rpg/shared/motores/v5/estado";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { Opcao } from "../../../../shared/ui/opcao/opcao.component";
import { Segmentado } from "../../../../shared/ui/segmentado/segmentado.component";
import { SegmentadoItem } from "../../../../shared/ui/segmentado/segmentado-item.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { Escolha } from "../escolha/escolha.component";
import { ItemLista } from "../item-lista/item-lista.component";
import { NumeroFicha } from "../numero-ficha/numero-ficha.component";
import { CICATRIZES } from "../origem/cicatrizes";
import { PainelLista } from "../painel-lista/painel-lista.component";

const VALE = "VALE";
const NOVA: Omit<MarcaSanidadeDto, "id"> = {
  tipo: "MEDO", gatilho: "", peso: PesoCenaEnum.INQUIETANTE,
};

/** Os Medos e Traumas, com o gatilho de cada um e o que ele tira quando está presente. */
@Component({
  selector: "app-sanidade",
  imports: [
    AvisoFicha, Botao, Campo, Escolha, ItemLista, Modal, NumeroFicha, Opcao, PainelLista,
    Segmentado, SegmentadoItem,
  ],
  templateUrl: "./sanidade.component.html",
  styleUrl: "../formulario-ficha.scss",
})
export class Sanidade {
  private readonly store = inject(FichaAgenteStore);

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly LIMITE = { numero: NumeroAgenteEnum.LIMITE_TRAUMAS };
  protected readonly TIPOS = [
    { valor: "MEDO", rotulo: "Medo", nota: "some ao voltar à Base" },
    { valor: "TRAUMA", rotulo: "Trauma", nota: "fica até ser tratado" },
  ];
  protected readonly PESOS = Object.values(PesoCenaEnum).map((peso) => ({
    valor: peso, rotulo: `${PESOS_CENA[peso].nome} (DT ${PESOS_CENA[peso].dt})`,
  }));
  protected readonly CARTOES_PESO = Object.values(PesoCenaEnum).map((valor) => {
    const { nome, dt, corte } = PESOS_CENA[valor];
    return { valor, nome, nota: corte > 0 ? `DT ${dt}, corte −${corte}` : `DT ${dt}` };
  });
  protected readonly REMEDIOS = [
    { valor: VALE, rotulo: "Nenhum" },
    { valor: "DADO", rotulo: "Tira só o dado (Inalador)" },
    { valor: "TUDO", rotulo: "Tira tudo (Calmante, Ampola)" },
  ];

  private readonly marcas = computed<readonly MarcaSanidadeDto[]>(
    () => this.store.ficha()?.estado.marcasSanidade ?? [],
  );
  private readonly ehExperimento = computed(() => {
    const classe = this.store.ficha()?.escolhas.formacao.classe;
    return classe !== undefined && ehExperimento(classe);
  });
  protected readonly contagem = computed(() => String(this.marcas().length));
  protected readonly traumas = computed(() => contarTraumasSemTratamento(this.marcas()));
  protected readonly acimaDoLimite = computed(
    () => this.traumas() > (this.store.agente()?.limiteTraumas.total ?? 0),
  );
  protected readonly linhas = computed(() => this.marcas().map((marca) => ({
    marca,
    etiqueta: [
      marca.tipo === "MEDO" ? "Medo" : "Trauma",
      PESOS_CENA[marca.peso].nome,
      marca.tratado && "tratado",
      marca.suprimido && "com remédio",
    ].filter(Boolean).join(", "),
    efeito: this.descreverEfeito(marca),
  })));

  /** A Cicatriz da Origem. Só a Fobia e o Hábito ligam e desligam. */
  protected readonly cicatriz = computed(() => {
    const ficha = this.store.ficha();
    const cicatriz = ficha?.escolhas.origem?.cicatriz;
    if (!ficha || !cicatriz) return null;
    const { fobiaPresente, habitoPendente } = ficha.estado;
    const { efeito, nome } = CICATRIZES[cicatriz.tipo];
    const marca = {
      [CicatrizEnum.FOBIA]: {
        parte: "estado.fobiaPresente", rotulo: "Diante do gatilho", ativa: fobiaPresente,
      },
      [CicatrizEnum.HABITO]: {
        parte: "estado.habitoPendente", rotulo: "Não atendido", ativa: habitoPendente,
      },
      [CicatrizEnum.LACO]: null,
    }[cicatriz.tipo];
    return { nome: cicatriz.texto || nome, etiqueta: `Cicatriz, ${nome}`, efeito, marca };
  });

  /** A marca do formulário, com `id` vazio quando é nova; `null` com ele fechado. */
  protected readonly rascunho = signal<MarcaSanidadeDto | null>(null);

  protected abrirNova(): void {
    this.rascunho.set({ id: "", ...NOVA });
  }

  protected preencher(campos: Partial<MarcaSanidadeDto>): void {
    this.rascunho.update((atual) => atual && { ...atual, ...campos });
  }

  protected escolherTipo(tipo: string): void {
    this.preencher({ tipo: tipo as MarcaSanidadeDto["tipo"], tratado: undefined });
  }

  protected escolherPeso(peso: string): void {
    this.preencher({ peso: peso as PesoCenaEnum });
  }

  protected escolherRemedio(remedio: string): void {
    this.preencher({
      suprimido: remedio === VALE ? undefined : remedio as MarcaSanidadeDto["suprimido"],
    });
  }

  protected lerGatilho(evento: Event): void {
    this.preencher({ gatilho: (evento.target as HTMLTextAreaElement).value });
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    const marca = this.rascunho();
    if (!marca?.gatilho.trim()) return;
    const { id, tipo, peso, tratado, suprimido } = marca;
    const gatilho = marca.gatilho.trim();
    const parte = "estado.marcasSanidade";
    if (id) {
      const campos = {
        tipo, gatilho, peso, tratado: tratado || null, suprimido: suprimido ?? null,
      };
      this.store.mudar({ tipo: "ALTERAR", parte, id, campos });
    } else {
      const elemento: MarcaSanidadeDto = { id: crypto.randomUUID(), tipo, gatilho, peso };
      this.store.mudar({ tipo: "POR", parte, elemento });
    }
    this.rascunho.set(null);
  }

  protected mudarPresenca({ id }: MarcaSanidadeDto, presente: boolean): void {
    this.store.mudar({
      tipo: "ALTERAR", parte: "estado.marcasSanidade", id, campos: { presente: presente || null },
    });
  }

  protected mudarCicatriz(parte: string, ativa: boolean): void {
    this.store.mudar({ tipo: "DEFINIR", parte, valor: ativa });
  }

  protected tirar({ id }: MarcaSanidadeDto): void {
    this.store.mudar({ tipo: "TIRAR", parte: "estado.marcasSanidade", id });
  }

  /** O que a marca nova vai tirar, antes de adicionar. */
  protected previa(marca: MarcaSanidadeDto): string {
    return this.descreverEfeito(marca);
  }

  /** O que esta marca tira sozinha. Com outras presentes, vale a conta de cada número. */
  private descreverEfeito(marca: MarcaSanidadeDto): string {
    if (marca.suprimido === "TUDO") return "O remédio cobre tudo.";
    const { dados, corte } = calcularEfeitoSanidade({
      marcas: [{ ...marca, presente: true }], ehExperimento: this.ehExperimento(),
    });
    const partes = [
      dados < 0 && `−${-dados} dado${dados < -1 ? "s" : ""} em todos os testes`,
      corte > 0 && `−${corte} no limite de gasto`,
    ].filter(Boolean);
    return partes.length > 0
      ? `Diante do gatilho: ${partes.join(" e ")}.` : "O remédio cobre o dado.";
  }
}
