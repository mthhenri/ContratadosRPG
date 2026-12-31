import type { ConfiguracaoArmazenamento } from '../../config/config.service';
import { LocalStorageProvider } from './local-storage.provider';
import type { StorageProvider } from './storage-provider.interface';
import { R2StorageProvider } from './r2-storage.provider';

/**
 * Instancia o provedor escolhido pela configuração (`ARMAZENAMENTO_PROVEDOR`): só o selecionado é
 * construído — em `local`, o R2 (e suas credenciais) nunca é tocado. Usada pelo `StorageModule`
 * e pelo script de publicação de patchnotes (`tools/patchnotes/publicar.ts`), para os dois falarem
 * com o mesmo destino.
 */
export function createStorageProvider(
  configuracao: ConfiguracaoArmazenamento,
): StorageProvider {
  return configuracao.provedor === 'r2'
    ? new R2StorageProvider(configuracao)
    : new LocalStorageProvider();
}
