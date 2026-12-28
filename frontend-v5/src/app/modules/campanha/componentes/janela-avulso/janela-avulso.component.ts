import {
  Component, computed, inject, input, output, signal, type OnInit,
} from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import type { EncontroAvulsoDadosDto } from "@contratados-rpg/shared/dtos/encontro";
import { CadenciaEnum, type NivelAmeacaEnum } from "@contratados-rpg/shared/enums";
import { concat, of, switchMap } from "rxjs";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { SeletorCor } from "../../../../shared/ui/seletor-cor/seletor-cor.component";
import { Escolha } from "../../../ficha/componentes/escolha/escolha.component";
import { Passo } from "../../../ficha/componentes/passo/passo.component";
import { CombateDaCampanha } from "../../combate-da-campanha";
import { CombateService } from "../../combate.service";
import type { Combatente } from "../../ler-combate";
import { OPCOES_AMEACA } from "../../nivel-ameaca";
import { descreverResistencias, SEM_RESISTENCIAS } from "../../resistencias-inimigo";
import { PassosResistencia } from "../passos-resistencia/passos-resistencia.component";

const TIPOS = ["image/jpeg", "image/png", "image/webp"];
const TAMANHO_MAXIMO = 2 * 1024 * 1024;
const COR_PADRAO = "#b3261e";

/** Um inimigo sem ficha: os números com que ele age e o que a mesa sabe dele. */
@Component({
  selector: "app-janela-avulso",
  imports: [
    Botao, Campo, Escolha, Icone, Modal, Passo, PassosResistencia, ReactiveFormsModule, SeletorCor,
  ],
  templateUrl: "./janela-avulso.component.html",
  styleUrl: "../../../ficha/componentes/formulario-ficha.scss",
})
export class JanelaAvulso implements OnInit {
  private readonly servico = inject(CombateService);
  private readonly estado = inject(CombateDaCampanha);

  /** `null` põe um novo. */
  readonly combatente = input<Combatente | null>(null);
  readonly fechou = output<void>();

  protected readonly opcoes = OPCOES_AMEACA;
  protected readonly tipos = TIPOS.join(",");
  protected readonly emOperacao = this.estado.emOperacao;
  protected readonly dados = signal<EncontroAvulsoDadosDto>({
    destreza: 2, sentidos: 1, nivelAmeaca: null,
  });
  protected readonly resistencias = computed(() => this.dados().resistencias ?? SEM_RESISTENCIAS);
  protected readonly descricaoResistencias = computed(() =>
    descreverResistencias(this.resistencias()) || "Nenhuma.");
  protected readonly comResistencias = signal(false);
  /** A imagem que vai junto; `null` tira a que está. */
  protected readonly imagem = signal<File | null | undefined>(undefined);
  protected readonly erroImagem = signal("");
  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    nome: ["", [Validators.required, Validators.pattern(/\S/)]],
    vida: [30, [Validators.required, Validators.min(1), Validators.max(9999)]],
    cor: [COR_PADRAO],
  });

  ngOnInit(): void {
    const atual = this.combatente();
    if (!atual) return;
    this.formulario.setValue({
      nome: atual.nome, vida: atual.vidaMaxima, cor: atual.corFicha ?? COR_PADRAO,
    });
    if (atual.dadosAvulso) this.dados.set(atual.dadosAvulso);
  }

  protected preencher(campos: Partial<EncontroAvulsoDadosDto>): void {
    this.dados.update((dados) => ({ ...dados, ...campos }));
  }

  protected escolherAmeaca(nivel: string): void {
    this.preencher({ nivelAmeaca: (nivel || null) as NivelAmeacaEnum | null });
  }

  protected escolherImagem(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const arquivo = campo.files?.[0];
    campo.value = "";
    if (!arquivo) return;
    this.erroImagem.set(
      !TIPOS.includes(arquivo.type) ? "Use uma imagem JPEG, PNG ou WEBP."
        : arquivo.size > TAMANHO_MAXIMO ? "A imagem passa de 2 MB." : "",
    );
    if (!this.erroImagem()) this.imagem.set(arquivo);
  }

  protected salvar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const atual = this.combatente();
    this.estado.mudar(
      ({ id }) => (atual ? this.alterar(atual) : this.adicionar(id)), () => this.fechou.emit(),
    );
  }

  private adicionar(combateId: number) {
    const { cor, nome, vida } = this.formulario.getRawValue();
    return this.servico.adicionar(combateId, {
      fichaId: null, nomeAvulso: nome.trim(), vidaMaximaAvulso: Math.trunc(vida),
      cadencia: CadenciaEnum.SINGULAR, corAvulso: cor, dadosAvulso: this.dados(),
    }).pipe(switchMap((combate) => {
      const novo = Math.max(...combate.combatentes.map(({ id }) => id));
      const imagem = this.imagem();
      return imagem ? this.servico.trocarImagem(novo, imagem) : of(combate);
    }));
  }

  private alterar({ corFicha, id }: Combatente) {
    const { cor } = this.formulario.getRawValue();
    const imagem = this.imagem();
    return concat(
      this.servico.alterarDados(id, this.dados()),
      ...(cor === corFicha ? [] : [this.servico.alterarCor(id, cor)]),
      ...(imagem === undefined ? [] : [this.servico.trocarImagem(id, imagem)]),
    );
  }
}
