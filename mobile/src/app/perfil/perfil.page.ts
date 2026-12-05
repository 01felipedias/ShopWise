import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { UiDialogService } from '../ui-dialog/ui-dialog.service';
import { environment } from '../../environments/environment';
import { cabecalhosAuth, limparSessaoCliente, obterTokenCliente } from '../shopwise-mobile';

interface Perfil { id:number; nome:string; cpf:string|null; email:string; cep:string; endereco:string; numero:string; complemento:string; bairro:string; cidade:string; estado:string; criado_em:string; estatisticas:{pedidos:number; alertas_ativos:number; economizado:string}; }

@Component({ selector:'app-perfil', templateUrl:'perfil.page.html', styleUrls:['perfil.page.scss'], imports:[CommonModule,FormsModule,IonContent] })
export class PerfilPage implements OnInit {
  private apiUrl=environment.apiUrl;
  perfil:Perfil|null=null; carregando=true; salvando=false; erro=''; editando=false; mostrarDados=false; mostrarEndereco=false; mostrarSeguranca=false;
  nome=''; email=''; cep=''; endereco=''; numero=''; complemento=''; bairro=''; cidade=''; estado=''; senhaAtual=''; novaSenha=''; confirmarSenha=''; mensagem='';
  constructor(private router:Router, private cdr:ChangeDetectorRef, private dialogs:UiDialogService) {}
  ngOnInit(){ if(!obterTokenCliente()){ this.router.navigateByUrl('/login'); return; } this.carregarPerfil(); }
  async carregarPerfil(){
    this.carregando=true; this.erro='';
    try { const r=await fetch(`${this.apiUrl}/perfil/`,{headers:cabecalhosAuth()}); if(r.status===401){limparSessaoCliente();this.router.navigateByUrl('/login');return;} const d=await r.json(); if(!r.ok) throw new Error(); this.perfil=d; this.preencherFormulario(d); }
    catch { this.erro='Não foi possível carregar seu perfil.'; }
    this.carregando=false; this.cdr.detectChanges();
  }
  get iniciais(){ const n=this.perfil?.nome||'Shop Wise'; return n.split(/\s+/).filter(Boolean).slice(0,2).map(x=>x.charAt(0).toUpperCase()).join(''); }
  get enderecoCompleto(){ if(!this.perfil)return ''; return [this.perfil.endereco,this.perfil.numero,this.perfil.complemento,this.perfil.bairro,this.perfil.cidade,this.perfil.estado].filter(Boolean).join(', '); }
  private preencherFormulario(d:Perfil){ this.nome=d.nome||'';this.email=d.email||'';this.cep=d.cep||'';this.endereco=d.endereco||'';this.numero=d.numero||'';this.complemento=d.complemento||'';this.bairro=d.bairro||'';this.cidade=d.cidade||'';this.estado=d.estado||''; }
  iniciarEdicao(){ if(!this.perfil)return; this.preencherFormulario(this.perfil); this.mensagem=''; this.editando=true; }
  cancelarEdicao(){ this.editando=false; this.mensagem=''; if(this.perfil)this.preencherFormulario(this.perfil); }
  async salvarPerfil(){
    this.mensagem=''; this.erro=''; this.salvando=true;
    try {
      const r=await fetch(`${this.apiUrl}/perfil/`,{method:'PUT',headers:cabecalhosAuth(true),body:JSON.stringify({nome:this.nome.trim(),email:this.email.trim(),cep:this.cep.trim(),endereco:this.endereco.trim(),numero:this.numero.trim(),complemento:this.complemento.trim(),bairro:this.bairro.trim(),cidade:this.cidade.trim(),estado:this.estado.trim()})});
      const d=await r.json().catch(()=>({}));
      if(!r.ok){ this.mensagem=d.erro || (d.email?String(d.email):'Não foi possível atualizar o perfil.'); return; }
      const salvo=localStorage.getItem('shopwise_cliente'); if(salvo){ try{const c=JSON.parse(salvo);c.nome=d.cliente.nome;c.email=d.cliente.email;localStorage.setItem('shopwise_cliente',JSON.stringify(c));}catch{} }
      this.editando=false; this.mensagem='Perfil atualizado com sucesso!'; await this.carregarPerfil();
    } catch { this.mensagem='Não foi possível salvar seus dados. Tente novamente.'; }
    finally { this.salvando=false; this.cdr.detectChanges(); }
  }
  formatarCep(event:Event){ const input=event.target as HTMLInputElement; let v=input.value.replace(/\D/g,'').slice(0,8); v=v.replace(/^(\d{5})(\d)/,'$1-$2'); this.cep=v; input.value=v; }
  async alterarSenha(){
    this.mensagem='';
    try {
      const r=await fetch(`${this.apiUrl}/alterar-senha-cliente/`,{method:'POST',headers:cabecalhosAuth(true),body:JSON.stringify({senha_atual:this.senhaAtual,nova_senha:this.novaSenha,confirmacao_senha:this.confirmarSenha})}); const d=await r.json();
      if(!r.ok){ this.mensagem=d.erro || (Array.isArray(d.erros)?d.erros.join(' '):'Não foi possível alterar a senha.'); return; }
      await this.dialogs.success('Senha alterada', 'Entre novamente com sua nova senha para continuar.', 'Ir para o login');
      limparSessaoCliente(); this.router.navigateByUrl('/login',{replaceUrl:true});
    } catch { this.mensagem='Não foi possível alterar a senha. Tente novamente.'; }
  }
  async sair(){
    const confirmar=await this.dialogs.confirm('Sair da conta?', 'Você precisará entrar novamente para fazer pedidos.', 'Sair', 'Continuar conectado', true); if(!confirmar) return;
    try{await fetch(`${this.apiUrl}/logout-cliente/`,{method:'POST',headers:cabecalhosAuth(true),body:'{}'});}catch{} limparSessaoCliente(); this.router.navigateByUrl('/login',{replaceUrl:true});
  }
  formatarPreco(v:number|string){ return Number(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}); }
  formatarData(v:string){ return v?new Date(v).toLocaleDateString('pt-BR'):''; }
  irPara(r:string){ this.router.navigateByUrl(r); }
}
