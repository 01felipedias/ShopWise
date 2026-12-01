import {
  Component,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { environment } from '../../environments/environment';

import {
  HttpClient,
  HttpErrorResponse
} from '@angular/common/http';

import { IonContent } from '@ionic/angular';


@Component({
  selector: 'app-cadastro-cliente',
  templateUrl: './cadastro-cliente.page.html',
  styleUrls: ['./cadastro-cliente.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    IonContent
  ],
})
export class CadastroClientePage {

  nome = '';
  cpf = '';
  email = '';
  cep = '';
  senha = '';
  confirmaSenha = '';

  cadastrando = false;
  erro = '';

  private apiUrl = environment.apiUrl;


  constructor(
    private router: Router,
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) {}

  formatarCpf(valor: string) {
    const digitos = String(valor || '').replace(/\D/g, '').slice(0, 11);

    if (digitos.length > 9) {
      this.cpf = `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(9)}`;
    } else if (digitos.length > 6) {
      this.cpf = `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6)}`;
    } else if (digitos.length > 3) {
      this.cpf = `${digitos.slice(0, 3)}.${digitos.slice(3)}`;
    } else {
      this.cpf = digitos;
    }
  }


  cadastrar() {

    this.erro = '';

    if (
      !this.nome.trim() ||
      !this.cpf.trim() ||
      !this.email.trim() ||
      !this.cep.trim() ||
      !this.senha ||
      !this.confirmaSenha
    ) {

      this.erro =
        'Preencha todos os campos.';

      this.cdr.detectChanges();

      return;
    }


    if (
      this.senha !==
      this.confirmaSenha
    ) {

      this.erro =
        'As senhas não coincidem.';

      this.cdr.detectChanges();

      return;
    }


    this.cadastrando = true;

    this.cdr.detectChanges();


    const dados = {

      nome:
        this.nome.trim(),

      cpf:
        this.cpf.trim(),

      email:
        this.email.trim(),

      cep:
        this.cep.trim(),

      senha:
        this.senha,

      confirmasenha:
        this.confirmaSenha

    };


    this.http.post(
      `${this.apiUrl}/clientes/`,
      dados
    ).subscribe({

      next: () => {

        this.cadastrando = false;

        this.cdr.detectChanges();

        this.router.navigateByUrl(
          '/login',
          {
            replaceUrl: true
          }
        );
      },


      error: (
        erro: HttpErrorResponse
      ) => {

        console.error(
          'Erro cadastro cliente:',
          erro
        );


        this.cadastrando = false;


        const dadosErro =
          erro.error || {};


        if (dadosErro.email) {

          this.erro =
            'Este e-mail já está cadastrado.';

        } else if (dadosErro.cpf) {

          this.erro = Array.isArray(dadosErro.cpf)
            ? dadosErro.cpf.join(' ')
            : String(dadosErro.cpf);

        } else if (dadosErro.erro) {

          this.erro =
            String(dadosErro.erro);

        } else if (
          dadosErro &&
          typeof dadosErro === 'object'
        ) {

          const mensagens =
            Object.values(dadosErro)
              .flat()
              .map(valor => String(valor));

          this.erro =
            mensagens.length
              ? mensagens.join(' ')
              : 'Não foi possível realizar o cadastro.';

        } else {

          this.erro =
            'Não foi possível realizar o cadastro.';
        }


        this.cdr.detectChanges();
      }

    });
  }


  voltarLogin() {

    this.router.navigateByUrl(
      '/login'
    );
  }

}
