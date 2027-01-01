import {
  Component, computed, DestroyRef, inject, input, linkedSignal, output, signal,
} from "@angular/core";
import { ATRIBUTOS, NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import { AtributoEnum, MomentoHabilidadeEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type {
  AgenteCombinacaoDto, AgentePassoAtaqueDto, AgentePassoDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { cabeNoAtaque } from "@contratados-rpg/shared/motores/v5/habilidades";

import { analisarFormula } from "../../../../shared/montador-rolagem/montador-modelo";
import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { listarAtaques, montarAtaque } from "../../ataques-agente";
import { CombinacoesAgente } from "../../combinacoes-agente";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { InventarioAgente } from "../../inventario-agente";
import { criarCodigo, JogoAgente } from "../../jogo-agente";
import type { HabilidadeUsavel } from "../../usos-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { Escolha } from "../escolha/escolha.component";
import { Marcas } from "../marcas/marcas.component";

/** Uma combinação nova ainda não tem código. */
export type RascunhoCombinacao = Omit<AgenteCombinacaoDto, "id"> & { readonly id: string | null };

const SOCO = "SOCO";
const ARREMESSO = "ARREMESSO:";
const MAXIMO_DE_PASSOS = 10;
const ANTES_DE_ROLAR: readonly (MomentoHabilidadeEnum | null)[] = [
  MomentoHabilidadeEnum.PREPARACAO, MomentoHabilidadeEnum.INTENSIFICACAO,
];

/** O nome e os passos de uma combinação, escritos no próprio cartão. */
@Component({
  selector: "app-editar-combinacao",
  imports: [AvisoFicha, Botao, BotaoIcone, Campo, Escolha, Icone, Marcas],
  templateUrl: "./editar-combinacao.component.html",
  styleUrls: ["../formulario-ficha.scss", "./editar-combinacao.component.scss"],
})
export class EditarCombinacao {
  private readonly store = inject(FichaAgenteStore);
  private readonly inventario = inject(InventarioAgente);
  private readonly jogo = inject(JogoAgente);
  private readonly combinacoes = inject(CombinacoesAgente);

  readonly inicial = input.required<RascunhoCombinacao>();
  readonly fechou = output<void>();

  protected readonly nome = linkedSignal(() => this.inicial().nome);
  protected readonly passos = linkedSignal(() => this.inicial().passos);
  protected readonly erro = signal("");

  protected readonly ATRIBUTOS = ATRIBUTOS
    .map((atributo) => ({ valor: atributo, rotulo: NOME_ATRIBUTO[atributo] }));
  protected readonly armas = computed(() => listarAtaques(this.inventario.itens())
    .map((opcao) => ({ valor: this.codificar(opcao), rotulo: opcao.nome })));
  protected readonly habilidades = computed(() => this.jogo.usaveis()
    .map(({ codigo, custo, nome }) => ({
      valor: codigo, rotulo: custo ? `${nome} (${custo} E)` : nome,
    })));

  protected readonly linhas = computed(() => this.passos().map((passo) => ({
    passo,
    tipo: this.combinacoes.descrever(passo).tipo,
    arma: passo.tipo === "ATAQUE" ? this.codificar(passo) : "",
    marcas: passo.tipo === "ATAQUE" ? this.listarMarcas(passo) : [],
  })));
  protected readonly custo = computed(() => this.passos()
    .reduce((soma, passo) => soma + this.combinacoes.descrever(passo).custo, 0));
  protected readonly aviso = computed(() => {
    const limite = this.store.agente()?.limiteGasto.total ?? 0;
    const usadas = this.passos().flatMap((passo) => (passo.tipo === "ATAQUE"
      ? passo.habilidades.map(({ habilidade }) => habilidade as string) : []));
    return [
      this.custo() > limite && `Custa ${this.custo()} E, e o limite de gasto do turno é ${limite}.`,
      new Set(usadas).size < usadas.length
        && "A mesma habilidade só vale uma vez por turno, e aparece em mais de um ataque.",
    ].filter(Boolean).join(" ");
  });
  protected readonly cabeMais = computed(() => this.passos().length < MAXIMO_DE_PASSOS);

  /** A última fórmula pedida ao montador. */
  private pedida: ((expressao: string) => void) | null = null;

  constructor() {
    // Sem o editor, o montador que ainda espera um passo volta ao uso comum.
    inject(DestroyRef).onDestroy(() => {
      if (this.jogo.passoMontado() === this.pedida) this.jogo.passoMontado.set(null);
    });
  }

  protected lerNome(evento: Event): void {
    this.nome.set((evento.target as HTMLInputElement).value);
    this.erro.set("");
  }

  protected juntarAtaque(): void {
    const anterior = [...this.passos()].reverse()
      .find((passo): passo is AgentePassoAtaqueDto => passo.tipo === "ATAQUE");
    const { arremesso, itemId } = anterior ?? {};
    this.juntar({
      id: criarCodigo(), tipo: "ATAQUE", habilidades: [],
      ...(itemId && { itemId }), ...(arremesso && { arremesso }),
    });
  }

  protected juntarTeste(): void {
    this.juntar({ id: criarCodigo(), tipo: "TESTE", atributo: AtributoEnum.DESTREZA });
  }

  protected juntarRolagem(): void {
    this.juntar({ id: criarCodigo(), tipo: "ROLAGEM", expressao: "" });
  }

  protected juntarHabilidade(): void {
    const [primeira] = this.habilidades();
    this.juntar({ id: criarCodigo(), tipo: "HABILIDADE", codigo: primeira.valor });
  }

  protected tirar(id: string): void {
    this.passos.update((passos) => passos.filter((passo) => passo.id !== id));
  }

  protected mover(indice: number, quanto: -1 | 1): void {
    this.passos.update((passos) => {
      const novos = [...passos];
      const [passo] = novos.splice(indice, 1);
      novos.splice(indice + quanto, 0, passo);
      return novos;
    });
  }

  protected escolherArma(id: string, valor: string): void {
    const arma = valor === SOCO ? {} : valor.startsWith(ARREMESSO)
      ? { itemId: valor.slice(ARREMESSO.length), arremesso: true } : { itemId: valor };
    this.trocar(id, (passo) => (passo.tipo === "ATAQUE"
      ? { id, tipo: passo.tipo, habilidades: passo.habilidades, ...arma } : passo));
  }

  protected alternar(id: string, codigo: string): void {
    this.trocar(id, (passo) => {
      if (passo.tipo !== "ATAQUE") return passo;
      const sem = passo.habilidades.filter(({ habilidade }) => habilidade !== codigo);
      const { habilidade } = this.jogo.usaveis().find((usavel) => usavel.codigo === codigo)!;
      return {
        ...passo, habilidades: sem.length < passo.habilidades.length || !habilidade
          ? sem : [...sem, { habilidade }],
      };
    });
  }

  protected escolherAtributo(id: string, valor: string): void {
    this.trocar(id, (passo) => (passo.tipo === "TESTE"
      ? { ...passo, atributo: valor as AtributoEnum } : passo));
  }

  protected escolherHabilidade(id: string, codigo: string): void {
    this.trocar(id, (passo) => (passo.tipo === "HABILIDADE" ? { ...passo, codigo } : passo));
  }

  /** Nome e DT vazios saem do passo, em vez de ficarem em branco. */
  protected ler(id: string, campo: "nome" | "dt" | "expressao", evento: Event): void {
    const escrito = (evento.target as HTMLInputElement).value;
    this.trocar(id, (passo) => {
      const novo: Record<string, unknown> = { ...passo, [campo]: escrito };
      if (campo === "dt") novo[campo] = Math.min(999, Math.max(0, Math.trunc(Number(escrito))));
      if (escrito === "" && campo !== "expressao") delete novo[campo];
      return novo as unknown as AgentePassoDto;
    });
    this.erro.set("");
  }

  protected montar(id: string, expressao: string): void {
    this.pedida = (nova) => {
      this.trocar(id, (passo) => (passo.tipo === "ROLAGEM" ? { ...passo, expressao: nova } : passo));
      this.erro.set("");
    };
    this.jogo.montarPasso(expressao, this.pedida);
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    const nome = this.nome().trim();
    const motivo = this.recusar(nome);
    this.erro.set(motivo);
    if (motivo) return;
    this.combinacoes.guardar({
      id: this.inicial().id ?? criarCodigo(), nome, passos: this.passos(),
    });
    this.fechou.emit();
  }

  private recusar(nome: string): string {
    if (!nome) return "Dê um nome para a combinação.";
    if (this.passos().length === 0) return "Junte pelo menos um passo.";
    for (const [indice, passo] of this.passos().entries()) {
      if (passo.tipo !== "ROLAGEM") continue;
      const analise = analisarFormula(passo.expressao);
      if (analise.estado === "VAZIA") return `Passo ${indice + 1}: escreva ou monte a fórmula.`;
      if (analise.estado === "INVALIDA") return `Passo ${indice + 1}: ${analise.erro}`;
    }
    return "";
  }

  private juntar(passo: AgentePassoDto): void {
    this.passos.update((passos) => [...passos, passo]);
    this.erro.set("");
  }

  private trocar(id: string, mudar: (passo: AgentePassoDto) => AgentePassoDto): void {
    this.passos.update((passos) => passos.map((passo) => (passo.id === id ? mudar(passo) : passo)));
  }

  private listarMarcas(passo: AgentePassoAtaqueDto) {
    const marcadas = new Set<string>(passo.habilidades.map(({ habilidade }) => habilidade));
    return this.jogo.usaveis()
      .filter((usavel) => this.cabe(passo, usavel))
      .map(({ codigo, custo, nome }) => ({
        codigo, rotulo: custo ? `${nome} (${custo} E)` : nome, ligado: marcadas.has(codigo),
      }));
  }

  /** Só o que se escolhe antes de rolar: o resto depende do que sair nos dados. */
  private cabe(
    { arremesso, itemId }: AgentePassoAtaqueDto, { habilidade, momento }: HabilidadeUsavel,
  ): boolean {
    const [entrada, calculado] = [this.store.entrada(), this.store.agente()];
    if (!habilidade || !entrada || !calculado || !ANTES_DE_ROLAR.includes(momento)) return false;
    const ataque = montarAtaque({
      entrada, calculado, itens: this.inventario.itens(), itemId, arremesso, usadas: [],
    });
    return ataque !== null && !ataque.torreta && cabeNoAtaque(habilidade, {
      ...ataque, atributo: ataque.teste.atributo, furtivo: true, critico: true,
    });
  }

  private codificar(
    { arremesso, itemId }: { readonly itemId?: string; readonly arremesso?: boolean },
  ): string {
    if (!itemId) return SOCO;
    return arremesso ? ARREMESSO + itemId : itemId;
  }
}
