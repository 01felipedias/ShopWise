import {
  Component,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';

@Component({
  selector: 'app-cadastro-supermercado',
  templateUrl: './cadastro-supermercado.page.html',
  styleUrls: ['./cadastro-supermercado.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    IonContent
  ],
})
export class CadastroSupermercadoPage {

  nome = '';
  responsavel = '';
  cnpj = '';
  razaoSocial = '';
  emailComercial = '';
  senha = '';
  telefone = '';

  cep = '';
  estado = '';
  cidade = '';
  bairro = '';
  endereco = '';
  numero = '';
  complemento = '';

  cadastrando = false;
  erro = '';

  private apiUrl =
    'http://127.0.0.1:8000/api';

  constructor(
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}


  async cadastrar() {

    this.erro = '';

    if (
      !this.nome.trim() ||
      !this.emailComercial.trim() ||
      !this.senha ||
      !this.endereco.trim()
    ) {

      this.erro =
        'Preencha nome da loja, e-mail, senha e endereço.';

      return;
    }


    this.cadastrando = true;

    this.cdr.detectChanges();


    try {

      const resposta = await fetch(
        `${this.apiUrl}/supermercados/`,
        {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json'
          },

          body: JSON.stringify({

            nome:
              this.nome.trim(),

            responsavel:
              this.responsavel.trim(),

            cnpj:
              this.cnpj.trim(),

            razao_social:
              this.razaoSocial.trim(),

            email_comercial:
              this.emailComercial.trim(),

            senha:
              this.senha,

            telefone:
              this.telefone.trim(),

            cep:
              this.cep.trim(),

            estado:
              this.estado.trim(),

            cidade:
              this.cidade.trim(),

            bairro:
              this.bairro.trim(),

            endereco:
              this.endereco.trim(),

            numero:
              this.numero.trim(),

            complemento:
              this.complemento.trim()

          })
        }
      );


      const dados =
        await resposta
          .json()
          .catch(() => ({}));


      if (!resposta.ok) {

        console.error(
          'Erro cadastro supermercado:',
          dados
        );


        this.erro =
          this.obterMensagemErro(dados);

        return;
      }


      localStorage.removeItem(
        'shopwise_supermercado'
      );

      localStorage.removeItem(
        'shopwise_supermercado_token'
      );


      await this.router.navigateByUrl(
        '/login-supermercado',
        {
          replaceUrl: true
        }
      );


    } catch (erro) {

      console.error(
        'Erro ao cadastrar supermercado:',
        erro
      );

      this.erro =
        'Não foi possível conectar com o servidor.';


    } finally {

      this.cadastrando = false;

      this.cdr.detectChanges();
    }
  }


  obterMensagemErro(
    dados: any
  ): string {

    if (dados?.erro) {
      return dados.erro;
    }

    if (
      dados &&
      typeof dados === 'object'
    ) {

      const mensagens =
        Object.values(dados)
          .flat()
          .map(valor => String(valor));

      if (mensagens.length) {

        return mensagens.join(' ');
      }
    }

    return 'Não foi possível cadastrar o supermercado.';
  }


  voltarLogin() {

    this.router.navigateByUrl(
      '/login-supermercado'
    );
  }
}