import { Component, computed, inject } from "@angular/core";
import {
  ATRIBUTOS_FISICOS, ATRIBUTOS_MENTAIS, NOME_ATRIBUTO,
} from "@contratados-rpg/shared/motores/v5/atributos";
import { obterPatente } from "@contratados-rpg/shared/motores/v5/carreira";
import { NumeroAgenteEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { HABILIDADES } from "@contratados-rpg/shared/motores/v5/habilidades";

import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { Stat, StatValor } from "../../../../shared/ui/stat/stat.component";
import { nomearFormacao } from "../../formacao";
import { formatarDinheiro, formatarNumero } from "../../formatar-numero";
import { RascunhoAgenteStore } from "../../rascunho-agente.store";
import { NumeroFicha } from "../numero-ficha/numero-ficha.component";
import { Retrato } from "../retrato/retrato.component";

/** O agente até aqui, à vista em todos os passos da criação. */
@Component({
  selector: "app-resumo-criacao",
  imports: [Cartao, NumeroFicha, Retrato, Stat, StatValor],
  templateUrl: "./resumo-criacao.component.html",
  styleUrl: "./resumo-criacao.component.scss",
})
export class ResumoCriacao {
  protected readonly store = inject(RascunhoAgenteStore);

  protected readonly VIDA = { numero: NumeroAgenteEnum.VIDA_MAXIMA };
  protected readonly ENERGIA = { numero: NumeroAgenteEnum.ENERGIA_MAXIMA };
  protected readonly LIMITE = { numero: NumeroAgenteEnum.LIMITE_GASTO };
  protected readonly DEFESA = { numero: NumeroAgenteEnum.DEFESA };
  protected readonly INVENTARIO = { numero: NumeroAgenteEnum.INVENTARIO };
  protected readonly ESQUIVAR = { numero: NumeroAgenteEnum.ESQUIVAR };
  protected readonly BLOQUEAR = { numero: NumeroAgenteEnum.BLOQUEAR };
  protected readonly RESISTIR = { numero: NumeroAgenteEnum.RESISTIR };

  protected readonly atributos = computed(() => {
    const { atributos } = this.store.agente();
    return [...ATRIBUTOS_FISICOS, ...ATRIBUTOS_MENTAIS].map((atributo) => ({
      nome: NOME_ATRIBUTO[atributo], curto: NOME_ATRIBUTO[atributo].slice(0, 3),
      valor: atributos[atributo],
    }));
  });
  protected readonly habilidades = computed(() => [
    ...this.store.agente().habilidades.map((habilidade) => HABILIDADES[habilidade].nome),
    ...this.store.ficha()!.escolhas.habilidades
      .flatMap(({ personalizado }) => (personalizado ? [personalizado.nome] : [])),
  ].join(", "));

  protected readonly dados = computed(() => {
    const { escolhas, estado, nome, cor } = this.store.ficha()!;
    const { pesoCarregado, sobrecarregado } = this.store.agente();
    return {
      cor,
      nome: nome.trim() || "Sem nome",
      formacao: nomearFormacao(escolhas.formacao),
      nivel: `nível ${escolhas.nivel}`,
      carreira: obterPatente(estado.patente).nome,
      dinheiro: formatarDinheiro(estado.dinheiro),
      semDinheiro: estado.dinheiro < 0,
      peso: formatarNumero(pesoCarregado),
      sobrecarregado,
    };
  });
}
