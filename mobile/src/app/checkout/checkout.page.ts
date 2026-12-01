import {
  Component,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';

import { environment } from '../../environments/environment';

import {
  CarrinhoItem,
  obterCarrinho,
  salvarCarrinho,
  cabecalhosAuth,
  obterTokenCliente
} from '../shopwise-mobile';


@Component({
  selector: 'app-checkout',
  templateUrl: 'checkout.page.html',
  styleUrls: ['checkout.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    IonContent
  ]
})
export class CheckoutPage
  implements OnInit {

  private apiUrl = environment.apiUrl;

  carrinho: CarrinhoItem[] = [];

  tipoEntrega = 'pickup';
  endereco = '';
  observacoes = '';
  formaPagamento = 'entrega';
  cupom = '';

  enviando = false;
  erro = '';
  sucesso = '';

  pedidoId:
    number | null = null;

  pixQrCode = '';
  pixQrBase64 = '';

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

    this.carrinho =
      obterCarrinho();

    if (!this.carrinho.length) {
      this.router.navigateByUrl(
        '/sacola'
      );
    }
  }


  get subtotal() {
    return this.carrinho.reduce(
      (total, item) =>
        total +
        Number(item.preco) *
        item.quantidade,
      0
    );
  }


  async finalizar() {

    this.erro = '';
    this.sucesso = '';

    if (
      this.tipoEntrega ===
        'delivery' &&
      !this.endereco.trim()
    ) {
      this.erro =
        'Informe o endereço para entrega.';
      return;
    }

    this.enviando = true;
    this.cdr.detectChanges();

    try {

      const resposta =
        await fetch(
          `${this.apiUrl}/pedidos/`,
          {
            method: 'POST',
            headers:
              cabecalhosAuth(true),
            body: JSON.stringify({
              itens:
                this.carrinho.map(
                  item => ({
                    produto_id:
                      item.id,
                    quantidade:
                      item.quantidade
                  })
                ),
              tipo_entrega:
                this.tipoEntrega,
              endereco_entrega:
                this.tipoEntrega ===
                  'delivery'
                  ? this.endereco.trim()
                  : '',
              observacoes:
                this.observacoes.trim(),
              forma_pagamento:
                this.formaPagamento,
              cupom:
                this.cupom
                  .trim()
                  .toUpperCase()
            })
          }
        );

      const dados =
        await resposta.json();

      if (resposta.status === 401) {
        this.router.navigateByUrl(
          '/login'
        );
        return;
      }

      if (!resposta.ok) {
        this.erro =
          dados.erro ||
          'Não foi possível criar o pedido.';
        return;
      }

      this.pedidoId =
        Number(
          dados?.pedido?.id
        );

      this.pixQrCode =
        dados?.pagamento
          ?.qr_code || '';

      this.pixQrBase64 =
        dados?.pagamento
          ?.qr_code_base64 || '';

      this.sucesso =
        `Pedido #${this.pedidoId} criado com sucesso!`;

      this.carrinho = [];
      salvarCarrinho([]);

      if (
        this.formaPagamento !==
        'pix'
      ) {
        setTimeout(
          () =>
            this.router
              .navigateByUrl(
                '/pedidos'
              ),
          700
        );
      }

    } catch {
      this.erro =
        'Não foi possível finalizar o pedido.';
    } finally {
      this.enviando = false;
      this.cdr.detectChanges();
    }
  }


  copiarPix() {
    if (!this.pixQrCode) {
      return;
    }

    navigator.clipboard
      ?.writeText(
        this.pixQrCode
      );

    this.sucesso =
      'Código PIX copiado!';
  }


  subtotalItem(
    item: CarrinhoItem
  ) {
    return Number(item.preco) *
      item.quantidade;
  }


  formatarPreco(
    valor: number | string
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


  irPara(
    rota: string
  ) {
    this.router.navigateByUrl(rota);
  }

}
