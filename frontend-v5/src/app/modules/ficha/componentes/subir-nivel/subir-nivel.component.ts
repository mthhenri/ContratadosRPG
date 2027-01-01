import { Component, computed, effect, inject, input, output, signal, untracked } from "@angular/core";
import { calcularPontosAtributo, NIVEIS_AGENTE } from "@contratados-rpg/shared/motores/v5/atributos";
import { calcularAgente } from "@contratados-rpg/shared/motores/v5/ficha";
import { montarAgente } from "@contratados-rpg/shared/motores/v5/gravacao";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { HabilidadesAgente } from "../../habilidades-agente";
import { descreverMelhoria } from "../../melhorias-nivel";
import { CatalogoHabilidades } from "../catalogo-habilidades/catalogo-habilidades.component";

/** A passagem de um Nível: o que ele dá, o que muda nos números e a habilidade a escolher. */
@Component({
  selector: "app-subir-nivel",
  imports: [Botao, CatalogoHabilidades, Modal],
  templateUrl: "./subir-nivel.component.html",
  styleUrl: "./subir-nivel.component.scss",
})
export class SubirNivel {
  private readonly store = inject(FichaAgenteStore);
  private readonly habilidades = inject(HabilidadesAgente);

  readonly aberto = input.required<boolean>();
  readonly fechou = output<void>();

  /** O Nível a que se subiu nesta janela; `null` antes de confirmar. */
  protected readonly subiu = signal<number | null>(null);
  protected readonly escolhendo = signal(false);

  protected readonly nome = computed(() => this.store.ficha()?.nome ?? "");
  protected readonly proximo = computed(
    () => this.subiu() ?? (this.store.ficha()?.escolhas.nivel ?? 0) + 1,
  );
  protected readonly ganho = computed(() => {
    const nivel = this.proximo();
    const linha = NIVEIS_AGENTE[nivel];
    if (!linha) return null;
    const pontos = calcularPontosAtributo(nivel) - calcularPontosAtributo(nivel - 1);
    return {
      ...descreverMelhoria(linha.melhoria, this.habilidades.ehExperimento()),
      pontos: `${pontos} ${pontos === 1 ? "ponto" : "pontos"} de atributo`,
    };
  });
  /** Cada número principal como está e como fica no Nível seguinte. */
  protected readonly numeros = computed(() => {
    const ficha = this.store.ficha();
    if (!ficha || this.subiu() !== null || !NIVEIS_AGENTE[this.proximo()]) return [];
    const depois = { ...ficha, escolhas: { ...ficha.escolhas, nivel: this.proximo() } };
    const [antes, novo] = [ficha, depois].map((uma) => calcularAgente(montarAgente(uma)));
    return [
      { rotulo: "Vida", antes: antes.vidaMaxima.total, depois: novo.vidaMaxima.total },
      { rotulo: "Energia", antes: antes.energiaMaxima.total, depois: novo.energiaMaxima.total },
      { rotulo: "Defesa", antes: antes.defesa.total, depois: novo.defesa.total },
      { rotulo: "Gasto por turno", antes: antes.limiteGasto.total, depois: novo.limiteGasto.total },
    ];
  });

  constructor() {
    effect(() => {
      if (!this.aberto()) return;
      untracked(() => {
        this.subiu.set(null);
        this.escolhendo.set(false);
      });
    });
  }

  protected confirmar(): void {
    const nivel = this.proximo();
    this.subiu.set(nivel);
    this.store.mudar({ tipo: "DEFINIR", parte: "escolhas.nivel", valor: nivel });
  }

  protected escolher(): void {
    this.fechou.emit();
    this.escolhendo.set(true);
  }
}
