import { tokensSessao } from '../tokens-sessao';
import {
  Component,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  HttpClient,
  HttpHeaders
} from '@angular/common/http';

import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { environment } from '../../environments/environment';
import { MenuSupermercadoComponent } from '../menu-supermercado/menu-supermercado.component';


interface Produto {
  id: number;
  nome: string;
  estoque: number;
}


interface Pedido {
  id: number;
  status: string;
  criado_em?: string;
  cliente?: { nome?: string };
}


@Component({
  selector: 'app-painel-supermercado',
  templateUrl: './painel-supermercado.page.html',
  styleUrls: ['./painel-supermercado.page.scss'],
  imports: [
    CommonModule,
    IonContent,
    MenuSupermercadoComponent
  ],
})
export class PainelSupermercadoPage implements OnInit {

  nomeSupermercado = '';

  produtos: Produto[] = [];
  pedidos: Pedido[] = [];

  carregandoProdutos = true;
  carregandoPedidos = true;

  erro = '';

  private apiUrl = environment.apiUrl;


  constructor(
    private router: Router,
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) {}


  ngOnInit() {

    const supermercadoSalvo =
      localStorage.getItem(
        'shopwise_supermercado'
      );

    const token =
      tokensSessao.getItem(
        'shopwise_supermercado_token'
      );


    if (
      !supermercadoSalvo ||
      !token
    ) {

      this.sair();
      return;
    }


    try {

      const supermercado =
        JSON.parse(
          supermercadoSalvo
        );

      this.nomeSupermercado =
        supermercado.nome || 'Minha loja';

    } catch {

      this.sair();
      return;
    }


    this.carregarPainel();
  }


  carregarPainel() {

    this.erro = '';

    this.carregarProdutos();
    this.carregarPedidos();
  }


  criarHeaders(): HttpHeaders {

    const token =
      tokensSessao.getItem(
        'shopwise_supermercado_token'
      );

    return new HttpHeaders({
      Authorization: `Token ${token}`
    });
  }


  carregarProdutos() {

    this.carregandoProdutos = true;

    this.cdr.detectChanges();


    this.http.get<Produto[]>(
      `${this.apiUrl}/produtos/`,
      {
        headers:
          this.criarHeaders()
      }
    ).subscribe({

      next: (dados) => {

        this.produtos =
          Array.isArray(dados)
            ? dados
            : [];

        this.carregandoProdutos =
          false;

        console.log(
          'Produtos da loja carregados:',
          this.produtos.length
        );

        this.cdr.detectChanges();
      },


      error: (erro) => {

        console.error(
          'Erro ao carregar produtos:',
          erro
        );

        this.produtos = [];

        this.carregandoProdutos =
          false;

        if (
          erro.status === 401 ||
          erro.status === 403
        ) {

          this.sair();
          return;
        }

        this.erro =
          'Não foi possível carregar os produtos.';

        this.cdr.detectChanges();
      }

    });
  }


  carregarPedidos() {

    this.carregandoPedidos = true;

    this.cdr.detectChanges();


    this.http.get<Pedido[]>(
      `${this.apiUrl}/pedidos-supermercado/`,
      {
        headers:
          this.criarHeaders()
      }
    ).subscribe({

      next: (dados) => {

        this.pedidos =
          Array.isArray(dados)
            ? dados
            : [];

        this.carregandoPedidos =
          false;

        console.log(
          'Pedidos carregados:',
          this.pedidos.length
        );

        this.cdr.detectChanges();
      },


      error: (erro) => {

        console.error(
          'Erro ao carregar pedidos:',
          erro
        );

        this.pedidos = [];

        this.carregandoPedidos =
          false;

        if (
          erro.status === 401 ||
          erro.status === 403
        ) {

          this.sair();
          return;
        }

        this.cdr.detectChanges();
      }

    });
  }


  get totalProdutos(): number {

    return this.produtos.length;
  }


  get produtosEstoqueBaixo(): Produto[] {

    return this.produtos.filter(
      produto =>
        Number(produto.estoque) <= 10
    );
  }


  get pedidosEmAndamento(): number {

    return this.pedidos.filter(
      pedido =>
        pedido.status !== 'concluido' &&
        pedido.status !== 'cancelado'
    ).length;
  }


  abrirProdutos() {

    this.router.navigateByUrl(
      '/produtos-supermercado'
    );
  }

  abrirPedidos() {
    this.router.navigateByUrl('/pedidos-supermercado');
  }

  rotuloStatus(status: string): string {
    return ({ aguardando_pagamento: 'Aguardando pagamento', confirmado: 'Recebido', preparando: 'Em preparação', enviado: 'Saiu para entrega', concluido: 'Concluído', cancelado: 'Cancelado' } as Record<string, string>)[status] || status;
  }


  sair() {

    tokensSessao.removeItem(
      'shopwise_supermercado_token'
    );

    localStorage.removeItem(
      'shopwise_supermercado'
    );

    this.router.navigateByUrl(
      '/login-supermercado',
      {
        replaceUrl: true
      }
    );
  }

}
