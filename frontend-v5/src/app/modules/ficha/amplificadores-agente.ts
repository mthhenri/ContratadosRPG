import { computed, inject, Injectable } from "@angular/core";
import {
  obterCondicaoRepeticao, PRECO_AMPLIFICADOR, VENDA_AMPLIFICADOR,
} from "@contratados-rpg/shared/motores/v5/amplificadores";
import { sortearDado } from "@contratados-rpg/shared/motores/v5/comum";
import { CondicaoEnum, type AmplificadorEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { CONDICOES } from "@contratados-rpg/shared/motores/v5/estado";
import {
  contarAteFimDoProximoTurno,
  type AgenteAmplificadorDto,
  type AgenteCondicaoDto,
  type MudancaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";

import { FichaAgenteStore } from "./ficha-agente.store";

const PARTE = "escolhas.amplificadores";

/** Os Amplificadores da ficha aberta: o que se instala, usa, desliga e remove. */
@Injectable()
export class AmplificadoresAgente {
  private readonly store = inject(FichaAgenteStore);

  readonly lista = computed<readonly AgenteAmplificadorDto[]>(
    () => this.store.ficha()?.escolhas.amplificadores ?? [],
  );
  readonly ligados = computed(() => this.lista().filter(({ desligado }) => !desligado).length);
  readonly limite = computed(() => this.store.agente()?.limiteAmplificadores.total ?? 0);
  readonly dinheiro = computed(() => this.store.ficha()?.estado.dinheiro ?? 0);
  /** As condições que o agente tem, postas à mão ou pela ficha. */
  readonly condicoes = computed<ReadonlySet<CondicaoEnum>>(
    () => new Set(this.store.agente()?.condicoes.map(({ condicao }) => condicao)),
  );

  instalar(amplificador: AmplificadorEnum, pagar: boolean): void {
    const elemento: AgenteAmplificadorDto = { id: crypto.randomUUID(), amplificador };
    this.mudarComDinheiro(pagar ? -PRECO_AMPLIFICADOR : 0, {
      tipo: "POR", parte: PARTE, elemento,
    });
  }

  usar({ id, usosCena = 0 }: AgenteAmplificadorDto): void {
    this.store.mudar({ tipo: "ALTERAR", parte: PARTE, id, campos: { usosCena: usosCena + 1 } });
  }

  /** Usa no meio de uma rolagem. Se for repetido na cena, já rola o 1D6 e diz o que ele cobrou. */
  usarRolando(instalado: AgenteAmplificadorDto): string {
    this.usar(instalado);
    if (!instalado.usosCena) return "";
    for (;;) {
      const lado = sortearDado(6);
      const condicao = obterCondicaoRepeticao(lado);
      if (condicao === null) return `Repetido na cena: ${lado} no 1D6, sem efeito.`;
      if (this.condicoes().has(condicao)) continue;
      this.sofrer(condicao as AgenteCondicaoDto["condicao"]);
      return `Repetido na cena: ${lado} no 1D6, ${CONDICOES[condicao].nome}.`;
    }
  }

  /**
   * A condição de quem repetiu na cena. O Inconsciente vai até o fim do próximo turno; as outras,
   * até o fim da cena.
   */
  sofrer(condicao: AgenteCondicaoDto["condicao"]): void {
    const { emTurno } = this.store.ficha()!.estado;
    const elemento: AgenteCondicaoDto = {
      id: crypto.randomUUID(), condicao,
      ...(condicao === CondicaoEnum.INCONSCIENTE
        ? { turnos: contarAteFimDoProximoTurno({ emTurno }) } : { ateFimDaCena: true }),
    };
    this.store.mudar({ tipo: "POR", parte: "estado.condicoes", elemento });
  }

  alternar({ desligado, id }: AgenteAmplificadorDto): void {
    this.store.mudar({
      tipo: "ALTERAR", parte: PARTE, id, campos: { desligado: desligado ? null : true },
    });
  }

  remover({ id }: AgenteAmplificadorDto, vender: boolean): void {
    this.mudarComDinheiro(vender ? VENDA_AMPLIFICADOR : 0, { tipo: "TIRAR", parte: PARTE, id });
  }

  private mudarComDinheiro(diferenca: number, mudanca: MudancaDto): void {
    this.store.mudar(mudanca, ...(diferenca === 0 ? [] : [
      { tipo: "SOMAR", parte: "estado.dinheiro", diferenca } as const,
    ]));
  }
}
