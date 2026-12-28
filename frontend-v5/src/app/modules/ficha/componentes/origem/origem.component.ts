import { Component, computed, inject, signal } from "@angular/core";
import { CicatrizEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type { AgenteOrigemDto, MudancaDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import {
  calcularEnergiaCicatriz,
  listarAvisosOrigem,
} from "@contratados-rpg/shared/motores/v5/identidade";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { HabilidadesAgente } from "../../habilidades-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { Escolha } from "../escolha/escolha.component";
import { CICATRIZES } from "./cicatrizes";

const SEM_CICATRIZ = "NENHUMA";

interface RascunhoOrigem {
  readonly nome: string;
  /** Os assuntos como foram escritos, separados por vírgula. */
  readonly area: string;
  readonly areaExtra: string;
  readonly amaldicoado: boolean;
  readonly tipo: CicatrizEnum | null;
  readonly texto: string;
}

const ANTECESSORES = [
  { valor: "COMUM", rotulo: "Ninguém, ou um agente comum" },
  { valor: "CONTIDO", rotulo: "Um Experimento contido" },
];

function separar(assuntos: string): readonly string[] {
  return assuntos.split(",").map((assunto) => assunto.trim()).filter(Boolean);
}

/** O passado do agente: nome, Área e Cicatriz. No Experimento, a Peculiaridade substitui a Área. */
@Component({
  selector: "app-origem",
  imports: [AvisoFicha, Botao, BotaoIcone, Campo, Cartao, Escolha, Icone, Modal],
  templateUrl: "./origem.component.html",
  styleUrls: ["../formulario-ficha.scss", "./origem.component.scss"],
})
export class Origem {
  private readonly store = inject(FichaAgenteStore);
  private readonly habilidades = inject(HabilidadesAgente);

  protected readonly podeEditar = this.store.podeEditar;
  /** Na criação, quem diz de quem o agente vem depois é o começo. */
  protected readonly criando = this.store.criando;
  protected readonly semArea = this.habilidades.ehExperimento;
  protected readonly ANTECESSORES = ANTECESSORES;
  protected readonly CICATRIZES = [
    { valor: SEM_CICATRIZ, rotulo: "Nenhuma ainda" },
    ...Object.values(CicatrizEnum)
      .map((tipo) => ({ valor: tipo, rotulo: CICATRIZES[tipo].nome })),
  ];

  protected readonly atual = computed(() => {
    const ficha = this.store.ficha();
    if (!ficha?.escolhas.origem) return null;
    const { origem } = ficha.escolhas;
    const { area, areaExtra, cicatriz, nome } = origem;
    const { amaldicoado } = ficha.estado;
    const { faces, quantidade } = calcularEnergiaCicatriz(this.habilidades.nivel());
    return {
      nome,
      amaldicoado,
      area: area.join(", "),
      areaExtra: (areaExtra ?? []).join(", "),
      avisos: listarAvisosOrigem({
        ...origem, amaldicoado, ehExperimento: this.semArea(),
      }),
      cicatriz: cicatriz && {
        nome: CICATRIZES[cicatriz.tipo].nome,
        texto: cicatriz.texto,
        efeito: CICATRIZES[cicatriz.tipo].efeito,
        energia: `${quantidade}D${faces} E`,
      },
    };
  });

  protected readonly rascunho = signal<RascunhoOrigem | null>(null);
  protected readonly efeito = computed(() => {
    const tipo = this.rascunho()?.tipo;
    return tipo ? CICATRIZES[tipo].efeito : "";
  });

  protected abrir(): void {
    const origem = this.store.ficha()?.escolhas.origem;
    this.rascunho.set({
      nome: origem?.nome ?? "",
      area: origem?.area.join(", ") ?? "",
      areaExtra: origem?.areaExtra?.join(", ") ?? "",
      amaldicoado: this.store.ficha()?.estado.amaldicoado ?? false,
      tipo: origem?.cicatriz?.tipo ?? null,
      texto: origem?.cicatriz?.texto ?? "",
    });
  }

  protected ler(campo: "nome" | "area" | "areaExtra" | "texto", evento: Event): void {
    const valor = (evento.target as HTMLInputElement | HTMLTextAreaElement).value;
    this.rascunho.update((atual) => atual && { ...atual, [campo]: valor });
  }

  protected escolherAntecessor(antecessor: string): void {
    this.rascunho.update((atual) => atual && {
      ...atual, amaldicoado: antecessor === "CONTIDO",
    });
  }

  protected escolherCicatriz(tipo: string): void {
    this.rascunho.update((atual) => atual && {
      ...atual, tipo: tipo === SEM_CICATRIZ ? null : tipo as CicatrizEnum,
    });
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    const rascunho = this.rascunho();
    if (!rascunho?.nome.trim()) return;
    const { amaldicoado, area, areaExtra, nome, texto, tipo } = rascunho;
    const antes = this.store.ficha()?.escolhas.origem?.cicatriz?.tipo;
    const extra = separar(areaExtra);
    const valor: AgenteOrigemDto = {
      nome: nome.trim(),
      area: separar(area),
      ...(extra.length > 0 && { areaExtra: extra }),
      cicatriz: tipo && { tipo, texto: texto.trim() },
    };
    const mudancas: readonly MudancaDto[] = [
      { tipo: "DEFINIR", parte: "escolhas.origem", valor },
      ...(amaldicoado === this.store.ficha()?.estado.amaldicoado
        ? [] : [{ tipo: "DEFINIR", parte: "estado.amaldicoado", valor: amaldicoado } as const]),
      // O que a Cicatriz de antes marcava não vale para a nova.
      ...(antes === CicatrizEnum.FOBIA && tipo !== antes
        ? [{ tipo: "DEFINIR", parte: "estado.fobiaPresente", valor: false } as const] : []),
      ...(antes === CicatrizEnum.HABITO && tipo !== antes
        ? [{ tipo: "DEFINIR", parte: "estado.habitoPendente", valor: false } as const] : []),
    ];
    this.store.mudar(...mudancas);
    this.rascunho.set(null);
  }
}
