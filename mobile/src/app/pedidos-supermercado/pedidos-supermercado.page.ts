import { tokensSessao } from '../tokens-sessao';
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { UiDialogService } from '../ui-dialog/ui-dialog.service';
import { environment } from '../../environments/environment';
import { MenuSupermercadoComponent } from '../menu-supermercado/menu-supermercado.component';

interface ItemPedidoLoja {
  nome: string;
  quantidade: number;
  subtotal: string;
}

interface PedidoLoja {
  id: number;
  cliente?: { nome?: string; email?: string; cep?: string };
  tipo_entrega?: string;
  endereco_entrega?: string;
  observacoes?: string;
  forma_pagamento?: string;
  pagamento_status?: string;
  status: string;
  criado_em: string;
  itens: ItemPedidoLoja[];
  subtotal_supermercado: string;
}

@Component({
  selector: 'app-pedidos-supermercado',
  templateUrl: './pedidos-supermercado.page.html',
  styleUrls: ['./pedidos-supermercado.page.scss'],
  imports: [CommonModule, FormsModule, IonContent, MenuSupermercadoComponent],
})
export class PedidosSupermercadoPage implements OnInit {
  pedidos: PedidoLoja[] = [];
  pedidoSelecionado: number | null = null;
  filtro = 'todos';
  busca = '';
  carregando = true;
  atualizandoId: number | null = null;
  erro = '';

  private apiUrl = environment.apiUrl;

  constructor(private router: Router, private cdr: ChangeDetectorRef, private dialogs: UiDialogService) {}

  ngOnInit() {
    if (!tokensSessao.getItem('shopwise_supermercado_token')) {
      this.sair();
      return;
    }
    void this.carregarPedidos();
  }

  async carregarPedidos() {
    this.carregando = true;
    this.erro = '';
    try {
      const resposta = await fetch(`${this.apiUrl}/pedidos-supermercado/`, {
        headers: this.headers(),
      });
      if (resposta.status === 401 || resposta.status === 403) {
        this.sair();
        return;
      }
      const dados = await resposta.json().catch(() => []);
      if (!resposta.ok) throw new Error(dados.erro || 'Não foi possível carregar os pedidos.');
      this.pedidos = Array.isArray(dados) ? dados : [];
      if (!this.pedidos.some(pedido => pedido.id === this.pedidoSelecionado)) {
        this.pedidoSelecionado = this.pedidos[0]?.id ?? null;
      }
    } catch {
      this.erro = 'Não foi possível carregar os pedidos. Tente novamente.';
    } finally {
      this.carregando = false;
      this.cdr.detectChanges();
    }
  }

  get pedidosVisiveis(): PedidoLoja[] {
    const termo = this.busca.trim().toLocaleLowerCase('pt-BR');
    return this.pedidos.filter(pedido => {
      const correspondeFiltro = this.filtro === 'todos'
        || (this.filtro === 'ativos' && !['concluido', 'cancelado'].includes(pedido.status))
        || pedido.status === this.filtro;
      const correspondeBusca = !termo
        || String(pedido.id).includes(termo)
        || String(pedido.cliente?.nome || '').toLocaleLowerCase('pt-BR').includes(termo);
      return correspondeFiltro && correspondeBusca;
    });
  }

  get pedidoAtual(): PedidoLoja | undefined {
    const visiveis = this.pedidosVisiveis;

    return visiveis.find(
      pedido => pedido.id === this.pedidoSelecionado
    ) ?? visiveis[0];
  }

  get pedidosAtivos(): number {
    return this.pedidos.filter(pedido => !['concluido', 'cancelado'].includes(pedido.status)).length;
  }

  get pedidosConcluidos(): number {
    return this.pedidos.filter(pedido => pedido.status === 'concluido').length;
  }

  get pagamentoPendente(): boolean {
    const pedido = this.pedidoAtual;
    return !!pedido && (pedido.status === 'aguardando_pagamento' || pedido.pagamento_status === 'pending');
  }

  get proximoStatus(): string | null {
    const pedido = this.pedidoAtual;
    if (!pedido) return null;
    return ({ confirmado: 'preparando', preparando: 'enviado', enviado: 'concluido' } as Record<string, string>)[pedido.status] || null;
  }

  get textoProximoStatus(): string {
    const retirada = this.pedidoAtual?.tipo_entrega === 'pickup';
    if (this.proximoStatus === 'preparando') return 'Iniciar preparação';
    if (this.proximoStatus === 'enviado') return retirada ? 'Marcar pronto para retirada' : 'Marcar como saiu para entrega';
    if (this.proximoStatus === 'concluido') return retirada ? 'Confirmar retirada' : 'Concluir entrega';
    return '';
  }

  podeAtualizar(pedido: PedidoLoja): boolean {
    const pagamentoPendente =
      pedido.status === 'aguardando_pagamento' ||
      pedido.pagamento_status === 'pending';

    return !pagamentoPendente &&
      !['concluido', 'cancelado'].includes(pedido.status);
  }

  rotuloStatus(status: string, tipoEntrega = this.pedidoAtual?.tipo_entrega): string {
    const retirada = tipoEntrega === 'pickup';
    return ({ aguardando_pagamento: 'Aguardando pagamento', confirmado: 'Pedido recebido', preparando: 'Em preparação', enviado: retirada ? 'Pronto para retirada' : 'Saiu para entrega', concluido: 'Concluído', cancelado: 'Cancelado' } as Record<string, string>)[status] || status;
  }

  valorEmReais(valor: string | number): string {
    return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  dataPedido(valor: string): string {
    return valor ? new Date(valor).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—';
  }

  async atualizarStatus(pedido: PedidoLoja, status: string) {
    if (
      this.atualizandoId !== null ||
      !this.podeAtualizar(pedido)
    ) return;
    if (status === 'cancelado') {
      const confirmado = await this.dialogs.confirm('Cancelar pedido?', `O pedido ${pedido.id} será cancelado. Essa ação não pode ser desfeita.`, 'Cancelar pedido', 'Manter pedido', true);
      if (!confirmado) return;
    }
    this.atualizandoId = pedido.id;
    this.erro = '';
    try {
      const resposta = await fetch(`${this.apiUrl}/pedidos-supermercado/${pedido.id}/status/`, {
        method: 'PATCH',
        headers: { ...this.headers(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const dados = await resposta.json().catch(() => ({}));
      if (resposta.status === 401 || resposta.status === 403) {
        this.sair();
        return;
      }
      if (!resposta.ok) throw new Error(dados.erro || 'Não foi possível atualizar o pedido.');
      pedido.status = dados.status || status;
    } catch (erro) {
      this.erro = erro instanceof Error ? erro.message : 'Não foi possível atualizar o pedido.';
    } finally {
      this.atualizandoId = null;
      this.cdr.detectChanges();
    }
  }

  private headers(): Record<string, string> {
    return { Authorization: `Token ${tokensSessao.getItem('shopwise_supermercado_token') || ''}` };
  }

  sair() {
    tokensSessao.removeItem('shopwise_supermercado_token');
    localStorage.removeItem('shopwise_supermercado');
    void this.router.navigateByUrl('/login-supermercado', { replaceUrl: true });
  }
}
