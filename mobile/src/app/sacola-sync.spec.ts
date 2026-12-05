import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tokensSessao } from './tokens-sessao';
import { obterCarrinho, salvarCarrinho, sincronizarSacola, limparSessaoCliente, CarrinhoItem } from './shopwise-mobile';

const produto: CarrinhoItem = { id: 1, nome: 'Arroz', preco: '10.00', imagem: null,
  estoque: 5, quantidade: 2, supermercado: { id: 1, nome: 'Loja' } };
const resposta = (versao: number, itens: CarrinhoItem[], status = 200, id = 1) =>
  new Response(JSON.stringify({ cliente_id: id, versao, itens, ajustada: false }), { status });
let numero = 0;
beforeEach(() => {
  limparSessaoCliente();
  localStorage.clear();
  localStorage.setItem('shopwise_cliente', JSON.stringify({ id: 1 }));
  tokensSessao.setItem('shopwise_token', 'teste-sync-' + (++numero));
});
afterEach(() => { limparSessaoCliente(); localStorage.clear(); vi.unstubAllGlobals(); });

describe('sincronizacao da sacola', () => {
  it('recupera a sacola do servidor', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(resposta(2, [produto])));
    expect((await sincronizarSacola()).status).toBe('ok');
    expect(obterCarrinho()[0].quantidade).toBe(2);
  });
  it('preserva alteracoes locais sem rede', async () => {
    salvarCarrinho([produto], false);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    expect((await sincronizarSacola()).status).toBe('offline');
    expect(obterCarrinho()).toHaveLength(1);
  });
  it('nao sobrescreve servidor em conflito', async () => {
    salvarCarrinho([produto], false);
    const fetchMock = vi.fn().mockImplementation(async () => resposta(3, []));
    vi.stubGlobal('fetch', fetchMock);
    expect((await sincronizarSacola()).status).toBe('conflito');
    expect(obterCarrinho()).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect((await sincronizarSacola('servidor')).status).toBe('ok');
    expect(obterCarrinho()).toEqual([]);
  });
  it('rejeita resposta de outra conta', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(resposta(1, [produto], 200, 2)));
    expect((await sincronizarSacola()).status).toBe('offline');
    expect(obterCarrinho()).toEqual([]);
  });
  it('envia apenas ids e quantidades', async () => {
    salvarCarrinho([produto], false);
    const fetchMock = vi.fn().mockResolvedValueOnce(resposta(0, [])).mockResolvedValueOnce(resposta(1, [produto]));
    vi.stubGlobal('fetch', fetchMock);
    expect((await sincronizarSacola()).status).toBe('ok');
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ versao: 0, itens: [{ produto_id: 1, quantidade: 2 }] });
  });
});
