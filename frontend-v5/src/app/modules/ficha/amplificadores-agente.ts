import { computed, inject, Injectable } from "@angular/core";
import {
  PRECO_AMPLIFICADOR, VENDA_AMPLIFICADOR,
} from "@contratados-rpg/shared/motores/v5/amplificadores";
import type { AmplificadorEnum, CondicaoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type {
  AgenteAmplificadorDto, AgenteCondicaoDto, MudancaDto,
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

  /** A condição de quem repetiu na cena. Sai com o fim dela. */
  sofrer(condicao: AgenteCondicaoDto["condicao"]): void {
    const elemento: AgenteCondicaoDto = {
      id: crypto.randomUUID(), condicao, ateFimDaCena: true,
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
