import { io, type Socket } from 'socket.io-client';
import { acharMesa, ClienteApi, entrar, exigirApiLocal, LOGINS } from './api';
import { usarApi } from './usar-api';

/**
 * Conecta as quatro contas do seed em cada API, faz as mesmas ações e compara quantos avisos de cada tipo
 * chegaram a cada pessoa. Uso: `ts-node tools/rehearsal/comparar-tempo-real.ts <api de hoje> <api nova>`.
 */
async function main(): Promise<void> {
  const [hoje, nova] = [exigirApiLocal(process.argv[2]), exigirApiLocal(process.argv[3])];
  const antes = await contarAvisos(hoje, 'hoje');
  const depois = await contarAvisos(nova, 'nova');
  const chaves = [...new Set([...antes.keys(), ...depois.keys()])];
  const diferentes = chaves.filter((chave) => antes.get(chave) !== depois.get(chave));
  for (const chave of diferentes) console.log(`${chave}: ${antes.get(chave)} hoje, ${depois.get(chave)} na nova`);
  console.log(`${chaves.length - diferentes.length} contagens iguais, ${diferentes.length} diferentes.`);
  process.exitCode = diferentes.length ? 1 : 0;
}

async function contarAvisos(base: string, rotulo: string): Promise<Map<string, unknown>> {
  const { campanhaId, fichaId } = await acharMesa(new ClienteApi(base, await entrar(base, LOGINS[0])));
  const avisos = new Map<string, unknown>();
  const conexoes: Socket[] = [];
  for (const login of LOGINS) {
    const conexao = io(base, {
      auth: { token: await entrar(base, login) }, transports: ['websocket'], forceNew: true,
    });
    conexoes.push(conexao);
    await new Promise<void>((conectou, falhou) => {
      conexao.on('connect', conectou);
      conexao.on('connect_error', falhou);
    });
    conexao.onAny((nome: string) => {
      const chave = `${login} recebe ${nome}`;
      avisos.set(chave, Number(avisos.get(chave) ?? 0) + 1);
    });
    for (const [sala, id] of [['campanha:entrar', campanhaId], ['ficha:entrar', fichaId]] as const) {
      const resposta: unknown = await conexao.timeout(3000).emitWithAck(sala, { id });
      avisos.set(`${login} em ${sala}`, JSON.stringify(resposta));
    }
  }
  await usarApi(base, rotulo);
  await new Promise((seguir) => setTimeout(seguir, 1500));
  conexoes.forEach((conexao) => conexao.close());
  return avisos;
}

void main();
