import { Component, computed, effect, inject } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import { obterBonusAtributo } from "@contratados-rpg/shared/motores/v5/classes";
import { lerFormacao } from "@contratados-rpg/shared/motores/v5/criacao";
import type { AtributoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import {
  HABILIDADES, obterHabilidadeInicial,
} from "@contratados-rpg/shared/motores/v5/habilidades";
import { TEXTOS_HABILIDADES } from "@contratados-rpg/shared/motores/v5/textos";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { SeletorCor } from "../../../../shared/ui/seletor-cor/seletor-cor.component";
import { RascunhoAgenteStore } from "../../rascunho-agente.store";
import { CampoImagem } from "../campo-imagem/campo-imagem.component";
import { CamposFormacao } from "../campos-formacao/campos-formacao.component";
import { Escolha } from "../escolha/escolha.component";
import { Retrato } from "../retrato/retrato.component";
import { TextoRegra } from "../texto-regra/texto-regra.component";

/** Quem é o agente: nome, imagem, cor, classe e arquétipo, com o que eles já dão. */
@Component({
  selector: "app-passo-agente",
  imports: [
    Botao, Campo, CampoImagem, CamposFormacao, Cartao, Escolha, ReactiveFormsModule, Retrato,
    SeletorCor, TextoRegra,
  ],
  templateUrl: "./passo-agente.component.html",
  styleUrls: ["../formulario-ficha.scss", "./passo-agente.component.scss"],
})
export class PassoAgente {
  protected readonly store = inject(RascunhoAgenteStore);

  protected readonly criacao = this.store.criacao;
  protected readonly nome = computed(() => this.store.ficha()?.nome ?? "");
  protected readonly cor = new FormControl<string | null>(null);

  /** Cada ponto do arquétipo: o que já vem dado e o que o jogador escolhe. */
  protected readonly pontos = computed(() => {
    const { bonus, formacao } = this.criacao();
    return obterBonusAtributo(lerFormacao(formacao)).map((atributos, indice) => ({
      indice,
      fixo: atributos.length === 1 ? NOME_ATRIBUTO[atributos[0]] : "",
      escolhido: bonus[indice] ?? "",
      opcoes: atributos.map((atributo) => ({ valor: atributo, rotulo: NOME_ATRIBUTO[atributo] })),
    }));
  });
  protected readonly fixos = computed(() =>
    this.pontos().filter(({ fixo }) => fixo).map(({ fixo }) => `+1 em ${fixo}`).join(" e "));
  protected readonly deEscolha = computed(() => this.pontos().filter(({ fixo }) => !fixo));
  protected readonly inicial = computed(() => {
    const habilidade = obterHabilidadeInicial(lerFormacao(this.criacao().formacao));
    return habilidade
      ? { nome: HABILIDADES[habilidade].nome, texto: TEXTOS_HABILIDADES[habilidade] } : null;
  });

  constructor() {
    effect(() => this.cor.setValue(this.store.ficha()?.cor ?? null, { emitEvent: false }));
    this.cor.valueChanges.pipe(takeUntilDestroyed())
      .subscribe((valor) => this.store.mudar({ tipo: "DEFINIR", parte: "cor", valor }));
  }

  protected lerNome(evento: Event): void {
    this.store.mudarNome((evento.target as HTMLInputElement).value);
  }

  protected escolherPonto(indice: number, atributo: string): void {
    const bonus = this.pontos().map((ponto) =>
      (ponto.indice === indice ? atributo : ponto.escolhido || null) as AtributoEnum | null);
    this.store.mudarCriacao({ bonus });
  }
}
