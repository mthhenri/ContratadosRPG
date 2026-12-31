import { Component, computed, inject, signal } from "@angular/core";
import { escreverFormula } from "@contratados-rpg/shared/motores/v5/comum";
import { ehCondicaoDeDano } from "@contratados-rpg/shared/motores/v5/dano";
import { HabilidadeEnum, NumeroAgenteEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { ITENS } from "@contratados-rpg/shared/motores/v5/equipamento";
import { CONDICOES } from "@contratados-rpg/shared/motores/v5/estado";
import { encerrarItemTomado } from "@contratados-rpg/shared/motores/v5/gravacao";
import { calcularEnergiaCicatriz } from "@contratados-rpg/shared/motores/v5/identidade";
import { rolarFormula } from "@contratados-rpg/shared/motores/v5/rolagem";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { COMBATE_DA_FICHA } from "../../combate-da-ficha";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { criarCodigo, JogoAgente } from "../../jogo-agente";
import { nomearEfeito } from "../../nomear-efeito";
import { guardarFormula } from "../../resultado-guardado";
import { AcoesJogo, type AcaoJogo } from "../acoes-jogo/acoes-jogo.component";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { LinhaVital } from "../linha-vital/linha-vital.component";
import { FimDaCena } from "../fim-da-cena/fim-da-cena.component";
import { GrupoLista } from "../grupo-lista/grupo-lista.component";
import { ItemLista } from "../item-lista/item-lista.component";
import { NumeroFicha } from "../numero-ficha/numero-ficha.component";
import { Passo } from "../passo/passo.component";

const CICATRIZ = "CICATRIZ";

/** O turno do agente: começar, reagir, terminar, e tudo que dura um tempo. */
@Component({
  selector: "app-turno",
  imports: [
    AcoesJogo, AvisoFicha, Botao, Cartao, FimDaCena, GrupoLista, ItemLista, LinhaVital, NumeroFicha,
    Passo,
  ],
  templateUrl: "./turno.component.html",
  styleUrls: ["../formulario-ficha.scss", "../rolagens.scss"],
})
export class Turno {
  private readonly store = inject(FichaAgenteStore);
  private readonly jogo = inject(JogoAgente);
  private readonly combate = inject(COMBATE_DA_FICHA, { optional: true });

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly recado = signal("");
  /** Quanto o agente anda no turno, à vista sem trocar de aba. */
  protected readonly DESLOCAMENTO = { numero: NumeroAgenteEnum.DESLOCAMENTO };

  protected readonly gasto = computed(() => this.jogo.estado()?.gastoTurno ?? 0);
  protected readonly limite = computed(() => this.store.agente()?.limiteGasto.total ?? 0);
  protected readonly LIMITE = { numero: NumeroAgenteEnum.LIMITE_GASTO };
  protected readonly emTurno = computed(() => this.jogo.estado()?.emTurno ?? false);
  protected readonly resumo = computed(() => {
    const [agente, estado] = [this.store.agente(), this.jogo.estado()];
    if (!agente || !estado) return "";
    const { total } = agente.limiteGasto;
    return `${estado.emTurno ? "No turno do agente" : "Fora do turno do agente"}. Resta `
      + `${Math.max(0, total - estado.gastoTurno)} de ${total} E no limite de gasto.`;
  });
  /** No combate, quem começa e termina o turno é a ordem da mesa. */
  private readonly noCombate = computed(() => {
    const ficha = this.store.aberta();
    const lugar = ficha && this.combate?.achar(ficha.id);
    return lugar?.emAndamento ? lugar : null;
  });
  /** O que o botão do turno faz agora; `null` enquanto outro age no combate. */
  protected readonly botao = computed(() => {
    const lugar = this.noCombate();
    if (lugar) {
      return lugar.ehAVez
        ? { rotulo: "Passar a vez", fazer: () => this.combate!.passarVez() } : null;
    }
    return this.emTurno()
      ? { rotulo: "Terminar meu turno", fazer: () => this.terminar() }
      : { rotulo: "Começar meu turno", fazer: () => this.comecar() };
  });
  protected readonly acaoPerdida = computed(() => {
    const perdida = this.jogo.estado()?.acaoPadraoPerdida;
    if (!perdida) return "";
    return `Insolação: o agente perde a ação padrão ${
      perdida === "AGORA" ? "deste turno" : "do próximo turno"}.`;
  });
  /** As que ainda não cobraram o dano deste turno. */
  protected readonly cobrancas = computed(() => {
    const estado = this.jogo.estado();
    if (!estado?.emTurno) return [];
    const sofridas = new Set(estado.usos.filter(({ turno }) => turno > 0).map(({ id }) => id));
    return estado.condicoes
      .filter(({ condicao, id }) => ehCondicaoDeDano(condicao) && !sofridas.has(id))
      .map(({ acumulos = 1, condicao, faces = 6, id }) => ({
        id, nome: CONDICOES[condicao].nome, dados: `${acumulos}D${faces}`,
      }));
  });
  protected readonly acoes = computed<readonly AcaoJogo[]>(() => [
    { rotulo: "Recebi um golpe", fazer: () => this.jogo.abrir({ janela: "GOLPE" }) },
    { rotulo: "Resistir a uma condição", fazer: () => this.jogo.abrir({ janela: "RESISTIR" }) },
    { rotulo: "Recebi um efeito", fazer: () => this.jogo.abrir({ janela: "EFEITO" }) },
    { rotulo: "Rolar Iniciativa", fazer: () => this.jogo.abrir({ janela: "INICIATIVA" }) },
    ...this.listarCicatriz(),
    { rotulo: "Descansar", fazer: () => this.jogo.abrir({ janela: "DESCANSO" }) },
  ]);

  protected readonly temFuria = computed(() =>
    this.jogo.conhecidas().has(HabilidadeEnum.MUSCULATURA_DE_IMPACTO));
  protected readonly furia = computed(() => this.jogo.estado()?.furia ?? 0);
  protected readonly maximoFuria = computed(() =>
    Math.max(this.furia(), this.store.agente()?.atributos.VIGOR ?? 0));
  protected readonly vidaExtra = computed(() => this.jogo.estado()?.vidaExtra ?? 0);
  protected readonly guardados = computed(() =>
    (this.jogo.estado()?.dadosGuardados ?? []).map(({ valor }) => valor).join(", "));

  protected readonly emVigor = computed(() => {
    const estado = this.jogo.estado();
    if (!estado) return [];
    return [
      ...estado.efeitos.map(({ efeito, id, turnos }) => ({
        id, nome: nomearEfeito(efeito), etiqueta: this.escreverPrazo(turnos), descricao: "",
        tirar: () => this.store.mudar({ tipo: "TIRAR", parte: "estado.efeitos", id }),
      })),
      ...estado.itensAtivos.map((ativo) => ({
        id: ativo.id, nome: ITENS[ativo.item].nome, etiqueta: this.escreverPrazo(ativo.turnos),
        descricao: ativo.dano ? `Segura ${ativo.dano} de dano, que entram quando ela acabar.` : "",
        tirar: () => this.store.mudar(
          ...encerrarItemTomado(ativo, { ficha: this.store.ficha()!, criarCodigo }),
        ),
      })),
    ];
  });

  /** O que entra no turno sai da Energia, como numa habilidade. */
  protected gastar(diferenca: number): void {
    this.store.mudar(
      { tipo: "SOMAR", parte: "estado.gastoTurno", diferenca },
      { tipo: "SOMAR", parte: "estado.energiaAtual", diferenca: -diferenca },
    );
  }

  private comecar(): void {
    this.recado.set("");
    this.jogo.comecarTurno();
  }

  private terminar(): void {
    this.recado.set("");
    this.jogo.terminarTurno();
  }

  protected cobrar(id: string): void {
    this.jogo.abrir({ janela: "CONDICAO", id });
  }

  protected mudarFuria(furia: number): void {
    this.store.mudar({ tipo: "SOMAR", parte: "estado.furia", diferenca: furia - this.furia() });
  }

  protected mudarVidaExtra(vidaExtra: number): void {
    this.store.mudar({
      tipo: "SOMAR", parte: "estado.vidaExtra", diferenca: vidaExtra - this.vidaExtra(),
    });
  }

  /** A Cicatriz que pesa na cena devolve Energia, uma vez por cena. */
  private listarCicatriz(): readonly AcaoJogo[] {
    const ficha = this.store.ficha();
    if (!ficha?.escolhas.origem?.cicatriz
      || ficha.estado.usos.some(({ id }) => id === CICATRIZ)) return [];
    const dado = calcularEnergiaCicatriz(ficha.escolhas.nivel);
    const formula = { dados: [dado], fixo: 0 };
    return [{
      rotulo: `A Cicatriz pesou: +${escreverFormula(formula)} E`,
      fazer: () => {
        const rolada = rolarFormula({ formula });
        const { total } = rolada;
        this.jogo.contar(CICATRIZ, {
          tipo: "SOMAR", parte: "estado.energiaAtual", diferenca: total,
        });
        this.jogo.registrar({
          titulo: "Cicatriz", detalhe: escreverFormula(formula), total: String(total),
          resultado: guardarFormula(rolada),
        });
        this.recado.set(`A Cicatriz devolveu ${total} de Energia.`);
      },
    }];
  }

  private escreverPrazo(turnos: number | undefined): string {
    if (turnos === undefined) return "até o fim da cena";
    return turnos === 1 ? "mais 1 turno" : `mais ${turnos} turnos`;
  }
}
