/**
 * O último documento lido na Biblioteca de uma campanha, neste navegador (ui-47) — a página e o
 * painel abrem nele ao entrar. É conveniência local: sem `localStorage` (janela privada, dados
 * bloqueados), nada é lembrado e a Biblioteca abre no primeiro documento da lista.
 */
import { chaveNavegador } from '../../core/navegador/chave-navegador';

const PREFIXO = chaveNavegador('biblioteca-ultimo-lido:');

export function lerUltimoLido(campanhaId: number): number | null {
  try {
    const valor = Number(localStorage.getItem(PREFIXO + campanhaId));
    return Number.isInteger(valor) && valor > 0 ? valor : null;
  } catch {
    return null;
  }
}

export function gravarUltimoLido(campanhaId: number, documentoId: number): void {
  try {
    localStorage.setItem(PREFIXO + campanhaId, String(documentoId));
  } catch {
    // Sem armazenamento: só não lembra.
  }
}
