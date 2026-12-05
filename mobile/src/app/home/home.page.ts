import { tokensSessao } from '../tokens-sessao';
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
import { UiDialogService } from '../ui-dialog/ui-dialog.service';
import { imagemProduto } from '../produto-imagem';

import { environment } from '../../environments/environment';

import {
  adicionarCarrinho,
  cabecalhosAuth,
  quantidadeCarrinho
} from '../shopwise-mobile';


interface Supermercado {
  id: number;
  nome: string;
  imagem: string | null;
  cidade: string;
  estado: string;
  bairro: string;
  media_avaliacoes: number | null;
  total_avaliacoes: number;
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
    imagem: string | null;
    cidade: string;
    bairro: string;
    media_avaliacoes: number | null;
    total_avaliacoes: number;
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
  ofertas: Produto[];
  melhorOferta: Produto;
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
  logosComErro = new Set<number>();
  produtos: Produto[] = [];
  gruposProdutos: GrupoProduto[] = [];
  grupoComparacao: GrupoProduto | null = null;

  busca = '';
  categoriaSelecionada = 'todos';
  ordenacao = 'menor-preco';
  supermercadoSelecionado: number | null = null;
  mensagemAcao = '';
  erroAcao = false;

  carregandoSupermercados = true;
  carregandoProdutos = true;

  erro = '';

  notificacoesNaoLidas = 0;
  itensSacola = 0;

  private apiUrl = environment.apiUrl;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private dialogs: UiDialogService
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
        this.completarAvaliacoesSupermercados();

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
        this.completarAvaliacoesSupermercados();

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


  private completarAvaliacoesSupermercados(): void {
    if (!this.supermercados.length || !this.produtos.length) return;
    const avaliacoes = new Map<number, { media: number | null; total: number }>();
    for (const produto of this.produtos) {
      const mercado = produto.supermercado;
      if (!mercado?.id || avaliacoes.has(mercado.id)) continue;
      avaliacoes.set(mercado.id, {
        media: mercado.media_avaliacoes,
        total: Number(mercado.total_avaliacoes || 0),
      });
    }
    this.supermercados = this.supermercados.map(mercado => {
      const dados = avaliacoes.get(mercado.id);
      if (!dados || Number(mercado.total_avaliacoes || 0) > 0) return mercado;
      return { ...mercado, media_avaliacoes: dados.media, total_avaliacoes: dados.total };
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
      ),
      this.normalizarTexto(produto.categoria || '')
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
            ofertas.length,
          ofertas,
          melhorOferta: melhor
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

    let grupos = this.gruposProdutos;

    if (this.supermercadoSelecionado !== null) {
      grupos = grupos.flatMap((grupo) => {
        const ofertas = grupo.ofertas.filter(
          (oferta) => oferta.supermercado.id === this.supermercadoSelecionado
        );
        if (!ofertas.length) return [];
        const melhorOferta = ofertas.reduce((melhor, oferta) =>
          Number(oferta.preco) < Number(melhor.preco) ? oferta : melhor
        );
        return [{
          ...grupo,
          ofertas,
          melhorOferta,
          melhorPreco: Number(melhorOferta.preco),
          totalMercados: ofertas.length,
        }];
      });
    }

    if (this.categoriaSelecionada !== 'todos') {
      grupos = grupos.filter((grupo) =>
        this.normalizarTexto(grupo.categoria) === this.categoriaSelecionada
      );
    }

    if (termo) {
      grupos = grupos.filter((grupo) => {
        const texto =
          this.normalizarTexto(
            `${grupo.nome} ` +
            `${grupo.tamanho_embalagem} ` +
            `${grupo.categoria}`
          );

        return texto.includes(termo);
      });
    }

    return [...grupos].sort((a, b) => {
      if (this.ordenacao === 'maior-preco') return b.melhorPreco - a.melhorPreco;
      if (this.ordenacao === 'nome') return a.nome.localeCompare(b.nome, 'pt-BR');
      return a.melhorPreco - b.melhorPreco;
    });
  }

  get categoriasDisponiveis(): Array<{ nome: string; chave: string; quantidade: number }> {
    const categorias = new Map<string, { nome: string; quantidade: number }>();
    for (const grupo of this.gruposProdutos) {
      const chave = this.normalizarTexto(grupo.categoria || 'Sem categoria');
      const existente = categorias.get(chave);
      if (existente) existente.quantidade += 1;
      else categorias.set(chave, { nome: grupo.categoria || 'Sem categoria', quantidade: 1 });
    }
    return [
      { nome: 'Todos', chave: 'todos', quantidade: this.gruposProdutos.length },
      ...Array.from(categorias.entries())
        .map(([chave, categoria]) => ({ ...categoria, chave }))
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    ];
  }

  get supermercadosDoFeed(): Supermercado[] {
    const lojas = new Map<number, Supermercado>();
    for (const produto of this.produtos) {
      const loja = produto.supermercado;
      if (!loja?.id || lojas.has(loja.id)) continue;
      const cadastro = this.supermercados.find(item => item.id === loja.id);
      lojas.set(loja.id, {
        id: loja.id,
        nome: loja.nome || cadastro?.nome || 'Supermercado',
        imagem: loja.imagem || cadastro?.imagem || null,
        cidade: loja.cidade || cadastro?.cidade || '',
        estado: cadastro?.estado || '',
        bairro: loja.bairro || cadastro?.bairro || '',
        media_avaliacoes: loja.media_avaliacoes ?? cadastro?.media_avaliacoes ?? null,
        total_avaliacoes: Number(loja.total_avaliacoes ?? cadastro?.total_avaliacoes ?? 0),
      });
    }
    return Array.from(lojas.values()).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }

  get filtrosAtivos(): boolean {
    return Boolean(this.busca.trim()) || this.categoriaSelecionada !== 'todos' || this.supermercadoSelecionado !== null;
  }

  get resumoFiltros(): string {
    const partes: string[] = [];
    if (this.categoriaSelecionada !== 'todos') {
      partes.push(this.categoriasDisponiveis.find(c => c.chave === this.categoriaSelecionada)?.nome || 'Categoria');
    }
    if (this.supermercadoSelecionado !== null) {
      partes.push(this.supermercados.find(m => m.id === this.supermercadoSelecionado)?.nome || 'Supermercado');
    }
    if (this.busca.trim()) partes.push(`Busca: “${this.busca.trim()}”`);
    return partes.length ? `Filtros: ${partes.join(' · ')}` : 'Todos os produtos';
  }


  abrirComparacao(
    grupo: GrupoProduto
  ) {
    this.grupoComparacao = this.gruposProdutos.find(item => item.chave === grupo.chave) || grupo;
  }

  fecharComparacao(): void {
    this.grupoComparacao = null;
  }

  escolherOfertaComparacao(oferta: Produto): void {
    if (oferta.estoque <= 0) return;
    this.grupoComparacao = null;
    void this.adicionarOferta(oferta);
  }

  selecionarCategoria(chave: string) {
    this.categoriaSelecionada = chave;
  }

  selecionarSupermercado(id: number) {
    this.supermercadoSelecionado = this.supermercadoSelecionado === id ? null : id;
    this.irParaProdutos();
  }

  limparFiltros() {
    this.busca = '';
    this.categoriaSelecionada = 'todos';
    this.supermercadoSelecionado = null;
    this.ordenacao = 'menor-preco';
  }

  logoDaOferta(oferta: Produto): string {
    return this.imagemSupermercado(oferta.supermercado);
  }

  imagemDoProduto(grupo: GrupoProduto): string {
    if (grupo.imagem) return grupo.imagem;
    return grupo.ofertas
      .map(oferta => imagemProduto(grupo.nome, null, oferta.supermercado.nome))
      .find(Boolean) || '';
  }

  async adicionarOferta(oferta: Produto) {
    const quantidadeAntes = this.itensSacola;
    adicionarCarrinho({
      ...oferta,
      imagem: imagemProduto(oferta.nome, oferta.imagem, oferta.supermercado.nome),
    });
    this.itensSacola = quantidadeCarrinho();
    this.erroAcao = this.itensSacola === quantidadeAntes;
    this.mensagemAcao = this.erroAcao
      ? 'Limite de estoque atingido para este produto.'
      : `${oferta.nome} adicionado ao carrinho.`;
  }

  async pedirAlerta(grupo: GrupoProduto) {
    if (!tokensSessao.getItem('shopwise_token')) {
      await this.router.navigateByUrl('/login');
      return;
    }

    const valor = await this.dialogs.prompt('Criar alerta de preço', `Qual preço deseja acompanhar para ${grupo.nome}?`, 'Preço desejado', grupo.melhorPreco.toFixed(2), 'number', 'Criar alerta');
    if (valor === null) return;
    const precoAlvo = Number(String(valor).replace(',', '.'));
    if (!Number.isFinite(precoAlvo) || precoAlvo <= 0) { this.mostrarAcao('Informe um preço maior que zero.', true); return; }
    await this.salvarAlerta(grupo.melhorOferta.id, precoAlvo);
  }

  private async salvarAlerta(produtoId: number, precoAlvo: number) {
    try {
      const resposta = await fetch(`${this.apiUrl}/alertas-preco/`, {
        method: 'POST',
        headers: { ...cabecalhosAuth(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ produto_id: produtoId, preco_alvo: precoAlvo }),
      });
      const dados = await resposta.json().catch(() => ({}));
      if (resposta.status === 401 || resposta.status === 403) {
        await this.router.navigateByUrl('/login');
        return;
      }
      if (!resposta.ok) throw new Error(dados.erro || 'Não foi possível criar o alerta.');
      this.mostrarAcao(dados.mensagem || 'Alerta de preço criado.');
    } catch (erro) {
      this.mostrarAcao(erro instanceof Error ? erro.message : 'Não foi possível criar o alerta.', true);
    }
  }

  private mostrarAcao(mensagem: string, erro = false) {
    this.mensagemAcao = mensagem;
    this.erroAcao = erro;
    this.cdr.detectChanges();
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

  imagemSupermercado(mercado: Pick<Supermercado, 'id' | 'nome' | 'imagem'>): string {
    const imagem = mercado.imagem?.trim();
    if (imagem && !this.logosComErro.has(mercado.id)) {
      if (/^https?:\/\//i.test(imagem)) return imagem;
      const origemApi = this.apiUrl.replace(/\/api\/?$/, '');
      const caminho = imagem.startsWith('/')
        ? imagem
        : imagem.startsWith('media/')
          ? `/${imagem}`
          : `/media/${imagem}`;
      return `${origemApi}${caminho}`;
    }

    const nome = (mercado.nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (nome.includes('sao jorge') || nome === 'jorge') return 'assets/sao-jorge-super.png';
    return '';
  }

  logoMercadoFalhou(id: number) {
    this.logosComErro.add(id);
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
