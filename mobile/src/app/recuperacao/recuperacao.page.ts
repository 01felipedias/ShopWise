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
  tipo = 'cliente'; email = ''; codigo = ''; nova = ''; confirmacao = '';
  etapa = 1; carregando = false; erro = ''; mensagem = '';
  constructor(private router: Router, private route: ActivatedRoute, private cdr: ChangeDetectorRef) {}
  ionViewWillEnter() {
    this.tipo = this.route.snapshot.queryParamMap.get('tipo') === 'supermercado' ? 'supermercado' : 'cliente';
    this.etapa = 1; this.email = ''; this.codigo = ''; this.nova = ''; this.confirmacao = '';
    this.erro = ''; this.mensagem = '';
  }
  voltar() { if (!this.carregando) void this.router.navigateByUrl(this.tipo === 'supermercado' ? '/login-supermercado' : '/login'); }
  async enviar() {
    if (this.carregando) return;
    this.erro = ''; this.mensagem = '';
    const solicitando = this.etapa === 1;
    if (solicitando && !this.email.trim()) { this.erro = 'Informe seu e-mail.'; return; }
    if (!solicitando && (!this.codigo.trim() || this.nova.length < 8 || this.nova !== this.confirmacao)) {
      this.erro = 'Informe o código e duas senhas iguais de pelo menos 8 caracteres.'; return;
    }
    this.carregando = true;
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 30000);
    try {
      const resposta = await fetch(`${environment.apiUrl}/${solicitando ? 'recuperar-senha' : 'redefinir-senha'}/`, {
        method: 'POST', headers: {'Content-Type': 'application/json'}, signal: abort.signal,
        body: JSON.stringify(solicitando ? {tipo: this.tipo, email: this.email.trim()} :
          {codigo: this.codigo.trim(), nova_senha: this.nova, confirmacao_senha: this.confirmacao})});
      const dados = await resposta.json().catch(() => ({}));
      if (!resposta.ok) throw new Error(dados.erro || (resposta.status === 429 ? 'Muitas tentativas. Tente mais tarde.' : 'Recuperação indisponível no servidor.'));
      this.mensagem = dados.mensagem || 'Solicitação concluída.';
      this.etapa = solicitando ? 2 : 3;
      if (!solicitando) { this.codigo = ''; this.nova = ''; this.confirmacao = ''; }
    } catch (e) { this.erro = e instanceof Error ? e.message : 'Não foi possível conectar ao servidor.'; }
    finally { clearTimeout(timer); this.carregando = false; this.cdr.detectChanges(); }
  }
  solicitarNovamente() { if (!this.carregando) { this.etapa = 1; this.erro = ''; this.mensagem = ''; } }
}
