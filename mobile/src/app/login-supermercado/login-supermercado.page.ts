import { persistirLogin, tokensSessao } from '../tokens-sessao';
import { Component, ChangeDetectorRef } from '@angular/core';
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
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}


  async entrar() {

    this.erro = '';

    if (!this.email.trim() || !this.senha) {
      this.erro = 'Digite o e-mail e a senha.';
      this.cdr.detectChanges();
      return;
    }

    this.carregando = true;
    this.cdr.detectChanges();
    const controlador = new AbortController();
    const temporizador = window.setTimeout(() => controlador.abort(), 30000);

    try {

      const resposta = await fetch(
        `${this.apiUrl}/login-supermercado/`,
        {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json'
          },

          signal: controlador.signal,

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


      tokensSessao.setItem(
        'shopwise_supermercado_token',
        dados.token
      );


      localStorage.setItem(
        'shopwise_supermercado',
        JSON.stringify(dados.supermercado)
      );


      await persistirLogin('shopwise_supermercado_token');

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

      this.erro = erro instanceof DOMException && erro.name === 'AbortError'
        ? 'O servidor demorou para responder. Tente novamente.'
        : 'Não foi possível conectar com o servidor.';

    } finally {

      window.clearTimeout(temporizador);
      this.carregando = false;
      this.cdr.detectChanges();

    }
  }


  voltarCliente() {

    this.router.navigateByUrl('/login');

  }

  abrirCadastro() {
  this.router.navigateByUrl('/cadastro-supermercado');
  }
  abrirRecuperacao() {
    void this.router.navigate(['/recuperar-senha'], { queryParams: { tipo: 'supermercado' } });
  }
}
