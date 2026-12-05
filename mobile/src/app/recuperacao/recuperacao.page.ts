import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { environment } from '../../environments/environment';

@Component({selector: 'app-recuperacao', standalone: true,
  imports: [CommonModule, FormsModule, IonContent],
  templateUrl: './recuperacao.page.html', styleUrls: ['./recuperacao.page.scss']})
export class RecuperacaoPage {
  tipo = 'cliente'; email = ''; nova = ''; confirmacao = '';
  etapa = 1; carregando = false; erro = ''; mensagem = '';
  constructor(private router: Router, private route: ActivatedRoute, private cdr: ChangeDetectorRef) {}
  ionViewWillEnter() {
    this.tipo = this.route.snapshot.queryParamMap.get('tipo') === 'supermercado' ? 'supermercado' : 'cliente';
    this.etapa = 1; this.email = ''; this.nova = ''; this.confirmacao = '';
    this.erro = ''; this.mensagem = '';
  }
  voltar() { if (!this.carregando) void this.router.navigateByUrl(this.tipo === 'supermercado' ? '/login-supermercado' : '/login'); }
  async enviar() {
    if (this.carregando) return;
    this.erro = ''; this.mensagem = '';
    if (this.etapa === 1) {
      if (!this.email.trim()) { this.erro = 'Informe seu e-mail.'; return; }
      this.etapa = 2;
      return;
    }
    if (this.nova.length < 8 || this.nova !== this.confirmacao) {
      this.erro = this.nova.length < 8 ? 'A senha deve ter pelo menos 8 caracteres.' : 'As senhas não coincidem.';
      return;
    }
    this.carregando = true;
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 30000);
    try {
      if (!environment.demoApiUrl) throw new Error('A troca direta por e-mail está disponível apenas no backend local de demonstração.');
      const resposta = await fetch(`${environment.demoApiUrl}/demo/redefinir-senha/`, {
        method: 'POST', headers: {'Content-Type': 'application/json'}, signal: abort.signal,
        body: JSON.stringify({tipo: this.tipo, email: this.email.trim(), nova_senha: this.nova, confirmacao_senha: this.confirmacao})});
      const dados = await resposta.json().catch(() => ({}));
      if (!resposta.ok) throw new Error(dados.erro || 'Não foi possível alterar a senha.');
      this.mensagem = dados.mensagem || 'Senha alterada. Faça login novamente.';
      this.etapa = 3;
      this.nova = '';
      this.confirmacao = '';
    } catch (e) { this.erro = e instanceof Error ? e.message : 'Não foi possível conectar ao servidor.'; }
    finally { clearTimeout(timer); this.carregando = false; this.cdr.detectChanges(); }
  }
}
