import { Component, computed, inject, signal } from "@angular/core";
import {
  ATRIBUTOS,
  ATRIBUTOS_FISICOS,
  ATRIBUTOS_MENTAIS,
  contarPontosAtributo,
  NOME_ATRIBUTO,
  type PontosHerdadosDto,
} from "@contratados-rpg/shared/motores/v5/atributos";
import {
  INSTRUTOR_MAXIMO, TREINAMENTO_MAXIMO,
} from "@contratados-rpg/shared/motores/v5/carreira";
import { obterBonusAtributo } from "@contratados-rpg/shared/motores/v5/classes";
import {
  type AtributoEnum,
  CriterioRolagemEnum,
  NumeroAgenteEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import {
  montarIdAjuste,
  type AgenteAjusteDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { montarRolagemTeste } from "@contratados-rpg/shared/motores/v5/testes";

import { Icone } from "../../../../shared/icone/icone.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { StepInput } from "../../../../shared/ui/stepper/step-input.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import {
  JogoAgente, type DesfechoTeste, type TesteFeito,
} from "../../jogo-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { NumeroAvulso } from "../numero-avulso/numero-avulso.component";
import { NumeroFicha } from "../numero-ficha/numero-ficha.component";

const { ATRIBUTO, DADOS_TESTE, DT_ATRIBUTO, VALOR_TESTE } = NumeroAgenteEnum;
const PONTOS_MINIMOS = -5;
const PONTOS_MAXIMOS = 20;
const BONUS_MAXIMO = 20;

/** Quem ajuda um aliado conta só o dado. Fonte: livro, "Ajudar um Aliado". */
function contarAjuda({ passou, teste: { dado } }: TesteFeito): DesfechoTeste {
  const ajuda = Math.floor(dado / 5);
  return {
    texto: passou === null && ajuda > 0
      ? `Se foi para ajudar um aliado, ele soma +${ajuda} no teste dele.` : "",
  };
}

/** Os dez atributos com o teste e a DT de cada um, e a troca dos pontos e do bônus extra. */
@Component({
  selector: "app-atributos",
  imports: [AvisoFicha, BotaoIcone, Cartao, Icone, NumeroAvulso, NumeroFicha, StepInput],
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
  /** O quadro inteiro rola. No modo do lápis, os números voltam a abrir a conta. */
  protected readonly rola = computed(() => this.podeEditar() && !this.editando());
  protected readonly PONTOS_MINIMOS = PONTOS_MINIMOS;
  protected readonly PONTOS_MAXIMOS = PONTOS_MAXIMOS;
  protected readonly BONUS_MAXIMO = BONUS_MAXIMO;
  protected readonly TREINAMENTO_MAXIMO = TREINAMENTO_MAXIMO;
  protected readonly INSTRUTOR_MAXIMO = INSTRUTOR_MAXIMO;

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
    const { atributos, nivel, maestria, formacao, pontosHerdados: herdados } = escolhas;
    const { classe, arquetipo } = formacao;
    const { usados, previstos, acimaDoTeto } = contarPontosAtributo({
      atributos,
      nivel,
      bonusCriacao: obterBonusAtributo({ classe, ...(arquetipo && { arquetipo }) }).length,
      temMaestria: maestria !== null,
      herdados,
    });
    const diferenca = previstos.total - usados;
    const s = Math.abs(diferenca) === 1 ? "" : "s";
    return {
      usados, previstos, herdados,
      aviso: [
        diferenca > 0 && `Falta${s && "m"} ${diferenca} ponto${s} para distribuir.`,
        diferenca < 0 && `${-diferenca} ponto${s} a mais do que o agente tem.`,
        acimaDoTeto.length > 0
          && `Acima de 6: ${acimaDoTeto.map((atributo) => NOME_ATRIBUTO[atributo]).join(", ")}.`,
      ].filter(Boolean).join(" "),
    };
  });

  /** O que a pessoa somou na mão ao bônus de cada teste, além da regra. */
  protected readonly extras = computed(() => {
    const ajustes = this.store.ficha()?.ajustes ?? [];
    return Object.fromEntries(ATRIBUTOS.map((atributo) => {
      const id = montarIdAjuste({ numero: VALOR_TESTE, atributo });
      return [atributo, ajustes.find((ajuste) => ajuste.id === id)?.diferenca ?? 0];
    }));
  });

  protected ajustarBonus(atributo: AtributoEnum, diferenca: number): void {
    if (diferenca === this.extras()[atributo]) return;
    const alvo = { numero: VALOR_TESTE, atributo };
    const id = montarIdAjuste(alvo);
    if (diferenca === 0) {
      this.store.mudar({ tipo: "TIRAR", parte: "ajustes", id });
      return;
    }
    // O motivo escrito na conta do número continua.
    const motivo = this.store.ficha()?.ajustes.find((ajuste) => ajuste.id === id)?.motivo;
    const novo: AgenteAjusteDto = { id, ...alvo, diferenca, ...(motivo && { motivo }) };
    this.store.mudar({ tipo: "POR", parte: "ajustes", elemento: novo });
  }

  protected testar(atributo: AtributoEnum, nome: string): void {
    this.jogo.abrir({
      janela: "TESTE", titulo: `Teste de ${nome}`, atributo, direto: true, desfecho: contarAjuda,
    });
  }

  protected herdar(herdados: PontosHerdadosDto): void {
    this.store.mudar({ tipo: "DEFINIR", parte: "escolhas.pontosHerdados", valor: herdados });
  }

  protected definir(atributo: AtributoEnum, valor: number): void {
    if (valor === this.pontos()?.[atributo]) return;
    this.store.mudar({ tipo: "DEFINIR", parte: `escolhas.atributos.${atributo}`, valor });
  }
}
