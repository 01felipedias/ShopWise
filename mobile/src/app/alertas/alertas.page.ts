import {
  Component,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';

import { environment } from '../../environments/environment';

import {
  cabecalhosAuth,
  obterTokenCliente
} from '../shopwise-mobile';


interface Notificacao {
  id: number;
  titulo: string;
  mensagem: string;
  lida: boolean;
  criada_em: string;
  produto: string | null;
}


interface Alerta {
  id: number;
  preco_alvo: string;
  ativo: boolean;
  atingido: boolean;
  produto: {
    id: number;
    nome: string;
    categoria: string;
    preco_atual: string;
    imagem: string | null;
    estoque: number;
    supermercado: string;
  };
}


@Component({
  selector: 'app-alertas',
  templateUrl: 'alertas.page.html',
  styleUrls: ['alertas.page.scss'],
  imports: [
    CommonModule,
    IonContent
  ]
})
export class AlertasPage
  implements OnInit {

  private apiUrl = environment.apiUrl;

  notificacoes: Notificacao[] = [];
  alertas: Alerta[] = [];

  naoLidas = 0;
  carregando = true;
  erro = '';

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

    this.carregarTudo();
  }


  async carregarTudo() {
    this.carregando = true;
    this.erro = '';

    try {
      await Promise.all([
        this.carregarNotificacoes(),
        this.carregarAlertas()
      ]);
    } catch {
      this.erro =
        'Não foi possível carregar seus alertas.';
    }

    this.carregando = false;
    this.cdr.detectChanges();
  }


  async carregarNotificacoes() {
    const resposta =
      await fetch(
        `${this.apiUrl}/notificacoes/`,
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

    this.notificacoes =
      Array.isArray(
        dados.notificacoes
      )
        ? dados.notificacoes
        : [];

    this.naoLidas =
      Number(
        dados.nao_lidas || 0
      );
  }


  async carregarAlertas() {
    const resposta =
      await fetch(
        `${this.apiUrl}/alertas-preco/`,
        {
          headers:
            cabecalhosAuth()
        }
      );

    const dados =
      await resposta.json();

    if (!resposta.ok) {
      throw new Error();
    }

    this.alertas =
      Array.isArray(dados)
        ? dados
        : [];
  }


  async marcarLida(
    notificacao: Notificacao
  ) {

    if (notificacao.lida) {
      return;
    }

    const resposta =
      await fetch(
        `${this.apiUrl}/notificacoes/${notificacao.id}/marcar-lida/`,
        {
          method: 'POST',
          headers:
            cabecalhosAuth(true),
          body: '{}'
        }
      );

    if (resposta.ok) {
      notificacao.lida = true;

      this.naoLidas =
        this.notificacoes.filter(
          item => !item.lida
        ).length;

      this.cdr.detectChanges();
    }
  }


  async editarAlerta(
    alerta: Alerta
  ) {

    const valor =
      window.prompt(
        'Novo preço desejado:',
        alerta.preco_alvo
          .replace('.', ',')
      );

    if (valor === null) {
      return;
    }

    const preco =
      Number(
        valor.replace(',', '.')
      );

    if (
      !Number.isFinite(preco) ||
      preco <= 0
    ) {
      window.alert(
        'Informe um preço válido.'
      );
      return;
    }

    const resposta =
      await fetch(
        `${this.apiUrl}/alertas-preco/${alerta.id}/`,
        {
          method: 'PATCH',
          headers:
            cabecalhosAuth(true),
          body: JSON.stringify({
            preco_alvo: preco
          })
        }
      );

    if (resposta.ok) {
      await this.carregarAlertas();
      this.cdr.detectChanges();
    }
  }


  async desativarAlerta(
    alerta: Alerta
  ) {

    if (
      !window.confirm(
        'Desativar este alerta?'
      )
    ) {
      return;
    }

    const resposta =
      await fetch(
        `${this.apiUrl}/alertas-preco/${alerta.id}/`,
        {
          method: 'DELETE',
          headers:
            cabecalhosAuth()
        }
      );

    if (resposta.ok) {
      await this.carregarAlertas();
      this.cdr.detectChanges();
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


  formatarData(
    valor: string
  ) {
    return valor
      ? new Date(valor)
          .toLocaleDateString(
            'pt-BR'
          )
      : '';
  }


  irPara(
    rota: string
  ) {
    this.router.navigateByUrl(rota);
  }

}
