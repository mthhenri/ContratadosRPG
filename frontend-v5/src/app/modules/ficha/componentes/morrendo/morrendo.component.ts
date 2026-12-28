import { Component, computed, inject, linkedSignal } from "@angular/core";
import {
  AtributoEnum,
  CondicaoEnum,
  type GrauLesaoEnum,
  NumeroAgenteEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import {
  avaliarTesteMorrendo,
  calcularDtInicialMorrendo,
  calcularDtMorrendo,
  GRAUS_LESAO,
  NOME_LESAO,
} from "@contratados-rpg/shared/motores/v5/estado";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { JogoAgente, type TesteFeito } from "../../jogo-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { Escolha } from "../escolha/escolha.component";
import { FimDaCena } from "../fim-da-cena/fim-da-cena.component";
import { NumeroDigitado } from "../numero-digitado/numero-digitado.component";
import { NumeroFicha } from "../numero-ficha/numero-ficha.component";

const SEM_LESAO = "";
const LEGADO_NINGUEM_MAIS_MORRE = 7;

/**
 * Vida em 0: entrar em Morrendo ou ficar Enlouquecido, a DT de cada teste e como sair. A DT fica na
 * ficha até o fim da cena, porque quem cai de novo continua de onde parou.
 */
@Component({
  selector: "app-morrendo",
  imports: [AvisoFicha, Botao, Escolha, FimDaCena, NumeroDigitado, NumeroFicha],
  templateUrl: "./morrendo.component.html",
  styleUrl: "./morrendo.component.scss",
})
export class Morrendo {
  private readonly store = inject(FichaAgenteStore);
  private readonly jogo = inject(JogoAgente);

  protected readonly podeEditar = this.store.podeEditar;
  /** Começa na do último golpe recebido pela ficha. */
  protected readonly lesao = linkedSignal<string>(() => this.jogo.lesaoDoGolpe() ?? SEM_LESAO);
  protected readonly opcoesLesao = [
    { valor: SEM_LESAO, rotulo: "Nenhuma" },
    ...GRAUS_LESAO.map((grau) => ({ valor: grau, rotulo: NOME_LESAO[grau] })),
  ];
  protected readonly DADOS = {
    numero: NumeroAgenteEnum.DADOS_TESTE, atributo: AtributoEnum.VIGOR,
  };
  protected readonly BONUS = {
    numero: NumeroAgenteEnum.VALOR_TESTE, atributo: AtributoEnum.VIGOR,
  };

  private readonly estado = computed(() => this.store.ficha()?.estado ?? null);
  private readonly condicao = computed(
    () => this.estado()?.condicoes.find(({ condicao }) => condicao === CondicaoEnum.MORRENDO),
  );
  protected readonly situacao = computed(() => {
    const estado = this.estado();
    const agente = this.store.agente();
    if (!estado || !agente) return null;
    if (this.condicao()) return "MORRENDO";
    const enlouquecido = estado.condicoes
      .some(({ condicao }) => condicao === CondicaoEnum.ENLOUQUECIDO);
    if (agente.vidaAtual <= 0 && !enlouquecido) return "ZERADA";
    return estado.dtMorrendo === null ? null : "FORA";
  });
  protected readonly acordado = computed(() => this.estado()?.acordado ?? false);
  protected readonly dt = computed(
    () => this.estado()?.dtMorrendo ?? calcularDtInicialMorrendo({}),
  );
  protected readonly dtAoCair = computed(() => calcularDtInicialMorrendo({
    lesao: (this.lesao() || null) as GrauLesaoEnum | null,
    proximaDt: this.estado()?.dtMorrendo ?? undefined,
  }));

  protected cair(): void {
    const valor = this.dtAoCair();
    this.store.mudar(
      this.por(CondicaoEnum.MORRENDO),
      { tipo: "DEFINIR", parte: "estado.dtMorrendo", valor },
      { tipo: "DEFINIR", parte: "estado.acordado", valor: false },
    );
    this.jogo.lesaoDoGolpe.set(null);
    this.lesao.set(SEM_LESAO);
  }

  protected enlouquecer(): void {
    this.store.mudar(this.por(CondicaoEnum.ENLOUQUECIDO));
  }

  /** O Último Esforço tira um dado do primeiro teste; o legado de quem salvou outros dá um. */
  protected testar(): void {
    const dt = this.dt();
    const legado = this.estado()?.legados.some(({ resultado }) =>
      resultado === LEGADO_NINGUEM_MAIS_MORRE);
    this.jogo.abrir({
      janela: "TESTE", titulo: "Teste de Morrendo", atributo: AtributoEnum.VIGOR, dt,
      semArea: true,
      nota: "Falhar é morrer. Um crítico que alcança a DT também acorda o agente.",
      ...(legado && { dados: [{ origem: "Ninguém Mais Morre Hoje", valor: 1 }] }),
      desfecho: (feito) => this.lerTeste(feito, dt),
    });
  }

  private lerTeste({ passou, teste }: TesteFeito, dt: number) {
    const resultado = passou && teste.total < dt ? "RESISTE"
      : avaliarTesteMorrendo({ total: teste.total, critico: teste.critico, dt });
    if (resultado === "MORRE") {
      return { texto: "O agente não resistiu. Antes de fechar, veja se algo ainda muda o teste." };
    }
    const acorda = resultado === "ACORDA";
    return {
      texto: acorda ? "Resistiu e acordou, ainda em Morrendo." : "Resistiu até o próximo turno.",
      acoes: [{
        rotulo: `Anotar: a DT sobe para ${calcularDtMorrendo(dt, 2)}`,
        fazer: () => {
          this.passar(acorda);
          this.jogo.fechar();
        },
      }],
    };
  }

  /** Passou no teste do turno: a DT sobe; com crítico, o agente também acorda. */
  protected passar(critico: boolean): void {
    this.mudarDt(calcularDtMorrendo(this.dt(), 2));
    if (critico) this.store.mudar({ tipo: "DEFINIR", parte: "estado.acordado", valor: true });
  }

  protected mudarDt(valor: number): void {
    this.store.mudar({ tipo: "DEFINIR", parte: "estado.dtMorrendo", valor });
  }

  protected estabilizar(): void {
    const condicao = this.condicao();
    if (!condicao) return;
    this.store.mudar(
      { tipo: "TIRAR", parte: "estado.condicoes", id: condicao.id },
      { tipo: "DEFINIR", parte: "estado.acordado", valor: false },
    );
  }

  private por(condicao: CondicaoEnum) {
    return {
      tipo: "POR", parte: "estado.condicoes", elemento: { id: crypto.randomUUID(), condicao },
    } as const;
  }
}
