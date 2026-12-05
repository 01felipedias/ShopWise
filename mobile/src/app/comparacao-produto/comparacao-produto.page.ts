import {
  Component,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import {
  ActivatedRoute,
  Router
} from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { IonContent } from '@ionic/angular';

import { environment } from '../../environments/environment';
import { UiDialogService } from '../ui-dialog/ui-dialog.service';
import { imagemProduto } from '../produto-imagem';

import {
  adicionarCarrinho,
  cabecalhosAuth,
  quantidadeCarrinho
} from '../shopwise-mobile';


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


@Component({
  selector: 'app-comparacao-produto',
  templateUrl:
    'comparacao-produto.page.html',
  styleUrls: [
    'comparacao-produto.page.scss'
  ],
  imports: [
    CommonModule,
    IonContent
  ],
})
export class ComparacaoProdutoPage
  implements OnInit {

  private apiUrl = environment.apiUrl;

  produtoReferencia:
    Produto | null = null;

  ofertas: Produto[] = [];

  carregando = true;
  erro = '';

  menorPreco = 0;
  maiorPreco = 0;
  economia = 0;

  mensagem = '';
  itensSacola = 0;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private dialogs: UiDialogService
  ) {}


  ngOnInit() {

    this.itensSacola =
      quantidadeCarrinho();

    const produtoId =
      Number(
        this.route.snapshot
          .paramMap.get('id')
      );

    if (!produtoId) {
      this.erro =
        'Produto inválido.';
      this.carregando = false;
      return;
    }

    this.carregarComparacao(
      produtoId
    );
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


  private mesmaIdentidade(
    a: Produto,
    b: Produto
  ): boolean {

    return (
      this.normalizarTexto(a.nome) ===
        this.normalizarTexto(b.nome) &&
      this.normalizarTexto(
        a.tamanho_embalagem || ''
      ) ===
        this.normalizarTexto(
          b.tamanho_embalagem || ''
        )
    );
  }


  carregarComparacao(
    produtoId: number
  ) {

    this.carregando = true;
    this.erro = '';

    this.http.get<Produto[]>(
      `${this.apiUrl}/feed/produtos/`
    ).subscribe({

      next: (dados) => {

        const produtos =
          Array.isArray(dados)
            ? dados
            : [];

        const referencia =
          produtos.find(
            produto =>
              produto.id === produtoId
          );

        if (!referencia) {
          this.erro =
            'Produto não encontrado.';
          this.carregando = false;
          this.cdr.detectChanges();
          return;
        }

        this.produtoReferencia =
          referencia;

        const candidatos =
          produtos.filter(
            produto =>
              this.mesmaIdentidade(
                produto,
                referencia
              )
          );

        const melhorPorMercado =
          new Map<number, Produto>();

        for (
          const produto of candidatos
        ) {

          const atual =
            melhorPorMercado.get(
              produto.supermercado.id
            );

          if (
            !atual ||
            Number(produto.preco) <
              Number(atual.preco)
          ) {
            melhorPorMercado.set(
              produto.supermercado.id,
              produto
            );
          }
        }

        this.ofertas =
          Array.from(
            melhorPorMercado.values()
          )
            .sort(
              (a, b) =>
                Number(a.preco) -
                Number(b.preco)
            );

        if (this.ofertas.length) {
          this.menorPreco =
            Number(
              this.ofertas[0].preco
            );

          this.maiorPreco =
            Number(
              this.ofertas[
                this.ofertas.length - 1
              ].preco
            );

          this.economia =
            Math.max(
              0,
              this.maiorPreco -
              this.menorPreco
            );
        }

        this.carregando = false;
        this.cdr.detectChanges();
      },

      error: (erro) => {
        console.error(
          'Erro ao comparar preços:',
          erro
        );

        this.erro =
          'Não foi possível carregar a comparação.';

        this.carregando = false;
        this.cdr.detectChanges();
      }
    });
  }

  imagemDoProduto(produto: Produto | null): string {
    return imagemProduto(produto?.nome, produto?.imagem, produto?.supermercado?.nome);
  }


  adicionar(
    oferta: Produto
  ) {

    if (oferta.estoque <= 0) {
      this.mensagem =
        'Produto sem estoque.';
      return;
    }

    adicionarCarrinho({
      ...oferta,
      imagem: imagemProduto(oferta.nome, oferta.imagem, oferta.supermercado.nome),
    });

    this.itensSacola =
      quantidadeCarrinho();

    this.mensagem =
      `${oferta.nome} de ${oferta.supermercado.nome} foi adicionado ao carrinho.`;

    this.cdr.detectChanges();
  }


  comprarAgora(
    oferta: Produto
  ) {
    this.adicionar(oferta);

    if (oferta.estoque > 0) {
      this.router.navigateByUrl(
        '/sacola'
      );
    }
  }


  async criarAlerta(
    oferta: Produto
  ) {

    const valor = await this.dialogs.prompt('Criar alerta de preço', `Qual preço você deseja pagar por ${oferta.nome}?`, 'Preço desejado', String(oferta.preco).replace(',', '.'), 'number', 'Criar alerta');

    if (valor === null) {
      return;
    }

    const preco =
      Number(
        String(valor)
          .replace(',', '.')
      );

    if (
      !Number.isFinite(preco) ||
      preco <= 0
    ) {
      this.mensagem =
        'Informe um preço válido.';
      return;
    }

    try {

      const resposta =
        await fetch(
          `${this.apiUrl}/alertas-preco/`,
          {
            method: 'POST',
            headers:
              cabecalhosAuth(true),
            body: JSON.stringify({
              produto_id:
                oferta.id,
              preco_alvo:
                preco
            })
          }
        );

      const dados =
        await resposta.json();

      if (resposta.status === 401) {
        this.router.navigateByUrl(
          '/login'
        );
        return;
      }

      if (!resposta.ok) {
        this.mensagem =
          dados.erro ||
          'Não foi possível criar o alerta.';
        return;
      }

      this.mensagem =
        'Alerta de preço criado com sucesso!';

    } catch {
      this.mensagem =
        'Não foi possível criar o alerta.';
    }

    this.cdr.detectChanges();
  }


  isMelhorPreco(
    oferta: Produto
  ): boolean {
    return (
      Number(oferta.preco) ===
      this.menorPreco
    );
  }


  diferencaParaMenor(
    oferta: Produto
  ): number {
    return Math.max(
      0,
      Number(oferta.preco) -
      this.menorPreco
    );
  }


  formatarPreco(
    valor: number | string
  ): string {
    return Number(valor)
      .toLocaleString(
        'pt-BR',
        {
          style: 'currency',
          currency: 'BRL'
        }
      );
  }


  voltar() {
    this.router.navigateByUrl(
      '/home'
    );
  }


  abrirSacola() {
    this.router.navigateByUrl(
      '/sacola'
    );
  }

}
