from datetime import timedelta
from django.contrib.auth.models import User
from django.core.cache import cache
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient
from .models import Cliente, Supermercado


@override_settings(SHOPWISE_TOKEN_DIAS=7)
class TokenValidadeTests(TestCase):
    senha = 'SenhaForteTeste123!'

    def setUp(self):
        cache.clear()
        self.cliente = Cliente(nome='Teste token', email='token.validade@example.com', cep='64800000')
        self.cliente.set_senha(self.senha)
        self.cliente.save()
        self.loja = Supermercado(nome='Loja token', email_comercial='loja.token@example.com', endereco='Rua teste')
        self.loja.set_senha(self.senha)
        self.loja.save()
        self.api = APIClient()

    def tearDown(self):
        cache.clear()

    def login(self, loja=False, **dados):
        email = self.loja.email_comercial if loja else self.cliente.email
        payload = {'email': email, 'senha': self.senha}
        payload.update(dados)
        return APIClient().post('/api/login-supermercado/' if loja else '/api/login-cliente/', payload, format='json')

    def autenticar(self, token):
        self.api.credentials(HTTP_AUTHORIZATION='Token '+token)

    def expirar(self, token):
        Token.objects.filter(key=token).update(created=timezone.now()-timedelta(days=8))

    def test_token_valido_compartilhado_entre_logins(self):
        a = self.login()
        self.assertEqual(a.status_code, 200, a.data)
        b = self.login()
        self.assertEqual(b.data['token'], a.data['token'])
        self.autenticar(a.data['token'])
        self.assertEqual(self.api.get('/api/perfil/').status_code, 200)
        self.assertEqual(self.api.get('/api/sacola/').status_code, 200)

    def test_token_expirado_bloqueia_perfil_sacola_e_teste(self):
        token = self.login().data['token']
        self.expirar(token)
        self.autenticar(token)
        for rota in ('/api/perfil/', '/api/sacola/', '/api/teste-token/'):
            self.assertEqual(self.api.get(rota).status_code, 401, rota)

    def test_login_renova_token_expirado(self):
        antigo = self.login().data['token']
        self.expirar(antigo)
        novo = self.login().data['token']
        self.assertNotEqual(novo, antigo)
        self.assertFalse(Token.objects.filter(key=antigo).exists())
        self.autenticar(novo)
        self.assertEqual(self.api.get('/api/perfil/').status_code, 200)

    def test_expiracao_supermercado(self):
        token = self.login(loja=True).data['token']
        self.autenticar(token)
        self.assertEqual(self.api.get('/api/perfil-supermercado/').status_code, 200)
        self.expirar(token)
        self.assertEqual(self.api.get('/api/perfil-supermercado/').status_code, 401)
        self.assertNotEqual(self.login(loja=True).data['token'], token)

    def test_logout_revoga_token(self):
        token = self.login().data['token']
        self.autenticar(token)
        self.assertEqual(self.api.post('/api/logout-cliente/', {}, format='json').status_code, 200)
        self.assertEqual(self.api.get('/api/perfil/').status_code, 401)

    def test_limite_por_conta_normaliza_email(self):
        for i in range(10):
            r = self.login(email='  TOKEN.VALIDADE@example.com  ' if i%2 else self.cliente.email, senha='errada')
            self.assertEqual(r.status_code, 401, r.data)
        self.assertEqual(self.login().status_code, 429)
        self.assertEqual(self.login(loja=True).status_code, 200)

    def test_login_rejeita_tipos_invalidos(self):
        self.assertEqual(self.login(email=['x']).status_code, 400)
        self.assertEqual(self.login(senha={'x': 1}).status_code, 400)
