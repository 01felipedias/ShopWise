import {
  Component,
  OnInit,
  ChangeDetectorRef,
  ViewChild
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent, IonFooter } from '@ionic/angular';
import { UiDialogService } from '../ui-dialog/ui-dialog.service';

import { environment } from '../../environments/environment';
import { imagemProduto } from '../produto-imagem';

import {
  CarrinhoItem,
  obterCarrinho,
  sincronizarSacola,
  assinaturaSacola,
  confirmarSacolaComprada,
  cabecalhosAuth,
  obterTokenCliente
} from '../shopwise-mobile';

interface Cupom {
  id: number;
  codigo: string;
  descricao: string;
  tipo: string;
  valor: string;
  valor_minimo: string;
  data_fim: string;
  usos_restantes: number | null;
  supermercado: string | null;
  supermercado_id: number | null;
}


@Component({
  selector: 'app-checkout',
  templateUrl: 'checkout.page.html',
  styleUrls: ['checkout.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonFooter
  ]
})
export class CheckoutPage
  implements OnInit {

  imagemDoProduto(item: CarrinhoItem): string {
    return imagemProduto(item.nome, item.imagem, item.supermercado?.nome);
  }

  @ViewChild(IonContent) private ionContent?: IonContent;

  private apiUrl = environment.apiUrl;

  carrinho: CarrinhoItem[] = [];
  etapa = 1;

  tipoEntrega = 'delivery';
  endereco = '';
  enderecoSalvo = false;
  observacoes = '';
  formaPagamento = 'pix';
  cupom = '';
  cupons: Cupom[] = [];
  cupomSelecionado: Cupom | null = null;
  descontoCupom = 0;
  carregandoCupons = false;
  erroCupons = '';
  modalCuponsAberto = false;
  cupomFeedback = '';
  cupomErro = false;

  enviando = false;
  erro = '';
  sucesso = '';
  carregandoCatalogo = false;

  pedidoId:
    number | null = null;

  constructor(
    private router: Router,
    private cdr: ChangeDetectorRef,
    private dialogs: UiDialogService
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
      return;
    }

    void this.carregarEnderecoPerfil();
    this.carregandoCatalogo = true;
    void this.sincronizarCarrinhoComCatalogo().finally(() => {
      this.carregandoCatalogo = false;
      void this.carregarCupons();
      this.cdr.detectChanges();
    });
  }


  private async carregarEnderecoPerfil() {
    try {
      const resposta = await fetch(`${this.apiUrl}/perfil/`, {
        headers: cabecalhosAuth(),
      });
      if (!resposta.ok) return;
      const perfil = await resposta.json();
      const endereco = [
        perfil.endereco,
        perfil.numero,
        perfil.complemento,
        perfil.bairro,
        perfil.cidade,
        perfil.estado,
        perfil.cep ? `CEP ${perfil.cep}` : '',
      ].filter(Boolean).join(', ');
      if (!this.endereco.trim() && endereco) {
        this.endereco = endereco;
        this.enderecoSalvo = true;
        this.cdr.detectChanges();
      }
    } catch {
      // O endereço pode ser digitado normalmente se o perfil não carregar.
    }
  }

  private async sincronizarCarrinhoComCatalogo() {
    const token = obterTokenCliente();
    const resultado = await sincronizarSacola();
    if (token !== obterTokenCliente()) return;
    this.carrinho = obterCarrinho();
    if (resultado.status !== 'ok') {
      console.warn('Sincronização do carrinho não concluída. Mantendo os itens locais para a tela.');
    } else if (!this.carrinho.length) {
      void this.router.navigateByUrl('/sacola');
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

  get totalPedido() {
    return Math.max(0, this.subtotal - this.descontoCupom);
  }

  get supermercadosPedido() {
    const nomes = [...new Set(this.carrinho.map(item => item.supermercado.nome).filter(Boolean))];
    return nomes.length ? nomes.join(', ') : 'Supermercado do pedido';
  }

  async carregarCupons() {
    this.carregandoCupons = true;
    this.erroCupons = '';
    try {
      const resposta = await fetch(`${this.apiUrl}/cupons/`);
      const dados = await resposta.json();
      if (!resposta.ok) throw new Error('Não foi possível buscar os cupons.');
      this.cupons = Array.isArray(dados) ? dados : [];
    } catch (erro) {
      this.erroCupons = erro instanceof Error ? erro.message : 'Não foi possível buscar os cupons.';
    } finally {
      this.carregandoCupons = false;
      this.cdr.detectChanges();
    }
  }

  abrirCupons() {
    this.cupomFeedback = '';
    this.cupomErro = false;
    this.modalCuponsAberto = true;
    if (!this.cupons.length && !this.carregandoCupons) {
      void this.carregarCupons();
    }
  }

  fecharCupons() {
    this.modalCuponsAberto = false;
  }

  selecionarCupom(item: Cupom) {
    this.validarEAplicarCupom(item);
  }

  aplicarCupom(codigo = this.cupom) {
    const normalizado = codigo.trim().toUpperCase();
    if (!normalizado) {
      this.mostrarFeedbackCupom('Digite o código do cupom.', true);
      return;
    }
    if (this.carregandoCupons) {
      this.mostrarFeedbackCupom('Aguarde, estamos carregando os cupons.');
      return;
    }
    if (this.erroCupons) {
      this.mostrarFeedbackCupom(this.erroCupons, true);
      return;
    }
    const item = this.cupons.find(cupom => cupom.codigo.toUpperCase() === normalizado);
    if (!item) {
      this.mostrarFeedbackCupom('Esse cupom não está disponível ou não foi encontrado.', true);
      return;
    }
    this.validarEAplicarCupom(item);
  }

  private validarEAplicarCupom(item: Cupom) {
    const elegivel = item.supermercado_id == null
      ? this.subtotal
      : this.carrinho.some(produto => !produto.supermercado.id)
        ? null
        : this.carrinho.reduce((total, produto) =>
          total + (produto.supermercado.id === item.supermercado_id ? Number(produto.preco) * produto.quantidade : 0), 0);

    if (elegivel === null) {
      this.mostrarFeedbackCupom('Não foi possível confirmar a loja dos produtos para este cupom.', true);
      return;
    }
    if (elegivel <= 0) {
      this.mostrarFeedbackCupom('Este cupom não se aplica aos produtos do carrinho.', true);
      return;
    }
    const minimo = Number(item.valor_minimo || 0);
    if (elegivel < minimo) {
      this.mostrarFeedbackCupom(`Compra mínima: ${this.formatarPreco(minimo)}. Subtotal elegível: ${this.formatarPreco(elegivel)}.`, true);
      return;
    }

    const valor = Number(item.valor || 0);
    this.descontoCupom = Math.min(
      elegivel,
      item.tipo === 'percentual' ? elegivel * valor / 100 : valor
    );
    this.cupomSelecionado = item;
    this.cupom = item.codigo;
    this.mostrarFeedbackCupom(`Cupom ${item.codigo} aplicado: ${this.formatarPreco(this.descontoCupom)} de desconto.`);
    this.fecharCupons();
  }

  removerCupom() {
    this.cupom = '';
    this.cupomSelecionado = null;
    this.descontoCupom = 0;
    this.mostrarFeedbackCupom('Cupom removido.');
  }

  private mostrarFeedbackCupom(mensagem: string, erro = false) {
    this.cupomFeedback = mensagem;
    this.cupomErro = erro;
  }

  beneficioCupom(item: Cupom) {
    return item.tipo === 'percentual'
      ? `${Number(item.valor)}% de desconto`
      : `${this.formatarPreco(item.valor)} de desconto`;
  }

  temCompraMinima(item: Cupom) {
    return Number(item.valor_minimo) > 0;
  }

  dataCupom(data: string) {
    return data ? new Date(data).toLocaleDateString('pt-BR') : 'sem data definida';
  }


  async finalizar() {
    if (this.enviando || this.carregandoCatalogo) return;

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
      const token = obterTokenCliente();
      const assinatura = assinaturaSacola(this.carrinho);
      const resultado = await sincronizarSacola();
      if (!token || token !== obterTokenCliente()) return;
      if (resultado.status !== 'ok' || resultado.versao === undefined) {
        console.warn('Pedido não enviado porque a versão sincronizada do carrinho não está disponível.');
        return;
      }
      const atual = obterCarrinho();
      if (!atual.length || assinaturaSacola(atual) !== assinatura) {
        this.carrinho = atual;
        this.removerCupom();
        this.erro = 'O carrinho mudou. Revise os itens, preços e desconto antes de confirmar.';
        return;
      }
      const versao = resultado.versao;

      const resposta =
        await fetch(
          `${this.apiUrl}/pedidos/`,
          {
            method: 'POST',
            headers:
              cabecalhosAuth(true),
            body: JSON.stringify({
              versao_sacola: versao,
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
                this.cupomSelecionado?.codigo || this.cupom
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
        this.erro = String(dados.erro || 'Não foi possível criar o pedido.');
        return;
      }

      this.pedidoId =
        Number(
          dados?.pedido?.id
        );

      this.sucesso = '';

      confirmarSacolaComprada(token, versao, this.carrinho);
      this.carrinho = [];
      await this.dialogs.success('Pedido realizado com sucesso!', `Seu pedido #${this.pedidoId} foi registrado.`, 'Visualizar pedido');
      await this.router.navigateByUrl('/pedidos');

    } catch {
      this.erro =
        'Não foi possível finalizar o pedido.';
    } finally {
      this.enviando = false;
      this.cdr.detectChanges();
    }
  }

  avancarPagamento() {
    this.erro = '';
    if (this.tipoEntrega === 'delivery' && !this.endereco.trim()) {
      this.erro = 'Informe o endereço de entrega para continuar.';
      document.querySelector<HTMLTextAreaElement>('.campo-endereco textarea')?.focus();
      return;
    }
    this.etapa = 2;
    void this.ionContent?.scrollToTop(250);
  }

  voltarEtapa() {
    this.erro = '';
    if (this.etapa === 2 && !this.pedidoId) {
      this.etapa = 1;
      void this.ionContent?.scrollToTop(250);
      return;
    }
    this.irPara('/sacola');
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
