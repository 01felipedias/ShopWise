import {
  Component,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';

import { environment } from '../../environments/environment';

import {
  cabecalhosAuth,
  quantidadeCarrinho
} from '../shopwise-mobile';


interface Supermercado {
  id: number;
  nome: string;
  cidade: string;
  estado: string;
  bairro: string;
}


interface Produto {
  id: number;
  nome: string;
  tamanho_embalagem: string;
  categoria: string;
  preco: string;
  estoque: number;
  descricao: string;
  imagem: string | null;
  supermercado: {
    id: number;
    nome: string;
    cidade: string;
    bairro: string;
  };
}


interface GrupoProduto {
  chave: string;
  produtoIdReferencia: number;
  nome: string;
  tamanho_embalagem: string;
  categoria: string;
  imagem: string | null;
  melhorPreco: number;
  totalMercados: number;
}


@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    IonContent
  ],
})
export class HomePage implements OnInit {

  nomeCliente = 'Cliente';

  supermercados: Supermercado[] = [];
  produtos: Produto[] = [];
  gruposProdutos: GrupoProduto[] = [];

  busca = '';

  carregandoSupermercados = true;
  carregandoProdutos = true;

  erro = '';

  notificacoesNaoLidas = 0;
  itensSacola = 0;

  private apiUrl = environment.apiUrl;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) {}


  ngOnInit() {
    this.carregarCliente();
    this.carregarHome();
    this.atualizarBadges();
  }


  ionViewWillEnter() {
    this.atualizarBadges();
  }


  carregarCliente() {
    const clienteSalvo =
      localStorage.getItem(
        'shopwise_cliente'
      );

    if (!clienteSalvo) {
      return;
    }

    try {
      const cliente =
        JSON.parse(clienteSalvo);

      this.nomeCliente =
        cliente.nome || 'Cliente';
    } catch {
      this.nomeCliente = 'Cliente';
    }

    this.cdr.detectChanges();
  }


  carregarHome() {
    this.erro = '';
    this.carregarSupermercados();
    this.carregarProdutos();
  }


  carregarSupermercados() {
    this.carregandoSupermercados = true;

    this.http.get<Supermercado[]>(
      `${this.apiUrl}/supermercados/`
    ).subscribe({
      next: (dados) => {
        this.supermercados =
          Array.isArray(dados)
            ? dados
            : [];

        this.carregandoSupermercados =
          false;

        this.cdr.detectChanges();
      },

      error: (erro) => {
        console.error(
          'Erro ao carregar supermercados:',
          erro
        );

        this.supermercados = [];
        this.carregandoSupermercados =
          false;

        this.cdr.detectChanges();
      }
    });
  }


  carregarProdutos() {
    this.carregandoProdutos = true;

    this.http.get<Produto[]>(
      `${this.apiUrl}/feed/produtos/`
    ).subscribe({
      next: (dados) => {
        this.produtos =
          Array.isArray(dados)
            ? dados
            : [];

        this.gruposProdutos =
          this.agruparProdutos(
            this.produtos
          );

        this.carregandoProdutos =
          false;

        this.cdr.detectChanges();
      },

      error: (erro) => {
        console.error(
          'Erro ao carregar produtos:',
          erro
        );

        this.produtos = [];
        this.gruposProdutos = [];
        this.carregandoProdutos = false;

        this.erro =
          'Não foi possível carregar os produtos.';

        this.cdr.detectChanges();
      }
    });
  }


  async atualizarBadges() {

    this.itensSacola =
      quantidadeCarrinho();

    try {
      const resposta =
        await fetch(
          `${this.apiUrl}/notificacoes/`,
          {
            headers:
              cabecalhosAuth()
          }
        );

      if (!resposta.ok) {
        this.notificacoesNaoLidas = 0;
        return;
      }

      const dados =
        await resposta.json();

      this.notificacoesNaoLidas =
        Number(
          dados?.nao_lidas || 0
        );

    } catch {
      this.notificacoesNaoLidas = 0;
    }

    this.cdr.detectChanges();
  }


  private normalizarTexto(
    valor: string
  ): string {
    return (valor || '')
      .normalize('NFD')
      .replace(
        /[\u0300-\u036f]/g,
        ''
      )
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
  }


  private chaveProduto(
    produto: Produto
  ): string {
    return [
      this.normalizarTexto(
        produto.nome
      ),
      this.normalizarTexto(
        produto.tamanho_embalagem || ''
      )
    ].join('|');
  }


  private agruparProdutos(
    produtos: Produto[]
  ): GrupoProduto[] {

    const grupos =
      new Map<
        string,
        {
          referencia: Produto;
          ofertasPorMercado:
            Map<number, Produto>;
        }
      >();

    for (const produto of produtos) {

      const chave =
        this.chaveProduto(produto);

      if (!grupos.has(chave)) {
        grupos.set(
          chave,
          {
            referencia: produto,
            ofertasPorMercado:
              new Map<number, Produto>()
          }
        );
      }

      const grupo =
        grupos.get(chave)!;

      const ofertaAtual =
        grupo.ofertasPorMercado.get(
          produto.supermercado.id
        );

      if (
        !ofertaAtual ||
        Number(produto.preco) <
          Number(ofertaAtual.preco)
      ) {
        grupo.ofertasPorMercado.set(
          produto.supermercado.id,
          produto
        );
      }

      if (
        produto.imagem &&
        !grupo.referencia.imagem
      ) {
        grupo.referencia = produto;
      }
    }

    return Array.from(
      grupos.entries()
    )
      .map(([chave, grupo]) => {

        const ofertas =
          Array.from(
            grupo
              .ofertasPorMercado
              .values()
          );

        ofertas.sort(
          (a, b) =>
            Number(a.preco) -
            Number(b.preco)
        );

        const melhor = ofertas[0];

        return {
          chave,
          produtoIdReferencia:
            melhor.id,
          nome:
            grupo.referencia.nome,
          tamanho_embalagem:
            grupo.referencia
              .tamanho_embalagem,
          categoria:
            grupo.referencia.categoria,
          imagem:
            grupo.referencia.imagem ||
            melhor.imagem,
          melhorPreco:
            Number(melhor.preco),
          totalMercados:
            ofertas.length
        };
      })
      .sort(
        (a, b) =>
          a.nome.localeCompare(
            b.nome,
            'pt-BR'
          )
      );
  }


  get produtosFiltrados():
    GrupoProduto[] {

    const termo =
      this.normalizarTexto(
        this.busca
      );

    if (!termo) {
      return this.gruposProdutos;
    }

    return this.gruposProdutos.filter(
      (grupo) => {
        const texto =
          this.normalizarTexto(
            `${grupo.nome} ` +
            `${grupo.tamanho_embalagem} ` +
            `${grupo.categoria}`
          );

        return texto.includes(termo);
      }
    );
  }


  abrirComparacao(
    grupo: GrupoProduto
  ) {
    this.router.navigate([
      '/comparar',
      grupo.produtoIdReferencia
    ]);
  }


  irParaProdutos() {
    document
      .querySelector('.ofertas')
      ?.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
  }


  irPara(
    rota: string
  ) {
    this.router.navigateByUrl(rota);
  }


  inicialMercado(
    nome: string
  ): string {
    return nome
      ? nome.trim()
          .charAt(0)
          .toUpperCase()
      : 'S';
  }


  formatarPreco(
    preco: number | string
  ): string {
    return Number(preco)
      .toLocaleString(
        'pt-BR',
        {
          style: 'currency',
          currency: 'BRL'
        }
      );
  }

}
