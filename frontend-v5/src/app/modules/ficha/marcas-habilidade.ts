import { computed, effect, inject, Injectable, signal, untracked } from "@angular/core";
import { AmplificadorEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { calcularNumerosHabilidade } from "@contratados-rpg/shared/motores/v5/habilidades";

import { FichaAgenteStore } from "./ficha-agente.store";
import { JogoAgente } from "./jogo-agente";
import { pedeMaisQueEnergia } from "./regras-de-uso";
import type { HabilidadeUsavel, UsoMarcado } from "./usos-agente";

/**
 * As habilidades marcadas para gastar de uma vez. Não há regra nova: as que só custam Energia são
 * cobradas juntas, e as que pedem alguma escolha abrem a janela delas, uma depois da outra.
 */
@Injectable()
export class MarcasHabilidade {
  private readonly store = inject(FichaAgenteStore);
  private readonly jogo = inject(JogoAgente);

  private readonly marcadas = signal<ReadonlySet<string>>(new Set());
  private readonly fila = signal<readonly string[]>([]);

  /** Só conta o que ainda dá para usar: a habilidade tirada da ficha sai sozinha. */
  readonly usos = computed<readonly UsoMarcado[]>(() => this.jogo.usaveis()
    .filter(({ codigo }) => this.marcadas().has(codigo)).map((usavel) => ({ usavel })));
  readonly total = computed(() => this.jogo.somarCusto(this.usos()));
  readonly avisos = computed(() => this.jogo.listarAvisos(this.usos()));

  constructor() {
    effect(() => {
      if (this.jogo.pedido() === null && this.fila().length > 0) {
        untracked(() => this.abrirProxima());
      }
    });
  }

  marcada(codigo: string): boolean {
    return this.marcadas().has(codigo);
  }

  alternar(codigo: string): void {
    this.marcadas.update((antes) => {
      const depois = new Set(antes);
      if (!depois.delete(codigo)) depois.add(codigo);
      return depois;
    });
  }

  /** As que já foram pagas numa rolagem saem da marca. */
  desmarcar(usos: readonly UsoMarcado[]): void {
    const pagas = new Set(usos.map(({ usavel }) => usavel.codigo));
    this.marcadas.update((antes) => new Set([...antes].filter((codigo) => !pagas.has(codigo))));
  }

  gastar(): void {
    if (!this.store.podeEditar()) return;
    const usos = this.usos();
    this.marcadas.set(new Set());
    this.usar(usos);
  }

  /** Gasta estas, marcadas na ficha ou não. */
  usar(usos: readonly UsoMarcado[]): void {
    if (!this.store.podeEditar()) return;
    const diretos = usos.filter(({ usavel }) => !this.precisaDaJanela(usavel));
    const comJanela = usos.filter((uso) => !diretos.includes(uso));
    if (diretos.length > 0) {
      this.jogo.cobrar(diretos);
      for (const { usavel } of diretos) {
        this.jogo.registrar({
          titulo: usavel.nome, detalhe: "Habilidade usada", total: `${usavel.custo ?? 0} E`,
        });
      }
    }
    this.fila.set(comJanela.map(({ usavel }) => usavel.codigo));
  }

  private abrirProxima(): void {
    const [codigo, ...resto] = this.fila();
    this.fila.set(resto);
    this.jogo.abrir({ janela: "HABILIDADE", codigo });
  }

  private precisaDaJanela({ custo, habilidade }: HabilidadeUsavel): boolean {
    if (custo === null) return true;
    if (custo > 0 && this.jogo.obterAmplificador(AmplificadorEnum.CONSERVADOR)) return true;
    if (!habilidade) return false;
    const [agente, ficha] = [this.store.agente(), this.store.ficha()];
    const rolaDados = agente && ficha && calcularNumerosHabilidade({
      habilidade, atributos: agente.atributos, nivel: ficha.escolhas.nivel, bonus: agente.bonus,
      ajustes: ficha.ajustes,
    }).some(({ valor }) => "dados" in valor);
    return pedeMaisQueEnergia(habilidade) || Boolean(rolaDados);
  }
}
