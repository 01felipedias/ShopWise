import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import { limparTokensLegados, tokensSessao } from './tokens-sessao';

const chaves = ['shopwise_token', 'shopwise_cliente_token', 'shopwise_supermercado_token'];
function limpar() {
  chaves.forEach(k => tokensSessao.removeItem(k));
  limparTokensLegados();
}

describe('Tokens em memoria ShopWise', () => {
  beforeEach(limpar);
  afterEach(limpar);
  it('nao grava tokens no localStorage nem no sessionStorage', () => {
    tokensSessao.setItem(chaves[0], 'teste-cliente');
    expect(tokensSessao.getItem(chaves[0])).toBe('teste-cliente');
    expect(localStorage.getItem(chaves[0])).toBeNull();
    expect(sessionStorage.getItem(chaves[0])).toBeNull();
  });
  it('remove os tokens antigos sem apagar a sacola', () => {
    const anterior = localStorage.getItem('shopwise_carrinho');
    try {
      localStorage.setItem('shopwise_carrinho', '[]');
      chaves.forEach(k => { localStorage.setItem(k, 'antigo'); sessionStorage.setItem(k, 'antigo'); });
      limparTokensLegados();
      chaves.forEach(k => { expect(localStorage.getItem(k)).toBeNull(); expect(sessionStorage.getItem(k)).toBeNull(); });
      expect(localStorage.getItem('shopwise_carrinho')).toBe('[]');
    } finally {
      if (anterior === null) localStorage.removeItem('shopwise_carrinho');
      else localStorage.setItem('shopwise_carrinho', anterior);
    }
  });
  it('separa as chaves dos dois perfis e permite remover a sessao', () => {
    tokensSessao.setItem(chaves[0], 'cliente');
    tokensSessao.setItem(chaves[2], 'loja');
    tokensSessao.removeItem(chaves[0]);
    expect(tokensSessao.getItem(chaves[0])).toBeNull();
    expect(tokensSessao.getItem(chaves[2])).toBe('loja');
  });
  it('rejeita tokens vazios e representacoes invalidas', () => {
    for (const valor of ['', 'undefined', 'null', '   ']) {
      tokensSessao.setItem(chaves[0], 'teste');
      tokensSessao.setItem(chaves[0], valor);
      expect(tokensSessao.getItem(chaves[0])).toBeNull();
    }
  });
});
