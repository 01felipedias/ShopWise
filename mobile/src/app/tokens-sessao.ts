import { Capacitor, registerPlugin } from '@capacitor/core';

const chaves = ['shopwise_token', 'shopwise_cliente_token', 'shopwise_supermercado_token'];
const valores = new Map<string, string>();
const versoes = new Map<string, number>();
let fila: Promise<void> = Promise.resolve();

interface CofrePlugin {
  ler(options: { chave: string }): Promise<{ valor?: string }>;
  gravar(options: { chave: string; valor: string }): Promise<void>;
  apagar(options: { chave: string }): Promise<void>;
}
const cofre = registerPlugin<CofrePlugin>('ShopWiseCofre');
const android = () => Capacitor.getPlatform() === 'android';
const marcador = (chave: string) => `shopwise_sessao_selo_${chave}`;

function tokenValido(valor: unknown): string {
  const token = typeof valor === 'string' ? valor.trim() : '';
  return token && token !== 'undefined' && token !== 'null' ? token : '';
}

function perfilId(chave: string): number | null {
  const perfil = chave === 'shopwise_supermercado_token' ? 'shopwise_supermercado' : 'shopwise_cliente';
  try {
    const id = Number(JSON.parse(localStorage.getItem(perfil) || 'null')?.id);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  } catch { return null; }
}

function seloAtual(chave: string): string | null {
  try { return localStorage.getItem(marcador(chave)); } catch { return null; }
}

function invalidarSelo(chave: string): void {
  try { localStorage.removeItem(marcador(chave)); } catch { /* indisponivel */ }
}

function enfileirar(operacao: () => Promise<void>): Promise<void> {
  fila = fila.then(operacao).catch(() => {
    // Nunca registrar credenciais ou o conteudo do cofre.
    console.warn('ShopWise: armazenamento seguro indisponivel.');
  });
  return fila;
}

function invalidarPersistencia(chave: string): void {
  versoes.set(chave, (versoes.get(chave) ?? 0) + 1);
  if (!android()) return;
  // O selo nao e uma credencial. Sua ausencia impede restaurar um token antigo,
  // inclusive se o app fechar antes de concluir a exclusao nativa.
  invalidarSelo(chave);
  void enfileirar(() => cofre.apagar({ chave }));
}

export function limparTokensLegados(): void {
  for (const chave of chaves) {
    try { globalThis.localStorage?.removeItem(chave); } catch { /* indisponivel */ }
    try { globalThis.sessionStorage?.removeItem(chave); } catch { /* indisponivel */ }
  }
}
limparTokensLegados();

export const tokensSessao = {
  getItem(chave: string): string | null {
    return valores.get(chave) ?? null;
  },
  setItem(chave: string, valor: string): void {
    if (!chaves.includes(chave)) throw new Error('Chave de token invalida');
    invalidarPersistencia(chave);
    const token = tokenValido(valor);
    if (token) valores.set(chave, token);
    else valores.delete(chave);
  },
  removeItem(chave: string): void {
    if (!chaves.includes(chave)) return;
    valores.delete(chave);
    invalidarPersistencia(chave);
  },
};

// Chamado depois que o login grava o perfil local. No navegador, memoria apenas.
export async function persistirLogin(chave: string): Promise<void> {
  if (!android() || !chaves.includes(chave)) return;
  const token = tokensSessao.getItem(chave);
  const id = perfilId(chave);
  const versao = versoes.get(chave);
  if (!token || id === null) return;
  await enfileirar(async () => {
    if (versoes.get(chave) !== versao || perfilId(chave) !== id) return;
    const selo = Array.from(crypto.getRandomValues(new Uint8Array(16)),
      byte => byte.toString(16).padStart(2, '0')).join('');
    await cofre.gravar({ chave, valor: JSON.stringify({ token, id, selo }) });
    if (versoes.get(chave) !== versao || perfilId(chave) !== id) return;
    localStorage.setItem(marcador(chave), selo);
  });
}

// Antes de iniciar o Angular Router. Falhas deixam o usuario deslogado.
export async function restaurarTokensSessao(): Promise<void> {
  if (!android()) return;
  await fila;
  valores.clear();
  for (const chave of chaves) {
    const selo = seloAtual(chave);
    const id = perfilId(chave);
    try {
      if (selo && id !== null) {
        const { valor } = await cofre.ler({ chave });
        const registro = JSON.parse(valor || 'null');
        const token = tokenValido(registro?.token);
        if (token && registro.id === id && registro.selo === selo &&
            seloAtual(chave) === selo && perfilId(chave) === id) {
          valores.set(chave, token);
          continue;
        }
      }
    } catch { /* dado ausente, alterado ou chave indisponivel */ }
    invalidarSelo(chave);
    await enfileirar(() => cofre.apagar({ chave }));
  }
}

export function rotaInicialSessao(): string {
  if (tokensSessao.getItem('shopwise_token') || tokensSessao.getItem('shopwise_cliente_token')) return '/home';
  if (tokensSessao.getItem('shopwise_supermercado_token')) return '/painel-supermercado';
  return '/login';
}
