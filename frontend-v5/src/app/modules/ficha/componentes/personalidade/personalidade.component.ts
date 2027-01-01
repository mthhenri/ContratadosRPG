import { Component, computed, inject, input, signal } from "@angular/core";
import type { AgentePersonalidadeDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import {
  CUSTO_MAXIMO_PERSONALIDADE,
  listarAvisosPersonalidade,
  nomearEstagio,
} from "@contratados-rpg/shared/motores/v5/identidade";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { StepInput } from "../../../../shared/ui/stepper/step-input.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { HabilidadesAgente } from "../../habilidades-agente";
import { JogoAgente, PERSONALIDADE } from "../../jogo-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { CartaHabilidade } from "../carta-habilidade/carta-habilidade.component";
import { TextoRegra } from "../texto-regra/texto-regra.component";

const PARTE = "escolhas.personalidade";
const ESTAGIO_VAZIO: AgentePersonalidadeDto["estagios"][number] = { custo: 0, texto: "" };

/** A palavra, o que ela significa e a habilidade dela, no estágio das Fortificações do agente. */
@Component({
  selector: "app-personalidade",
  imports: [
    AvisoFicha, Botao, BotaoIcone, Campo, CartaHabilidade, Cartao, Icone, Modal, StepInput,
    TextoRegra,
  ],
  templateUrl: "./personalidade.component.html",
  styleUrls: [
    "../formulario-ficha.scss", "../_custo.scss", "./personalidade.component.scss",
  ],
})
export class Personalidade {
  private readonly store = inject(FichaAgenteStore);
  private readonly habilidades = inject(HabilidadesAgente);
  private readonly jogo = inject(JogoAgente);

  /** Em "Quem é" ela só se mostra, por inteiro; quem usa é o cartão de Habilidades. */
  readonly exposta = input(false);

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
      ? listarAvisosPersonalidade({
        ...personalidade, fortificacoes: this.habilidades.fortificacoes(),
      }).join(" ") : "";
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
