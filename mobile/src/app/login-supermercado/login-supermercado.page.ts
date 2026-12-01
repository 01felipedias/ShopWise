import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-login-supermercado',
  templateUrl: './login-supermercado.page.html',
  styleUrls: ['./login-supermercado.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    IonContent
  ],
})
export class LoginSupermercadoPage {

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

    if (!this.email.trim() || !this.senha) {
      this.erro = 'Digite o e-mail e a senha.';
      return;
    }

    this.carregando = true;

    try {

      const resposta = await fetch(
        `${this.apiUrl}/login-supermercado/`,
        {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json'
          },

          body: JSON.stringify({
            email: this.email.trim(),
            senha: this.senha
          })
        }
      );


      const dados = await resposta.json();


      if (!resposta.ok) {

        this.erro =
          dados.erro ||
          'E-mail ou senha inválidos.';

        return;
      }


      localStorage.setItem(
        'shopwise_supermercado_token',
        dados.token
      );


      localStorage.setItem(
        'shopwise_supermercado',
        JSON.stringify(dados.supermercado)
      );


      await this.router.navigateByUrl(
        '/painel-supermercado',
        {
          replaceUrl: true
        }
      );


    } catch (erro) {

      console.error(
        'Erro no login do supermercado:',
        erro
      );

      this.erro =
        'Não foi possível conectar com o servidor.';

    } finally {

      this.carregando = false;

    }
  }


  voltarCliente() {

    this.router.navigateByUrl('/login');

  }

  abrirCadastro() {
  this.router.navigateByUrl('/cadastro-supermercado');
  }
}