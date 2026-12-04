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
    localStorage.getItem('shopwise_token') ||
    localStorage.getItem('shopwise_cliente_token') ||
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

export function obterCarrinho(): CarrinhoItem[] {
  try {
    const salvo =
      localStorage.getItem(
        'shopwise_carrinho'
      ) ||
      localStorage.getItem(
        'carrinho'
      );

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

export function salvarCarrinho(
  carrinho: CarrinhoItem[]
) {
  localStorage.setItem(
    'shopwise_carrinho',
    JSON.stringify(carrinho)
  );

  // Mantém compatibilidade com a versão web.
  localStorage.setItem(
    'carrinho',
    JSON.stringify(
      carrinho.map(item => ({
        ...item,
        img: item.imagem,
        mercado:
          item.supermercado.nome
      }))
    )
  );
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
  localStorage.removeItem(
    'shopwise_token'
  );

  localStorage.removeItem(
    'shopwise_cliente_token'
  );

  localStorage.removeItem(
    'shopwise_cliente'
  );
}
