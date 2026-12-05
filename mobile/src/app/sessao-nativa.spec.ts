import { beforeEach, describe, expect, it, vi } from 'vitest';

const simulado = vi.hoisted(() => ({
  plataforma: 'android',
  dados: new Map<string, string>(),
  falharGravacao: false,
}));
vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => simulado.plataforma },
  registerPlugin: () => ({
    ler: async ({ chave }: { chave: string }) => ({ valor: simulado.dados.get(chave) }),
    gravar: async ({ chave, valor }: { chave: string; valor: string }) => {
      if (simulado.falharGravacao) throw new Error('falha simulada');
      simulado.dados.set(chave, valor);
    },
    apagar: async ({ chave }: { chave: string }) => { simulado.dados.delete(chave); },
  }),
}));
import { persistirLogin, restaurarTokensSessao, rotaInicialSessao, tokensSessao } from './tokens-sessao';

const cliente = 'shopwise_token';
const loja = 'shopwise_supermercado_token';
async function login(chave = cliente) {
  tokensSessao.setItem(chave, 'token-de-teste');
  localStorage.setItem(chave === loja ? 'shopwise_supermercado' : 'shopwise_cliente', JSON.stringify({ id: 7 }));
  await persistirLogin(chave);
}

beforeEach(async () => {
  simulado.plataforma = 'android';
  simulado.falharGravacao = false;
  localStorage.clear();
  await restaurarTokensSessao();
  simulado.dados.clear();
});

describe('sessao nativa (ponte simulada)', () => {
  it('restaura cliente e nunca grava o token no Web Storage', async () => {
    await login();
    expect(JSON.stringify(localStorage)).not.toContain('token-de-teste');
    expect(sessionStorage.getItem(cliente)).toBeNull();
    await restaurarTokensSessao();
    expect(tokensSessao.getItem(cliente)).toBe('token-de-teste');
    expect(rotaInicialSessao()).toBe('/home');
  });
  it('restaura supermercado e rota correspondente', async () => {
    await login(loja);
    await restaurarTokensSessao();
    expect(rotaInicialSessao()).toBe('/painel-supermercado');
  });
  it('nao restaura apos logout, nem com selo removido e dado antigo no cofre', async () => {
    await login();
    const antigo = simulado.dados.get(cliente)!;
    tokensSessao.removeItem(cliente);
    await restaurarTokensSessao();
    simulado.dados.set(cliente, antigo);
    await restaurarTokensSessao();
    expect(tokensSessao.getItem(cliente)).toBeNull();
    expect(rotaInicialSessao()).toBe('/login');
  });
  it('rejeita um perfil local diferente do perfil do token', async () => {
    await login();
    localStorage.setItem('shopwise_cliente', JSON.stringify({ id: 8 }));
    await restaurarTokensSessao();
    expect(tokensSessao.getItem(cliente)).toBeNull();
  });
  it('mantem sessao somente em memoria se a gravacao falhar', async () => {
    simulado.falharGravacao = true;
    await login();
    expect(tokensSessao.getItem(cliente)).toBe('token-de-teste');
    await restaurarTokensSessao();
    expect(tokensSessao.getItem(cliente)).toBeNull();
  });
  it('na web nao grava no cofre nem no Web Storage', async () => {
    simulado.plataforma = 'web';
    await login();
    expect(simulado.dados.size).toBe(0);
    expect(localStorage.getItem(cliente)).toBeNull();
    expect(tokensSessao.getItem(cliente)).toBe('token-de-teste');
  });
});
