import { Component, computed, inject, signal } from "@angular/core";
import { MelhoriaNivelEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { HABILIDADES } from "@contratados-rpg/shared/motores/v5/habilidades";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { HabilidadesAgente } from "../../habilidades-agente";
import { descreverMelhoria } from "../../melhorias-nivel";
import { CatalogoHabilidades } from "../catalogo-habilidades/catalogo-habilidades.component";

const SITUACOES = {
  FECHADA: { texto: "", classe: "" },
  FALTA: { texto: "Falta escolher", classe: "nivel__situacao--falta" },
  SOBRA: { texto: "Não cabe neste Nível", classe: "nivel__situacao--sobra" },
} as const;

/** O que cada Nível deu ao agente, o que foi escolhido e o que falta ou sobra. */
@Component({
  selector: "app-niveis-habilidades",
  imports: [Botao, Cartao, CatalogoHabilidades],
  templateUrl: "./niveis-habilidades.component.html",
  styleUrl: "./niveis-habilidades.component.scss",
})
export class NiveisHabilidades {
  private readonly habilidades = inject(HabilidadesAgente);

  protected readonly podeEditar = inject(FichaAgenteStore).podeEditar;
  /** O Nível de que a lista do livro está aberta. */
  protected readonly escolhendo = signal<number | null>(null);

  protected readonly linhas = computed(() => {
    const lista = this.habilidades.lista();
    return this.habilidades.melhorias().map(({ cabem, melhoria, nivel, situacao }) => {
      const doNivel = lista.filter((item) => item.nivel === nivel);
      const nomes = doNivel.map(({ habilidade, personalizado }) =>
        (habilidade ? HABILIDADES[habilidade].nome : personalizado?.nome ?? ""));
      const fortificacao = melhoria === MelhoriaNivelEnum.FORTIFICACAO;
      // Uma da mesa preenche o Nível sozinha, menos o inicial, que dá mais de uma.
      const fechouNaMesa = melhoria !== MelhoriaNivelEnum.INICIAL
        && doNivel.some(({ personalizado }) => personalizado);
      return {
        nivel,
        ...descreverMelhoria(melhoria, this.habilidades.ehExperimento()),
        escolhidas: nomes.join(", "),
        ...SITUACOES[situacao],
        acao: cabem.length === 0 || fechouNaMesa
          ? "" : fortificacao && nomes.length === 0 ? "Trocar" : "Escolher",
      };
    });
  });
  /** As de um Nível que o agente não tem mais, e as que não vieram de Nível nenhum. */
  protected readonly fora = computed(() => {
    const nivelAgente = this.habilidades.nivel();
    return this.habilidades.lista()
      .filter(({ nivel }) => nivel === undefined || nivel > nivelAgente)
      .filter(({ personalizado }) => !personalizado?.peculiaridade)
      .map(({ habilidade, nivel, personalizado }) => {
        const nome = habilidade ? HABILIDADES[habilidade].nome : personalizado?.nome ?? "";
        return nivel === undefined ? nome : `${nome} (Nível ${nivel})`;
      }).join(", ");
  });
}
