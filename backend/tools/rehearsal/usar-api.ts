import { acharMesa, ClienteApi, entrar, exigirApiLocal, LOGINS } from './api';

/**
 * Usa a API como o site da 4.1.4 usa: cria, altera e apaga um pouco de cada coisa na campanha do seed.
 * Uso: `ts-node tools/rehearsal/usar-api.ts <api> <rótulo>`. O rótulo entra nos nomes, para achar depois.
 */
export async function usarApi(base: string, rotulo: string): Promise<{ ok: number; falhas: number }> {
  const mestre = new ClienteApi(base, await entrar(base, LOGINS[0]));
  const jogador = new ClienteApi(base, await entrar(base, LOGINS[1]));
  const { campanhaId, fichaId } = await acharMesa(mestre);
  const campanha = `/campanha/${campanhaId}`;
  const hoje = new Date().toISOString().slice(0, 10);

  await mestre.pedir('POST', '/campanha', { nome: `Ensaio ${rotulo}`, descricao: 'Campanha do ensaio' });

  const documento = await mestre.pedir('POST', `${campanha}/documento`, {
    campanhaId, titulo: `Relatório ${rotulo}`, tipo: 'TEXTO', conteudoMarkdown: 'munições e quarentena',
  });
  await mestre.pedir('POST', `/documento/${documento.id}/revelar`);

  const cena = await mestre.pedir('POST', `${campanha}/cena`, {
    nome: `Cena ${rotulo}`, tipo: 'INVESTIGACAO', ativarImediatamente: true,
  });
  await mestre.pedir('POST', `/cena/${cena.id}/documento`, { documentoId: documento.id });
  await mestre.pedir('POST', `/cena/${cena.id}/documento/${documento.id}/focar`);
  await mestre.pedir('POST', `/cena/${cena.id}/encerrar`);

  await usarCombate(mestre, campanha, fichaId, rotulo);

  const resultado = { total: 12, dados: [] };
  await mestre.pedir('POST', `/ficha/${fichaId}/rolagem`, {
    rotulo: `Ataque ${rotulo}`, formula: '2d6', visibilidade: 'PUBLICA', resultado,
  });
  await mestre.pedir('POST', `${campanha}/rolagem-avulsa`, {
    rotulo: `Avulsa ${rotulo}`, formula: '1d6', visibilidade: 'PRIVADA', resultado,
  });
  await mestre.pedir('PATCH', `/ficha/${fichaId}/vitalidade`, { vidaAtual: 7 });
  const copia = await mestre.pedir('POST', `/ficha/${fichaId}/duplicar`, { id: fichaId });
  await mestre.pedir('DELETE', `/ficha/${copia.id}`);

  await mestre.pedir('POST', `${campanha}/caderno/paginas`, {
    campanhaId, titulo: `Página ${rotulo}`, conteudoMarkdown: 'missões em quarentena',
  });
  await mestre.pedir('POST', `${campanha}/caderno/esquadrao/paginas`, {
    campanhaId, titulo: `Esquadrão ${rotulo}`,
  });

  await usarQuadro(mestre, campanhaId, documento.id, rotulo);

  const evento = await mestre.pedir('POST', `${campanha}/calendario/evento`, {
    campanhaId, titulo: `Evento ${rotulo}`, descricao: null, inicioData: hoje, fimData: null,
    cor: '#aa3344', oculto: false,
  });
  await mestre.pedir('POST', `${campanha}/calendario/anexo`, {
    campanhaId, tipo: 'DOCUMENTO', eventoId: evento.id, anexoData: null, documentoId: documento.id,
    paginaCadernoId: null,
  });
  await mestre.pedir('POST', `${campanha}/inventario/item`, {
    campanhaId, nome: `Corda ${rotulo}`, categoria: 'OPERACIONAIS', custo: 10, peso: 1, quantidade: 2,
  });
  await jogador.pedir('GET', '/ficha/minhas');

  return { ok: mestre.ok + jogador.ok, falhas: mestre.falhas + jogador.falhas };
}

async function usarCombate(
  mestre: ClienteApi, campanha: string, fichaId: number, rotulo: string,
): Promise<void> {
  const encontro = await mestre.pedir('POST', `${campanha}/encontro`, { nome: `Combate ${rotulo}` });
  await mestre.pedir('POST', `/encontro/${encontro.id}/combatente`, {
    fichaId, nomeAvulso: null, vidaMaximaAvulso: null, cadencia: null,
  });
  await mestre.pedir('POST', `/encontro/${encontro.id}/combatente`, {
    fichaId: null, nomeAvulso: 'Vulto', vidaMaximaAvulso: 30, cadencia: 'SINGULAR', corAvulso: '#aa3344',
  });
  const { combatentes } = await mestre.pedir('GET', `/encontro/${encontro.id}`);
  for (const [posicao, { id }] of combatentes.entries()) {
    await mestre.pedir('PUT', `/encontro/combatente/${id}/iniciativa`, { id, iniciativa: 10 + posicao });
  }
  await mestre.pedir('POST', `/encontro/${encontro.id}/iniciar`);
  await mestre.pedir('POST', `/encontro/${encontro.id}/turno/avancar`);

  const { id } = combatentes.at(-1);
  await mestre.pedir('PUT', `/encontro/combatente/${id}/vida`, { id, delta: -5, origemTexto: 'golpe' });
  await mestre.pedir('POST', `/encontro/combatente/${id}/condicao`, {
    id, nome: 'Sangrando', rodadasRestantes: 2, perdeTurno: false,
  });
  await mestre.pedir('POST', `/encontro/${encontro.id}/turno/avancar`);
  await mestre.pedir('POST', `/encontro/${encontro.id}/encerrar`);
}

async function usarQuadro(
  mestre: ClienteApi, campanhaId: number, documentoId: number, rotulo: string,
): Promise<void> {
  const campanha = `/campanha/${campanhaId}`;
  const criarNota = (titulo: string, posicaoY: number) =>
    mestre.pedir('POST', `${campanha}/quadro-nota`, {
      campanhaId, titulo, conteudoMarkdown: 'x', privado: false, posicaoX: 10, posicaoY,
    });
  const listarLugares = async () => (await mestre.pedir('GET', `${campanha}/quadro`)).lugares;

  const categoria = await mestre.pedir('POST', `${campanha}/quadro-categoria`, {
    campanhaId, nome: `Pista ${rotulo}`, cor: 'ROSA',
  });
  await mestre.pedir('POST', `${campanha}/quadro-zona`, {
    campanhaId, tipo: 'LINHA_DO_TEMPO', nome: `Linha ${rotulo}`, posicaoX: 0, posicaoY: 500, largura: 1200,
  });
  await criarNota(`Nota ${rotulo}`, 10);
  await mestre.pedir('POST', `${campanha}/quadro-lugar`, {
    campanhaId, tipoItem: 'DOCUMENTO', itemId: documentoId, posicaoX: 400, posicaoY: 10,
    categoriaId: categoria.id,
  });
  const lugares = await listarLugares();
  await mestre.pedir('POST', `${campanha}/quadro-fio`, {
    campanhaId, lugarOrigemId: lugares.at(-2).id, lugarDestinoId: lugares.at(-1).id, rotulo: 'liga',
    duvida: false,
  });
  await criarNota(`Apagar ${rotulo}`, 300);
  const apagar = (await listarLugares()).find((lugar) => lugar.nota?.titulo === `Apagar ${rotulo}`);
  await mestre.pedir('DELETE', `/quadro-nota/${apagar.nota.id}`);
}

if (require.main === module) {
  void usarApi(exigirApiLocal(process.argv[2]), process.argv[3] ?? 'ensaio').then(({ ok, falhas }) => {
    console.log(`${ok} ações certas, ${falhas} com falha.`);
    process.exitCode = falhas ? 1 : 0;
  });
}
