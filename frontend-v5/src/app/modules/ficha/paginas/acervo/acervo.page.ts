import { Component, computed, DestroyRef, inject, signal, viewChild } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Router, RouterLink } from "@angular/router";
import type {
  FichaAgenteOriginalResumoDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { catchError, firstValueFrom, of } from "rxjs";

import { SessaoService } from "../../../../core/services/sessao.service";
import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { MenuAcoes } from "../../../../shared/ui/menu-acoes/menu-acoes.component";
import { CampanhaService } from "../../../campanha/campanha.service";
import { AcervoService, type AgenteListado } from "../../acervo.service";
import { CartaoAgente } from "../../componentes/cartao-agente/cartao-agente.component";
import { FichasAntigas } from "../../componentes/fichas-antigas/fichas-antigas.component";
import { CopiaFichaService, type CopiasListadas } from "../../copia-ficha.service";
import { nomearFormacao } from "../../formacao";
import { normalizar } from "../../normalizar-texto";
import { lerRascunho } from "../../rascunho-agente";

/** As fichas 5.0.0 de quem entrou: abrir, criar, duplicar, excluir e trazer uma da 4.1.4. */
@Component({
  selector: "app-acervo-page",
  imports: [
    Botao, Campo, Cartao, CartaoAgente, Esqueleto, EstadoVazio, FichasAntigas, Icone, MenuAcoes, RouterLink,
  ],
  templateUrl: "./acervo.page.html",
  styleUrl: "./acervo.page.scss",
})
export class AcervoPage {
  private readonly acervo = inject(AcervoService);
  private readonly copia = inject(CopiaFichaService);
  private readonly campanhas = inject(CampanhaService);
  private readonly router = inject(Router);
  private readonly confirmacao = inject(ConfirmacaoService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly agentes = signal<readonly AgenteListado[]>([]);
  protected readonly situacao = signal<"CARREGANDO" | "PRONTO" | "FALHOU">("CARREGANDO");
  /** `null` enquanto não chegam. Se falharem, o aviso geral já diz, e o resto da lista funciona. */
  protected readonly copias = signal<CopiasListadas | null>(null);
  protected readonly originais = computed(() => this.copias()?.originais ?? []);
  protected readonly dosJogadores = computed(() => this.copias()?.dosJogadores ?? []);
  private readonly idsDasCopias = computed(() =>
    new Set(this.originais().flatMap(({ copia }) => copia?.id ?? [])));
  /** Uma criação que ficou pela metade neste aparelho. */
  protected readonly temRascunho = lerRascunho(inject(SessaoService).usuario()?.id ?? 0) !== null;

  /** Os nomes para o canto de cada cartão. Vazio enquanto não chegam, ou se falharem. */
  private readonly nomesDasCampanhas = signal<ReadonlyMap<number, string>>(new Map());
  protected readonly busca = signal("");
  private readonly termo = computed(() => normalizar(this.busca()));
  protected readonly temFichas = computed(() =>
    this.agentes().length + this.originais().length + this.dosJogadores().length > 0);
  protected readonly agentesVistos = computed(() => this.filtrarAgentes(this.agentes()));
  protected readonly dosJogadoresVistos = computed(() =>
    this.filtrarAgentes(this.dosJogadores()));
  protected readonly originaisVistos = computed(() => this.originais().filter((original) =>
    this.casa(
      original.nome,
      original.formacao ? nomearFormacao(original.formacao) : "Civil",
      original.campanhaNome,
    )));
  protected readonly semResultado = computed(() => this.termo() !== ""
    && this.agentesVistos().length + this.originaisVistos().length
      + this.dosJogadoresVistos().length === 0);
  /** A frase embaixo do título: quantas são suas, e em quantas campanhas. */
  protected readonly resumo = computed(() => {
    const total = this.agentes().length;
    if (total === 0) return "";
    const suas = `${total} ${total === 1 ? "sua" : "suas"}`;
    const campanhas = new Set(this.agentes().flatMap(({ campanhaId }) => campanhaId ?? [])).size;
    if (campanhas === 0) return `${suas}.`;
    const onde = campanhas === 1
      ? "uma campanha"
      : `${campanhas === 2 ? "duas" : campanhas} campanhas`;
    return `${suas}, em ${onde}.`;
  });

  private readonly menu = viewChild.required(MenuAcoes);
  private readonly alvoDoMenu = signal<AgenteListado | null>(null);
  protected readonly acoes = [
    { id: "duplicar", rotulo: "Duplicar ficha" },
    { id: "excluir", rotulo: "Excluir ficha", perigo: true },
  ];

  constructor() {
    this.carregar();
  }

  protected carregar(): void {
    this.situacao.set("CARREGANDO");
    this.acervo.listar().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (agentes) => {
        this.agentes.set(agentes);
        this.situacao.set("PRONTO");
      },
      error: () => this.situacao.set("FALHOU"),
    });
    this.carregarCopias();
    this.carregarCampanhas();
  }

  private carregarCampanhas(): void {
    this.campanhas.listar().pipe(
      catchError(() => of([])),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((campanhas) =>
      this.nomesDasCampanhas.set(new Map(campanhas.map(({ id, nome }) => [id, nome]))));
  }

  /** Sem o nome, o canto do cartão fica vazio; sem campanha, ele diz isso. */
  protected nomeDaCampanha({ campanhaId }: AgenteListado): string {
    if (!campanhaId) return "sem campanha";
    return this.nomesDasCampanhas().get(campanhaId) ?? "";
  }

  private filtrarAgentes(agentes: readonly AgenteListado[]): readonly AgenteListado[] {
    return agentes.filter((agente) => this.casa(
      agente.nome, nomearFormacao(agente.formacao), this.nomeDaCampanha(agente),
    ));
  }

  private casa(...textos: readonly (string | null)[]): boolean {
    return normalizar(textos.filter(Boolean).join(" ")).includes(this.termo());
  }

  private carregarCopias(): void {
    this.copia.listar().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (copias) => this.copias.set(copias),
      error: () => this.copias.set(null),
    });
  }

  protected ehCopia({ id }: AgenteListado): boolean {
    return this.idsDasCopias().has(id);
  }

  protected async trazer({ id, nome }: FichaAgenteOriginalResumoDto): Promise<void> {
    let copiaId = 0;
    const trouxe = await this.confirmacao.confirmar({
      titulo: "Trazer para o Contratados 5",
      mensagem: `Criar uma cópia de ${nome} aqui? Vêm o nome, a foto, a cor, a história, as anotações, `
        + "o Nível, o Prestígio, os atributos, o dinheiro, a classe e o arquétipo. Habilidades, "
        + "itens, Personalidade e Origem você escolhe de novo. A ficha da 4.1.4 não muda.",
      entidade: nome,
      severidade: "padrao",
      rotuloConfirmar: "Trazer",
      aoConfirmar: async () => {
        copiaId = (await firstValueFrom(this.copia.trazer(id))).id;
      },
    });
    if (trouxe) await this.router.navigate(["/fichas", copiaId]);
  }

  protected async apagarCopia(
    { nome, copia }: FichaAgenteOriginalResumoDto,
  ): Promise<void> {
    if (!copia) return;
    const apagou = await this.confirmacao.confirmar({
      titulo: "Apagar a cópia",
      mensagem: `Apagar a cópia de ${nome}? O que foi montado nela se perde. A ficha da 4.1.4 `
        + "continua igual, e dá para trazer de novo.",
      entidade: nome,
      rotuloConfirmar: "Apagar",
      aoConfirmar: () => firstValueFrom(this.acervo.excluir(copia.id)),
    });
    if (apagou) this.carregar();
  }

  protected abrirMenu(agente: AgenteListado, { right, bottom }: DOMRect): void {
    this.alvoDoMenu.set(agente);
    this.menu().abrirContextual(right, bottom);
  }

  protected executar(acao: string): void {
    const agente = this.alvoDoMenu();
    if (!agente) return;
    if (acao === "duplicar") void this.duplicar(agente);
    else void this.excluir(agente);
  }

  private async duplicar({ id, nome }: AgenteListado): Promise<void> {
    const duplicou = await this.confirmacao.confirmar({
      titulo: "Duplicar ficha",
      mensagem: `Criar outra ficha igual à de ${nome}? A imagem e o histórico não vão junto.`,
      entidade: nome,
      severidade: "padrao",
      rotuloConfirmar: "Duplicar",
      aoConfirmar: async () => {
        await firstValueFrom(this.acervo.duplicar(id));
      },
    });
    if (duplicou) this.carregar();
  }

  private async excluir({ id, nome }: AgenteListado): Promise<void> {
    const excluiu = await this.confirmacao.confirmar({
      titulo: "Excluir ficha",
      mensagem: `Excluir ${nome}? Esta ação não pode ser desfeita.`,
      entidade: nome,
      rotuloConfirmar: "Excluir",
      aoConfirmar: () => firstValueFrom(this.acervo.excluir(id)),
    });
    if (!excluiu) return;
    this.agentes.update((atuais) => atuais.filter((agente) => agente.id !== id));
    this.carregarCopias();
  }
}
