import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { environment } from '../../environments/environment';


@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    IonContent
  ],
})
export class LoginPage {

  email = '';
  senha = '';

  carregando = false;
  erro = '';

 private apiUrl = environment.apiUrl;


  constructor(
    private router: Router
  ) {}


  async entrar() {

    this.erro = '';

    if (
      !this.email.trim() ||
      !this.senha
    ) {

      this.erro =
        'Digite seu e-mail e sua senha.';

      return;
    }


    this.carregando = true;


    try {

      const resposta = await fetch(
        `${this.apiUrl}/login-cliente/`,
        {
          method: 'POST',

          headers: {
            'Content-Type':
              'application/json'
          },

          body: JSON.stringify({
            email: this.email.trim(),
            senha: this.senha
          })
        }
      );


      const dados =
        await resposta.json();


      if (!resposta.ok) {

        this.erro =
          dados.erro ||
          'E-mail ou senha inválidos.';

        return;
      }


      localStorage.setItem(
        'shopwise_token',
        dados.token
      );


      localStorage.setItem(
        'shopwise_cliente',
        JSON.stringify(
          dados.cliente
        )
      );


      await this.router.navigateByUrl(
        '/home',
        {
          replaceUrl: true
        }
      );


    } catch (erro) {

      console.error(
        'Erro no login:',
        erro
      );

      this.erro =
        'Não foi possível conectar com o servidor.';


    } finally {

      this.carregando = false;
    }
  }


  abrirLoginSupermercado() {

    this.router.navigateByUrl(
      '/login-supermercado'
    );

  }
  abrirCadastroCliente() {
  this.router.navigateByUrl('/cadastro-cliente');
  }
}