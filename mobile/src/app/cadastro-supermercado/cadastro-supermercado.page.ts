import { tokensSessao } from '../tokens-sessao';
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
  imagemSelecionada: File | null = null;
  imagemPreview = '';
  nomeImagem = 'Nenhuma foto selecionada';

  cadastrando = false;
  erro = '';
  cepFeedback = '';
  cepFeedbackErro = false;

  private apiUrl = environment.apiUrl;
  private ultimoCepConsultado = '';
  private consultaCepAtual = 0;
  private camposPreenchidosPeloCep: Partial<Record<
    'estado' | 'cidade' | 'bairro' | 'endereco',
    string
  >> = {};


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

    if (valor.replace(/\D/g, '') !== this.ultimoCepConsultado) {
      this.consultaCepAtual += 1;
      this.ultimoCepConsultado = '';
      this.limparCamposPreenchidosPeloCep();
      this.cepFeedback = '';
      this.cepFeedbackErro = false;
    }

    const digitos = valor.replace(/\D/g, '');
    if (digitos.length === 8 && digitos !== this.ultimoCepConsultado) {
      void this.preencherEnderecoPorCep(digitos);
    }
  }


  private consultarViaCep(cep: string): Promise<any> {
    return new Promise((resolve, reject) => {
      const callback = `shopwiseCep${Date.now()}${Math.random().toString(36).slice(2)}`;
      const script = document.createElement('script');
      const callbacks = window as unknown as Record<string, (dados: any) => void>;
      const finalizar = () => {
        clearTimeout(temporizador);
        delete callbacks[callback];
        script.remove();
      };
      const temporizador = window.setTimeout(() => {
        finalizar();
        reject(new Error('Tempo limite da consulta do CEP.'));
      }, 8000);

      callbacks[callback] = dados => {
        finalizar();
        resolve(dados);
      };
      script.onerror = () => {
        finalizar();
        reject(new Error('Falha na consulta do CEP.'));
      };
      script.src = `https://viacep.com.br/ws/${cep}/json/?callback=${callback}`;
      document.body.appendChild(script);
    });
  }


  private async preencherEnderecoPorCep(cep: string) {
    if (cep === this.ultimoCepConsultado) return;

    this.ultimoCepConsultado = cep;
    const idConsulta = ++this.consultaCepAtual;
    this.cepFeedback = 'Buscando endereço...';
    this.cepFeedbackErro = false;
    this.cdr.detectChanges();

    try {
      const dados = await this.consultarViaCep(cep);
      if (
        idConsulta !== this.consultaCepAtual ||
        this.cep.replace(/\D/g, '') !== cep
      ) return;

      if (dados.erro) {
        this.cepFeedback = 'CEP não encontrado. Preencha o endereço manualmente.';
        this.cepFeedbackErro = true;
        return;
      }

      this.preencherCampoPeloCep('endereco', dados.logradouro);
      this.preencherCampoPeloCep('bairro', dados.bairro);
      this.preencherCampoPeloCep('cidade', dados.localidade);
      this.preencherCampoPeloCep('estado', dados.uf);
      this.cepFeedback = 'Endereço encontrado. Confira o número e o complemento.';
    } catch {
      if (idConsulta !== this.consultaCepAtual) return;
      this.ultimoCepConsultado = '';
      this.cepFeedback = 'Não foi possível consultar o CEP. Preencha o endereço manualmente.';
      this.cepFeedbackErro = true;
    } finally {
      if (idConsulta === this.consultaCepAtual) {
        this.cdr.detectChanges();
      }
    }
  }


  private preencherCampoPeloCep(
    campo: 'estado' | 'cidade' | 'bairro' | 'endereco',
    recebido: string
  ) {
    const valor = String(recebido || '').trim();
    const atual = this[campo];
    const valorAnterior = this.camposPreenchidosPeloCep[campo];

    if (!atual || atual === valorAnterior) {
      this[campo] = valor;
      if (valor) this.camposPreenchidosPeloCep[campo] = valor;
      else delete this.camposPreenchidosPeloCep[campo];
    }
  }


  private limparCamposPreenchidosPeloCep() {
    for (const campo of ['estado', 'cidade', 'bairro', 'endereco'] as const) {
      const valorAnterior = this.camposPreenchidosPeloCep[campo];
      if (valorAnterior && this[campo] === valorAnterior) {
        this[campo] = '';
      }
      delete this.camposPreenchidosPeloCep[campo];
    }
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


  selecionarImagem(event: Event) {
    const input = event.target as HTMLInputElement;
    const arquivo = input.files?.[0] || null;
    if (!arquivo) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(arquivo.type)) {
      this.erro = 'Escolha uma imagem JPG, PNG ou WebP.';
      input.value = '';
      return;
    }
    if (arquivo.size > 5 * 1024 * 1024) {
      this.erro = 'A foto deve ter no máximo 5 MB.';
      input.value = '';
      return;
    }

    if (this.imagemPreview) URL.revokeObjectURL(this.imagemPreview);
    this.imagemSelecionada = arquivo;
    this.imagemPreview = URL.createObjectURL(arquivo);
    this.nomeImagem = arquivo.name;
    this.erro = '';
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

      const formulario = new FormData();
      formulario.append('nome', this.nome.trim());
      formulario.append('cnpj', this.cnpj.trim());
      formulario.append('razao_social', this.razaoSocial.trim());
      formulario.append('email_comercial', this.emailComercial.trim().toLowerCase());
      formulario.append('senha', this.senha);
      formulario.append('telefone', this.telefone.trim());
      formulario.append('cep', this.cep.trim());
      formulario.append('estado', this.estado.trim().toUpperCase());
      formulario.append('cidade', this.cidade.trim());
      formulario.append('bairro', this.bairro.trim());
      formulario.append('endereco', this.endereco.trim());
      formulario.append('numero', this.numero.trim());
      formulario.append('complemento', this.complemento.trim());
      if (this.imagemSelecionada) formulario.append('imagem', this.imagemSelecionada);

      const resposta = await fetch(
        `${this.apiUrl}/supermercados/`,
        {
          method: 'POST',
          body: formulario,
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

      tokensSessao.removeItem(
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
