import { Component, computed, inject } from "@angular/core";
import { CondicaoEnum, NumeroAgenteEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { Chip } from "../../../../shared/ui/chip/chip.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { JogoAgente } from "../../jogo-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { EnergiaNegativa } from "../energia-negativa/energia-negativa.component";
import { LinhaVital } from "../linha-vital/linha-vital.component";
import { Morrendo } from "../morrendo/morrendo.component";

/** Vida, Energia e o gasto do turno, com o que acontece quando cada um passa do ponto. */
@Component({
  selector: "app-saude",
  imports: [AvisoFicha, Botao, Cartao, Chip, EnergiaNegativa, LinhaVital, Morrendo],
  templateUrl: "./saude.component.html",
  styleUrl: "./saude.component.scss",
})
export class Saude {
  private readonly store = inject(FichaAgenteStore);
  private readonly jogo = inject(JogoAgente);

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly agente = this.store.agente;
  protected readonly gasto = computed(() => this.store.ficha()?.estado.gastoTurno ?? 0);
  protected readonly emTurno = computed(() => this.jogo.estado()?.emTurno ?? false);
  protected readonly vidaExtra = computed(() => this.jogo.estado()?.vidaExtra ?? 0);
  protected readonly excesso = computed(
    () => this.gasto() - (this.agente()?.limiteGasto.total ?? 0),
  );
  protected readonly selos = computed(() => {
    const vigentes = new Set(this.agente()?.condicoes.map(({ condicao }) => condicao));
    return [
      { condicao: CondicaoEnum.MACHUCADO, nome: "Machucado", severidade: "aviso" as const },
      { condicao: CondicaoEnum.MORRENDO, nome: "Morrendo", severidade: "perigo" as const },
      { condicao: CondicaoEnum.INCONSCIENTE, nome: "Inconsciente", severidade: "perigo" as const },
    ].filter(({ condicao }) => vigentes.has(condicao));
  });

  protected readonly VIDA = { numero: NumeroAgenteEnum.VIDA_MAXIMA };
  protected readonly ENERGIA = { numero: NumeroAgenteEnum.ENERGIA_MAXIMA };
  protected readonly LIMITE = { numero: NumeroAgenteEnum.LIMITE_GASTO };
  /** A Energia desce sem limite; este é só o piso do campo de digitar. */
  protected readonly PISO_ENERGIA = -9999;

  protected somarVida(diferenca: number): void {
    this.store.mudar({ tipo: "SOMAR", parte: "estado.vidaAtual", diferenca });
  }

  protected somarEnergia(diferenca: number): void {
    this.store.mudar({ tipo: "SOMAR", parte: "estado.energiaAtual", diferenca });
  }

  /** O que entra no turno sai da Energia, como numa habilidade. */
  protected gastar(diferenca: number): void {
    this.store.mudar(
      { tipo: "SOMAR", parte: "estado.gastoTurno", diferenca },
      { tipo: "SOMAR", parte: "estado.energiaAtual", diferenca: -diferenca },
    );
  }

  protected virarTurno(): void {
    if (this.emTurno()) this.jogo.terminarTurno();
    else this.jogo.comecarTurno();
  }

  protected descansar(): void {
    this.jogo.abrir({ janela: "DESCANSO" });
  }
}
