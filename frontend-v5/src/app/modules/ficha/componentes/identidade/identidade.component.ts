import { Component, computed, inject, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { FormControl, ReactiveFormsModule, Validators } from "@angular/forms";
import type { AgenteFormacaoDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { Chip } from "../../../../shared/ui/chip/chip.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { SeletorCor } from "../../../../shared/ui/seletor-cor/seletor-cor.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { nomearFormacao } from "../../formacao";
import { CamposFormacao } from "../campos-formacao/campos-formacao.component";
import { Carreira } from "../carreira/carreira.component";
import { Retrato } from "../retrato/retrato.component";

const TIPOS_IMAGEM = ["image/jpeg", "image/png", "image/webp"];
const TAMANHO_MAXIMO_IMAGEM = 2 * 1024 * 1024;

/** Quem é o agente: imagem, nome, cor, classe e arquétipo, com a carreira dele ao lado. */
@Component({
  selector: "app-identidade",
  imports: [
    Botao, BotaoIcone, Campo, CamposFormacao, Carreira, Cartao, Chip, Icone, Modal,
    ReactiveFormsModule, Retrato, SeletorCor,
  ],
  templateUrl: "./identidade.component.html",
  styleUrl: "./identidade.component.scss",
})
export class Identidade {
  private readonly store = inject(FichaAgenteStore);

  protected readonly ficha = this.store.ficha;
  protected readonly podeEditar = this.store.podeEditar;
  protected readonly imagemUrl = this.store.imagemUrl;
  protected readonly formacaoTexto = computed(() => {
    const ficha = this.ficha();
    return ficha ? nomearFormacao(ficha.escolhas.formacao) : "";
  });

  protected readonly editando = signal(false);
  protected readonly nome = new FormControl("", {
    nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/)],
  });
  protected readonly cor = new FormControl<string | null>(null);
  protected readonly formacao = signal<AgenteFormacaoDto | null>(null);
  private readonly statusNome = toSignal(this.nome.statusChanges);
  protected readonly podeSalvar = computed(
    () => (this.statusNome() ?? this.nome.status) === "VALID",
  );

  protected readonly enviandoImagem = signal(false);
  protected readonly erroImagem = signal("");
  protected readonly tiposImagem = TIPOS_IMAGEM.join(",");

  protected abrir(): void {
    const ficha = this.ficha();
    if (!ficha) return;
    this.nome.setValue(ficha.nome);
    this.cor.setValue(ficha.cor);
    this.formacao.set(ficha.escolhas.formacao);
    this.erroImagem.set("");
    this.editando.set(true);
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    const [ficha, formacao] = [this.ficha(), this.formacao()];
    if (!this.podeSalvar() || !formacao || !ficha) return;
    const [nome, cor] = [this.nome.value.trim(), this.cor.value];
    // Só o que mudou: o resto pode estar sendo mudado por outra pessoa.
    if (nome !== ficha.nome) this.store.mudar({ tipo: "DEFINIR", parte: "nome", valor: nome });
    if (cor !== ficha.cor) this.store.mudar({ tipo: "DEFINIR", parte: "cor", valor: cor });
    if (nomearFormacao(formacao) !== this.formacaoTexto()) {
      this.store.mudar({ tipo: "DEFINIR", parte: "escolhas.formacao", valor: formacao });
    }
    this.editando.set(false);
  }

  protected async escolherImagem(evento: Event): Promise<void> {
    const campo = evento.target as HTMLInputElement;
    const arquivo = campo.files?.[0];
    campo.value = "";
    if (!arquivo) return;
    if (!TIPOS_IMAGEM.includes(arquivo.type)) {
      this.erroImagem.set("Use uma imagem JPEG, PNG ou WEBP.");
      return;
    }
    if (arquivo.size > TAMANHO_MAXIMO_IMAGEM) {
      this.erroImagem.set("A imagem passa de 2 MB.");
      return;
    }
    await this.trocarImagem(arquivo);
  }

  protected async trocarImagem(arquivo: File | null): Promise<void> {
    this.erroImagem.set("");
    this.enviandoImagem.set(true);
    try {
      await this.store.trocarImagem(arquivo);
    } catch {
      // O motivo já sai na notificação de erro.
      this.erroImagem.set("A imagem não mudou.");
    } finally {
      this.enviandoImagem.set(false);
    }
  }
}
