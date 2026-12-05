import { tokensSessao } from './tokens-sessao';
import { environment } from '../environments/environment';
export interface CarrinhoItem {
  id: number;
  nome: string;
  preco: string;
  imagem: string | null;
  estoque: number;
  quantidade: number;
  tamanho_embalagem?: string;
  supermercado: {
    id: number;
    nome: string;
  };
}

export function obterTokenCliente(): string {
  return (
    tokensSessao.getItem('shopwise_token') ||
    tokensSessao.getItem('shopwise_cliente_token') ||
    ''
  );
}

export function cabecalhosAuth(
  json = false
): Record<string, string> {
  const token = obterTokenCliente();

  const headers: Record<string, string> = {};

  if (token) {
    headers['Authorization'] =
      `Token ${token}`;
  }

  if (json) {
    headers['Content-Type'] =
      'application/json';
  }

  return headers;
}

// A sacola pertence ao cliente autenticado neste dispositivo.
// Nunca atribuir uma sacola legada sem dono a uma conta.
function chaveCarrinhoCliente(): string | null {
  if (!obterTokenCliente()) return null;
  try {
    const cliente = JSON.parse(localStorage.getItem('shopwise_cliente') || 'null');
    const id = Number(cliente?.id);
    return Number.isSafeInteger(id) && id > 0
      ? `shopwise_carrinho_cliente_${id}` : null;
  } catch {
    return null;
  }
}

function removerCarrinhoLegado(): void {
  localStorage.removeItem('shopwise_carrinho');
  localStorage.removeItem('carrinho');
}

export function obterCarrinho(): CarrinhoItem[] {
  try {
    removerCarrinhoLegado();
    const chave = chaveCarrinhoCliente();
    if (!chave) return [];
    const salvo = localStorage.getItem(chave);

    const dados =
      salvo ? JSON.parse(salvo) : [];

    return Array.isArray(dados)
      ? dados.map((item: any) => ({
          id: Number(item.id),
          nome: String(item.nome || ''),
          preco: String(item.preco || '0'),
          imagem:
            item.imagem ||
            item.img ||
            null,
          estoque:
            Number(item.estoque || 0),
          quantidade:
            Math.max(
              1,
              Number(item.quantidade || 1)
            ),
          tamanho_embalagem:
            item.tamanho_embalagem || '',
          supermercado: {
            id: Number(
              item.supermercado?.id ||
              item.supermercado_id ||
              0
            ),
            nome: String(
              item.supermercado?.nome ||
              item.mercado ||
              'Supermercado'
            )
          }
        }))
      : [];
  } catch {
    return [];
  }
}

export function salvarCarrinho(carrinho: CarrinhoItem[], sincronizar = true) {
  removerCarrinhoLegado();
  const chave = chaveCarrinhoCliente();
  if (!chave) return;
  localStorage.setItem(chave, JSON.stringify(carrinho));
  const estado = lerEstado(chave);
  gravarEstado(chave, { versao: estado.versao, pendente: true });
  if (sincronizar && sessaoAtiva === obterTokenCliente()) void sincronizarSacola();
}

export function adicionarCarrinho(
  produto: {
    id: number;
    nome: string;
    preco: string;
    imagem: string | null;
    estoque: number;
    tamanho_embalagem?: string;
    supermercado: {
      id: number;
      nome: string;
    };
  }
): CarrinhoItem[] {

  if (!chaveCarrinhoCliente()) return [];
  const carrinho = obterCarrinho();

  const limite = Math.floor(Number(produto.estoque));

  if (!Number.isFinite(limite) || limite <= 0) {
    return carrinho;
  }

  const existente =
    carrinho.find(
      item => item.id === produto.id
    );

  if (existente) {
    if (existente.quantidade < limite) {
      existente.quantidade += 1;
    }
  } else {
    carrinho.push({
      id: produto.id,
      nome: produto.nome,
      preco: produto.preco,
      imagem: produto.imagem,
      estoque: produto.estoque,
      quantidade: 1,
      tamanho_embalagem:
        produto.tamanho_embalagem || '',
      supermercado: {
        id: produto.supermercado.id,
        nome: produto.supermercado.nome
      }
    });
  }

  salvarCarrinho(carrinho);
  return carrinho;
}

export function quantidadeCarrinho(): number {
  return obterCarrinho()
    .reduce(
      (total, item) =>
        total + Number(
          item.quantidade || 0
        ),
      0
    );
}

export function limparSessaoCliente() {
  tokensSessao.removeItem(
    'shopwise_token'
  );

  tokensSessao.removeItem(
    'shopwise_cliente_token'
  );

  localStorage.removeItem(
    'shopwise_cliente'
  );
}

// Sincronizacao por conta, com fila e controle otimista de versao.
interface EstadoSacola { versao: number | null; pendente: boolean; }
interface SacolaRemota { cliente_id: number; versao: number; itens: CarrinhoItem[]; ajustada: boolean; }
export interface ResultadoSacola { status: 'ok' | 'offline' | 'conflito' | 'sem-sessao'; versao?: number; ajustada?: boolean; }
let filaSacola: Promise<unknown> = Promise.resolve();
let sessaoAtiva = '';
const meta = (chave: string) => `${chave}_sync`;

function lerEstado(chave: string): EstadoSacola {
  try {
    const s = JSON.parse(localStorage.getItem(meta(chave)) || 'null');
    if (s && (s.versao === null || (Number.isSafeInteger(s.versao) && s.versao >= 0)) && typeof s.pendente === 'boolean') return s;
  } catch { /* registro antigo ou invalido */ }
  return { versao: null, pendente: obterCarrinho().length > 0 };
}
function gravarEstado(chave: string, estado: EstadoSacola): void {
  localStorage.setItem(meta(chave), JSON.stringify(estado));
}
export function assinaturaSacola(itens: CarrinhoItem[]): string {
  return JSON.stringify(itens.map(i => [i.id, i.quantidade, i.preco]).sort((a,b) => Number(a[0])-Number(b[0])));
}

export function sincronizarSacola(escolha?: 'servidor' | 'local', versaoConflito?: number): Promise<ResultadoSacola> {
  const chave = chaveCarrinhoCliente();
  const token = obterTokenCliente();
  if (!chave || !token) return Promise.resolve({ status: 'sem-sessao' });
  sessaoAtiva = token;
  const aindaAtivo = () => chaveCarrinhoCliente() === chave && obterTokenCliente() === token;
  const tarefa = async (): Promise<ResultadoSacola> => {
    if (!aindaAtivo()) return { status: 'sem-sessao' };
    try {
      const id = Number(chave.split('_').pop());
      const url = `${environment.apiUrl}/sacola/`;
      const headers = { Authorization: `Token ${token}`, 'Content-Type': 'application/json' };
      const requisitar = async (body?: object): Promise<{ resposta: Response; dados: SacolaRemota }> => {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 8000);
        try {
          const resposta = await fetch(url, { method: body ? 'PUT' : 'GET', headers,
            body: body ? JSON.stringify(body) : undefined, signal: ctrl.signal });
          if (!resposta.ok && resposta.status !== 409) throw new Error('Falha na sincronizacao');
          const dados = await resposta.json() as SacolaRemota;
          if (dados.cliente_id !== id || !Number.isSafeInteger(dados.versao) || dados.versao < 0 || !Array.isArray(dados.itens)) throw new Error('Conta ou sacola invalida');
          return { resposta, dados };
        } finally { clearTimeout(timer); }
      };
      const remoto = (await requisitar()).dados;
      if (!aindaAtivo()) return { status: 'sem-sessao' };
      // Ler depois da rede para nao perder edicoes feitas durante a consulta.
      const estado = lerEstado(chave);
      const snapshot = localStorage.getItem(chave);
      const local = obterCarrinho();
      const aplicar = (dados: SacolaRemota) => {
        localStorage.setItem(chave, JSON.stringify(dados.itens));
        gravarEstado(chave, { versao: dados.versao, pendente: false });
      };
      if (escolha === 'servidor' || !estado.pendente) {
        aplicar(remoto);
        return { status: 'ok', versao: remoto.versao, ajustada: remoto.ajustada };
      }
      const esperada = escolha === 'local' ? versaoConflito : (estado.versao ?? 0);
      if (esperada !== remoto.versao) return { status: 'conflito', versao: remoto.versao };
      const { resposta, dados } = await requisitar({ versao: esperada,
        itens: local.map(i => ({ produto_id: i.id, quantidade: i.quantidade })) });
      if (!aindaAtivo()) return { status: 'sem-sessao' };
      if (resposta.status === 409) return { status: 'conflito', versao: dados.versao };
      if (localStorage.getItem(chave) === snapshot) aplicar(dados);
      else {
        // Uma edicao mais nova permanece pendente para o proximo envio.
        gravarEstado(chave, { versao: dados.versao, pendente: true });
        return { status: 'offline' };
      }
      return { status: 'ok', versao: dados.versao, ajustada: dados.ajustada };
    } catch { return { status: 'offline' }; }
  };
  const resultado = filaSacola.then(tarefa, tarefa);
  filaSacola = resultado;
  return resultado;
}

export function confirmarSacolaComprada(token: string, versao: number, itens: CarrinhoItem[]): void {
  const chave = chaveCarrinhoCliente();
  if (!chave || obterTokenCliente() !== token) return;
  const estado = lerEstado(chave);
  if (!estado.pendente && estado.versao === versao && assinaturaSacola(obterCarrinho()) === assinaturaSacola(itens)) {
    localStorage.setItem(chave, '[]');
    gravarEstado(chave, { versao: versao + 1, pendente: false });
  }
}
