import { tokensSessao } from './tokens-sessao';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter, CanActivateFn } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clienteGuard, supermercadoGuard } from './sessao.guard';

const chaves = ['shopwise_token', 'shopwise_cliente_token', 'shopwise_supermercado_token'];

describe('Protecao das rotas ShopWise', () => {
  let anteriores: (string | null)[];
  beforeEach(() => {
    anteriores = chaves.map(chave => tokensSessao.getItem(chave));
    chaves.forEach(chave => tokensSessao.removeItem(chave));
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });
  afterEach(() => {
    chaves.forEach((chave, i) => {
      const valor = anteriores[i];
      if (valor === null) tokensSessao.removeItem(chave);
      else tokensSessao.setItem(chave, valor);
    });
  });
  function executar(guard: CanActivateFn) {
    return TestBed.runInInjectionContext(() => guard(
      {} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));
  }
  function destino(guard: CanActivateFn) {
    return TestBed.inject(Router).serializeUrl(executar(guard) as UrlTree);
  }
  it('redireciona cliente sem sessao', () => {
    expect(destino(clienteGuard)).toBe('/login');
  });
  it('redireciona supermercado sem sessao', () => {
    expect(destino(supermercadoGuard)).toBe('/login-supermercado');
  });
  it('permite cliente com token local, mas nao a area de supermercado', () => {
    tokensSessao.setItem('shopwise_token', 'token-teste-cliente');
    expect(executar(clienteGuard)).toBe(true);
    expect(destino(supermercadoGuard)).toBe('/login-supermercado');
  });
  it('permite supermercado com token local, mas nao a area de cliente', () => {
    tokensSessao.setItem('shopwise_supermercado_token', 'token-teste-loja');
    expect(executar(supermercadoGuard)).toBe(true);
    expect(destino(clienteGuard)).toBe('/login');
  });
  it('reconhece a chave de sessao cliente legada', () => {
    tokensSessao.setItem('shopwise_cliente_token', 'token-teste-cliente');
    expect(executar(clienteGuard)).toBe(true);
  });
  it('rejeita tokens locais vazios ou invalidos como texto', () => {
    tokensSessao.setItem('shopwise_token', 'undefined');
    tokensSessao.setItem('shopwise_supermercado_token', 'null');
    expect(destino(clienteGuard)).toBe('/login');
    expect(destino(supermercadoGuard)).toBe('/login-supermercado');
  });
});
