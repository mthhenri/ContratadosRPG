import { computed, effect, inject, Injectable, signal, untracked } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import { escreverFormula } from "@contratados-rpg/shared/motores/v5/comum";
import {
  guardarCombinacao, listarCombinacoes, MAXIMO_COMBINACOES, tirarCombinacao,
  type AgenteCombinacaoDto, type AgentePassoAtaqueDto, type AgentePassoDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { HABILIDADES } from "@contratados-rpg/shared/motores/v5/habilidades";

import { escreverTeste, listarAtaques, montarAtaque } from "./ataques-agente";
import { FichaAgenteStore } from "./ficha-agente.store";
import { InventarioAgente } from "./inventario-agente";
import { JogoAgente, type PedidoJogo, type RolagemFeita } from "./jogo-agente";

const NOME_PASSO: Readonly<Record<AgentePassoDto["tipo"], string>> = {
  ATAQUE: "Ataque", TESTE: "Teste", ROLAGEM: "Rolagem", HABILIDADE: "Habilidade",
};

/** Um passo escrito para a tela. */
export interface PassoDescrito {
  readonly passo: AgentePassoDto;
  readonly tipo: string;
  readonly nome: string;
  readonly formula: string;
  readonly custo: number;
  /** O que o agente perdeu desde que guardou. */
  readonly falta: string;
  readonly pode: boolean;
}

interface PassoAtivo {
  readonly chave: string;
  /** A janela do passo. Sem ela, a rolagem sai na hora. */
  readonly janela?: PedidoJogo["janela"];
  /** Na habilidade, quantas vezes ela já tinha sido usada. */
  readonly uso?: { readonly codigo: string; readonly antes: number };
}

/** As combinações do agente e o que cada passo delas já rolou nesta visita. */
@Injectable()
export class CombinacoesAgente {
  private readonly store = inject(FichaAgenteStore);
  private readonly inventario = inject(InventarioAgente);
  private readonly jogo = inject(JogoAgente);

  readonly lista = computed(() => {
    const ficha = this.store.ficha();
    return ficha ? listarCombinacoes(ficha.escolhas) : [];
  });
  readonly cheio = computed(() => this.lista().length >= MAXIMO_COMBINACOES);

  private readonly ativo = signal<PassoAtivo | null>(null);
  private readonly feitos = signal<ReadonlyMap<string, readonly RolagemFeita[]>>(new Map());

  constructor() {
    this.jogo.rolada$.pipe(takeUntilDestroyed()).subscribe((rolagem) => {
      const ativo = this.ativo();
      if (!ativo) return;
      // A janela de um passo não prende a tela: o que se rola por fora dela não é dele.
      const daJanela = !rolagem.livre && this.jogo.pedido()?.janela === ativo.janela;
      if (ativo.janela && !daJanela) return;
      this.definir(ativo.chave, [...this.feitos().get(ativo.chave) ?? [], rolagem]);
    });
    // Fechada a janela, o passo acabou.
    effect(() => {
      if (this.jogo.pedido()) return;
      untracked(() => this.encerrar());
    });
  }

  guardar(combinacao: AgenteCombinacaoDto): void {
    const ficha = this.store.ficha();
    if (!ficha) return;
    this.store.mudar(...guardarCombinacao(ficha.escolhas, combinacao));
    // O que já tinha rolado era dos passos de antes.
    this.recomecar(combinacao.id);
  }

  tirar(id: string): void {
    const ficha = this.store.ficha();
    if (ficha) this.store.mudar(...tirarCombinacao(ficha.escolhas, id));
  }

  /** `undefined` no passo que ainda não foi feito. */
  resultados(combinacaoId: string, passoId: string): readonly RolagemFeita[] | undefined {
    return this.feitos().get(`${combinacaoId}/${passoId}`);
  }

  recomecar(combinacaoId: string): void {
    this.feitos.update((antes) => new Map(
      [...antes].filter(([chave]) => !chave.startsWith(`${combinacaoId}/`)),
    ));
  }

  /** Faz o passo. Devolve por que a fórmula dele não se lê, ou "". */
  rodar(combinacao: AgenteCombinacaoDto, passo: AgentePassoDto): string {
    const chave = `${combinacao.id}/${passo.id}`;
    this.feitos.update((antes) => new Map([...antes].filter(([outra]) => outra !== chave)));
    switch (passo.tipo) {
      case "ATAQUE": {
        const { arremesso, itemId, habilidades } = passo;
        this.ativo.set({ chave, janela: "ATAQUE" });
        /** Rolar o Explosivo gasta o item: este confirma na janela. */
        const direto = this.acharArma(passo)?.grupo !== "EXPLOSIVO";
        this.jogo.abrir({ janela: "ATAQUE", itemId, arremesso, habilidades, direto });
        return "";
      }
      case "TESTE": {
        const { atributo, dt } = passo;
        this.ativo.set({ chave, janela: "TESTE" });
        const titulo = passo.nome || `Teste de ${NOME_ATRIBUTO[atributo]}`;
        this.jogo.abrir({ janela: "TESTE", titulo, atributo, dt, direto: true });
        return "";
      }
      case "ROLAGEM": {
        this.ativo.set({ chave });
        const motivo = this.jogo.rolarFormulaLivre(passo.nome || combinacao.nome, passo.expressao);
        this.ativo.set(null);
        return motivo;
      }
      case "HABILIDADE": {
        const { codigo } = passo;
        this.ativo.set({
          chave, janela: "HABILIDADE", uso: { codigo, antes: this.contarUsos(codigo) },
        });
        this.jogo.abrir({ janela: "HABILIDADE", codigo });
        return "";
      }
    }
  }

  descrever(passo: AgentePassoDto): PassoDescrito {
    const base = { passo, tipo: NOME_PASSO[passo.tipo], custo: 0, falta: "", pode: true };
    switch (passo.tipo) {
      case "ATAQUE":
        return { ...base, ...this.descreverAtaque(passo) };
      case "TESTE": {
        const teste = this.store.agente()?.testes[passo.atributo];
        return {
          ...base,
          nome: passo.nome || `Teste de ${NOME_ATRIBUTO[passo.atributo]}`,
          formula: [
            teste && escreverTeste(teste.dados.total, teste.valor.total),
            passo.dt !== undefined && `DT ${passo.dt}`,
          ].filter(Boolean).join(" · "),
        };
      }
      case "ROLAGEM":
        return { ...base, nome: passo.nome || "Rolagem", formula: passo.expressao };
      case "HABILIDADE": {
        const usavel = this.jogo.usaveis().find(({ codigo }) => codigo === passo.codigo);
        const custo = usavel?.custo ?? 0;
        return {
          ...base,
          nome: usavel?.nome ?? "Habilidade",
          formula: custo ? `gasta ${custo} E` : "sem custo fixo",
          custo,
          falta: usavel ? "" : "O agente não tem mais esta habilidade.",
          pode: Boolean(usavel),
        };
      }
    }
  }

  private descreverAtaque(passo: AgentePassoAtaqueDto) {
    const { arremesso, itemId, habilidades } = passo;
    const arma = this.acharArma(passo);
    const [entrada, calculado] = [this.store.entrada(), this.store.agente()];
    const ataque = arma && entrada && calculado ? montarAtaque({
      entrada, calculado, itens: this.inventario.itens(), itemId, arremesso, usadas: [],
    }) : null;
    const conhecidas = this.jogo.conhecidas();
    const esquecidas = habilidades.filter(({ habilidade }) => !conhecidas.has(habilidade))
      .map(({ habilidade }) => HABILIDADES[habilidade].nome);
    return {
      nome: [
        arma?.nome ?? "Item que não está em mãos",
        ...habilidades.map(({ habilidade }) => HABILIDADES[habilidade].nome),
      ].join(" + "),
      formula: ataque ? [
        escreverTeste(ataque.teste.dados.total, ataque.teste.valor.total),
        ataque.dano && escreverFormula(ataque.dano.formula),
      ].filter(Boolean).join(" · ") : "",
      custo: habilidades.reduce((soma, { habilidade }) =>
        soma + (this.jogo.usaveis().find(({ codigo }) => codigo === habilidade)?.custo ?? 0), 0),
      falta: [
        !arma && "Esta arma não está em mãos.",
        esquecidas.length > 0 && `O agente não tem mais: ${esquecidas.join(", ")}.`,
      ].filter(Boolean).join(" "),
      pode: Boolean(arma),
    };
  }

  private acharArma({ arremesso, itemId }: AgentePassoAtaqueDto) {
    return listarAtaques(this.inventario.itens()).find((opcao) =>
      opcao.itemId === itemId && Boolean(opcao.arremesso) === Boolean(arremesso));
  }

  private encerrar(): void {
    const ativo = this.ativo();
    if (!ativo) return;
    // A habilidade pode não rolar nada: o que diz que ela foi usada é o uso contado.
    const { chave, uso } = ativo;
    if (uso && this.contarUsos(uso.codigo) > uso.antes && !this.feitos().has(chave)) {
      this.definir(chave, []);
    }
    this.ativo.set(null);
  }

  private contarUsos(codigo: string): number {
    const usado = this.jogo.estado()?.usos.find(({ id }) => id === codigo);
    return usado ? usado.turno + usado.cena : 0;
  }

  private definir(chave: string, rolagens: readonly RolagemFeita[]): void {
    this.feitos.update((antes) => new Map(antes).set(chave, rolagens));
  }
}
