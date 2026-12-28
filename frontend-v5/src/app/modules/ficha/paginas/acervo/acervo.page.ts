import { Component, computed, DestroyRef, inject, signal, viewChild } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Router, RouterLink } from "@angular/router";
import type {
  FichaAgenteOriginalResumoDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { firstValueFrom } from "rxjs";

import { SessaoService } from "../../../../core/services/sessao.service";
import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { MenuAcoes } from "../../../../shared/ui/menu-acoes/menu-acoes.component";
import { AcervoService, type AgenteListado } from "../../acervo.service";
import { CartaoAgente } from "../../componentes/cartao-agente/cartao-agente.component";
import { FichasAntigas } from "../../componentes/fichas-antigas/fichas-antigas.component";
import { CopiaFichaService, type CopiasListadas } from "../../copia-ficha.service";
import { lerRascunho } from "../../rascunho-agente";

/** As fichas 5.0.0 de quem entrou: abrir, criar, duplicar, excluir e trazer uma da 4.1.4. */
@Component({
  selector: "app-acervo-page",
  imports: [
    Botao, Cartao, CartaoAgente, Esqueleto, EstadoVazio, FichasAntigas, Icone, MenuAcoes, RouterLink,
  ],
  templateUrl: "./acervo.page.html",
  styleUrl: "./acervo.page.scss",
})
export class AcervoPage {
  private readonly acervo = inject(AcervoService);
  private readonly copia = inject(CopiaFichaService);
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
