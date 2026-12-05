import {
  Component,
  ChangeDetectorRef,
  OnInit
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { UiDialogService } from '../ui-dialog/ui-dialog.service';
import { environment } from '../../environments/environment';
import { imagemProduto } from '../produto-imagem';

import {
  CarrinhoItem,
  cabecalhosAuth,
  obterTokenCliente,
  obterCarrinho,
  salvarCarrinho,
  sincronizarSacola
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
  private sincronizando = false;
  private apiUrl = environment.apiUrl;

  imagemDoProduto(item: CarrinhoItem): string {
    return imagemProduto(item.nome, item.imagem, item.supermercado?.nome);
  }

  constructor(
    private router: Router,
    private dialogs: UiDialogService,
    private cdr: ChangeDetectorRef
  ) {}


  ngOnInit() {
    this.carrinho = obterCarrinho();
  }

  ionViewWillEnter() {
    void this.carregar();
  }

  async carregar() {
    if (this.sincronizando) return;
    this.sincronizando = true;
    this.carrinho = obterCarrinho();
    const token = obterTokenCliente();
    try {
      let resultado = await sincronizarSacola();
      if (token !== obterTokenCliente()) return;
      if (resultado.status === 'conflito') {
        const role = await this.dialogs.choose('Carrinho atualizado em outro dispositivo', 'Escolha qual versão manter. A outra versão será substituída.', [
          { text: 'Servidor', value: 'servidor', style: 'primary' },
          { text: 'Este aparelho', value: 'local', style: 'neutral' },
        ]);
        if (token !== obterTokenCliente()) return;
        if (role === 'servidor' || role === 'local') resultado = await sincronizarSacola(role, resultado.versao);
      }
      if (token !== obterTokenCliente()) return;
      this.carrinho = obterCarrinho();
      this.aviso = resultado.status === 'conflito' ? 'Conflito no carrinho. Reabra a tela para resolver.' :
        resultado.status === 'offline' ? 'Carrinho salvo neste aparelho. Sincronização pendente.' :
        resultado.ajustada ? 'Carrinho atualizado conforme o estoque disponível.' : '';
    } finally {
      this.sincronizando = false;
      this.cdr.detectChanges();
    }
  }


  aumentar(
    item: CarrinhoItem
  ) {
    if (this.sincronizando) return;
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
    if (this.sincronizando) return;
    this.aviso = '';
    if (item.quantidade <= 1) {
      void this.confirmarRemocao(item);
      return;
    }

    item.quantidade -= 1;
    this.salvar();
  }


  remover(
    item: CarrinhoItem
  ) {
    if (this.sincronizando) return;
    this.aviso = '';
    this.carrinho =
      this.carrinho.filter(
        atual => atual.id !== item.id
      );

    this.salvar();
  }

  async confirmarRemocao(item: CarrinhoItem) {
    const confirmado = await this.dialogs.confirm('Remover produto', `Quer remover ${item.nome} do carrinho?`, 'Remover', 'Cancelar', true);
    if (confirmado) this.remover(item);
  }


  salvar() {
    salvarCarrinho(this.carrinho, false);
    void this.carregar();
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

    const valor = await this.dialogs.prompt('Criar alerta de preço', `Qual preço deseja acompanhar para ${item.nome}?`, 'Preço desejado', Number(item.preco).toFixed(2), 'number', 'Criar alerta');
    if (valor === null) return;
    const precoAlvo = Number(String(valor).replace(',', '.'));
    if (!Number.isFinite(precoAlvo) || precoAlvo <= 0) { this.aviso = 'Informe um preço maior que zero.'; return; }
    await this.salvarAlerta(item.id, precoAlvo);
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
    if (this.sincronizando || !this.carrinho.length) {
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
