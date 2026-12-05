import {
  Component,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';

import { environment } from '../../environments/environment';

import {
  cabecalhosAuth,
  obterTokenCliente
} from '../shopwise-mobile';


interface Pedido {
  id: number;
  tipo_entrega: string;
  endereco_entrega: string;
  forma_pagamento: string;
  subtotal: string;
  desconto: string;
  taxa_entrega: string;
  total: string;
  status: string;
  status_pagamento: string;
  criado_em: string;
  supermercados: Array<{
    id: number;
    nome: string;
    status: string;
    subtotal: string;
  }>;
  itens: Array<{
    produto_id: number;
    nome: string;
    imagem: string | null;
    preco_unitario: string;
    quantidade: number;
    subtotal: string;
    supermercado: string;
  }>;
}


@Component({
  selector: 'app-pedidos',
  templateUrl: 'pedidos.page.html',
  styleUrls: ['pedidos.page.scss'],
  imports: [
    CommonModule,
    IonContent
  ]
})
export class PedidosPage
  implements OnInit {

  private apiUrl = environment.apiUrl;

  pedidos: Pedido[] = [];
  carregando = true;
  erro = '';
  pedidoAberto:
    number | null = null;

  constructor(
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}


  ngOnInit() {

    if (!obterTokenCliente()) {
      this.router.navigateByUrl(
        '/login'
      );
      return;
    }

    this.carregar();
  }


  async carregar() {

    this.carregando = true;
    this.erro = '';

    try {
      const resposta =
        await fetch(
          `${this.apiUrl}/pedidos/`,
          {
            headers:
              cabecalhosAuth()
          }
        );

      if (resposta.status === 401) {
        this.router.navigateByUrl(
          '/login'
        );
        return;
      }

      const dados =
        await resposta.json();

      if (!resposta.ok) {
        throw new Error();
      }

      this.pedidos =
        Array.isArray(dados)
          ? dados
          : [];

    } catch {
      this.erro =
        'Não foi possível carregar seus pedidos.';
    } finally {
      this.carregando = false;
      this.cdr.detectChanges();
    }
  }


  alternarDetalhes(
    pedido: Pedido
  ) {
    this.pedidoAberto =
      this.pedidoAberto === pedido.id
        ? null
        : pedido.id;
  }


  statusTexto(
    status: string
  ) {
    const mapa: Record<string, string> = {
      pendente: 'Pendente',
      aguardando_pagamento:
        'Aguardando pagamento',
      confirmado: 'Confirmado',
      preparando: 'Preparando',
      enviado: 'Saiu para entrega',
      concluido: 'Concluído',
      cancelado: 'Cancelado'
    };

    return mapa[status] || status;
  }


  formaPagamento(
    forma: string
  ) {
    const mapa: Record<string, string> = {
      pix: 'PIX',
      credito: 'Crédito',
      debito: 'Débito',
      entrega: 'Pagamento na entrega'
    };

    return mapa[forma] || forma;
  }


  formatarPreco(
    valor: string | number
  ) {
    return Number(valor)
      .toLocaleString(
        'pt-BR',
        {
          style: 'currency',
          currency: 'BRL'
        }
      );
  }


  formatarData(
    valor: string
  ) {
    if (!valor) {
      return '';
    }

    return new Date(valor)
      .toLocaleString(
        'pt-BR'
      );
  }


  irPara(
    rota: string
  ) {
    this.router.navigateByUrl(rota);
  }

}
