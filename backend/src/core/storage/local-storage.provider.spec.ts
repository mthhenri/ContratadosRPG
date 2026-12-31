import { randomUUID } from 'node:crypto';
import { readFile, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { LocalStorageProvider } from './local-storage.provider';
import { StorageFolderEnum } from './storage-provider.interface';

const diretorioUploads = resolve(__dirname, '..', '..', '..', 'uploads');

/**
 * `LocalStorageProvider` grava em `backend/uploads` de verdade (sem diretório injetável —
 * é a mesma pasta que o servidor de dev usa). O `afterEach` **não pode** limpar a pasta inteira
 * (`rm(..., { recursive: true })`): isso apagaria avatares reais que alguém tenha subido rodando
 * o app localmente enquanto os testes passam. Cada teste registra só o próprio arquivo criado e
 * o `afterEach` remove exatamente esses — nunca a pasta inteira.
 */
describe('LocalStorageProvider (m3-62)', () => {
  const provedor = new LocalStorageProvider();
  const arquivosCriados: string[] = [];

  afterEach(async () => {
    await Promise.all(
      arquivosCriados.splice(0).map((caminhoPublico) =>
        rm(resolve(diretorioUploads, caminhoPublico.replace('/uploads/', '')), { force: true }),
      ),
    );
  });

  it('grava o conteúdo em backend/uploads/agentes/<uuid>.<extensão> e devolve o caminho público', async () => {
    const conteudo = new Uint8Array([1, 2, 3, 4]);

    const salvo = await provedor.saveImage({
      pasta: StorageFolderEnum.AGENTES,
      conteudo,
      mimetype: 'image/png',
      extensao: 'png',
    });
    arquivosCriados.push(salvo.caminho);

    expect(salvo.caminho).toMatch(/^\/uploads\/agentes\/[0-9a-f-]+\.png$/);
    const chave = salvo.caminho.replace('/uploads/', '');
    const gravado = await readFile(resolve(diretorioUploads, chave));
    expect(Uint8Array.from(gravado)).toEqual(conteudo);
  });

  it('grava a imagem de documento em backend/uploads/documentos/ (m9-02)', async () => {
    const conteudo = new Uint8Array([5, 6]);

    const salvo = await provedor.saveImage({
      pasta: StorageFolderEnum.DOCUMENTOS,
      conteudo,
      mimetype: 'image/webp',
      extensao: 'webp',
    });
    arquivosCriados.push(salvo.caminho);

    expect(salvo.caminho).toMatch(/^\/uploads\/documentos\/[0-9a-f-]+\.webp$/);
    const gravado = await readFile(resolve(diretorioUploads, salvo.caminho.replace('/uploads/', '')));
    expect(Uint8Array.from(gravado)).toEqual(conteudo);
  });

  it('exclui o arquivo gravado a partir do caminho público', async () => {
    const salvo = await provedor.saveImage({
      pasta: StorageFolderEnum.AGENTES,
      conteudo: new Uint8Array([9]),
      mimetype: 'image/jpeg',
      extensao: 'jpg',
    });
    arquivosCriados.push(salvo.caminho);
    const chave = salvo.caminho.replace('/uploads/', '');
    const caminhoAbsoluto = resolve(diretorioUploads, chave);
    await expect(readFile(caminhoAbsoluto)).resolves.toBeDefined();

    await provedor.deleteImage({ caminho: salvo.caminho });

    await expect(readFile(caminhoAbsoluto)).rejects.toThrow();
  });

  it('copia para outro arquivo, e apagar a cópia não mexe no primeiro (m14-02)', async () => {
    const conteudo = new Uint8Array([7, 8, 9]);
    const original = await provedor.saveImage({
      pasta: StorageFolderEnum.AGENTES, conteudo, mimetype: 'image/webp', extensao: 'webp',
    });
    arquivosCriados.push(original.caminho);
    const ler = async (caminho: string) =>
      Uint8Array.from(await readFile(resolve(diretorioUploads, caminho.replace('/uploads/', ''))));

    const copia = await provedor.copyImage({
      caminho: original.caminho, pasta: StorageFolderEnum.AGENTES,
    });
    arquivosCriados.push(copia!.caminho);

    expect(copia!.caminho).toMatch(/^\/uploads\/agentes\/[0-9a-f-]+\.webp$/);
    expect(copia!.caminho).not.toBe(original.caminho);
    expect(await ler(copia!.caminho)).toEqual(conteudo);
    await provedor.deleteImage(copia!);
    expect(await ler(original.caminho)).toEqual(conteudo);
  });

  it.each([
    ['que não existe', '/uploads/agentes/inexistente.png'],
    ['de fora do armazenamento', 'https://exemplo.test/agentes/a.png'],
    ['que sai da pasta', '/uploads/../src/main.ts'],
  ])('não copia uma imagem %s', async (_nome, caminho) => {
    expect(await provedor.copyImage({ caminho, pasta: StorageFolderEnum.AGENTES })).toBeNull();
  });

  it('deleteImage não lança quando o arquivo já não existe (idempotente)', async () => {
    await expect(
      provedor.deleteImage({ caminho: '/uploads/agentes/inexistente.png' }),
    ).resolves.toBeUndefined();
  });

  describe('texto (pn-02)', () => {
    const nomesCriados: string[] = [];

    afterEach(async () => {
      await Promise.all(
        nomesCriados
          .splice(0)
          .map((nome) => rm(resolve(diretorioUploads, 'patchnotes', nome), { force: true })),
      );
    });

    function nomeUnico(extensao: string): string {
      const nome = `teste-${randomUUID()}.${extensao}`;
      nomesCriados.push(nome);
      return nome;
    }

    it('grava e lê o texto de volta, com acentos preservados', async () => {
      const nomeArquivo = nomeUnico('md');

      await provedor.saveText({
        pasta: StorageFolderEnum.PATCHNOTES,
        nomeArquivo,
        conteudo: '# Correções e novidades',
        mimetype: 'text/markdown',
      });

      expect(
        await provedor.readText({ pasta: StorageFolderEnum.PATCHNOTES, nomeArquivo }),
      ).toBe('# Correções e novidades');
    });

    it('substitui o conteúdo de um arquivo existente', async () => {
      const nomeArquivo = nomeUnico('json');
      const alvo = { pasta: StorageFolderEnum.PATCHNOTES, nomeArquivo };

      await provedor.saveText({ ...alvo, conteudo: '[1]', mimetype: 'application/json' });
      await provedor.saveText({ ...alvo, conteudo: '[2]', mimetype: 'application/json' });

      expect(await provedor.readText(alvo)).toBe('[2]');
    });

    it('devolve null para arquivo inexistente', async () => {
      expect(
        await provedor.readText({
          pasta: StorageFolderEnum.PATCHNOTES,
          nomeArquivo: `nao-existe-${randomUUID()}.md`,
        }),
      ).toBeNull();
    });

    it('recusa nome que escapa da pasta', async () => {
      await expect(
        provedor.readText({ pasta: StorageFolderEnum.PATCHNOTES, nomeArquivo: '../x.md' }),
      ).rejects.toThrow('inválido');
    });
  });

  it('lista as imagens da pasta com o caminho público e a data de gravação', async () => {
    const salvo = await provedor.saveImage({
      pasta: StorageFolderEnum.AGENTES,
      conteudo: new Uint8Array([9]),
      mimetype: 'image/png',
      extensao: 'png',
    });
    arquivosCriados.push(salvo.caminho);

    const imagens = await provedor.listImages({ pasta: StorageFolderEnum.AGENTES });

    const listada = imagens.find((imagem) => imagem.caminho === salvo.caminho);
    expect(listada).toBeDefined();
    expect(imagens.every((imagem) => !imagem.caminho.endsWith('/dev'))).toBe(true);
    expect(Math.abs(Date.now() - listada!.modificadoEm.getTime())).toBeLessThan(60_000);
  });
});
