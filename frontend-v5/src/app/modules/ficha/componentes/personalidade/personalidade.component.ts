import { Component, computed, inject, signal } from "@angular/core";
import type { AgentePersonalidadeDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import {
  CUSTO_MAXIMO_PERSONALIDADE,
  validarPersonalidade,
} from "@contratados-rpg/shared/motores/v5/identidade";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { StepInput } from "../../../../shared/ui/stepper/step-input.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { HabilidadesAgente } from "../../habilidades-agente";
import { JogoAgente, PERSONALIDADE } from "../../jogo-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { GrupoLista } from "../grupo-lista/grupo-lista.component";
import { ItemLista } from "../item-lista/item-lista.component";
import { TextoRegra } from "../texto-regra/texto-regra.component";

const PARTE = "escolhas.personalidade";
const ESTAGIO_VAZIO: AgentePersonalidadeDto["estagios"][number] = { custo: 0, texto: "" };

function nomearEstagio(indice: number): string {
  return indice === 0 ? "Habilidade" : `${indice}ª Fortificação`;
}

/** A palavra, o que ela significa e a habilidade dela, no estágio das Fortificações do agente. */
@Component({
  selector: "app-personalidade",
  imports: [AvisoFicha, Botao, Campo, GrupoLista, ItemLista, Modal, StepInput, TextoRegra],
  templateUrl: "./personalidade.component.html",
  styleUrls: ["../formulario-ficha.scss", "./personalidade.component.scss"],
})
export class Personalidade {
  private readonly store = inject(FichaAgenteStore);
  private readonly habilidades = inject(HabilidadesAgente);
  private readonly jogo = inject(JogoAgente);

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly CUSTO_MAXIMO = CUSTO_MAXIMO_PERSONALIDADE;

  protected readonly atual = computed(() => {
    const personalidade = this.store.ficha()?.escolhas.personalidade;
    if (!personalidade) return null;
    const { estagios, palavra, significado } = personalidade;
    const fortificacoes = this.habilidades.fortificacoes();
    const indice = Math.min(fortificacoes, estagios.length - 1);
    const estagio = estagios[indice];
    return {
      palavra,
      significado,
      etiqueta: indice > 0 ? nomearEstagio(indice) : "",
      custo: estagio ? `${estagio.custo} E` : "",
      texto: estagio?.texto ?? "",
    };
  });

  protected readonly avisos = computed(() => {
    const personalidade = this.store.ficha()?.escolhas.personalidade;
    return personalidade
      ? listarAvisos(personalidade, this.habilidades.fortificacoes()).join(" ") : "";
  });

  protected readonly usavel = computed(() =>
    this.jogo.usaveis().some(({ codigo }) => codigo === PERSONALIDADE));

  protected readonly rascunho = signal<AgentePersonalidadeDto | null>(null);
  protected readonly campos = computed(() => {
    const estagios = this.rascunho()?.estagios ?? [];
    return estagios.map((estagio, indice) => ({
      ...estagio,
      nome: nomearEstagio(indice),
      sobra: indice > this.habilidades.fortificacoes(),
    }));
  });

  protected usar(): void {
    this.jogo.abrir({ janela: "HABILIDADE", codigo: PERSONALIDADE });
  }

  protected abrir(): void {
    const atual = this.store.ficha()?.escolhas.personalidade
      ?? { palavra: "", significado: "", estagios: [] };
    const quantos = Math.max(1 + this.habilidades.fortificacoes(), atual.estagios.length);
    this.rascunho.set({
      ...atual,
      estagios: Array.from({ length: quantos }, (_, indice) =>
        atual.estagios[indice] ?? ESTAGIO_VAZIO),
    });
  }

  protected ler(campo: "palavra" | "significado", evento: Event): void {
    const valor = (evento.target as HTMLInputElement | HTMLTextAreaElement).value;
    this.rascunho.update((atual) => atual && { ...atual, [campo]: valor });
  }

  protected lerTexto(indice: number, evento: Event): void {
    this.mudarEstagio(indice, { texto: (evento.target as HTMLTextAreaElement).value });
  }

  protected mudarEstagio(indice: number, campos: Partial<typeof ESTAGIO_VAZIO>): void {
    this.rascunho.update((atual) => atual && {
      ...atual,
      estagios: atual.estagios.map((estagio, posicao) =>
        (posicao === indice ? { ...estagio, ...campos } : estagio)),
    });
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    const rascunho = this.rascunho();
    if (!rascunho?.palavra.trim()) return;
    const escritos = rascunho.estagios
      .reduce((fim, { texto }, indice) => (texto.trim() ? indice + 1 : fim), 0);
    this.definir({
      palavra: rascunho.palavra.trim(),
      significado: rascunho.significado.trim(),
      estagios: rascunho.estagios.slice(0, escritos)
        .map(({ custo, texto }) => ({ custo, texto: texto.trim() })),
    });
    this.rascunho.set(null);
  }

  protected tirar(): void {
    this.definir(null);
  }

  private definir(valor: AgentePersonalidadeDto | null): void {
    this.store.mudar({ tipo: "DEFINIR", parte: PARTE, valor });
  }
}

function listarAvisos(
  { palavra, estagios }: AgentePersonalidadeDto, fortificacoes: number,
): readonly string[] {
  const escritas = estagios.length - 1;
  return [
    ...validarPersonalidade({
      palavra, custos: estagios.map(({ custo }) => custo), fortificacoes: escritas,
    }),
    ...(estagios.length === 0 ? ["Falta escrever a habilidade dela."] : []),
    ...(escritas >= 0 && escritas < fortificacoes
      ? [`Falta escrever a ${nomearEstagio(escritas + 1)}.`] : []),
    ...(escritas > fortificacoes
      ? [`A ${nomearEstagio(fortificacoes + 1)} está escrita, mas o agente não a tem agora.`] : []),
  ];
}
