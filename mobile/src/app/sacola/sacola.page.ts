import {
  Component,
  OnInit
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AlertController, IonContent } from '@ionic/angular';
import { environment } from '../../environments/environment';

import {
  CarrinhoItem,
  cabecalhosAuth,
  obterTokenCliente,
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
  aviso = '';
  private apiUrl = environment.apiUrl;

  constructor(
    private router: Router,
    private alertController: AlertController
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
    this.aviso = '';
    if (
      !Number.isFinite(Number(item.estoque)) ||
      Number(item.estoque) <= 0 ||
      item.quantidade >= Number(item.estoque)
    ) {
      this.aviso = `Estoque máximo para ${item.nome}.`;
      return;
    }

    item.quantidade += 1;
    this.salvar();
  }


  diminuir(
    item: CarrinhoItem
  ) {
    this.aviso = '';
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
    this.aviso = '';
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

  subtotalItem(item: CarrinhoItem) {
    return Number(item.preco) * item.quantidade;
  }

  async criarAlerta(item: CarrinhoItem) {
    if (!obterTokenCliente()) {
      await this.router.navigateByUrl('/login');
      return;
    }

    const dialogo = await this.alertController.create({
      header: 'Criar alerta de preço',
      message: `Qual preço deseja acompanhar para ${item.nome}?`,
      inputs: [{
        name: 'preco_alvo',
        type: 'number',
        value: Number(item.preco).toFixed(2),
        min: '0.01',
        attributes: { step: '0.01', inputmode: 'decimal' },
      }],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Criar alerta',
          handler: valores => {
            const precoAlvo = Number(String(valores.preco_alvo || '').replace(',', '.'));
            if (!Number.isFinite(precoAlvo) || precoAlvo <= 0) {
              this.aviso = 'Informe um preço maior que zero.';
              return false;
            }
            void this.salvarAlerta(item.id, precoAlvo);
            return true;
          },
        },
      ],
    });
    await dialogo.present();
  }

  private async salvarAlerta(produtoId: number, precoAlvo: number) {
    try {
      const resposta = await fetch(`${this.apiUrl}/alertas-preco/`, {
        method: 'POST',
        headers: { ...cabecalhosAuth(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ produto_id: produtoId, preco_alvo: precoAlvo }),
      });
      const dados = await resposta.json().catch(() => ({}));
      if (resposta.status === 401 || resposta.status === 403) {
        await this.router.navigateByUrl('/login');
        return;
      }
      if (!resposta.ok) throw new Error(dados.erro || 'Não foi possível criar o alerta.');
      this.aviso = dados.mensagem || 'Alerta de preço criado.';
    } catch (erro) {
      this.aviso = erro instanceof Error ? erro.message : 'Não foi possível criar o alerta.';
    }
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
