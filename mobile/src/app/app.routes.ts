import { clienteGuard, supermercadoGuard } from './sessao.guard';
import { Routes } from '@angular/router';
import { rotaInicialSessao } from './tokens-sessao';
export const routes: Routes = [
{path:'',redirectTo:rotaInicialSessao,pathMatch:'full'},
{path:'login',loadComponent:()=>import('./login/login.page').then(m=>m.LoginPage)},
{path:'login-supermercado',loadComponent:()=>import('./login-supermercado/login-supermercado.page').then(m=>m.LoginSupermercadoPage)},
{path:'painel-supermercado',canActivate:[supermercadoGuard],loadComponent:()=>import('./painel-supermercado/painel-supermercado.page').then(m=>m.PainelSupermercadoPage)},
{path:'produtos-supermercado',canActivate:[supermercadoGuard],loadComponent:()=>import('./produtos-supermercado/produtos-supermercado.page').then(m=>m.ProdutosSupermercadoPage)},
{path:'pedidos-supermercado',canActivate:[supermercadoGuard],loadComponent:()=>import('./pedidos-supermercado/pedidos-supermercado.page').then(m=>m.PedidosSupermercadoPage)},
{path:'cupons-supermercado',canActivate:[supermercadoGuard],loadComponent:()=>import('./cupons-supermercado/cupons-supermercado.page').then(m=>m.CuponsSupermercadoPage)},
{path:'perfil-supermercado',canActivate:[supermercadoGuard],loadComponent:()=>import('./perfil-supermercado/perfil-supermercado.page').then(m=>m.PerfilSupermercadoPage)},
{path:'cadastro-supermercado',loadComponent:()=>import('./cadastro-supermercado/cadastro-supermercado.page').then(m=>m.CadastroSupermercadoPage)},
{path:'cadastro-cliente',loadComponent:()=>import('./cadastro-cliente/cadastro-cliente.page').then(m=>m.CadastroClientePage)},
{path:'home',canActivate:[clienteGuard],loadComponent:()=>import('./home/home.page').then(m=>m.HomePage)},
{path:'comparar/:id',canActivate:[clienteGuard],loadComponent:()=>import('./comparacao-produto/comparacao-produto.page').then(m=>m.ComparacaoProdutoPage)},
{path:'alertas',canActivate:[clienteGuard],loadComponent:()=>import('./alertas/alertas.page').then(m=>m.AlertasPage)},
{path:'pedidos',canActivate:[clienteGuard],loadComponent:()=>import('./pedidos/pedidos.page').then(m=>m.PedidosPage)},
{path:'perfil',canActivate:[clienteGuard],loadComponent:()=>import('./perfil/perfil.page').then(m=>m.PerfilPage)},
{path:'sacola',canActivate:[clienteGuard],loadComponent:()=>import('./sacola/sacola.page').then(m=>m.SacolaPage)},
{path:'checkout',canActivate:[clienteGuard],loadComponent:()=>import('./checkout/checkout.page').then(m=>m.CheckoutPage)},
{path:'cupons',canActivate:[clienteGuard],loadComponent:()=>import('./cupons/cupons.page').then(m=>m.CuponsPage)},
{path:'avaliacoes',canActivate:[clienteGuard],loadComponent:()=>import('./avaliacoes/avaliacoes.page').then(m=>m.AvaliacoesPage)},
{path:'recuperar-senha',loadComponent:()=>import('./recuperacao/recuperacao.page').then(m=>m.RecuperacaoPage)},
{path:'**',redirectTo:'home'}
];
