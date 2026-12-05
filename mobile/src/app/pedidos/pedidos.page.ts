import {
  Component,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';

import { environment } from '../../environments/environment';
import { imagemProduto } from '../produto-imagem';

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
    avaliado?: boolean;
    nota?: number | null;
    nome: string;
    imagem?: string | null;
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
  estrelas = [1, 2, 3, 4, 5];
  carregando = true;
  erro = '';
  pedidoAberto:
    number | null = null;

  imagemDoProduto(item: Pedido['itens'][number]): string {
    return imagemProduto(item.nome, item.imagem, item.supermercado);
  }
  get pedidosRealizados(): Pedido[] {
    return this.pedidos.filter(p => !this.pedidoEncerrado(p));
  }

  get pedidosEntregues(): Pedido[] {
    return this.pedidos.filter(p => this.pedidoEncerrado(p) && p.status !== 'cancelado' && this.pedidoPendenteAvaliacao(p));
  }

  get pedidosFinalizados(): Pedido[] {
    return this.pedidos.filter(p => p.status === 'cancelado' || (this.pedidoEncerrado(p) && !this.pedidoPendenteAvaliacao(p)));
  }

  pedidoEncerrado(pedido: Pedido): boolean {
    return ['concluido', 'cancelado', 'parcialmente_finalizado'].includes(pedido.status);
  }

  quantidadeItens(pedido: Pedido): number {
    return (pedido.itens || []).reduce((total, item) => total + Number(item.quantidade || 0), 0);
  }

  nomeSupermercados(pedido: Pedido): string {
    const lojas = pedido.supermercados || [];
    if (!lojas.length) return 'Supermercado';
    return lojas.length > 1 ? `${lojas[0].nome} +${lojas.length - 1}` : lojas[0].nome;
  }

  pedidoPendenteAvaliacao(pedido: Pedido): boolean {
    return this.lojasAvaliaveis(pedido).length > 0;
  }

  lojasAvaliaveis(pedido: Pedido): Pedido['supermercados'] {
    return (pedido.supermercados || []).filter(loja => loja.status === 'concluido' && !loja.avaliado);
  }

  avaliarPedido(pedido: Pedido, supermercadoId: number): void {
    void this.router.navigate(['/avaliacoes'], { queryParams: { pedidoId: pedido.id, supermercadoId } });
  }

  notaPedido(pedido: Pedido): number | null {
    const notas = (pedido.supermercados || []).map(s => Number(s.nota)).filter(n => Number.isFinite(n) && n > 0);
    return notas.length ? notas.reduce((total, nota) => total + nota, 0) / notas.length : null;
  }

  imagemSupermercado(pedido: Pedido): string {
    const mercado = pedido.supermercados?.[0];
    const imagem = mercado?.imagem?.trim();
    if (imagem) {
      if (/^https?:\/\//i.test(imagem)) return imagem;
      const origem = this.apiUrl.replace(/\/api\/?$/, '');
      const caminho = imagem.startsWith('/') ? imagem : imagem.startsWith('media/') ? `/${imagem}` : `/media/${imagem}`;
      return `${origem}${caminho}`;
    }
    const nome = (mercado?.nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return nome.includes('sao jorge') ? 'assets/sao-jorge-super.png' : '';
  }

  falhaImagemSupermercado(pedido: Pedido): void {
    if (pedido.supermercados?.[0]) pedido.supermercados[0].imagem = null;
  }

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

  etapasPedido(pedido: Pedido): Array<{titulo: string; concluida: boolean; atual: boolean}> {
    const etapas = pedido.tipo_entrega === 'pickup'
      ? ['Pedido enviado', 'Em preparação', 'Pronto para retirada', 'Concluído']
      : ['Pedido enviado', 'Em preparação', 'Saiu para entrega', 'Concluído'];
    const posicao = ({
      pendente: 0,
      aguardando_pagamento: 0,
      confirmado: 0,
      preparando: 1,
      enviado: 2,
      concluido: 3,
      parcialmente_finalizado: 3,
    } as Record<string, number>)[pedido.status] ?? -1;
    return etapas.map((titulo, indice) => ({
      titulo,
      concluida: pedido.status === 'concluido' || (posicao >= 0 && indice < posicao),
      atual: pedido.status !== 'concluido' && pedido.status !== 'cancelado' && indice === posicao,
    }));
  }


  statusTexto(
    status: string,
    tipoEntrega = 'delivery'
  ) {
    const mapa: Record<string, string> = {
      pendente: 'Pendente',
      aguardando_pagamento:
        'Aguardando pagamento',
      confirmado: 'Pedido enviado',
      preparando: 'Em preparação',
      enviado: tipoEntrega === 'pickup' ? 'Pronto para retirada' : 'Saiu para entrega',
      concluido: 'Concluído',
      parcialmente_finalizado: 'Finalizado',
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

    return new Date(valor).toLocaleDateString('pt-BR');
  }


  irPara(
    rota: string
  ) {
    this.router.navigateByUrl(rota);
  }

}
