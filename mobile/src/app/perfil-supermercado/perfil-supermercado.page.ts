import { tokensSessao } from '../tokens-sessao';
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { environment } from '../../environments/environment';
import { MenuSupermercadoComponent } from '../menu-supermercado/menu-supermercado.component';

interface PerfilLoja {
  id: number;
  nome: string;
  imagem: string | null;
  responsavel: string;
  cnpj: string;
  razao_social: string;
  email_comercial: string;
  telefone: string;
  cep: string;
  estado: string;
  cidade: string;
  bairro: string;
  endereco: string;
  numero: string;
  complemento: string;
  criado_em: string;
  estatisticas: { produtos: number; pedidos_recebidos: number; pedidos_abertos: number; total_vendido: string };
}

@Component({
  selector: 'app-perfil-supermercado',
  templateUrl: './perfil-supermercado.page.html',
  styleUrls: ['./perfil-supermercado.page.scss', './perfil-supermercado-layout.scss'],
  imports: [CommonModule, FormsModule, IonContent, MenuSupermercadoComponent],
})
export class PerfilSupermercadoPage implements OnInit {
  perfil: PerfilLoja | null = null;
  editando = false;
  carregando = true;
  salvando = false;
  mensagem = '';
  erro = false;
  imagemSelecionada: File | null = null;
  imagemPreview = '';
  nomeImagem = '';
  dados = {
    nome: '', responsavel: '', razao_social: '', email_comercial: '', telefone: '',
    cep: '', estado: '', cidade: '', bairro: '', endereco: '', numero: '', complemento: '',
  };

  private apiUrl = environment.apiUrl;

  constructor(private router: Router, private cdr: ChangeDetectorRef) {}

  ngOnInit() {
    if (!tokensSessao.getItem('shopwise_supermercado_token')) { this.sair(); return; }
    void this.carregarPerfil();
  }

  async carregarPerfil() {
    this.carregando = true;
    try {
      const resposta = await fetch(`${this.apiUrl}/perfil-supermercado/`, { headers: this.headers() });
      if (resposta.status === 401 || resposta.status === 403) { this.sair(); return; }
      const dados = await resposta.json().catch(() => ({}));
      if (!resposta.ok) throw new Error(dados.erro || 'Não foi possível carregar o perfil da loja.');
      this.perfil = dados;
      this.preencherFormulario(dados);
    } catch (erro) {
      this.feedback(erro instanceof Error ? erro.message : 'Não foi possível carregar o perfil da loja.', true);
    } finally {
      this.carregando = false;
      this.cdr.detectChanges();
    }
  }

  preencherFormulario(perfil: PerfilLoja) {
    this.dados = {
      nome: perfil.nome || '', responsavel: perfil.responsavel || '', razao_social: perfil.razao_social || '',
      email_comercial: perfil.email_comercial || '', telefone: perfil.telefone || '', cep: perfil.cep || '',
      estado: perfil.estado || '', cidade: perfil.cidade || '', bairro: perfil.bairro || '', endereco: perfil.endereco || '',
      numero: perfil.numero || '', complemento: perfil.complemento || '',
    };
  }

  async salvar() {
    if (!this.dados.nome.trim() || !this.dados.email_comercial.trim() || !this.dados.endereco.trim()) {
      this.feedback('Preencha nome da loja, e-mail e endereço.', true);
      return;
    }
    this.salvando = true;
    this.feedback('');
    try {
      const formulario = new FormData();
      const campos = {
        ...this.dados,
        nome: this.dados.nome.trim(),
        email_comercial: this.dados.email_comercial.trim().toLowerCase(),
      };
      Object.entries(campos).forEach(([campo, valor]) => formulario.append(campo, valor));
      if (this.imagemSelecionada) formulario.append('imagem', this.imagemSelecionada);

      const resposta = await fetch(`${this.apiUrl}/perfil-supermercado/`, {
        method: 'PUT',
        headers: this.headers(),
        body: formulario,
      });
      const retorno = await resposta.json().catch(() => ({}));
      if (resposta.status === 401 || resposta.status === 403) { this.sair(); return; }
      if (!resposta.ok) throw new Error(retorno.erro || 'Não foi possível atualizar o perfil.');
      const supermercado = retorno.supermercado || { ...this.perfil, ...campos };
      this.perfil = { ...(this.perfil as PerfilLoja), ...supermercado };
      localStorage.setItem('shopwise_supermercado', JSON.stringify(supermercado));
      this.editando = false;
      this.limparImagemSelecionada();
      this.feedback('Perfil atualizado com sucesso.');
    } catch (erro) {
      this.feedback(erro instanceof Error ? erro.message : 'Não foi possível atualizar o perfil.', true);
    } finally {
      this.salvando = false;
      this.cdr.detectChanges();
    }
  }

  cancelarEdicao() {
    if (this.perfil) this.preencherFormulario(this.perfil);
    this.editando = false;
    this.limparImagemSelecionada();
    this.feedback('');
  }

  iniciarEdicao() {
    if (this.perfil) this.preencherFormulario(this.perfil);
    this.limparImagemSelecionada();
    this.editando = true;
  }

  selecionarImagem(evento: Event) {
    const input = evento.target as HTMLInputElement;
    const arquivo = input.files?.[0];
    if (!arquivo) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(arquivo.type)) {
      this.feedback('Escolha uma imagem JPG, PNG ou WebP.', true);
      input.value = '';
      return;
    }
    if (arquivo.size > 5 * 1024 * 1024) {
      this.feedback('A foto deve ter no máximo 5 MB.', true);
      input.value = '';
      return;
    }

    this.limparImagemSelecionada();
    this.imagemSelecionada = arquivo;
    this.imagemPreview = URL.createObjectURL(arquivo);
    this.nomeImagem = arquivo.name;
    this.feedback('');
  }

  private limparImagemSelecionada() {
    if (this.imagemPreview.startsWith('blob:')) URL.revokeObjectURL(this.imagemPreview);
    this.imagemSelecionada = null;
    this.imagemPreview = '';
    this.nomeImagem = '';
  }

  imagemUrl(): string {
    const imagem = this.perfil?.imagem;
    if (!imagem) return '';
    if (/^https?:\/\//i.test(imagem)) return imagem;
    return `${this.apiUrl.replace(/\/api\/?$/, '')}${imagem.startsWith('/') ? '' : '/'}${imagem}`;
  }

  imagemExibida(): string {
    return this.imagemPreview || this.imagemUrl() || 'assets/sao-jorge-super.png';
  }

  moeda(valor: string | number): string {
    return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  dataCadastro(valor?: string): string {
    return valor ? new Date(valor).toLocaleDateString('pt-BR') : '—';
  }

  private feedback(texto: string, erro = false) { this.mensagem = texto; this.erro = erro; this.cdr.detectChanges(); }
  private headers(): Record<string, string> { return { Authorization: `Token ${tokensSessao.getItem('shopwise_supermercado_token') || ''}` }; }

  sair() {
    tokensSessao.removeItem('shopwise_supermercado_token');
    localStorage.removeItem('shopwise_supermercado');
    void this.router.navigateByUrl('/login-supermercado', { replaceUrl: true });
  }
}
