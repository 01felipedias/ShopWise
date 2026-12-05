import { tokensSessao } from '../tokens-sessao';
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { environment } from '../../environments/environment';
import { MenuSupermercadoComponent } from '../menu-supermercado/menu-supermercado.component';
import { UiDialogService } from '../ui-dialog/ui-dialog.service';

interface CupomLoja {
  id: number;
  codigo: string;
  descricao: string;
  tipo: 'percentual' | 'valor';
  valor: string;
  valor_minimo: string;
  data_inicio: string;
  data_fim: string;
  ativo: boolean;
  limite_uso: number | null;
  usos: number;
  usos_restantes: number | null;
}

@Component({
  selector: 'app-cupons-supermercado',
  templateUrl: './cupons-supermercado.page.html',
  styleUrls: ['./cupons-supermercado.page.scss'],
  imports: [CommonModule, FormsModule, IonContent, MenuSupermercadoComponent],
})
export class CuponsSupermercadoPage implements OnInit {
  cupons: CupomLoja[] = [];
  codigo = '';
  descricao = '';
  tipo: 'percentual' | 'valor' = 'percentual';
  valor: number | null = null;
  valorMinimo: number | null = 0;
  limiteUso: number | null = null;
  dataInicio = '';
  dataFim = '';
  ativo = true;
  editandoId: number | null = null;
  carregando = true;
  salvando = false;
  mensagem = '';
  erro = false;

  private apiUrl = environment.apiUrl;

  constructor(private router: Router, private cdr: ChangeDetectorRef, private dialogs: UiDialogService) {}

  ngOnInit() {
    if (!tokensSessao.getItem('shopwise_supermercado_token')) {
      this.sair();
      return;
    }
    void this.carregarCupons();
  }

  async carregarCupons() {
    this.carregando = true;
    try {
      const resposta = await fetch(`${this.apiUrl}/cupons/gerenciar/`, { headers: this.headers() });
      if (resposta.status === 401 || resposta.status === 403) { this.sair(); return; }
      const dados = await resposta.json().catch(() => []);
      if (!resposta.ok) throw new Error(dados.erro || 'Não foi possível carregar os cupons.');
      this.cupons = Array.isArray(dados) ? dados : [];
    } catch (erro) {
      this.feedback(erro instanceof Error ? erro.message : 'Não foi possível carregar os cupons.', true);
    } finally {
      this.carregando = false;
      this.cdr.detectChanges();
    }
  }

  async salvarCupom() {
    if (this.salvando) return;

    this.feedback('');
    if (!this.codigo.trim() || this.valor === null || !this.dataInicio || !this.dataFim) {
      this.feedback('Preencha código, desconto e período do cupom.', true);
      return;
    }
    if (!Number.isFinite(this.valor) || this.valor <= 0 || (this.tipo === 'percentual' && this.valor > 100)) {
      this.feedback(this.tipo === 'percentual' ? 'O desconto percentual deve ser maior que zero e de até 100%.' : 'O desconto deve ser maior que zero.', true);
      return;
    }
    const minimo = Number(this.valorMinimo ?? 0);

    if (!Number.isFinite(minimo) || minimo < 0) {
      this.feedback(
        'Informe um valor mínimo válido.',
        true
      );
      return;
    }

    if (
      this.limiteUso !== null &&
      (
        !Number.isInteger(Number(this.limiteUso)) ||
        Number(this.limiteUso) <= 0
      )
    ) {
      this.feedback(
        'O limite de uso deve ser um número inteiro positivo.',
        true
      );
      return;
    }

    if (
      !Number.isFinite(new Date(this.dataInicio).getTime()) ||
      !Number.isFinite(new Date(this.dataFim).getTime())
    ) {
      this.feedback('Informe datas válidas.', true);
      return;
    }

    if (new Date(this.dataFim) <= new Date(this.dataInicio)) {
      this.feedback('A data final deve ser posterior à inicial.', true);
      return;
    }

    const payload = {
      codigo: this.codigo.trim().toUpperCase(),
      descricao: this.descricao.trim(),
      tipo: this.tipo,
      valor: Number(this.valor),
      valor_minimo: Number(this.valorMinimo || 0),
      limite_uso: this.limiteUso ? Number(this.limiteUso) : null,
      data_inicio: new Date(this.dataInicio).toISOString(),
      data_fim: new Date(this.dataFim).toISOString(),
      ativo: this.editandoId ? this.ativo : true,
    };

    this.salvando = true;
    try {
      const url = this.editandoId
        ? `${this.apiUrl}/cupons/gerenciar/${this.editandoId}/`
        : `${this.apiUrl}/cupons/gerenciar/`;
      const resposta = await fetch(url, {
        method: this.editandoId ? 'PATCH' : 'POST',
        headers: { ...this.headers(), 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const dados = await resposta.json().catch(() => ({}));
      if (resposta.status === 401 || resposta.status === 403) { this.sair(); return; }
      if (!resposta.ok) throw new Error(dados.erro || 'Não foi possível salvar o cupom.');
      this.feedback(this.editandoId ? 'Cupom atualizado.' : 'Cupom criado.');
      this.limparFormulario();
      await this.carregarCupons();
    } catch (erro) {
      this.feedback(erro instanceof Error ? erro.message : 'Não foi possível salvar o cupom.', true);
    } finally {
      this.salvando = false;
      this.cdr.detectChanges();
    }
  }

  editar(cupom: CupomLoja) {
    this.editandoId = cupom.id;
    this.codigo = cupom.codigo;
    this.descricao = cupom.descricao || '';
    this.tipo = cupom.tipo;
    this.valor = Number(cupom.valor);
    this.valorMinimo = Number(cupom.valor_minimo || 0);
    this.limiteUso = cupom.limite_uso;
    this.dataInicio = this.paraDataLocal(cupom.data_inicio);
    this.dataFim = this.paraDataLocal(cupom.data_fim);
    this.ativo = cupom.ativo;
    document.querySelector('.coupon-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async desativar(cupom: CupomLoja) {
    if (!await this.dialogs.confirm('Desativar cupom?', `O cupom ${cupom.codigo} deixará de aparecer no checkout.`, 'Desativar', 'Manter cupom', true)) return;
    try {
      const resposta = await fetch(`${this.apiUrl}/cupons/gerenciar/${cupom.id}/`, {
        method: 'DELETE', headers: this.headers(),
      });
      const dados = await resposta.json().catch(() => ({}));
      if (resposta.status === 401 || resposta.status === 403) { this.sair(); return; }
      if (!resposta.ok) throw new Error(dados.erro || 'Não foi possível desativar o cupom.');
      this.feedback('Cupom desativado.');
      await this.carregarCupons();
    } catch (erro) {
      this.feedback(erro instanceof Error ? erro.message : 'Não foi possível desativar o cupom.', true);
    }
  }

  limparFormulario() {
    this.editandoId = null;
    this.codigo = '';
    this.descricao = '';
    this.tipo = 'percentual';
    this.valor = null;
    this.valorMinimo = 0;
    this.limiteUso = null;
    this.dataInicio = '';
    this.dataFim = '';
    this.ativo = true;
  }

  beneficio(cupom: CupomLoja): string {
    return cupom.tipo === 'percentual' ? `${cupom.valor}% de desconto` : this.moeda(cupom.valor);
  }

  resumoUsos(cupom: CupomLoja): string {
    return cupom.limite_uso == null
      ? `${cupom.usos} uso(s), sem limite`
      : `${cupom.usos} de ${cupom.limite_uso} uso(s); ${cupom.usos_restantes ?? 0} restante(s)`;
  }

  moeda(valor: string | number): string {
    return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  dataLegivel(valor: string): string {
    return new Date(valor).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  }

  private paraDataLocal(valor: string): string {
    const data = new Date(valor);
    const local = new Date(data.getTime() - data.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
  }

  private feedback(texto: string, erro = false) {
    this.mensagem = texto;
    this.erro = erro;
    this.cdr.detectChanges();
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
