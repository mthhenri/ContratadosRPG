import { Component, computed, inject, input, output } from "@angular/core";
import { HabilidadeEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { StepInput } from "../../../../shared/ui/stepper/step-input.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { JogoAgente } from "../../jogo-agente";
import type { HabilidadeUsavel, UsoMarcado } from "../../usos-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";

/** O que se escolhe nas que dão um dado ou um valor fixo. */
const ESCOLHAS: Readonly<Partial<Record<HabilidadeEnum, Record<"DADO" | "VALOR", string>>>> = {
  [HabilidadeEnum.NA_BASE_DO_ODIO]: { DADO: "+1 dado de dano", VALOR: "+2 no teste" },
  [HabilidadeEnum.CAMUFLAGEM_RAPIDA]: { DADO: "+1 dado", VALOR: "+2" },
  [HabilidadeEnum.PLANEJAMENTO_TATICO]: { DADO: "+1 dado", VALOR: "+3" },
  [HabilidadeEnum.ANALISE_TATICA]: { DADO: "+1 dado de dano", VALOR: "+1 dado no teste" },
};

interface BotaoUso {
  readonly chave: string;
  readonly usavel: HabilidadeUsavel;
  readonly escolha?: "DADO" | "VALOR";
  readonly ligado: boolean;
  readonly texto: string;
}

/** Marca as habilidades que entram agora e mostra o que elas custam antes de rolar. */
@Component({
  selector: "app-usos-habilidade",
  imports: [AvisoFicha, Botao, StepInput],
  templateUrl: "./usos-habilidade.component.html",
  styleUrls: ["../formulario-ficha.scss", "./usos-habilidade.component.scss"],
})
export class UsosHabilidade {
  private readonly store = inject(FichaAgenteStore);
  private readonly jogo = inject(JogoAgente);

  readonly rotulo = input.required<string>();
  readonly opcoes = input.required<readonly HabilidadeUsavel[]>();
  readonly marcados = input.required<readonly UsoMarcado[]>();
  /** Vantagens dadas por outra pessoa: não gastam nada do agente. */
  readonly semCusto = input(false);
  readonly mudou = output<readonly UsoMarcado[]>();

  protected readonly botoes = computed(() => this.opcoes()
    .filter(({ habilidade }) => this.obterMaximo(habilidade) === null)
    .flatMap((usavel): readonly BotaoUso[] => {
      const escolhas = usavel.habilidade && ESCOLHAS[usavel.habilidade];
      const marcado = this.achar(usavel.codigo);
      const custo = this.semCusto() || !usavel.custo ? "" : ` (${usavel.custo} E)`;
      if (!escolhas) {
        return [{
          chave: usavel.codigo, usavel, ligado: Boolean(marcado), texto: usavel.nome + custo,
        }];
      }
      return (["DADO", "VALOR"] as const).map((escolha) => ({
        chave: usavel.codigo + escolha, usavel, escolha,
        ligado: marcado !== undefined && (marcado.escolha ?? "DADO") === escolha,
        texto: `${usavel.nome}: ${escolhas[escolha]}${custo}`,
      }));
    }));
  protected readonly contadores = computed(() => this.opcoes().flatMap((usavel) => {
    const maximo = this.obterMaximo(usavel.habilidade);
    if (!maximo) return [];
    return [{
      usavel, maximo, pontos: this.achar(usavel.codigo)?.pontos ?? 0,
      texto: usavel.habilidade === HabilidadeEnum.ESFORCO_EXTRA
        ? "Esforço Extra: +1 a cada 3 de Vida" : "Fúria: +1 dado a cada ponto",
    }];
  }));
  protected readonly custo = computed(() => this.jogo.somarCusto(this.marcados()));
  protected readonly conta = computed(() => {
    const [custo, noLimite] = [this.custo(), this.jogo.somarCusto(this.marcados(), true)];
    const agente = this.store.agente();
    if (this.semCusto() || custo === 0 || !agente) return "";
    const gasto = (this.jogo.estado()?.gastoTurno ?? 0) + noLimite;
    return `Gasta ${custo} E. A Energia fica em ${agente.energiaAtual - custo}, e o turno, em `
      + `${gasto} de ${agente.limiteGasto.total} E.`;
  });
  protected readonly avisos = computed(() =>
    (this.semCusto() ? "" : this.jogo.listarAvisos(this.marcados()).join(" ")));
  protected readonly vazio = computed(() =>
    this.botoes().length === 0 && this.contadores().length === 0);

  protected alternar(usavel: HabilidadeUsavel, escolha?: "DADO" | "VALOR"): void {
    const marcado = this.achar(usavel.codigo);
    const outros = this.marcados().filter((uso) => uso !== marcado);
    const igual = marcado && (marcado.escolha ?? "DADO") === (escolha ?? "DADO");
    this.mudou.emit(igual ? outros : [...outros, { usavel, ...(escolha && { escolha }) }]);
  }

  protected contar(usavel: HabilidadeUsavel, pontos: number): void {
    const outros = this.marcados().filter((uso) => uso.usavel.codigo !== usavel.codigo);
    this.mudou.emit(pontos > 0 ? [...outros, { usavel, pontos }] : outros);
  }

  private achar(codigo: string): UsoMarcado | undefined {
    return this.marcados().find(({ usavel }) => usavel.codigo === codigo);
  }

  /** Até quantos pontos; `null` nas que só se ligam. */
  private obterMaximo(habilidade?: HabilidadeEnum): number | null {
    if (habilidade === HabilidadeEnum.ESFORCO_EXTRA) {
      return Math.floor((this.store.ficha()?.escolhas.nivel ?? 0) / 2);
    }
    return habilidade === HabilidadeEnum.MUSCULATURA_DE_IMPACTO
      ? this.jogo.estado()?.furia ?? 0 : null;
  }
}
