/** Contas do `db:seed:dev`: Mestre, dois jogadores e um espectador. */
export const LOGINS = ['codex.dev', 'jogador.stub.1', 'jogador.stub.2', 'espectador.stub'] as const;
const SENHA_DEV = 'contratados.dev';

/** Resposta da API sem tipo: o ensaio fala com duas versões, e o contrato pode diferir entre elas. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Resposta = any;

/** Recusa qualquer endereço que não seja desta máquina: o ensaio grava e apaga. */
export function exigirApiLocal(endereco: string | undefined): string {
  if (!endereco || !['localhost', '127.0.0.1'].includes(new URL(endereco).hostname)) {
    throw new Error(`Ensaio recusado: informe uma API local, como http://localhost:3100 (veio "${endereco}").`);
  }
  return endereco.replace(/\/$/, '');
}

export async function entrar(base: string, login: string): Promise<string> {
  const resposta = await fetch(`${base}/autenticacao/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ login, senha: SENHA_DEV }),
  });
  if (!resposta.ok) {
    throw new Error(`Login de ${login} em ${base} falhou (${resposta.status}). Rode o db:seed:dev antes.`);
  }
  return ((await resposta.json()) as Resposta).dados.token;
}

/** Chama a API com a conta de uma pessoa e conta o que deu certo e o que falhou. */
export class ClienteApi {
  ok = 0;
  falhas = 0;

  constructor(
    private readonly base: string,
    private readonly token: string,
  ) {}

  async pedir(metodo: string, caminho: string, corpo?: unknown): Promise<Resposta> {
    const resposta = await fetch(this.base + caminho, {
      method: metodo,
      headers: { 'content-type': 'application/json', authorization: `Bearer ${this.token}` },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
    const texto = await resposta.text();
    if (resposta.ok) {
      this.ok++;
    } else {
      this.falhas++;
      console.log('FALHOU', resposta.status, metodo, caminho, texto.slice(0, 200));
    }
    return texto ? (JSON.parse(texto) as Resposta).dados : undefined;
  }
}

/** Primeira campanha do seed em que a conta é Mestre e há ficha de jogador. */
export async function acharMesa(mestre: ClienteApi): Promise<{ campanhaId: number; fichaId: number }> {
  const campanhas: Resposta[] = await mestre.pedir('GET', '/campanha');
  const campanha = campanhas.find((item) => item.papel === 'MESTRE' && item.totalFichas > 0);
  if (!campanha) {
    throw new Error('Nenhuma campanha com fichas para o Mestre do ensaio. Rode o db:seed:dev antes.');
  }
  const fichas: Resposta[] = await mestre.pedir('GET', `/ficha?campanhaId=${campanha.id}`);
  return { campanhaId: campanha.id, fichaId: fichas.find((item) => item.tipo === 'JOGADOR').id };
}
