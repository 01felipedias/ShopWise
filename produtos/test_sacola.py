from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient
from .models import Cliente, Produto, Supermercado, SacolaCliente, Pedido


class SacolaTests(TestCase):
    def setUp(self):
        self.a = Cliente.objects.create(nome='A', email='a@example.com')
        self.b = Cliente.objects.create(nome='B', email='b@example.com')
        loja = Supermercado.objects.create(nome='Loja', endereco='Rua A')
        self.produto = Produto.objects.create(supermercado=loja, nome='Arroz', categoria='Alimentos', preco='10.00', estoque=5)
        self.api = APIClient()
        self.url = '/api/sacola/'
        self.auth('cliente', self.a.pk)

    def auth(self, tipo, pk):
        user, _ = User.objects.get_or_create(username=f'{tipo}_{pk}')
        token, _ = Token.objects.get_or_create(user=user)
        self.api.credentials(HTTP_AUTHORIZATION='Token '+token.key)

    def gravar(self, versao=0, qtd=2):
        return self.api.put(self.url, {'versao': versao, 'itens': [{'produto_id': self.produto.pk, 'quantidade': qtd}]}, format='json')

    def test_isolamento(self):
        self.assertEqual(self.gravar().status_code, 200)
        self.auth('cliente', self.b.pk)
        self.assertEqual(self.api.get(self.url).data['itens'], [])
        self.auth('cliente', self.a.pk)
        self.assertEqual(self.api.get(self.url).data['itens'][0]['quantidade'], 2)

    def test_sem_token_e_loja(self):
        self.api.credentials()
        self.assertIn(self.api.get(self.url).status_code, (401,403))
        self.auth('supermercado', self.produto.supermercado_id)
        self.assertEqual(self.api.get(self.url).status_code, 403)

    def test_conflito(self):
        self.assertEqual(self.gravar().status_code, 200)
        self.assertEqual(self.gravar(0, 4).status_code, 409)
        self.assertEqual(self.api.get(self.url).data['itens'][0]['quantidade'], 2)

    def test_preco_e_estoque(self):
        r = self.gravar(qtd=99)
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.data['ajustada'])
        self.assertEqual(r.data['itens'][0]['quantidade'], 5)
        self.produto.preco = '12.50'
        self.produto.save(update_fields=['preco'])
        self.assertEqual(self.api.get(self.url).data['itens'][0]['preco'], '12.50')

    def test_dados_invalidos(self):
        self.assertEqual(self.gravar(qtd=-1).status_code, 400)
        self.assertEqual(self.gravar(qtd=True).status_code, 400)

    def test_pedido_limpa_sacola_e_rejeita_versao_antiga(self):
        self.assertEqual(self.gravar().status_code, 200)
        dados = {'itens': [{'produto_id': self.produto.pk, 'quantidade': 2}],
                 'tipo_entrega': 'pickup', 'forma_pagamento': 'entrega', 'versao_sacola': 0}
        self.assertEqual(self.api.post('/api/pedidos/', dados, format='json').status_code, 409)
        self.assertEqual(Pedido.objects.count(), 0)
        dados['versao_sacola'] = 1
        r = self.api.post('/api/pedidos/', dados, format='json')
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual(r.data['versao_sacola'], 2)
        self.assertEqual(self.api.get(self.url).data['itens'], [])
        self.assertEqual(self.gravar(1).status_code, 409)
