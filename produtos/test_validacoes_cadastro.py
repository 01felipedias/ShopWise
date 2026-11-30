from django.test import TestCase
from rest_framework.test import APIClient

from .models import Cliente, Supermercado


class ValidacoesCadastroTests(TestCase):
    def setUp(self):
        self.api = APIClient()

    def dados_cliente(self, **alteracoes):
        dados = {
            'nome': 'Cliente de Teste',
            'cpf': 'CPF livre',
            'email': 'cliente.validacao@example.com',
            'cep': '64800000',
            'senha': 'SenhaSegura123',
            'confirmasenha': 'SenhaSegura123',
        }
        dados.update(alteracoes)
        return dados

    def dados_supermercado(self, **alteracoes):
        dados = {
            'nome': 'Mercado de Teste',
            'cnpj': 'CNPJ informativo',
            'email_comercial': 'mercado.validacao@example.com',
            'senha': 'SenhaSegura123',
            'telefone': '(89) 99999-8888',
            'cep': '64800000',
            'estado': 'PI',
            'cidade': 'Teresina',
            'bairro': 'Centro',
            'endereco': 'Rua de Teste',
            'numero': '10',
        }
        dados.update(alteracoes)
        return dados

    def test_cadastro_cliente_aceita_cpf_sem_validacao_da_receita(self):
        resposta = self.api.post(
            '/api/clientes/',
            self.dados_cliente(),
            format='json',
        )

        self.assertEqual(resposta.status_code, 201)
        self.assertTrue(
            Cliente.objects.filter(cpf='CPF livre').exists()
        )

    def test_cadastro_cliente_nao_exige_cpf(self):
        dados = self.dados_cliente()
        dados['cpf'] = ''
        dados['email'] = 'cliente.sem.cpf@example.com'

        resposta = self.api.post(
            '/api/clientes/',
            dados,
            format='json',
        )

        self.assertEqual(resposta.status_code, 201)
        self.assertTrue(
            Cliente.objects.filter(
                email='cliente.sem.cpf@example.com',
                cpf__isnull=True,
            ).exists()
        )

    def test_cadastro_cliente_rejeita_cep_invalido_e_confirmacao_ausente(self):
        resposta_cep = self.api.post(
            '/api/clientes/',
            self.dados_cliente(cep='123'),
            format='json',
        )
        resposta_confirmacao = self.api.post(
            '/api/clientes/',
            self.dados_cliente(confirmasenha=''),
            format='json',
        )

        self.assertEqual(resposta_cep.status_code, 400)
        self.assertIn('cep', resposta_cep.data)
        self.assertEqual(resposta_confirmacao.status_code, 400)
        self.assertIn('confirmasenha', resposta_confirmacao.data)

    def test_email_de_cliente_nao_pode_repetir_com_maiusculas_diferentes(self):
        primeiro = self.api.post(
            '/api/clientes/',
            self.dados_cliente(),
            format='json',
        )
        duplicado = self.api.post(
            '/api/clientes/',
            self.dados_cliente(
                cpf='outro CPF',
                email='CLIENTE.VALIDACAO@example.com',
            ),
            format='json',
        )

        self.assertEqual(primeiro.status_code, 201)
        self.assertEqual(duplicado.status_code, 400)
        self.assertIn('email', duplicado.data)

    def test_cadastro_supermercado_aceita_cnpj_informativo(self):
        resposta = self.api.post(
            '/api/supermercados/',
            self.dados_supermercado(),
            format='json',
        )

        self.assertEqual(resposta.status_code, 201)
        self.assertTrue(
            Supermercado.objects.filter(cnpj='CNPJ informativo').exists()
        )

    def test_cadastro_supermercado_aceita_telefone_livre_e_rejeita_senha_curta(self):
        resposta_telefone = self.api.post(
            '/api/supermercados/',
            self.dados_supermercado(telefone='Ligar a tarde'),
            format='json',
        )
        resposta_senha = self.api.post(
            '/api/supermercados/',
            self.dados_supermercado(senha='123'),
            format='json',
        )

        self.assertEqual(resposta_telefone.status_code, 201)
        self.assertTrue(
            Supermercado.objects.filter(
                telefone='Ligar a tarde'
            ).exists()
        )
        self.assertEqual(resposta_senha.status_code, 400)
        self.assertIn('senha', resposta_senha.data)
