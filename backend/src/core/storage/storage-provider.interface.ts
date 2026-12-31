/**
 * Contrato de armazenamento de blob (m3-62) — `saveImage`/`deleteImage`, comum às duas
 * implementações (`LocalStorageProvider`/`R2StorageProvider`), escolhidas por
 * `ARMAZENAMENTO_PROVEDOR` (`StorageModule`). Local técnico, não um DTO de negócio
 * (nunca trafega até o frontend) — por isso vive em `core/`, não em `shared/`.
 */
export interface StorageProvider {
  saveImage(dto: StorageImageSave): Promise<StorageImageSaved>;
  deleteImage(dto: StorageImageDelete): Promise<void>;
  /** Copia uma imagem para outro arquivo da mesma pasta; `null` quando ela não existe (m14-02). */
  copyImage(dto: StorageImageCopy): Promise<StorageImageSaved | null>;
  /** Lista as imagens de uma pasta, com o caminho no formato de `saveImage` (faxina de órfãs). */
  listImages(dto: StorageImagesList): Promise<StorageImageListed[]>;
  /** Lê um arquivo de texto da pasta; `null` quando ele não existe (pn-02). */
  readText(dto: StorageTextRead): Promise<string | null>;
  /** Grava (ou substitui) um arquivo de texto na pasta (pn-02). */
  saveText(dto: StorageTextSave): Promise<void>;
}

/**
 * Pasta de destino — cada módulo dono grava na sua (`AGENTES` para os avatares de ficha e de avulso
 * do encontro, `DOCUMENTOS` para os documentos de campanha, `PATCHNOTES` para as notas de versão e o
 * índice delas). Técnico, nunca sai do backend; o nome real da pasta está em
 * `armazenamento-chave.util.ts`.
 */
export enum StorageFolderEnum {
  AGENTES = 'AGENTES',
  DOCUMENTOS = 'DOCUMENTOS',
  PATCHNOTES = 'PATCHNOTES',
}

/**
 * Entrada de `saveImage` — a pasta de destino, o conteúdo bruto e a extensão já resolvida do
 * MIME validado na service.
 */
export interface StorageImageSave {
  readonly pasta: StorageFolderEnum;
  readonly conteudo: Uint8Array;
  readonly mimetype: string;
  readonly extensao: string;
}

/** Saída de `saveImage` — o caminho/URL a persistir (`ficha.imagem_url`, `documento.imagem_url`...). */
export interface StorageImageSaved {
  readonly caminho: string;
}

/** Entrada de `deleteImage` — o `caminho` que `saveImage` devolveu. */
export interface StorageImageDelete {
  readonly caminho: string;
}

/** Entrada de `copyImage` — o `caminho` que `saveImage` devolveu e a pasta da cópia. */
export interface StorageImageCopy {
  readonly caminho: string;
  readonly pasta: StorageFolderEnum;
}

/** Entrada de `listImages` — a pasta a varrer. */
export interface StorageImagesList {
  readonly pasta: StorageFolderEnum;
}

/** Uma imagem armazenada: o `caminho` que `saveImage` devolveu e quando o arquivo foi gravado. */
export interface StorageImageListed {
  readonly caminho: string;
  readonly modificadoEm: Date;
}

/**
 * Entrada de `readText` — a pasta e o nome do arquivo dentro dela. O nome nunca é um caminho
 * (`construirChaveTexto` recusa separadores e `..`).
 */
export interface StorageTextRead {
  readonly pasta: StorageFolderEnum;
  readonly nomeArquivo: string;
}

/** Entrada de `saveText` — o arquivo, o conteúdo (UTF-8) e o tipo de mídia a registrar. */
export interface StorageTextSave {
  readonly pasta: StorageFolderEnum;
  readonly nomeArquivo: string;
  readonly conteudo: string;
  readonly mimetype: string;
}
