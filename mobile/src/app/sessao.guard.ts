import { tokensSessao } from './tokens-sessao';
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { obterTokenCliente } from './shopwise-mobile';

function tokenPresente(token: string | null): boolean {
  const valor = token?.trim();
  return !!valor && valor !== 'undefined' && valor !== 'null';
}

// Verifica apenas a sessao local. A API continua validando o token e o perfil.
export const clienteGuard: CanActivateFn = () =>
  tokenPresente(obterTokenCliente()) || inject(Router).parseUrl('/login');

export const supermercadoGuard: CanActivateFn = () =>
  tokenPresente(tokensSessao.getItem('shopwise_supermercado_token')) ||
  inject(Router).parseUrl('/login-supermercado');
