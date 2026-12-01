import { TestBed } from '@angular/core/testing';
import { strFromU8, unzipSync } from 'fflate';
import { firstValueFrom, of, throwError } from 'rxjs';

import { TipoFichaEnum } from '@contratados-rpg/shared/enums';

import { NotificacaoService } from '../../shared/ui/notificacao/notificacao.service';
import { FichaArquivoJsonService } from '../ficha/ficha-arquivo-json.service';
import { FichaService } from '../ficha/ficha.service';
import { CampanhaExportacaoService } from './campanha-exportacao.service';

describe('CampanhaExportacaoService', () => {
  const resumos = [
    { id: 1, nome: 'Vera' },
    { id: 2, nome: 'Vera', tipo: TipoFichaEnum.JOGADOR },
    { id: 3, nome: 'Sombra Faminta', tipo: TipoFichaEnum.CRIATURA },
    { id: 4, nome: 'Zélia', tipo: TipoFichaEnum.NPC },
  ];
  const completa = (id: number) => ({
    id,
    nome: resumos[id - 1].nome,
    cor: null,
    dados: { marca: id },
  });

  function montar(sobrescrever: Partial<Record<string, unknown>> = {}) {
    const fichaService = {
      listarFichas: vi.fn(() => of(resumos)),
      recuperarFicha: vi.fn((id: number) => of(completa(id))),
      recuperarFichaCriatura: vi.fn((id: number) => of(completa(id))),
      recuperarFichaNpc: vi.fn((id: number) => of(completa(id))),
      ...sobrescrever,
    };
    const notificacao = { notificar: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: FichaService, useValue: fichaService },
        { provide: NotificacaoService, useValue: notificacao },
      ],
    });
    const baixar = vi
      .spyOn(TestBed.inject(FichaArquivoJsonService), 'baixarArquivo')
      .mockImplementation(() => undefined);
    const servico = TestBed.inject(CampanhaExportacaoService);
    return { servico, fichaService, notificacao, baixar };
  }

  const lerZip = async (blob: Blob) => unzipSync(new Uint8Array(await blob.arrayBuffer()));

  it('baixa um ZIP com um JSON por ficha, em pasta por tipo e sem sobrescrever nomes repetidos', async () => {
    const { servico, baixar, notificacao } = montar();

    await firstValueFrom(servico.exportar(8, 'Contenção Delta', new Date(2026, 10, 30, 23, 0)));

    const [conteudo, nome] = baixar.mock.calls[0];
    expect(nome).toBe('campanha-contencao-delta-2026-11-30.zip');
    const arquivos = await lerZip(conteudo);
    expect(Object.keys(arquivos).sort()).toEqual([
      'agentes/agente-vera-2.json',
      'agentes/agente-vera.json',
      'criaturas/criatura-sombra-faminta.json',
      'npcs/npc-zelia.json',
    ]);
    expect(JSON.parse(strFromU8(arquivos['agentes/agente-vera-2.json']))).toMatchObject({
      formato: 'contratados-rpg.ficha',
      versao: 1,
      tipo: TipoFichaEnum.JOGADOR,
      nome: 'Vera',
      dados: { marca: 2 },
    });
    expect(notificacao.notificar).toHaveBeenCalledWith(
      expect.objectContaining({ severidade: 'sucesso', detalhe: '4 fichas no arquivo.' }),
    );
  });

  it('cancela tudo e diz qual ficha falhou quando uma leitura falha', async () => {
    const { servico, baixar, notificacao } = montar({
      recuperarFichaNpc: vi.fn(() => throwError(() => new Error('500'))),
    });

    await expect(firstValueFrom(servico.exportar(8, 'Delta'))).rejects.toThrow();

    expect(baixar).not.toHaveBeenCalled();
    expect(notificacao.notificar).toHaveBeenCalledWith(
      expect.objectContaining({
        severidade: 'erro',
        detalhe: 'Não foi possível ler "Zélia". Nenhum arquivo foi baixado.',
      }),
    );
  });

  it('campanha sem fichas não baixa nada e avisa', async () => {
    const { servico, baixar, notificacao } = montar({ listarFichas: vi.fn(() => of([])) });

    await firstValueFrom(servico.exportar(8, 'Delta'));

    expect(baixar).not.toHaveBeenCalled();
    expect(notificacao.notificar).toHaveBeenCalledWith(
      expect.objectContaining({ resumo: 'Nada para exportar' }),
    );
  });
});
