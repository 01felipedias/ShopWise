import {
  Component,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';

import { environment } from '../../environments/environment';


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

  private apiUrl = environment.apiUrl;


  constructor(
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}


  formatarCnpj(event: Event) {

    const input =
      event.target as HTMLInputElement;

    let valor =
      input.value
        .replace(/\D/g, '')
        .slice(0, 14);

    valor = valor
      .replace(
        /^(\d{2})(\d)/,
        '$1.$2'
      )
      .replace(
        /^(\d{2})\.(\d{3})(\d)/,
        '$1.$2.$3'
      )
      .replace(
        /\.(\d{3})(\d)/,
        '.$1/$2'
      )
      .replace(
        /(\d{4})(\d)/,
        '$1-$2'
      );

    this.cnpj = valor;
    input.value = valor;
  }


  formatarCep(event: Event) {

    const input =
      event.target as HTMLInputElement;

    let valor =
      input.value
        .replace(/\D/g, '')
        .slice(0, 8);

    valor = valor.replace(
      /^(\d{5})(\d)/,
      '$1-$2'
    );

    this.cep = valor;
    input.value = valor;
  }


  formatarTelefone(event: Event) {

    const input =
      event.target as HTMLInputElement;

    let valor =
      input.value
        .replace(/\D/g, '')
        .slice(0, 11);

    if (valor.length <= 10) {

      valor = valor
        .replace(
          /^(\d{2})(\d)/,
          '($1) $2'
        )
        .replace(
          /(\d{4})(\d)/,
          '$1-$2'
        );

    } else {

      valor = valor
        .replace(
          /^(\d{2})(\d)/,
          '($1) $2'
        )
        .replace(
          /(\d{5})(\d)/,
          '$1-$2'
        );
    }

    this.telefone = valor;
    input.value = valor;
  }


  async cadastrar() {

    this.erro = '';

    if (
      !this.nome.trim() ||
      !this.emailComercial.trim() ||
      !this.senha ||
      !this.cep.trim() ||
      !this.estado.trim() ||
      !this.cidade.trim() ||
      !this.bairro.trim() ||
      !this.endereco.trim() ||
      !this.numero.trim()
    ) {

      this.erro =
        'Preencha todos os campos obrigatórios.';

      return;
    }


    const cnpjNumeros =
      this.cnpj.replace(/\D/g, '');

    if (
      this.cnpj &&
      cnpjNumeros.length !== 14
    ) {

      this.erro =
        'Informe os 14 números do CNPJ.';

      return;
    }


    const cepNumeros =
      this.cep.replace(/\D/g, '');

    if (cepNumeros.length !== 8) {

      this.erro =
        'Informe os 8 números do CEP.';

      return;
    }


    if (this.senha.length < 8) {

      this.erro =
        'A senha deve ter pelo menos 8 caracteres.';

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
            'Content-Type':
              'application/json'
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
              this.emailComercial
                .trim()
                .toLowerCase(),

            senha:
              this.senha,

            telefone:
              this.telefone.trim(),

            cep:
              this.cep.trim(),

            estado:
              this.estado
                .trim()
                .toUpperCase(),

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
          this.obterMensagemErro(
            dados
          );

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
          .map(
            valor =>
              String(valor)
          );

      if (mensagens.length) {
        return mensagens.join(' ');
      }
    }

    return (
      'Não foi possível cadastrar ' +
      'o supermercado.'
    );
  }


  voltarLogin() {

    this.router.navigateByUrl(
      '/login-supermercado'
    );
  }

}
