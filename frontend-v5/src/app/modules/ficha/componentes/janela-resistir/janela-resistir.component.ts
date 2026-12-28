import { Component, computed, inject, linkedSignal, signal } from "@angular/core";
import { NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import { ehCondicaoDeDano } from "@contratados-rpg/shared/motores/v5/dano";
import {
  type AtributoEnum, CondicaoEnum, MaestriaEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import { CONDICOES } from "@contratados-rpg/shared/motores/v5/estado";
import type { AgenteCondicaoDto, MudancaDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { criarCodigo, JogoAgente } from "../../jogo-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { Escolha } from "../escolha/escolha.component";
import { Passo } from "../passo/passo.component";

const TURNOS_DE_DANO = 3;
const LEGADO_AINDA_DE_PE = 1;
const BONUS_AINDA_DE_PE = 2;
const DO_ORGANISMO: readonly CondicaoEnum[] = [
  CondicaoEnum.SANGRAMENTO, CondicaoEnum.ENVENENADO, CondicaoEnum.ATORDOADO,
  CondicaoEnum.ELETRIFICADO,
];
const FACES = [4, 6, 8, 10, 12]
  .map((faces) => ({ valor: String(faces), rotulo: `1D${faces}` }));

/** O teste contra uma condição. Quem falha já fica com ela na ficha. */
@Component({
  selector: "app-janela-resistir",
  imports: [AvisoFicha, Botao, Escolha, Passo],
  template: `
    <div class="formulario">
      <app-escolha
        rotulo="Condição"
        placeholder="Escolha a condição"
        [opcoes]="CONDICOES"
        [valor]="condicao()"
        (escolheu)="condicao.set($event)"
      />
      @if (escolhida(); as escolhida) {
        <p class="formulario__nota">{{ escolhida.efeito }}</p>
        @if (imune()) {
          <app-aviso-ficha>Organismo Teimoso: o agente é imune a ela.</app-aviso-ficha>
        }
        <div class="formulario__dupla">
          <app-escolha
            rotulo="Testar"
            [opcoes]="atributos()"
            [valor]="atributo()"
            (escolheu)="atributo.set($event)"
          />
          <app-passo rotulo="DT" [valor]="dt()" (mudou)="dt.set($event)" />
          @if (deDano()) {
            <app-escolha
              rotulo="Dado por acúmulo"
              [opcoes]="FACES"
              [valor]="faces()"
              (escolheu)="faces.set($event)"
            />
          }
          <app-passo
            rotulo="Turnos que dura"
            [min]="1"
            [max]="20"
            [valor]="turnos()"
            (mudou)="turnos.set($event)"
          />
        </div>
        <div class="formulario__acoes">
          <button
            app-botao
            variante="secundario"
            estilo="contorno"
            tamanho="medio"
            type="button"
            (click)="por()"
          >
            Pôr sem testar
          </button>
          <button app-botao variante="primario" tamanho="medio" type="button" (click)="testar()">
            Testar
          </button>
        </div>
      }
    </div>
  `,
  styleUrl: "../formulario-ficha.scss",
})
export class JanelaResistir {
  private readonly store = inject(FichaAgenteStore);
  private readonly jogo = inject(JogoAgente);

  protected readonly FACES = FACES;
  protected readonly CONDICOES = Object.values(CondicaoEnum)
    .filter((condicao) => CONDICOES[condicao].resiste.length > 0)
    .map((condicao) => ({ valor: condicao, rotulo: CONDICOES[condicao].nome }))
    .sort((uma, outra) => uma.rotulo.localeCompare(outra.rotulo, "pt-BR"));

  protected readonly condicao = signal<string>("");
  protected readonly dt = signal(10);
  protected readonly faces = signal("6");
  private readonly qual = computed(() => this.condicao() as CondicaoEnum | "");
  protected readonly escolhida = computed(() => {
    const condicao = this.qual();
    return condicao ? CONDICOES[condicao] : null;
  });
  protected readonly atributos = computed(() => (this.escolhida()?.resiste ?? [])
    .map((atributo) => ({ valor: atributo, rotulo: NOME_ATRIBUTO[atributo] })));
  /** Quando o livro dá dois, começa no que tem mais dados. */
  protected readonly atributo = linkedSignal<string>(() => {
    const testes = this.store.agente()?.testes;
    const [primeiro] = [...this.escolhida()?.resiste ?? []].sort((um, outro) =>
      (testes?.[outro].dados.total ?? 0) - (testes?.[um].dados.total ?? 0));
    return primeiro ?? "";
  });
  protected readonly deDano = computed(() => {
    const condicao = this.qual();
    return condicao !== "" && ehCondicaoDeDano(condicao);
  });
  protected readonly turnos = linkedSignal<number>(() => (this.deDano() ? TURNOS_DE_DANO : 1));

  private readonly teimosa = computed(() => {
    const escolhas = this.store.ficha()?.escolhas;
    return escolhas?.maestria === MaestriaEnum.ORGANISMO_TEIMOSO ? escolhas.condicaoMaestria : null;
  });
  protected readonly imune = computed(() =>
    this.teimosa() !== null && this.teimosa() === this.qual());

  protected testar(): void {
    const [condicao, escolhida] = [this.qual(), this.escolhida()];
    if (!condicao || !escolhida) return;
    const teimoso = this.teimosa() !== null && !this.imune() && DO_ORGANISMO.includes(condicao);
    const deLegado = this.jogo.estado()?.legados
      .some(({ resultado }) => resultado === LEGADO_AINDA_DE_PE);
    this.jogo.abrir({
      janela: "TESTE", titulo: `Resistir: ${escolhida.nome}`, semArea: true,
      atributo: this.atributo() as AtributoEnum, dt: this.dt(),
      ...(teimoso && { dados: [{ origem: "Organismo Teimoso", valor: 1 }] }),
      ...(deLegado && { valor: [{ origem: "Ainda de Pé", valor: BONUS_AINDA_DE_PE }] }),
      desfecho: ({ passou }) => (passou === false ? {
        texto: `O agente fica com ${escolhida.nome}.`,
        acoes: [{ rotulo: `Pôr ${escolhida.nome}`, fazer: () => this.por() }],
      } : { texto: `Sem ${escolhida.nome}.` }),
    });
  }

  /** Uma condição de dano que já está na ficha ganha um acúmulo; outra, o prazo novo. */
  protected por(): void {
    const condicao = this.qual() as AgenteCondicaoDto["condicao"] | "";
    if (!condicao) return;
    const parte = "estado.condicoes";
    const antes = condicao === CondicaoEnum.CORROIDO ? undefined
      : this.jogo.estado()?.condicoes.find((atual) => atual.condicao === condicao);
    const campos = {
      turnos: this.turnos(), dt: this.dt() || undefined,
      ...(this.deDano() && { faces: Number(this.faces()) }),
    };
    const mudancas: readonly MudancaDto[] = antes ? [
      { tipo: "ALTERAR", parte, id: antes.id, campos: { ...campos, dt: campos.dt ?? null } },
      ...(this.deDano() ? [{
        tipo: "SOMAR", parte, id: antes.id, campo: "acumulos", diferenca: 1,
      } as const] : []),
    ] : [{
      tipo: "POR", parte, elemento: {
        id: criarCodigo(), condicao, ...campos, ...(this.deDano() && { acumulos: 1 }),
      } as AgenteCondicaoDto,
    }];
    this.store.mudar(...mudancas);
    this.jogo.fechar();
  }
}
