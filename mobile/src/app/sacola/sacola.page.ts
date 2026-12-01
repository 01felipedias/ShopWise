import {
  Component,
  OnInit
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';

import {
  CarrinhoItem,
  obterCarrinho,
  salvarCarrinho
} from '../shopwise-mobile';


@Component({
  selector: 'app-sacola',
  templateUrl: 'sacola.page.html',
  styleUrls: ['sacola.page.scss'],
  imports: [
    CommonModule,
    IonContent
  ]
})
export class SacolaPage
  implements OnInit {

  carrinho: CarrinhoItem[] = [];

  constructor(
    private router: Router
  ) {}


  ngOnInit() {
    this.carregar();
  }


  ionViewWillEnter() {
    this.carregar();
  }


  carregar() {
    this.carrinho =
      obterCarrinho();
  }


  aumentar(
    item: CarrinhoItem
  ) {
    if (
      item.estoque > 0 &&
      item.quantidade >= item.estoque
    ) {
      window.alert(
        'Quantidade máxima em estoque.'
      );
      return;
    }

    item.quantidade += 1;
    this.salvar();
  }


  diminuir(
    item: CarrinhoItem
  ) {
    if (item.quantidade <= 1) {
      this.remover(item);
      return;
    }

    item.quantidade -= 1;
    this.salvar();
  }


  remover(
    item: CarrinhoItem
  ) {
    this.carrinho =
      this.carrinho.filter(
        atual => atual.id !== item.id
      );

    this.salvar();
  }


  salvar() {
    salvarCarrinho(
      this.carrinho
    );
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


  finalizar() {
    if (!this.carrinho.length) {
      return;
    }

    this.router.navigateByUrl(
      '/checkout'
    );
  }


  irPara(
    rota: string
  ) {
    this.router.navigateByUrl(rota);
  }

}
