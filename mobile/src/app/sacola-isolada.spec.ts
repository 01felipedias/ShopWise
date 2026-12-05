import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import { tokensSessao } from './tokens-sessao';
import { adicionarCarrinho, obterCarrinho, salvarCarrinho, limparSessaoCliente } from './shopwise-mobile';

const produto = { id: 1, nome: 'Teste', preco: '5.00', imagem: null,
  estoque: 2, supermercado: { id: 1, nome: 'Loja' } };
function entrar(id: number) {
  limparSessaoCliente();
  localStorage.setItem('shopwise_cliente', JSON.stringify({ id }));
  tokensSessao.setItem('shopwise_token', 'token-teste-' + id);
}
describe('Sacola isolada por cliente', () => {
  beforeEach(() => { localStorage.clear(); limparSessaoCliente(); });
  afterEach(() => { limparSessaoCliente(); localStorage.clear(); });
  it('separa as sacolas de clientes diferentes', () => {
    entrar(1); adicionarCarrinho(produto);
    entrar(2); expect(obterCarrinho()).toEqual([]);
    adicionarCarrinho({ ...produto, id: 2 });
    entrar(1); expect(obterCarrinho().map(x => x.id)).toEqual([1]);
    entrar(2); expect(obterCarrinho().map(x => x.id)).toEqual([2]);
  });
  it('nao permite leitura ou inclusao sem sessao', () => {
    entrar(1); adicionarCarrinho(produto); limparSessaoCliente();
    expect(obterCarrinho()).toEqual([]);
    expect(adicionarCarrinho(produto)).toEqual([]);
  });
  it('nao importa itens legados sem dono', () => {
    localStorage.setItem('shopwise_carrinho', JSON.stringify([produto]));
    localStorage.setItem('carrinho', JSON.stringify([produto]));
    entrar(2); expect(obterCarrinho()).toEqual([]);
    expect(localStorage.getItem('shopwise_carrinho')).toBeNull();
    expect(localStorage.getItem('carrinho')).toBeNull();
  });
  it('mantem limite de estoque e limpa somente a sacola atual', () => {
    entrar(1); adicionarCarrinho(produto); adicionarCarrinho(produto); adicionarCarrinho(produto);
    expect(obterCarrinho()[0].quantidade).toBe(2);
    entrar(2); adicionarCarrinho(produto); salvarCarrinho([]);
    expect(obterCarrinho()).toEqual([]);
    entrar(1); expect(obterCarrinho()[0].quantidade).toBe(2);
  });
});
