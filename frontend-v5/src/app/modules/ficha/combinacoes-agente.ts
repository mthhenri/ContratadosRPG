import { computed, effect, inject, Injectable, signal, untracked } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import { escreverFormula } from "@contratados-rpg/shared/motores/v5/comum";
import { AtributoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import {
  guardarCombinacao, listarCombinacoes, MAXIMO_COMBINACOES, tirarCombinacao,
  type AgenteCombinacaoDto, type AgentePassoAtaqueDto, type AgentePassoDto,
  type AgentePassoTesteDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { calcularEfeitosTeste, HABILIDADES } from "@contratados-rpg/shared/motores/v5/habilidades";
import { rolarFormula, rolarTeste } from "@contratados-rpg/shared/motores/v5/rolagem";

import { escreverTeste, listarAtaques, montarAtaque } from "./ataques-agente";
import { FichaAgenteStore } from "./ficha-agente.store";
import { InventarioAgente } from "./inventario-agente";
import { criarCodigo, JogoAgente, type PedidoJogo, type RolagemFeita } from "./jogo-agente";
import { MarcasHabilidade } from "./marcas-habilidade";
import { guardarFormula, guardarTeste } from "./resultado-guardado";
import { listarUsadas, marcarDoPasso } from "./usos-agente";

const NOME_PASSO: Readonly<Record<AgentePassoDto["tipo"], string>> = {
  ATAQUE: "Ataque", TESTE: "Teste", ROLAGEM: "Rolagem", HABILIDADE: "Habilidade",
};

/** Uma combinação nova ainda não tem código. */
export type RascunhoCombinacao = Omit<AgenteCombinacaoDto, "id"> & { readonly id: string | null };

const ORIGEM = "Combinação";

export type TipoDoPasso = AgentePassoDto["tipo"];

/** Um passo em branco, como cada tipo começa. */
export function criarPasso(tipo: TipoDoPasso, codigoHabilidade = ""): AgentePassoDto {
  const id = criarCodigo();
  switch (tipo) {
    case "ATAQUE":
      return { id, tipo, habilidades: [] };
    case "TESTE":
      return { id, tipo, atributo: AtributoEnum.LUTA };
    case "ROLAGEM":
      return { id, tipo, expressao: "" };
    case "HABILIDADE":
      return { id, tipo, codigo: codigoHabilidade };
  }
}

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
  private readonly marcas = inject(MarcasHabilidade);

  readonly lista = computed(() => {
    const ficha = this.store.ficha();
    return ficha ? listarCombinacoes(ficha.escolhas) : [];
  });
  readonly cheio = computed(() => this.lista().length >= MAXIMO_COMBINACOES);

  private readonly _editando = signal<RascunhoCombinacao | null>(null);
  /** A combinação aberta na janela de montar. */
  readonly editando = this._editando.asReadonly();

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

  editar(rascunho: RascunhoCombinacao): void {
    if (this.store.podeEditar()) this._editando.set({ ...rascunho });
  }

  fecharEdicao(): void {
    this._editando.set(null);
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
        const { arremesso, itemId, habilidades, daMesa, dados } = passo;
        this.ativo.set({ chave, janela: "ATAQUE" });
        /** Rolar o Explosivo gasta o item: este confirma na janela. */
        const direto = this.acharArma(passo)?.grupo !== "EXPLOSIVO";
        this.jogo.abrir({
          janela: "ATAQUE", itemId, arremesso, habilidades, daMesa, dados, direto,
        });
        return "";
      }
      case "TESTE": {
        const { atributo, dt, dados, bonus, habilidades, daMesa } = passo;
        this.ativo.set({ chave, janela: "TESTE" });
        const titulo = passo.nome || `Teste de ${NOME_ATRIBUTO[atributo]}`;
        this.jogo.abrir({
          janela: "TESTE", titulo, atributo, dt, habilidades, daMesa, direto: true,
          ...(dados && { dados: [{ origem: ORIGEM, valor: dados }] }),
          ...(bonus && { valor: [{ origem: ORIGEM, valor: bonus }] }),
        });
        return "";
      }
      case "ROLAGEM": {
        const usos = marcarDoPasso(this.jogo.usaveis(), passo.habilidades, passo.daMesa);
        this.ativo.set({ chave });
        const motivo = this.jogo.rolarFormulaLivre(passo.nome || combinacao.nome, passo.expressao);
        this.ativo.set(null);
        if (!motivo && usos.length > 0) this.marcas.usar(usos);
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
        const { nomes, custo, falta } = this.descreverUsos(passo);
        return {
          ...base, custo, falta,
          nome: [passo.nome || `Teste de ${NOME_ATRIBUTO[passo.atributo]}`, ...nomes].join(" + "),
          formula: this.escreverPassoTeste(passo),
        };
      }
      case "ROLAGEM": {
        const { nomes, custo, falta } = this.descreverUsos(passo);
        return {
          ...base, custo, falta,
          nome: [passo.nome || "Rolagem", ...nomes].join(" + "),
          formula: passo.expressao,
        };
      }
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

  /** Rola os dados de um passo para ver como saem: não gasta Energia nem conta no passo. */
  testar(passo: AgentePassoDto, nome: string): readonly RolagemFeita[] {
    if (!this.store.podeEditar()) return [];
    const feitas: RolagemFeita[] = [];
    const ouvindo = this.jogo.rolada$.subscribe((feita) => feitas.push(feita));
    const titulo = `Teste do passo: ${nome}`;
    if (passo.tipo === "ROLAGEM") {
      this.jogo.rolarFormulaLivre(titulo, passo.expressao);
    } else {
      this.rolarDadosDoPasso(passo, titulo);
    }
    ouvindo.unsubscribe();
    return feitas;
  }

  private rolarDadosDoPasso(passo: AgentePassoDto, titulo: string): void {
    const registrar = (detalhe: string, total: number, resultado: RolagemFeita["resultado"]) =>
      this.jogo.registrar({ titulo, detalhe, total: String(total), resultado, livre: true });
    if (passo.tipo === "TESTE") {
      const conta = this.contarTeste(passo);
      if (!conta) return;
      const teste = rolarTeste({ dados: conta.dados, valorFixo: conta.valor });
      registrar("Teste", teste.total, guardarTeste(teste));
      return;
    }
    if (passo.tipo !== "ATAQUE") return;
    const ataque = this.montarDoPasso(passo);
    if (!ataque) return;
    const { dados, valor } = ataque.teste;
    const teste = rolarTeste({
      dados: dados.total + (passo.dados ?? 0), valorFixo: valor.total,
    });
    /** A mais nova fica em cima: o dano entra primeiro, e o teste é lido antes dele. */
    if (ataque.dano) {
      const dano = rolarFormula({ formula: ataque.dano.formula });
      registrar("Dano", dano.total, guardarFormula({ ...dano, dano: ataque.dano.tipo?.tipo }));
    }
    registrar("Teste", teste.total, guardarTeste(teste));
  }

  /** O pool e o bônus de um passo de teste, com o que as habilidades dele mudam. */
  private contarTeste(passo: AgentePassoTesteDto) {
    const agente = this.store.agente();
    if (!agente) return null;
    const { atributo, dados = 0, bonus = 0, habilidades, daMesa } = passo;
    const usadas = listarUsadas(marcarDoPasso(this.jogo.usaveis(), habilidades, daMesa));
    const efeitos = calcularEfeitosTeste({ atributo, usadas });
    const base = agente.testes[efeitos.atributo];
    const somar = (parcelas: readonly { readonly valor: number }[]) =>
      parcelas.reduce((soma, parcela) => soma + parcela.valor, 0);
    return {
      dados: base.dados.total + dados + somar(efeitos.dados),
      valor: base.valor.total + bonus + somar(efeitos.valor),
    };
  }

  private escreverPassoTeste(passo: AgentePassoTesteDto): string {
    const conta = this.contarTeste(passo);
    return [
      conta && escreverTeste(conta.dados, conta.valor),
      passo.dt !== undefined && `DT ${passo.dt}`,
    ].filter(Boolean).join(" · ");
  }

  montarDoPasso({ arremesso, itemId, habilidades, daMesa }: AgentePassoAtaqueDto) {
    const [entrada, calculado] = [this.store.entrada(), this.store.agente()];
    const usadas = listarUsadas(marcarDoPasso(this.jogo.usaveis(), habilidades, daMesa));
    return entrada && calculado && montarAtaque({
      entrada, calculado, itens: this.inventario.itens(), itemId, arremesso, usadas,
    });
  }

  /** O que as habilidades de um passo chamam, custam e o que se perdeu delas. */
  private descreverUsos(
    { habilidades = [], daMesa = [] }: Pick<AgentePassoTesteDto, "habilidades" | "daMesa">,
  ) {
    const usos = marcarDoPasso(this.jogo.usaveis(), habilidades, daMesa);
    const conhecidas = this.jogo.conhecidas();
    const esquecidas = habilidades.filter(({ habilidade }) => !conhecidas.has(habilidade))
      .map(({ habilidade }) => HABILIDADES[habilidade].nome);
    const daFicha = usos.filter(({ usavel }) => !usavel.habilidade);
    return {
      nomes: [
        ...habilidades.map(({ habilidade }) => HABILIDADES[habilidade].nome),
        ...daFicha.map(({ usavel }) => usavel.nome),
      ],
      custo: this.jogo.somarCusto(usos),
      falta: [
        esquecidas.length > 0 && `O agente não tem mais: ${esquecidas.join(", ")}.`,
        daFicha.length < daMesa.length && "Uma habilidade da mesa saiu da ficha.",
      ].filter(Boolean).join(" "),
    };
  }

  private descreverAtaque(passo: AgentePassoAtaqueDto) {
    const { dados = 0 } = passo;
    const { nomes, custo, falta } = this.descreverUsos(passo);
    const arma = this.acharArma(passo);
    const ataque = arma ? this.montarDoPasso(passo) : null;
    return {
      nome: [arma?.nome ?? "Item que não está em mãos", ...nomes].join(" + "),
      formula: ataque ? [
        escreverTeste(ataque.teste.dados.total + dados, ataque.teste.valor.total),
        ataque.dano && escreverFormula(ataque.dano.formula),
      ].filter(Boolean).join(" · ") : "",
      custo,
      falta: [!arma && "Esta arma não está em mãos.", falta].filter(Boolean).join(" "),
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
