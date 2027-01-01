import { NgTemplateOutlet } from "@angular/common";
import { Component, computed, inject, signal } from "@angular/core";
import { takeUntilDestroyed, toSignal } from "@angular/core/rxjs-interop";
import { FormControl, ReactiveFormsModule, Validators } from "@angular/forms";
import { NIVEL_MAXIMO } from "@contratados-rpg/shared/motores/v5/atributos";
import {
  FAIXAS_CREDITO, obterOrdemPatente, obterPatente, obterPatentePorPrestigio, PATENTES,
} from "@contratados-rpg/shared/motores/v5/carreira";
import {
  ARQUETIPOS, ehExperimento, NOME_CLASSE,
} from "@contratados-rpg/shared/motores/v5/classes";
import type { ClasseEnum, PatenteEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type { AgenteFormacaoDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import {
  acentoDaCor, razaoContraste, TemaService,
} from "../../../../core/services/tema.service";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { Seletor } from "../../../../shared/ui/seletor/seletor.component";
import { ValorEditavel } from "../../../../shared/ui/valor-editavel/valor-editavel.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { formatarDinheiro } from "../../formatar-numero";
import {
  arquetipoEscolhido, classeDeContrato, listarArquetipos, montarFormacao, nomearFormacao,
  OPCOES_CLASSE,
} from "../../formacao";
import { CICATRIZES } from "../origem/cicatrizes";
import { CorFicha } from "../cor-ficha/cor-ficha.component";
import { FotoReticula } from "../foto-reticula/foto-reticula.component";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { CampoImagem } from "../campo-imagem/campo-imagem.component";
import { CamposFormacao } from "../campos-formacao/campos-formacao.component";
import { Escolha } from "../escolha/escolha.component";
import { JanelaPatentes } from "../janela-patentes/janela-patentes.component";
import { NumeroDigitado } from "../numero-digitado/numero-digitado.component";
import { Passo } from "../passo/passo.component";
import { SubirNivel } from "../subir-nivel/subir-nivel.component";

/** O que se edita na janela do registro, fora o nome. */
interface Rascunho {
  readonly formacao: AgenteFormacaoDto;
  readonly nivel: number;
  readonly prestigio: number;
  readonly patente: PatenteEnum;
}

/** A credencial do agente na Fundação: foto, nome, formação, Patente e o que ela libera. */
@Component({
  selector: "app-identidade",
  imports: [
    AvisoFicha, Botao, Campo, CampoImagem, CamposFormacao, Cartao, CorFicha, Escolha, FotoReticula,
    JanelaPatentes, Modal, NgTemplateOutlet, NumeroDigitado, Passo, ReactiveFormsModule, Seletor,
    SubirNivel, Tooltip, ValorEditavel,
  ],
  templateUrl: "./identidade.component.html",
  styleUrl: "./identidade.component.scss",
})
export class Identidade {
  private readonly store = inject(FichaAgenteStore);
  private readonly tema = inject(TemaService);

  protected readonly ficha = this.store.ficha;
  protected readonly podeEditar = this.store.podeEditar;
  protected readonly NIVEL_MAXIMO = NIVEL_MAXIMO;
  protected readonly patentes = PATENTES.map(({ patente, nome }) => ({
    valor: patente, rotulo: nome,
  }));
  private readonly formacaoTexto = computed(() => {
    const ficha = this.ficha();
    return ficha ? nomearFormacao(ficha.escolhas.formacao) : "";
  });
  protected readonly imagemUrl = this.store.imagemUrl;
  /** A frase do contrato: a classe e o arquétipo ou, no Experimento, a subclasse dela. */
  protected readonly contrato = computed(() => {
    const ficha = this.ficha();
    if (!ficha) return null;
    const { classe, arquetipo } = ficha.escolhas.formacao;
    const experimento = ehExperimento(classe);
    return {
      classe: NOME_CLASSE[classeDeContrato(classe)],
      arquetipo: !experimento && arquetipo ? ARQUETIPOS[arquetipo].nome : null,
      experimento: experimento ? NOME_CLASSE[classe] : null,
    };
  });
  protected readonly classes = OPCOES_CLASSE;
  protected readonly arquetipos = computed(() => {
    const ficha = this.ficha();
    return ficha ? listarArquetipos(ficha.escolhas.formacao.classe) : [];
  });
  /** A faixa é da cor da ficha; quando ela engoliria a tinta do tema, o que vai por cima muda. */
  protected readonly faixaApaga = computed(() => {
    const base = this.tema.base();
    const cor = this.ficha()?.cor;
    const faixa = cor ? acentoDaCor(cor, base).acento : this.tema.accentEfetivo();
    return razaoContraste(faixa, base === "claro" ? "#000000" : "#ffffff") < 2;
  });
  /** O que o agente traz de antes, lido da Origem e da Peculiaridade. */
  protected readonly passado = computed(() => {
    const escolhas = this.ficha()?.escolhas;
    if (!escolhas) return null;
    const peculiaridade = escolhas.habilidades
      .find(({ personalizado }) => personalizado?.peculiaridade)?.personalizado;
    const cicatriz = escolhas.origem?.cicatriz;
    return {
      peculiaridade: peculiaridade && (peculiaridade.nome === "Peculiaridade"
        ? peculiaridade.texto : peculiaridade.nome),
      origem: escolhas.origem?.nome,
      cicatriz: cicatriz && (cicatriz.texto || CICATRIZES[cicatriz.tipo].nome),
    };
  });
  protected readonly credito = computed(() =>
    FAIXAS_CREDITO.find(({ limite }) => limite === this.patente().limiteCredito)!.nome);
  protected readonly proximaPatente = computed(() =>
    PATENTES.find(({ prestigioMinimo }) => prestigioMinimo > this.patente().prestigioMinimo));
  protected readonly patente = computed(
    () => obterPatente(this.ficha()?.estado.patente ?? PATENTES[0].patente),
  );
  protected readonly salario = computed(() => formatarDinheiro(this.patente().salario));
  /** A Patente que o Prestígio dá, quando não é a que o agente tem. */
  protected readonly diferenca = computed(() => {
    const estado = this.ficha()?.estado;
    if (!estado) return null;
    const { patente, nome } = obterPatentePorPrestigio(estado.prestigio);
    if (patente === estado.patente) return null;
    return {
      nome,
      patente,
      caiu: obterOrdemPatente(patente) < obterOrdemPatente(estado.patente),
    };
  });

  /** O que está sendo escrito no próprio lugar. */
  protected readonly editando = signal<"nome" | "classe" | "arquetipo" | null>(null);
  protected readonly classeNoLugar = new FormControl("", { nonNullable: true });
  protected readonly arquetipoNoLugar = new FormControl("", { nonNullable: true });
  protected readonly vendoPatentes = signal(false);
  protected readonly subindo = signal(false);
  protected readonly rascunho = signal<Rascunho | null>(null);
  protected readonly nome = new FormControl("", {
    nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/)],
  });
  private readonly statusNome = toSignal(this.nome.statusChanges);
  protected readonly podeSalvar = computed(
    () => (this.statusNome() ?? this.nome.status) === "VALID",
  );

  constructor() {
    this.classeNoLugar.valueChanges.pipe(takeUntilDestroyed()).subscribe(
      (classe) => this.gravarFormacao(montarFormacao(classe as ClasseEnum)),
    );
    this.arquetipoNoLugar.valueChanges.pipe(takeUntilDestroyed()).subscribe((escolha) => {
      const formacao = this.ficha()?.escolhas.formacao;
      if (formacao) this.gravarFormacao(montarFormacao(formacao.classe, escolha));
    });
  }

  protected escolherNoLugar(campo: "classe" | "arquetipo"): void {
    const formacao = this.ficha()?.escolhas.formacao;
    if (!formacao) return;
    this.classeNoLugar.setValue(classeDeContrato(formacao.classe), { emitEvent: false });
    this.arquetipoNoLugar.setValue(arquetipoEscolhido(formacao), { emitEvent: false });
    this.editando.set(campo);
  }

  /** Enter e a saída do campo chegam aqui; a segunda vez não faz nada. */
  protected gravarNome(texto: string): void {
    if (this.editando() !== "nome") return;
    this.editando.set(null);
    const nome = texto.trim();
    if (nome && nome !== this.ficha()?.nome) {
      this.store.mudar({ tipo: "DEFINIR", parte: "nome", valor: nome });
    }
  }

  protected gravarNivel(nivel: number): void {
    this.store.mudar({ tipo: "DEFINIR", parte: "escolhas.nivel", valor: nivel });
  }

  protected gravarPrestigio(prestigio: number): void {
    const diferenca = prestigio - (this.ficha()?.estado.prestigio ?? 0);
    this.store.mudar({ tipo: "SOMAR", parte: "estado.prestigio", diferenca });
  }

  protected abrir(): void {
    const ficha = this.ficha();
    if (!ficha) return;
    this.nome.setValue(ficha.nome);
    const { formacao, nivel } = ficha.escolhas;
    const { prestigio, patente } = ficha.estado;
    this.rascunho.set({ formacao, nivel, prestigio, patente });
  }

  protected fecharEdicao(): void {
    this.rascunho.set(null);
  }

  protected mudarRascunho(parte: Partial<Rascunho>): void {
    this.rascunho.update((atual) => atual && { ...atual, ...parte });
  }

  protected escolherPatente(valor: string): void {
    this.mudarRascunho({ patente: valor as PatenteEnum });
  }

  protected definirPatente(valor: PatenteEnum): void {
    this.store.mudar(
      { tipo: "DEFINIR", parte: "estado.patente", valor },
      { tipo: "DEFINIR", parte: "estado.segundaChanceUsada", valor: false },
    );
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    const [ficha, rascunho] = [this.ficha(), this.rascunho()];
    if (!this.podeSalvar() || !rascunho || !ficha) return;
    const { formacao, nivel, prestigio, patente } = rascunho;
    const nome = this.nome.value.trim();
    // Só o que mudou: o resto pode estar sendo mudado por outra pessoa.
    if (nome !== ficha.nome) this.store.mudar({ tipo: "DEFINIR", parte: "nome", valor: nome });
    this.gravarFormacao(formacao);
    if (nivel !== ficha.escolhas.nivel) {
      this.store.mudar({ tipo: "DEFINIR", parte: "escolhas.nivel", valor: nivel });
    }
    const diferenca = prestigio - ficha.estado.prestigio;
    if (diferenca !== 0) {
      this.store.mudar({ tipo: "SOMAR", parte: "estado.prestigio", diferenca });
    }
    if (patente !== ficha.estado.patente) this.definirPatente(patente);
    this.rascunho.set(null);
  }

  private gravarFormacao(formacao: AgenteFormacaoDto): void {
    if (nomearFormacao(formacao) === this.formacaoTexto()) return;
    this.store.mudar({ tipo: "DEFINIR", parte: "escolhas.formacao", valor: formacao });
  }
}
