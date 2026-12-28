import { Component, computed, inject } from "@angular/core";
import { obterPatente } from "@contratados-rpg/shared/motores/v5/carreira";
import { NumeroAgenteEnum } from "@contratados-rpg/shared/motores/v5/enums";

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

  protected readonly dados = computed(() => {
    const { escolhas, estado, nome, cor } = this.store.ficha()!;
    const { pesoCarregado, sobrecarregado } = this.store.agente();
    return {
      cor,
      nome: nome.trim() || "Sem nome",
      formacao: nomearFormacao(escolhas.formacao),
      carreira: `Nível ${escolhas.nivel}, ${obterPatente(estado.patente).nome}`,
      dinheiro: formatarDinheiro(estado.dinheiro),
      semDinheiro: estado.dinheiro < 0,
      peso: formatarNumero(pesoCarregado),
      sobrecarregado,
    };
  });
}
