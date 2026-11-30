import type { QuadroPresencaDto } from '../dtos/quadro';
import { TipoQuadroEnum } from '../enums';

/** Intervalo mínimo entre envios de um cliente. */
export const QUADRO_PRESENCA_INTERVALO_MS = 60;
/** Envios por segundo (e rajada) que o gateway retransmite por conexão. */
export const QUADRO_PRESENCA_ENVIOS_POR_SEGUNDO = 20;
/** Tamanho máximo, serializado, de uma presença retransmitida. */
export const QUADRO_PRESENCA_TAMANHO_MAXIMO = 600;
/** Quem está no quadro se anuncia mesmo parado. */
export const QUADRO_PRESENCA_BATIMENTO_MS = 10_000;
/**
 * Sem anúncio por este tempo, a pessoa saiu. É a rede de segurança (a queda o servidor anuncia), e
 * passa de um minuto porque aba em segundo plano só bate uma vez por minuto.
 */
export const QUADRO_PRESENCA_SUMICO_MS = 75_000;
/** Mão parada por este tempo some. */
export const QUADRO_PRESENCA_MAO_PARADA_MS = 60_000;

const COR = /^#[0-9a-f]{3,8}$/i;

function ehObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null;
}

function ehNumero(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor);
}

function ehId(valor: unknown): valor is number {
  return Number.isInteger(valor) && (valor as number) > 0;
}

/**
 * A presença vem de outro navegador sem passar por service: devolve só os campos conhecidos e bem
 * formados, ou `null` se não dá para usar nada.
 */
export function lerQuadroPresenca(valor: unknown): QuadroPresencaDto | null {
  if (!ehObjeto(valor) || valor['quadro'] !== TipoQuadroEnum.JOGADOR) return null;
  const { cor, mao, segura, fio } = valor;
  if (typeof cor !== 'string' || !COR.test(cor)) return null;
  return {
    quadro: TipoQuadroEnum.JOGADOR,
    cor,
    mao:
      ehObjeto(mao) && ehNumero(mao['x']) && ehNumero(mao['y'])
        ? { x: mao['x'], y: mao['y'] }
        : null,
    segura:
      ehObjeto(segura) &&
      (segura['tipo'] === 'lugar' || segura['tipo'] === 'zona') &&
      ehId(segura['id']) &&
      ehNumero(segura['x']) &&
      ehNumero(segura['y'])
        ? { tipo: segura['tipo'], id: segura['id'], x: segura['x'], y: segura['y'] }
        : null,
    fio:
      ehObjeto(fio) && ehId(fio['origemId'])
        ? {
            origemId: fio['origemId'],
            bloco:
              Number.isInteger(fio['bloco']) && (fio['bloco'] as number) >= 0
                ? (fio['bloco'] as number)
                : null,
          }
        : null,
  };
}
