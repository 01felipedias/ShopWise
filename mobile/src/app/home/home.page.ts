import {
  Component,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  HttpClient
} from '@angular/common/http';

import { IonContent } from '@ionic/angular';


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


@Component({

  selector: 'app-home',

  templateUrl: 'home.page.html',

  styleUrls: ['home.page.scss'],

  imports: [
    CommonModule,
    IonContent
  ],

})
export class HomePage implements OnInit {

  nomeCliente = 'Cliente';


  supermercados: Supermercado[] = [];

  produtos: Produto[] = [];


  carregandoSupermercados = true;

  carregandoProdutos = true;


  erro = '';


  private apiUrl =
    'http://127.0.0.1:8000/api';


  constructor(

    private http: HttpClient,

    private cdr: ChangeDetectorRef

  ) {}


  ngOnInit() {

    this.carregarCliente();

    this.carregarHome();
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
        JSON.parse(
          clienteSalvo
        );


      this.nomeCliente =
        cliente.nome ||
        'Cliente';


    } catch {

      this.nomeCliente =
        'Cliente';

    }


    this.cdr.detectChanges();
  }


  carregarHome() {

    this.erro = '';


    this.carregarSupermercados();

    this.carregarProdutos();
  }


  carregarSupermercados() {

    this.carregandoSupermercados =
      true;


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


        console.log(
          'Supermercados carregados:',
          this.supermercados.length
        );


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

    this.carregandoProdutos =
      true;


    this.http.get<Produto[]>(

      `${this.apiUrl}/feed/produtos/`

    ).subscribe({


      next: (dados) => {

        this.produtos =
          Array.isArray(dados)
            ? dados
            : [];


        this.carregandoProdutos =
          false;


        console.log(
          'Produtos carregados:',
          this.produtos.length
        );


        this.cdr.detectChanges();
      },


      error: (erro) => {

        console.error(
          'Erro ao carregar produtos:',
          erro
        );


        this.produtos = [];

        this.carregandoProdutos =
          false;


        this.erro =
          'Não foi possível carregar os produtos.';


        this.cdr.detectChanges();
      }

    });
  }


  inicialMercado(
    nome: string
  ): string {

    if (!nome) {

      return 'S';

    }


    return nome
      .trim()
      .charAt(0)
      .toUpperCase();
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

}