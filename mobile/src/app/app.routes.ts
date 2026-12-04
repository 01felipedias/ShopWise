import { Routes } from '@angular/router';
export const routes: Routes = [
{path:'',redirectTo:'login',pathMatch:'full'},
{path:'login',loadComponent:()=>import('./login/login.page').then(m=>m.LoginPage)},
{path:'login-supermercado',loadComponent:()=>import('./login-supermercado/login-supermercado.page').then(m=>m.LoginSupermercadoPage)},
{path:'painel-supermercado',loadComponent:()=>import('./painel-supermercado/painel-supermercado.page').then(m=>m.PainelSupermercadoPage)},
{path:'produtos-supermercado',loadComponent:()=>import('./produtos-supermercado/produtos-supermercado.page').then(m=>m.ProdutosSupermercadoPage)},
{path:'pedidos-supermercado',loadComponent:()=>import('./pedidos-supermercado/pedidos-supermercado.page').then(m=>m.PedidosSupermercadoPage)},
{path:'cupons-supermercado',loadComponent:()=>import('./cupons-supermercado/cupons-supermercado.page').then(m=>m.CuponsSupermercadoPage)},
{path:'perfil-supermercado',loadComponent:()=>import('./perfil-supermercado/perfil-supermercado.page').then(m=>m.PerfilSupermercadoPage)},
{path:'cadastro-supermercado',loadComponent:()=>import('./cadastro-supermercado/cadastro-supermercado.page').then(m=>m.CadastroSupermercadoPage)},
{path:'cadastro-cliente',loadComponent:()=>import('./cadastro-cliente/cadastro-cliente.page').then(m=>m.CadastroClientePage)},
{path:'home',loadComponent:()=>import('./home/home.page').then(m=>m.HomePage)},
{path:'comparar/:id',loadComponent:()=>import('./comparacao-produto/comparacao-produto.page').then(m=>m.ComparacaoProdutoPage)},
{path:'alertas',loadComponent:()=>import('./alertas/alertas.page').then(m=>m.AlertasPage)},
{path:'pedidos',loadComponent:()=>import('./pedidos/pedidos.page').then(m=>m.PedidosPage)},
{path:'perfil',loadComponent:()=>import('./perfil/perfil.page').then(m=>m.PerfilPage)},
{path:'sacola',loadComponent:()=>import('./sacola/sacola.page').then(m=>m.SacolaPage)},
{path:'checkout',loadComponent:()=>import('./checkout/checkout.page').then(m=>m.CheckoutPage)},
{path:'cupons',loadComponent:()=>import('./cupons/cupons.page').then(m=>m.CuponsPage)},
{path:'avaliacoes',loadComponent:()=>import('./avaliacoes/avaliacoes.page').then(m=>m.AvaliacoesPage)},
{path:'**',redirectTo:'home'}
];
