import { environment } from '../environments/environment';
import { tokensSessao, rotaInicialSessao } from './tokens-sessao';

const chaves = ['shopwise_token', 'shopwise_cliente_token', 'shopwise_supermercado_token'];
const perfil = (chave: string) => chave === 'shopwise_supermercado_token' ? 'shopwise_supermercado' : 'shopwise_cliente';

function invalidar(token: string): boolean {
  let mudou = false;
  for (const chave of chaves) {
    if (tokensSessao.getItem(chave) === token) {
      tokensSessao.removeItem(chave);
      mudou = true;
    }
  }
  return mudou;
}

export async function validarSessoesRestauradas(): Promise<void> {
  await Promise.all(chaves.map(async chave => {
    const token = tokensSessao.getItem(chave);
    if (!token) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    try {
      const resposta = await fetch(`${environment.apiUrl}/teste-token/`, {
        headers: { Authorization: `Token ${token}` }, signal: ctrl.signal,
      });
      if (tokensSessao.getItem(chave) !== token) return;
      if (resposta.status === 401) { invalidar(token); return; }
      if (!resposta.ok) return;
      const dados = await resposta.json();
      if (tokensSessao.getItem(chave) !== token) return;
      const id = Number(JSON.parse(localStorage.getItem(perfil(chave)) || 'null')?.id);
      const tipo = chave === 'shopwise_supermercado_token' ? 'supermercado' : 'cliente';
      if (!Number.isSafeInteger(id) || id <= 0 || dados.usuario !== `${tipo}_${id}`) {
        tokensSessao.removeItem(chave);
      }
    } catch { /* Falha de rede nao equivale a sessao expirada. */ }
    finally { clearTimeout(timer); }
  }));
}

// Intercepta exclusivamente respostas 401 da API ShopWise com token ativo.
// Nunca interfere no login, em erros 403, em APIs externas ou em falhas de rede.
export function monitorarSessaoApi(navegar: (rota: string) => void): void {
  const original = globalThis.fetch.bind(globalThis);
  const base = new URL(environment.apiUrl.replace(/\/$/, '') + '/', globalThis.location.href);
  globalThis.fetch = async (input, init) => {
    const resposta = await original(input, init);
    if (resposta.status !== 401) return resposta;
    try {
      const url = new URL(input instanceof Request ? input.url : String(input), globalThis.location.href);
      if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return resposta;
      const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
      const auth = headers.get('Authorization') || '';
      const token = /^Token (\S+)$/i.exec(auth)?.[1];
      if (token && invalidar(token)) navegar(rotaInicialSessao());
    } catch { /* Preserva a resposta original. */ }
    return resposta;
  };
}
