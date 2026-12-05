from unittest.mock import patch
from django.contrib.auth.models import User
from django.core import mail, signing
from django.core.cache import cache
from django.test import TestCase, override_settings
from rest_framework.test import APIClient
from rest_framework.authtoken.models import Token
from .models import Cliente, Supermercado
from .recuperacao import criar_codigo, SALT

@override_settings(DEBUG=True, SHOPWISE_RESET_ENABLED=True,
    SHOPWISE_RESET_BASE_URL='http://127.0.0.1:8000',
    SHOPWISE_RESET_EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend',
    MAILERS={
        'default': {
            'BACKEND': 'django.core.mail.backends.locmem.EmailBackend'
        },
        'shopwise_recuperacao': {
            'BACKEND': 'django.core.mail.backends.locmem.EmailBackend'
        }
    })
class RecuperacaoTest(TestCase):
    def setUp(self):
        cache.clear()
        self.api = APIClient()
        self.cliente = Cliente(nome='Cliente teste', email='cliente@example.com', cep='64800000')
        self.cliente.set_senha('Antiga#7593!'); self.cliente.save()
        self.loja = Supermercado(nome='Loja teste', email_comercial='cliente@example.com', endereco='Rua teste')
        self.loja.set_senha('Loja#7593!'); self.loja.save()
        self.token = Token.objects.create(user=User.objects.create_user(username=f'cliente_{self.cliente.pk}'))

    def confirmar(self, codigo, nova='Nova#8427!abc'):
        return self.api.post('/api/redefinir-senha/', {'codigo': codigo, 'nova_senha': nova, 'confirmacao_senha': nova}, format='json')

    def solicitar(self, email, tipo='cliente'):
        return self.api.post('/api/recuperar-senha/', {'email': email, 'tipo': tipo}, format='json')

    def test_resposta_neutra_e_email(self):
        a = self.solicitar('cliente@example.com'); b = self.solicitar('ausente@example.com')
        self.assertEqual(a.status_code, 200); self.assertEqual(a.data, b.data)
        self.assertEqual(len(mail.outbox), 1)
        self.assertNotIn('codigo', a.data)
        self.assertIn('/redefinir-senha/#codigo=', mail.outbox[0].body)
        self.solicitar('cliente@example.com'); self.assertEqual(len(mail.outbox), 1)

    def test_redefinir_revoga_token_e_rejeita_reuso(self):
        codigo = criar_codigo('cliente', self.cliente)
        self.assertEqual(self.confirmar(codigo).status_code, 200)
        self.cliente.refresh_from_db(); self.loja.refresh_from_db()
        self.assertTrue(self.cliente.verificar_senha('Nova#8427!abc'))
        self.assertTrue(self.loja.verificar_senha('Loja#7593!'))
        self.assertFalse(Token.objects.filter(pk=self.token.pk).exists())
        self.assertEqual(self.confirmar(codigo).status_code, 400)

    def test_codigo_adulterado_e_expirado(self):
        with patch('django.core.signing.time.time', return_value=100):
            codigo = criar_codigo('cliente', self.cliente)
        self.assertEqual(self.confirmar(codigo).status_code, 400)
        self.assertEqual(self.confirmar(criar_codigo('cliente', self.cliente)+'x').status_code, 400)
        self.cliente.refresh_from_db(); self.assertTrue(self.cliente.verificar_senha('Antiga#7593!'))

    def test_supermercado_e_senha_fraca(self):
        codigo = criar_codigo('supermercado', self.loja)
        self.assertEqual(self.confirmar(codigo, '123').status_code, 400)
        self.assertEqual(self.confirmar(codigo).status_code, 200)
        self.loja.refresh_from_db(); self.cliente.refresh_from_db()
        self.assertTrue(self.loja.verificar_senha('Nova#8427!abc'))
        self.assertTrue(self.cliente.verificar_senha('Antiga#7593!'))

    def test_email_alterado_invalida_codigo(self):
        codigo = criar_codigo('cliente', self.cliente)
        self.cliente.email = 'novo@example.com'; self.cliente.save(update_fields=['email'])
        self.assertEqual(self.confirmar(codigo).status_code, 400)

    def test_formulario_web_exige_csrf(self):
        navegador = APIClient(enforce_csrf_checks=True)
        codigo = criar_codigo('cliente', self.cliente)
        self.assertEqual(navegador.post('/redefinir-senha/', {'codigo': codigo, 'nova_senha': 'Nova#8427!abc', 'confirmacao_senha': 'Nova#8427!abc'}).status_code, 403)
        pagina = navegador.get('/redefinir-senha/')
        self.assertEqual(pagina.status_code, 200)
        self.assertEqual(pagina['Referrer-Policy'], 'no-referrer')

    @override_settings(SHOPWISE_RESET_ENABLED=False)
    def test_desabilitado(self):
        self.assertEqual(self.solicitar('cliente@example.com').status_code, 503)
        self.assertEqual(self.confirmar(criar_codigo('cliente', self.cliente)).status_code, 503)
