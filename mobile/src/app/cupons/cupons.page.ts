import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { environment } from '../../environments/environment';

interface Cupom { id:number; codigo:string; descricao:string; tipo:string; valor:string; valor_minimo:string; data_fim:string; usos_restantes:number|null; supermercado:string|null; }

@Component({ selector:'app-cupons', templateUrl:'cupons.page.html', styleUrls:['cupons.page.scss'], imports:[CommonModule,IonContent] })
export class CuponsPage implements OnInit {
  private apiUrl=environment.apiUrl;
  cupons:Cupom[]=[]; carregando=true; erro=''; copiado='';
  constructor(private router:Router, private cdr:ChangeDetectorRef) {}
  ngOnInit(){ this.carregar(); }
  async carregar(){
    this.carregando = true;
    this.erro = '';
    this.cdr.detectChanges();
    try { const r=await fetch(`${this.apiUrl}/cupons/`); const d=await r.json(); if(!r.ok) throw new Error(); this.cupons=Array.isArray(d)?d:[]; }
    catch { this.erro='Não foi possível carregar os cupons.'; }
    this.carregando=false; this.cdr.detectChanges();
  }
  async copiar(codigo:string){
    this.erro = '';
    this.copiado = '';
    try {
      if (!navigator.clipboard?.writeText) throw new Error();
      await navigator.clipboard.writeText(codigo);
      this.copiado=codigo;
      this.cdr.detectChanges();
      window.setTimeout(()=>{if(this.copiado===codigo){this.copiado='';this.cdr.detectChanges();}},1800);
    } catch { this.erro='Não foi possível copiar o cupom neste aparelho.'; }
  }
  temCompraMinima(c:Cupom){ return Number(c.valor_minimo)>0; }
  descricaoDesconto(c:Cupom){ return c.tipo==='percentual' ? `${Number(c.valor)}% de desconto` : `${this.formatarPreco(c.valor)} de desconto`; }
  formatarPreco(v:number|string){ return Number(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}); }
  formatarData(v:string){
    if (!v) return '';

    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) {
      const [ano, mes, dia] = v.split('-');
      return `${dia}/${mes}/${ano}`;
    }

    const data = new Date(v);

    return Number.isNaN(data.getTime())
      ? ''
      : data.toLocaleDateString('pt-BR');
  }
  irPara(r:string){ this.router.navigateByUrl(r); }
}
