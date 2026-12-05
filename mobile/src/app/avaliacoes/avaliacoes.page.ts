import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { environment } from '../../environments/environment';
import { obterTokenCliente, cabecalhosAuth, limparSessaoCliente } from '../shopwise-mobile';

interface Loja {
  pedido_id: number;
  supermercado_id: number;
  supermercado: string;
  produtos: { nome: string; quantidade: number; subtotal: string }[];
}
interface Avaliacao {
  id: number;
  pedido_id: number;
  supermercado: string;
  nota: number;
  nota_produtos: number;
  nota_entrega: number;
  comentario: string;
}

@Component({
  selector: 'app-avaliacoes', standalone: true,
  imports: [CommonModule, FormsModule, IonContent],
  templateUrl: './avaliacoes.page.html',
  styleUrls: ['./avaliacoes.page.scss']
})
export class AvaliacoesPage {
  private api = `${environment.apiUrl}/avaliacoes-supermercados/`;
  lojas: Loja[] = [];
  avaliacoes: Avaliacao[] = [];
  selecionada: Loja | null = null;
  notas = [0, 0, 0];
  rotulos = ['Experiência geral', 'Qualidade dos produtos', 'Entrega ou retirada'];
  estrelas = [1, 2, 3, 4, 5];
  comentario = '';
  carregando = false;
  enviando = false;
  erro = '';
  sucesso = '';
  pedidoDiretoId: number | null = null;
  supermercadoDiretoId: number | null = null;
  constructor(private router: Router, private route: ActivatedRoute, private cdr: ChangeDetectorRef) {}

  ionViewWillEnter() {
    this.lojas = [];
    this.avaliacoes = [];
    this.selecionada = null;
    this.sucesso = '';
    const pedidoId = Number(this.route.snapshot.queryParamMap.get('pedidoId'));
    this.pedidoDiretoId = Number.isSafeInteger(pedidoId) && pedidoId > 0 ? pedidoId : null;
    const supermercadoId = Number(this.route.snapshot.queryParamMap.get('supermercadoId'));
    this.supermercadoDiretoId = Number.isSafeInteger(supermercadoId) && supermercadoId > 0 ? supermercadoId : null;
    if (!obterTokenCliente()) { void this.router.navigateByUrl('/login'); return; }
    void this.carregar();
  }
  private async verificar(resposta: Response) {
    if (resposta.status === 401) {
      limparSessaoCliente();
      await this.router.navigateByUrl('/login');
      return false;
    }
    return true;
  }
  async carregar() {
    if (this.carregando) return;
    this.carregando = true;
    this.erro = '';
    try {
      const resposta = await fetch(this.api, { headers: cabecalhosAuth() });
      if (!await this.verificar(resposta)) return;
      if (!resposta.ok) throw new Error('Não foi possível carregar as avaliações.');
      const dados = await resposta.json();
      if (!Array.isArray(dados.lojas_avaliaveis) || !Array.isArray(dados.avaliacoes)) {
        throw new Error('Resposta inesperada da API de avaliações.');
      }
      this.lojas = dados.lojas_avaliaveis;
      this.avaliacoes = dados.avaliacoes;
      if (this.pedidoDiretoId !== null) {
        const lojaPendente = this.lojas.find(loja =>
          loja.pedido_id === this.pedidoDiretoId &&
          (this.supermercadoDiretoId === null || loja.supermercado_id === this.supermercadoDiretoId)
        );
        if (lojaPendente) this.selecionar(lojaPendente);
        else if (!this.sucesso) this.sucesso = this.supermercadoDiretoId
          ? 'Esta loja não possui avaliação pendente para este pedido.'
          : 'Este pedido não possui avaliações pendentes.';
      }
    } catch (e) {
      this.erro = e instanceof Error ? e.message : 'Erro ao carregar avaliações.';
    } finally { this.carregando = false; this.cdr.detectChanges(); }
  }
  selecionar(loja: Loja) {
    this.selecionada = loja; this.notas = [0, 0, 0];
    this.comentario = ''; this.erro = ''; this.sucesso = '';
  }
  cancelar() { if (!this.enviando) { this.selecionada = null; this.erro = ''; } }
  async enviar() {
    const loja = this.selecionada;
    if (!loja || this.enviando) return;
    this.erro = ''; this.sucesso = '';
    if (!this.notas.every(n => Number.isInteger(n) && n >= 1 && n <= 5)) {
      this.erro = 'Preencha as três notas de 1 a 5.'; return;
    }
    this.enviando = true;
    try {
      const resposta = await fetch(this.api, {
        method: 'POST', headers: cabecalhosAuth(true),
        body: JSON.stringify({ pedido_id: loja.pedido_id,
          supermercado_id: loja.supermercado_id, nota: this.notas[0],
          nota_produtos: this.notas[1], nota_entrega: this.notas[2],
          comentario: this.comentario.trim() })
      });
      if (!await this.verificar(resposta)) return;
      const dados = await resposta.json();
      if (!resposta.ok) throw new Error(dados.erro || 'Não foi possível enviar a avaliação.');
      this.selecionada = null;
      this.lojas = this.lojas.filter(l => l.pedido_id !== loja.pedido_id || l.supermercado_id !== loja.supermercado_id);
      this.sucesso = 'Avaliação enviada com sucesso!';
      await this.carregar();
    } catch (e) {
      this.erro = e instanceof Error ? e.message : 'Erro ao enviar avaliação.';
    } finally { this.enviando = false; this.cdr.detectChanges(); }
  }
  voltar() { if (!this.enviando) void this.router.navigateByUrl('/pedidos'); }
}
