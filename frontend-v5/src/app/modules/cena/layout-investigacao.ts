import { computed, Injectable, signal } from "@angular/core";

import { chaveNavegador } from "../../core/navegador/chave-navegador";
import { criarTelaEstreita, TELA_DE_CELULAR } from "../ficha/tela-estreita";

/** `LARGO`: três colunas; `MEDIO`: as laterais em gavetas; `CELULAR`: abas. */
type Modo = "LARGO" | "MEDIO" | "CELULAR";
export type ParteRecolhivel = "documentos" | "agentes" | "rolagens" | "palco";
type Recolhidas = Readonly<Record<ParteRecolhivel, boolean>>;

/** Dali para baixo as três colunas espremem o quadro. */
const SEM_TRES_COLUNAS = "(max-width: 1499px)";
const CHAVE = chaveNavegador("investigacao");
const TUDO_ABERTO: Recolhidas = {
  documentos: false, agentes: false, rolagens: false, palco: false,
};

/**
 * O que está recolhido na Investigação, lembrado no navegador de quem olha. As colunas só recolhem
 * com as três na tela; o palco, também com as laterais em gavetas.
 */
@Injectable()
export class LayoutInvestigacao {
  private readonly celular = criarTelaEstreita(TELA_DE_CELULAR);
  private readonly semTresColunas = criarTelaEstreita(SEM_TRES_COLUNAS);
  private readonly recolhidas = signal(lerRecolhidas());

  readonly modo = computed<Modo>(() =>
    (this.celular() ? "CELULAR" : this.semTresColunas() ? "MEDIO" : "LARGO"));
  readonly recolhivel = computed(() => this.modo() === "LARGO");
  readonly documentosRecolhidos = computed(() => this.recolhivel() && this.recolhidas().documentos);
  readonly agentesRecolhidos = computed(() => this.recolhivel() && this.recolhidas().agentes);
  readonly rolagensRecolhidas = computed(() => this.recolhivel() && this.recolhidas().rolagens);
  /** Com as duas partes fechadas, a coluna inteira vira uma faixa fina. */
  readonly mesaRecolhida = computed(() => this.agentesRecolhidos() && this.rolagensRecolhidas());
  /** Sem os documentos sobra largura para pôr agentes e rolagens lado a lado. */
  readonly mesaAoLado = computed(() =>
    this.documentosRecolhidos() && !this.agentesRecolhidos() && !this.rolagensRecolhidas());
  readonly palcoMinimizado = computed(() => this.modo() !== "CELULAR" && this.recolhidas().palco);

  recolher(...partes: readonly ParteRecolhivel[]): void {
    this.mudar(partes, true);
  }

  abrir(...partes: readonly ParteRecolhivel[]): void {
    this.mudar(partes, false);
  }

  private mudar(partes: readonly ParteRecolhivel[], recolhida: boolean): void {
    this.recolhidas.update((atuais) =>
      ({ ...atuais, ...Object.fromEntries(partes.map((parte) => [parte, recolhida])) }));
    try {
      localStorage.setItem(CHAVE, JSON.stringify(this.recolhidas()));
    } catch {
      // Sem armazenamento, a escolha vale só até sair da tela.
    }
  }
}

function lerRecolhidas(): Recolhidas {
  try {
    return { ...TUDO_ABERTO, ...JSON.parse(localStorage.getItem(CHAVE) ?? "{}") as object };
  } catch {
    return TUDO_ABERTO;
  }
}
