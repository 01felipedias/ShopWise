import { persistirLogin, tokensSessao } from '../tokens-sessao';
import { sincronizarSacola } from '../shopwise-mobile';
import { Component, ChangeDetectorRef } from '@angular/core';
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
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}


  async entrar() {

    this.erro = '';

    if (
      !this.email.trim() ||
      !this.senha
    ) {

      this.erro =
        'Digite seu e-mail e sua senha.';
      this.cdr.detectChanges();

      return;
    }


    this.carregando = true;
    this.cdr.detectChanges();
    const controlador = new AbortController();
    const temporizador = window.setTimeout(() => controlador.abort(), 30000);


    try {

      const resposta = await fetch(
        `${this.apiUrl}/login-cliente/`,
        {
          method: 'POST',

          headers: {
            'Content-Type':
              'application/json'
          },

          signal: controlador.signal,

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


      tokensSessao.removeItem('shopwise_cliente_token');
      tokensSessao.setItem(
        'shopwise_token',
        dados.token
      );


      localStorage.setItem(
        'shopwise_cliente',
        JSON.stringify(
          dados.cliente
        )
      );


      await persistirLogin('shopwise_token');
      await sincronizarSacola();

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

      this.erro = erro instanceof DOMException && erro.name === 'AbortError'
        ? 'O servidor demorou para responder. Tente novamente.'
        : 'Não foi possível conectar com o servidor.';


    } finally {

      window.clearTimeout(temporizador);
      this.carregando = false;
      this.cdr.detectChanges();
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
  abrirRecuperacao() {
    void this.router.navigate(['/recuperar-senha'], { queryParams: { tipo: 'cliente' } });
  }
}
