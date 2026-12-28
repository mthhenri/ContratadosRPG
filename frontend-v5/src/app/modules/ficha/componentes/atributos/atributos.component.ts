import { Component, computed, inject, signal } from "@angular/core";
import {
  ATRIBUTOS,
  ATRIBUTOS_FISICOS,
  ATRIBUTOS_MENTAIS,
  contarPontosAtributo,
  NOME_ATRIBUTO,
} from "@contratados-rpg/shared/motores/v5/atributos";
import { obterBonusAtributo } from "@contratados-rpg/shared/motores/v5/classes";
import {
  type AtributoEnum,
  CriterioRolagemEnum,
  NumeroAgenteEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import { montarRolagemTeste } from "@contratados-rpg/shared/motores/v5/testes";

import { Icone } from "../../../../shared/icone/icone.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { StepInput } from "../../../../shared/ui/stepper/step-input.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { JogoAgente } from "../../jogo-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { NumeroFicha } from "../numero-ficha/numero-ficha.component";

const { ATRIBUTO, DADOS_TESTE, DT_ATRIBUTO, VALOR_TESTE } = NumeroAgenteEnum;
const PONTOS_MINIMOS = -5;
const PONTOS_MAXIMOS = 20;

/** Os dez atributos com o teste e a DT de cada um, e a troca dos pontos. */
@Component({
  selector: "app-atributos",
  imports: [AvisoFicha, BotaoIcone, Cartao, Icone, NumeroFicha, StepInput],
  templateUrl: "./atributos.component.html",
  styleUrl: "./atributos.component.scss",
})
export class Atributos {
  private readonly store = inject(FichaAgenteStore);
  private readonly jogo = inject(JogoAgente);

  /** Na criação, os pontos mudam no passo deles, que separa a criação dos Níveis. */
  protected readonly podeEditar = computed(
    () => this.store.podeEditar() && !this.store.criando,
  );
  protected readonly editando = signal(false);
  protected readonly PONTOS_MINIMOS = PONTOS_MINIMOS;
  protected readonly PONTOS_MAXIMOS = PONTOS_MAXIMOS;

  protected readonly grupos = [
    { nome: "Físicos", atributos: ATRIBUTOS_FISICOS },
    { nome: "Mentais", atributos: ATRIBUTOS_MENTAIS },
  ].map(({ nome, atributos }) => ({
    nome,
    atributos: atributos.map((atributo) => ({
      atributo,
      nome: NOME_ATRIBUTO[atributo],
      valor: { numero: ATRIBUTO, atributo },
      dados: { numero: DADOS_TESTE, atributo },
      bonus: { numero: VALOR_TESTE, atributo },
      dt: { numero: DT_ATRIBUTO, atributo },
    })),
  }));

  protected readonly pontos = computed(() => this.store.ficha()?.escolhas.atributos ?? null);
  /** Quantos D20 rola quem fica com o pior, por não ter dado nenhum; 0 em quem fica com o maior. */
  protected readonly piores = computed(() => {
    const agente = this.store.agente();
    return Object.fromEntries(ATRIBUTOS.map((atributo) => {
      const dados = agente?.testes[atributo].dados.total ?? 1;
      const { quantidade, criterio } = montarRolagemTeste(dados);
      return [atributo, criterio === CriterioRolagemEnum.PIOR ? quantidade : 0];
    }));
  });
  protected readonly contagem = computed(() => {
    const escolhas = this.store.ficha()?.escolhas;
    if (!escolhas) return null;
    const { atributos, nivel, maestria, formacao } = escolhas;
    const { classe, arquetipo } = formacao;
    const { usados, previstos, acimaDoTeto } = contarPontosAtributo({
      atributos,
      nivel,
      bonusCriacao: obterBonusAtributo({ classe, ...(arquetipo && { arquetipo }) }).length,
      temMaestria: maestria !== null,
    });
    const diferenca = previstos - usados;
    const s = Math.abs(diferenca) === 1 ? "" : "s";
    return {
      resumo: `${usados} de ${previstos} pontos`,
      aviso: [
        diferenca > 0 && `Falta${s && "m"} ${diferenca} ponto${s} para distribuir.`,
        diferenca < 0 && `${-diferenca} ponto${s} a mais do que o Nível dá.`,
        acimaDoTeto.length > 0
          && `Acima de 6: ${acimaDoTeto.map((atributo) => NOME_ATRIBUTO[atributo]).join(", ")}.`,
      ].filter(Boolean).join(" "),
    };
  });

  protected testar(atributo: AtributoEnum, nome: string): void {
    this.jogo.abrir({ janela: "TESTE", titulo: `Teste de ${nome}`, atributo });
  }

  protected definir(atributo: AtributoEnum, valor: number): void {
    if (valor === this.pontos()?.[atributo]) return;
    this.store.mudar({ tipo: "DEFINIR", parte: `escolhas.atributos.${atributo}`, valor });
  }
}
