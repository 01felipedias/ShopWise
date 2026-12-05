import { tokensSessao } from '../tokens-sessao';
import {
  Component,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { environment } from '../../environments/environment';
import { MenuSupermercadoComponent } from '../menu-supermercado/menu-supermercado.component';
import { UiDialogService } from '../ui-dialog/ui-dialog.service';
import { imagemProduto } from '../produto-imagem';


interface Produto {
  id: number;
  nome: string;
  tamanho_embalagem: string;
  categoria: string;
  preco: string;
  estoque: number;
  descricao: string;
  imagem: string | null;
}


@Component({
  selector: 'app-produtos-supermercado',
  templateUrl: './produtos-supermercado.page.html',
  styleUrls: ['./produtos-supermercado.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    MenuSupermercadoComponent
  ],
})
export class ProdutosSupermercadoPage implements OnInit {

  produtos: Produto[] = [];
  nomeSupermercado = '';

  nome = '';
  categoria = '';
  preco: number | null = null;
  estoque: number | null = null;
  tamanhoEmbalagem = '';
  descricao = '';

  imagemSelecionada: File | null = null;
  nomeImagem = '';

  produtoEditandoId: number | null = null;
  modoApi = false;

  carregando = true;
  salvando = false;
  excluindoId: number | null = null;

  erro = '';
  sucesso = '';

  private apiUrl = environment.apiUrl;



  constructor(
    private router: Router,
    private cdr: ChangeDetectorRef,
    private dialogs: UiDialogService
  ) {}


  ngOnInit() {

    const token =
      tokensSessao.getItem(
        'shopwise_supermercado_token'
      );

    if (!token) {

      this.router.navigateByUrl(
        '/login-supermercado',
        {
          replaceUrl: true
        }
      );

      return;
    }

    this.nomeSupermercado = this.obterNomeSupermercado();
    this.carregarProdutos();
  }

  private obterNomeSupermercado(): string {
    try {
      const supermercado = JSON.parse(localStorage.getItem('shopwise_supermercado') || 'null');
      return typeof supermercado?.nome === 'string' ? supermercado.nome : '';
    } catch {
      return '';
    }
  }

  imagemDoProduto(produto: Produto): string {
    return imagemProduto(produto.nome, produto.imagem, this.nomeSupermercado);
  }


  async carregarProdutos() {

    this.carregando = true;
    this.erro = '';

    const token =
      tokensSessao.getItem(
        'shopwise_supermercado_token'
      );

    if (!token) {
      this.voltarLogin();
      return;
    }

    try {

      const resposta = await fetch(
        `${this.apiUrl}/produtos/`,
        {
          headers: {
            'Authorization': `Token ${token}`
          }
        }
      );

      if (
        resposta.status === 401 ||
        resposta.status === 403
      ) {

        this.voltarLogin();
        return;
      }

      if (!resposta.ok) {

        throw new Error(
          'Erro ao carregar produtos.'
        );
      }

      const dados =
        await resposta.json();

      this.produtos =
        Array.isArray(dados)
          ? dados
          : [];

      this.carregando = false;

      this.cdr.detectChanges();

    } catch (erro) {

      console.error(
        'Erro ao carregar produtos:',
        erro
      );

      this.erro =
        'Não foi possível carregar os produtos.';

      this.carregando = false;

      this.cdr.detectChanges();
    }
  }


  selecionarImagem(evento: Event) {

    const input =
      evento.target as HTMLInputElement;

    const arquivo =
      input.files?.[0];

    if (!arquivo) {

      this.imagemSelecionada = null;
      this.nomeImagem = '';

      return;
    }

    const tiposPermitidos = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (
      !tiposPermitidos.includes(
        arquivo.type
      )
    ) {

      this.erro =
        'Escolha uma imagem JPG, PNG ou WebP.';

      input.value = '';

      return;
    }

    if (
      arquivo.size >
      5 * 1024 * 1024
    ) {

      this.erro =
        'A imagem deve ter no máximo 5 MB.';

      input.value = '';

      return;
    }

    this.erro = '';

    this.imagemSelecionada =
      arquivo;

    this.nomeImagem =
      arquivo.name;

    this.cdr.detectChanges();
  }


  editarProduto(produto: Produto) {

    this.modoApi = false;

    this.produtoEditandoId =
      produto.id;

    this.nome =
      produto.nome;

    this.categoria =
      produto.categoria;

    this.preco =
      Number(produto.preco);

    this.estoque =
      produto.estoque;

    this.tamanhoEmbalagem =
      produto.tamanho_embalagem || '';

    this.descricao =
      produto.descricao || '';

    this.imagemSelecionada = null;
    this.nomeImagem = '';

    this.erro = '';
    this.sucesso = '';

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });

    this.cdr.detectChanges();
  }


  cancelarEdicao() {

    this.produtoEditandoId = null;

    this.limparFormulario();

    this.erro = '';
    this.sucesso = '';

    this.cdr.detectChanges();
  }


  async salvarProduto() {

    this.erro = '';
    this.sucesso = '';

    if (
      !this.nome.trim() ||
      !this.categoria ||
      this.preco === null ||
      this.estoque === null
    ) {

      this.erro =
        'Preencha os campos obrigatórios.';

      this.cdr.detectChanges();

      return;
    }

    if (this.preco < 0) {

      this.erro =
        'Informe um preço válido.';

      return;
    }

    if (this.estoque < 0) {

      this.erro =
        'Informe um estoque válido.';

      return;
    }

    const token =
      tokensSessao.getItem(
        'shopwise_supermercado_token'
      );

    if (!token) {

      this.voltarLogin();
      return;
    }

    this.salvando = true;

    this.cdr.detectChanges();

    try {

      const dados =
        new FormData();

      dados.append(
        'nome',
        this.nome.trim()
      );

      dados.append(
        'categoria',
        this.categoria
      );

      dados.append(
        'preco',
        String(this.preco)
      );

      dados.append(
        'estoque',
        String(this.estoque)
      );

      dados.append(
        'tamanho_embalagem',
        this.tamanhoEmbalagem.trim()
      );

      dados.append(
        'descricao',
        this.descricao.trim()
      );

      dados.append(
        'ativo',
        'true'
      );

      if (this.imagemSelecionada) {

        dados.append(
          'imagem',
          this.imagemSelecionada
        );
      }

      const editando =
        this.produtoEditandoId !== null;

      const url =
        editando
          ? `${this.apiUrl}/produtos/${this.produtoEditandoId}/`
          : `${this.apiUrl}/produtos/`;

      const metodo =
        editando
          ? 'PUT'
          : 'POST';

      const resposta = await fetch(
        url,
        {
          method: metodo,

          headers: {
            'Authorization':
              `Token ${token}`
          },

          body: dados
        }
      );

      if (
        resposta.status === 401 ||
        resposta.status === 403
      ) {

        this.voltarLogin();
        return;
      }

      const respostaDados =
        await resposta.json();

      if (!resposta.ok) {

        console.error(
          'Erro retornado pela API:',
          respostaDados
        );

        this.erro =
          editando
            ? 'Não foi possível atualizar o produto.'
            : 'Não foi possível cadastrar o produto.';

        return;
      }

      this.sucesso =
        editando
          ? 'Produto atualizado com sucesso!'
          : 'Produto cadastrado com sucesso!';

      this.produtoEditandoId = null;

      this.limparFormulario();

      await this.carregarProdutos();

    } catch (erro) {

      console.error(
        'Erro ao salvar produto:',
        erro
      );

      this.erro =
        'Não foi possível conectar com o servidor.';

    } finally {

      this.salvando = false;

      this.cdr.detectChanges();
    }
  }


  async excluirProduto(produto: Produto) {

    const confirmar = await this.dialogs.confirm('Excluir produto', `Deseja realmente excluir “${produto.nome}”?`, 'Excluir', 'Cancelar', true);
    if (!confirmar) {
      return;
    }

    const token =
      tokensSessao.getItem(
        'shopwise_supermercado_token'
      );

    if (!token) {

      this.voltarLogin();
      return;
    }

    this.excluindoId =
      produto.id;

    this.erro = '';
    this.sucesso = '';

    this.cdr.detectChanges();

    try {

      const resposta = await fetch(
        `${this.apiUrl}/produtos/${produto.id}/`,
        {
          method: 'DELETE',

          headers: {
            'Authorization':
              `Token ${token}`
          }
        }
      );

      if (
        resposta.status === 401 ||
        resposta.status === 403
      ) {

        this.voltarLogin();
        return;
      }

      if (!resposta.ok) {

        throw new Error(
          'Erro ao excluir produto.'
        );
      }

      this.sucesso =
        'Produto excluído com sucesso!';

      if (
        this.produtoEditandoId ===
        produto.id
      ) {

        this.produtoEditandoId = null;
        this.limparFormulario();
      }

      await this.carregarProdutos();

    } catch (erro) {

      console.error(
        'Erro ao excluir produto:',
        erro
      );

      this.erro =
        'Não foi possível excluir o produto.';

    } finally {

      this.excluindoId = null;

      this.cdr.detectChanges();
    }
  }


  limparFormulario() {

    this.nome = '';
    this.categoria = '';
    this.preco = null;
    this.estoque = null;
    this.tamanhoEmbalagem = '';
    this.descricao = '';

    this.imagemSelecionada = null;
    this.nomeImagem = '';
  }


  formatarPreco(
    preco: string
  ): string {

    return Number(
      preco
    ).toLocaleString(
      'pt-BR',
      {
        style: 'currency',
        currency: 'BRL'
      }
    );
  }


  voltarPainel() {

    this.router.navigateByUrl(
      '/painel-supermercado'
    );
  }


  voltarLogin() {

    tokensSessao.removeItem(
      'shopwise_supermercado_token'
    );

    localStorage.removeItem(
      'shopwise_supermercado'
    );

    this.router.navigateByUrl(
      '/login-supermercado',
      {
        replaceUrl: true
      }
    );
  }
}
