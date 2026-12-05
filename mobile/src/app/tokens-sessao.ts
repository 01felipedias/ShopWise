// Tokens apenas em memoria: nunca persistir credenciais no Web Storage.
const chaves = ['shopwise_token', 'shopwise_cliente_token', 'shopwise_supermercado_token'];
const valores = new Map<string, string>();

export function limparTokensLegados(): void {
  for (const chave of chaves) {
    try { globalThis.localStorage?.removeItem(chave); } catch { /* armazenamento indisponivel */ }
    try { globalThis.sessionStorage?.removeItem(chave); } catch { /* armazenamento indisponivel */ }
  }
}

limparTokensLegados();

export const tokensSessao = {
  getItem(chave: string): string | null {
    return valores.get(chave) ?? null;
  },
  setItem(chave: string, valor: string): void {
    if (!chaves.includes(chave)) throw new Error('Chave de token invalida');
    const token = typeof valor === 'string' ? valor.trim() : '';
    if (!token || token === 'undefined' || token === 'null') {
      valores.delete(chave);
      return;
    }
    valores.set(chave, token);
  },
  removeItem(chave: string): void {
    valores.delete(chave);
  }
};
