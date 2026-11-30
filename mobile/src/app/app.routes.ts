import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  {
    path: 'login',
    loadComponent: () => import('./login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'login-supermercado',
    loadComponent: () => import('./login-supermercado/login-supermercado.page').then((m) => m.LoginSupermercadoPage),
  },
  {
    path: 'painel-supermercado',
    loadComponent: () => import('./painel-supermercado/painel-supermercado.page').then((m) => m.PainelSupermercadoPage),
  },
  {
    path: 'produtos-supermercado',
    loadComponent: () =>
      import('./produtos-supermercado/produtos-supermercado.page').then((m) => m.ProdutosSupermercadoPage),
  },
  {
    path: 'cadastro-supermercado',
    loadComponent: () =>
      import('./cadastro-supermercado/cadastro-supermercado.page').then((m) => m.CadastroSupermercadoPage),
  },
  {
    path: 'home',
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'cadastro-supermercado',
    loadComponent: () =>
      import('./cadastro-supermercado/cadastro-supermercado.page').then((m) => m.CadastroSupermercadoPage),
  },
  {
    path: 'cadastro-cliente',
    loadComponent: () => import('./cadastro-cliente/cadastro-cliente.page').then((m) => m.CadastroClientePage),
  },
  {
  path: 'cadastro-cliente',
  loadComponent: () =>
    import('./cadastro-cliente/cadastro-cliente.page')
      .then((m) => m.CadastroClientePage),
},
];
