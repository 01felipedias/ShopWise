import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-menu-supermercado',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <nav class="menu-lojista" aria-label="Navegação do supermercado">
      <a routerLink="/painel-supermercado" [class.ativo]="paginaAtiva === 'painel'" aria-label="Painel">
        <svg viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg><span>Painel</span>
      </a>
      <a routerLink="/produtos-supermercado" [class.ativo]="paginaAtiva === 'produtos'" aria-label="Produtos">
        <svg viewBox="0 0 24 24"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline></svg><span>Produtos</span>
      </a>
      <a routerLink="/cupons-supermercado" [class.ativo]="paginaAtiva === 'cupons'" aria-label="Cupons">
        <svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a3 3 0 0 0 0 6v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a3 3 0 0 0 0-6z"></path><path d="M13 5v2m0 4v2m0 4v2"></path></svg><span>Cupons</span>
      </a>
      <a routerLink="/pedidos-supermercado" [class.ativo]="paginaAtiva === 'pedidos'" aria-label="Pedidos">
        <svg viewBox="0 0 24 24"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><path d="M3 6h18M16 10a4 4 0 0 1-8 0"></path></svg><span>Pedidos</span>
      </a>
      <a routerLink="/perfil-supermercado" [class.ativo]="paginaAtiva === 'perfil'" aria-label="Perfil da loja">
        <svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg><span>Perfil</span>
      </a>
    </nav>
  `,
  styles: [`
    .menu-lojista{position:fixed;left:0;right:0;bottom:0;z-index:1000;min-height:68px;padding:7px 3px calc(7px + env(safe-area-inset-bottom));display:grid;grid-template-columns:repeat(5,minmax(0,1fr));background:#fff;border-top:1px solid #e8eeeb;box-shadow:0 -4px 15px #0000000d}
    a{min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:#89938e;text-decoration:none}
    svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
    span{font-size:10px;font-weight:600}
    a.ativo{color:#22bd68}
  `],
})
export class MenuSupermercadoComponent {
  @Input() paginaAtiva = '';
}
