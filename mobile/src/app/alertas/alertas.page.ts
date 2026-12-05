import {
  Component,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { UiDialogService } from '../ui-dialog/ui-dialog.service';
import { imagemProduto } from '../produto-imagem';

import { environment } from '../../environments/environment';

import {
  cabecalhosAuth,
  obterTokenCliente,
  adicionarCarrinho,
  quantidadeCarrinho
} from '../shopwise-mobile';


interface Notificacao {
  id: number;
  titulo: string;
  mensagem: string;
  lida: boolean;
  criada_em: string;
  produto: string | null;
  produto_imagem: string | null;
  alerta_id: number | null;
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
    supermercado_id: number;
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
  mensagemAcao = '';

  get alertasMonitorando(): Alerta[] {
    return this.alertas.filter(alerta => alerta.ativo && !alerta.atingido);
  }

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
    const valor = await this.dialogs.prompt('Editar preço desejado', `${alerta.produto.nome} · informe um valor maior que zero.`, 'Preço desejado', alerta.preco_alvo.replace(',', '.'), 'number');
    if (valor === null) return;
    const preco = Number(String(valor).replace(',', '.'));
    if (!Number.isFinite(preco) || preco <= 0) { this.mensagemAcao = 'Informe um preço maior que zero.'; return; }
    await this.salvarPrecoAlvo(alerta, preco);
  }

  private async salvarPrecoAlvo(alerta: Alerta, preco: number) {
    try {
      const resposta = await fetch(`${this.apiUrl}/alertas-preco/${alerta.id}/`, {
        method: 'PATCH',
        headers: cabecalhosAuth(true),
        body: JSON.stringify({ preco_alvo: preco }),
      });
      if (!resposta.ok) throw new Error();
      await this.carregarAlertas();
      this.mensagemAcao = 'Preço desejado atualizado.';
    } catch {
      this.mensagemAcao = 'Não foi possível atualizar o alerta. Tente novamente.';
    } finally {
      this.cdr.detectChanges();
    }
  }


  async desativarAlerta(
    alerta: Alerta
  ) {

    const confirmado = await this.dialogs.confirm('Desativar alerta?', `Você deixará de acompanhar ${alerta.produto.nome}.`, 'Desativar', 'Manter alerta', true);
    if (!confirmado) return;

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
      this.alertas = this.alertas.filter(item => item.id !== alerta.id);
      this.mensagemAcao = 'Alerta desativado.';
      this.cdr.detectChanges();
    }
  }

  adicionarAlertaAoCarrinho(alerta: Alerta) {
    const antes = quantidadeCarrinho();
    adicionarCarrinho({
      id: alerta.produto.id,
      nome: alerta.produto.nome,
      preco: alerta.produto.preco_atual,
      imagem: alerta.produto.imagem,
      estoque: alerta.produto.estoque,
      supermercado: { id: alerta.produto.supermercado_id, nome: alerta.produto.supermercado },
    });
    this.mensagemAcao = quantidadeCarrinho() > antes
      ? `${alerta.produto.nome} adicionado ao carrinho.`
      : 'Limite de estoque atingido para este produto.';
    this.cdr.detectChanges();
  }

  adicionarNotificacaoAoCarrinho(notificacao: Notificacao) {
    const alerta = this.alertas.find(item => item.id === notificacao.alerta_id && item.atingido);
    if (alerta) this.adicionarAlertaAoCarrinho(alerta);
  }

  alertaDaNotificacaoDisponivel(notificacao: Notificacao): boolean {
    return this.alertas.some(item => item.id === notificacao.alerta_id && item.atingido);
  }

  imagemNotificacao(notificacao: Notificacao): string {
    const imagem = notificacao.produto_imagem?.trim()
      || this.alertas.find(item => item.id === notificacao.alerta_id)?.produto.imagem?.trim();
    if (imagem) {
      if (/^https?:\/\//i.test(imagem)) return imagem;
      const origem = this.apiUrl.replace(/\/api\/?$/, '');
      const caminho = imagem.startsWith('/') ? imagem : imagem.startsWith('media/') ? `/${imagem}` : `/media/${imagem}`;
      return `${origem}${caminho}`;
    }
    const alerta = this.alertas.find(item => item.id === notificacao.alerta_id);
    const nome = notificacao.produto || alerta?.produto.nome;
    return imagemProduto(nome, null, alerta?.produto.supermercado);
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
