import { Component, computed, inject, output, signal } from "@angular/core";
import { ArquetipoEnum, ClasseEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { calcularAgente } from "@contratados-rpg/shared/motores/v5/ficha";
import {
  type AgenteFichaDto,
  type AgenteFormacaoDto,
  criarFichaVazia,
  montarAgente,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { finalize } from "rxjs";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { FichaAgenteService } from "../../ficha-agente.service";
import { CamposFormacao } from "../campos-formacao/campos-formacao.component";

/** Uma ficha de Nível 0 com a Vida e a Energia cheias. */
function montarFichaNova(nome: string, formacao: AgenteFormacaoDto): AgenteFichaDto {
  const vazia = criarFichaVazia(nome);
  const ficha = { ...vazia, escolhas: { ...vazia.escolhas, formacao } };
  const { vidaMaxima, energiaMaxima } = calcularAgente(montarAgente(ficha));
  return {
    ...ficha,
    estado: {
      ...ficha.estado, vidaAtual: vidaMaxima.total, energiaAtual: energiaMaxima.total,
    },
  };
}

/** O começo de uma ficha: nome, classe e arquétipo. O resto se preenche nela. */
@Component({
  selector: "app-criar-agente",
  imports: [Botao, Campo, CamposFormacao, Modal],
  templateUrl: "./criar-agente.component.html",
  styleUrl: "../formulario-ficha.scss",
})
export class CriarAgente {
  private readonly servico = inject(FichaAgenteService);

  readonly criou = output<number>();
  readonly fechou = output<void>();

  protected readonly nome = signal("");
  protected readonly formacao = signal<AgenteFormacaoDto>({
    classe: ClasseEnum.COMBATENTE, arquetipo: ArquetipoEnum.GUERREIRO,
  });
  protected readonly enviando = signal(false);
  protected readonly podeCriar = computed(() => this.nome().trim() !== "" && !this.enviando());

  protected lerNome(evento: Event): void {
    this.nome.set((evento.target as HTMLInputElement).value);
  }

  protected criar(evento: Event): void {
    evento.preventDefault();
    if (!this.podeCriar()) return;
    this.enviando.set(true);
    this.servico.criar(montarFichaNova(this.nome().trim(), this.formacao()))
      .pipe(finalize(() => this.enviando.set(false)))
      // A falha já sai na notificação de erro, e o formulário fica como estava.
      .subscribe({ next: ({ id }) => this.criou.emit(id), error: () => undefined });
  }
}
