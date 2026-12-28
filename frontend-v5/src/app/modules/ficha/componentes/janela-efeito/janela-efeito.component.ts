import { Component, computed, inject, linkedSignal, signal } from "@angular/core";
import { ATRIBUTOS, NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import type { AtributosDto } from "@contratados-rpg/shared/motores/v5/atributos";
import { escreverFormula } from "@contratados-rpg/shared/motores/v5/comum";
import {
  AtributoEnum, HabilidadeEnum, ItemEnum, MaestriaEnum, TipoDanoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import { ITENS } from "@contratados-rpg/shared/motores/v5/equipamento";
import { NOME_TIPO_DANO } from "@contratados-rpg/shared/motores/v5/ficha";
import type { AgenteEfeitoDto, AgenteItemAtivoDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import {
  calcularDuracaoEfeito, EFEITOS_DE_ALIADO, type EfeitoAtivoDto,
} from "@contratados-rpg/shared/motores/v5/habilidades";
import { ITENS_TOMADOS } from "@contratados-rpg/shared/motores/v5/recuperacao";
import { rolarFormula } from "@contratados-rpg/shared/motores/v5/rolagem";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { criarCodigo, JogoAgente } from "../../jogo-agente";
import { nomearEfeito, OPCOES_POTENCIAL } from "../../nomear-efeito";
import { Escolha } from "../escolha/escolha.component";
import { alternarCodigo, Marcas } from "../marcas/marcas.component";
import { Passo } from "../passo/passo.component";

const H = HabilidadeEnum;
/** O atributo de quem usou, nos efeitos que dependem dele. */
const ATRIBUTO_DO_AUTOR: Readonly<Partial<Record<EfeitoAtivoDto["efeito"], AtributoEnum>>> = {
  [H.REFORCO]: AtributoEnum.INTELECTO,
  [H.EXTRAIR_POTENCIAL]: AtributoEnum.INTELECTO,
  [H.ANALISE_TATICA]: AtributoEnum.INTELECTO,
  [MaestriaEnum.CURATIVO_REFORCADO]: AtributoEnum.MEDICINA,
};
const TESTE = "TESTE";
const DE_ITEM = "ITEM:";

/** Põe na ficha o que um aliado, ou um inimigo, deixou no agente por um tempo. */
@Component({
  selector: "app-janela-efeito",
  imports: [Botao, Escolha, Marcas, Passo],
  template: `
    <div class="formulario">
      <app-escolha
        rotulo="Efeito"
        [opcoes]="EFEITOS"
        [valor]="efeito()"
        (escolheu)="efeito.set($event)"
      />
      @if (atributoDoAutor(); as atributo) {
        <app-passo
          [rotulo]="atributo + ' de quem usou'"
          [max]="20"
          [valor]="valorDoAutor()"
          (mudou)="valorDoAutor.set($event)"
        />
      }
      @if (efeito() === REFORCO) {
        <app-marcas
          rotulo="Tipos de dano da sua Proteção"
          [opcoes]="tipos()"
          (alternou)="alternarTipo($event)"
        />
      }
      @if (efeito() === EXTRAIR) {
        <app-escolha
          rotulo="O bônus"
          [opcoes]="POTENCIAIS"
          [valor]="potencial()"
          (escolheu)="potencial.set($event)"
        />
        @if (potencial() === TESTE) {
          <app-escolha
            rotulo="Em qual atributo"
            [opcoes]="ATRIBUTOS"
            [valor]="atributo()"
            (escolheu)="atributo.set($event)"
          />
        }
      }
      @if (efeito()) {
        @if (duracao(); as duracao) {
          @if (duracao.turnos === null) {
            <p class="formulario__nota">Dura até o fim da cena.</p>
          } @else {
            <app-passo
              rotulo="Turnos que ainda dura"
              [min]="1"
              [max]="20"
              [valor]="turnos()"
              (mudou)="turnos.set($event)"
            />
            @if (duracaoItem()) {
              <button
                app-botao
                variante="secundario"
                estilo="contorno"
                tamanho="pequeno"
                type="button"
                (click)="rolarDuracao()"
              >
                Rolar {{ duracaoItem() }}
              </button>
            }
          }
        }
        <button
          app-botao
          variante="primario"
          tamanho="medio"
          type="button"
          class="formulario__salvar"
          (click)="por()"
        >
          Pôr na ficha
        </button>
      }
    </div>
  `,
  styleUrl: "../formulario-ficha.scss",
})
export class JanelaEfeito {
  private readonly store = inject(FichaAgenteStore);
  private readonly jogo = inject(JogoAgente);

  protected readonly REFORCO = H.REFORCO;
  protected readonly EXTRAIR = H.EXTRAIR_POTENCIAL;
  protected readonly TESTE = TESTE;
  protected readonly POTENCIAIS = OPCOES_POTENCIAL;
  protected readonly EFEITOS = [
    ...EFEITOS_DE_ALIADO.map((efeito) => ({
      valor: efeito as string, rotulo: nomearEfeito(efeito),
    })),
    ...(Object.keys(ITENS_TOMADOS) as ItemEnum[]).map((item) => ({
      valor: DE_ITEM + item, rotulo: `${ITENS[item].nome} (item)`,
    })),
  ].sort((um, outro) => um.rotulo.localeCompare(outro.rotulo, "pt-BR"));
  protected readonly ATRIBUTOS = ATRIBUTOS
    .map((atributo) => ({ valor: atributo, rotulo: NOME_ATRIBUTO[atributo] }));

  protected readonly efeito = signal<string>("");
  protected readonly valorDoAutor = signal(1);
  protected readonly potencial = signal<string>(TESTE);
  protected readonly atributo = signal<string>(ATRIBUTOS[0]);
  private readonly escolhidos = signal<ReadonlySet<TipoDanoEnum>>(new Set());

  protected readonly tipos = computed(() => Object.values(TipoDanoEnum).map((tipo) =>
    ({ codigo: tipo, rotulo: NOME_TIPO_DANO[tipo], ligado: this.escolhidos().has(tipo) })));
  protected readonly atributoDoAutor = computed(() => {
    const atributo = ATRIBUTO_DO_AUTOR[this.efeito() as HabilidadeEnum];
    return atributo ? NOME_ATRIBUTO[atributo] : "";
  });
  private readonly autor = computed(() => {
    const doEfeito = ATRIBUTO_DO_AUTOR[this.efeito() as HabilidadeEnum];
    return {
      nivel: this.store.ficha()?.escolhas.nivel ?? 0,
      atributos: Object.fromEntries(ATRIBUTOS.map((atributo) =>
        [atributo, atributo === doEfeito ? this.valorDoAutor() : 0])) as unknown as AtributosDto,
    };
  });
  /** O item que um aliado usou no agente. */
  private readonly item = computed(() => (this.efeito().startsWith(DE_ITEM)
    ? this.efeito().slice(DE_ITEM.length) as ItemEnum : null));
  private readonly formulaItem = computed(() => {
    const item = this.item();
    return item ? ITENS_TOMADOS[item]!.duracao : null;
  });
  protected readonly duracaoItem = computed(() => {
    const formula = this.formulaItem();
    return formula && formula.dados.length > 0 ? escreverFormula(formula) : "";
  });
  protected readonly duracao = computed(() => {
    const efeito = this.efeito();
    if (!efeito) return null;
    const formula = this.formulaItem();
    if (formula) return { turnos: Math.max(1, formula.fixo) };
    return calcularDuracaoEfeito({ efeito: efeito as HabilidadeEnum, autor: this.autor() });
  });
  protected readonly turnos = linkedSignal(() => this.duracao()?.turnos ?? 1);

  protected alternarTipo(tipo: string): void {
    this.escolhidos.update((atual) => alternarCodigo(atual, tipo as TipoDanoEnum));
  }

  protected rolarDuracao(): void {
    const formula = this.formulaItem();
    if (formula) this.turnos.set(rolarFormula({ formula }).total);
  }

  protected por(): void {
    const item = this.item();
    if (item) {
      const tomado: AgenteItemAtivoDto = { id: criarCodigo(), item, turnos: this.turnos() };
      this.store.mudar({ tipo: "POR", parte: "estado.itensAtivos", elemento: tomado });
      this.jogo.fechar();
      return;
    }
    const efeito = this.efeito() as HabilidadeEnum;
    const potencial = this.potencial();
    const elemento: AgenteEfeitoDto = {
      id: criarCodigo(), efeito, autor: this.autor(),
      ...(this.duracao()?.turnos !== null && { turnos: this.turnos() }),
      ...(efeito === H.REFORCO && { tiposDano: [...this.escolhidos()] }),
      ...(efeito === H.EXTRAIR_POTENCIAL && {
        potencial: (potencial === TESTE
          ? { tipo: TESTE, atributo: this.atributo() as AtributoEnum }
          : { tipo: potencial }) as EfeitoAtivoDto["potencial"],
      }),
    };
    this.store.mudar({ tipo: "POR", parte: "estado.efeitos", elemento });
    this.jogo.fechar();
  }
}
