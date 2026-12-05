import logging
import json
from collections.abc import Mapping
from email.utils import parseaddr
from urllib.request import Request, urlopen
from urllib.parse import urlsplit, quote
from django.conf import settings
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core import signing
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.core.mail import EmailMessage, get_connection
from django.core.validators import validate_email
from django.db import transaction
from django.shortcuts import render
from django.utils.crypto import constant_time_compare, salted_hmac
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_http_methods
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import SimpleRateThrottle
from rest_framework.views import APIView
from .models import Cliente, Supermercado

logger = logging.getLogger(__name__)
SALT = 'shopwise.recuperacao.v1'
VALIDADE = 1800
CONTAS = {'cliente': (Cliente, 'email'),
          'supermercado': (Supermercado, 'email_comercial')}
MENSAGEM = 'Se o e-mail estiver cadastrado, enviaremos as instruções de recuperação.'
INVALIDO = 'Código inválido, expirado ou já utilizado. Solicite outro.'


def assinatura(tipo, conta):
    campo = CONTAS[tipo][1]
    return salted_hmac(SALT, f'{tipo}:{conta.pk}:{conta.senha}:{getattr(conta, campo)}',
                       algorithm='sha256').hexdigest()


def criar_codigo(tipo, conta):
    return signing.dumps({'tipo': tipo, 'id': conta.pk, 'hash': assinatura(tipo, conta)}, salt=SALT)


def configurado():
    if not getattr(settings, 'SHOPWISE_RESET_ENABLED', False):
        return False
    base = getattr(settings, 'SHOPWISE_RESET_BASE_URL', '')
    url = urlsplit(base)
    backend = getattr(settings, 'SHOPWISE_RESET_EMAIL_BACKEND', '')
    return bool(url.netloc and not url.username and not url.password and not url.query
                and not url.fragment and url.path in ('', '/')
                and (url.scheme == 'https' or (settings.DEBUG and url.scheme == 'http'))
                and ((backend == 'sendgrid' and bool(getattr(settings, 'SHOPWISE_SENDGRID_API_KEY', ''))
                     and bool(getattr(settings, 'SHOPWISE_RESET_FROM_EMAIL', ''))) or
                     backend == 'django.core.mail.backends.smtp.EmailBackend' or
                     (settings.DEBUG and backend in ('django.core.mail.backends.console.EmailBackend',
                                                     'django.core.mail.backends.locmem.EmailBackend'))))


def enviar_codigo(tipo, conta):
    codigo = criar_codigo(tipo, conta)
    base = settings.SHOPWISE_RESET_BASE_URL.rstrip('/')
    link = f'{base}/redefinir-senha/#codigo={quote(codigo, safe="")}'
    campo = CONTAS[tipo][1]
    assunto = 'ShopWise - Recuperação de senha'
    texto = (f'Você solicitou a recuperação de senha da conta {tipo}.\n\n'
             f'Abra o link para redefinir a senha: {link}\n\n'
             f'Ou copie este código no aplicativo:\n{codigo}\n\n'
             'Validade: 30 minutos. Se não solicitou, ignore esta mensagem.')
    destinatario = getattr(conta, campo)
    if settings.SHOPWISE_RESET_EMAIL_BACKEND == 'sendgrid':
        nome, remetente = parseaddr(settings.SHOPWISE_RESET_FROM_EMAIL)
        payload = {'personalizations': [{'to': [{'email': destinatario}]}],
                   'from': {'email': remetente, 'name': nome or 'ShopWise'},
                   'subject': assunto, 'content': [{'type': 'text/plain', 'value': texto}],
                   'tracking_settings': {'click_tracking': {'enable': False, 'enable_text': False},
                                         'open_tracking': {'enable': False}}}
        requisicao = Request('https://api.sendgrid.com/v3/mail/send',
            data=json.dumps(payload).encode('utf-8'), method='POST',
            headers={'Authorization': 'Bearer ' + settings.SHOPWISE_SENDGRID_API_KEY,
                     'Content-Type': 'application/json'})
        with urlopen(requisicao, timeout=15) as resposta:
            if resposta.status != 202:
                raise RuntimeError('Envio não aceito')
    else:
        enviados = EmailMessage(
            assunto, texto, settings.DEFAULT_FROM_EMAIL,
            [destinatario]
        ).send(using='shopwise_recuperacao')

        if enviados != 1:
            raise RuntimeError('Email nao enviado')


class LimiteSolicitacao(SimpleRateThrottle):
    scope = 'shopwise_reset_solicitar'
    rate = '10/hour'

    def get_cache_key(self, request, view):
        return self.cache_format % {'scope': self.scope, 'ident': self.get_ident(request)}


class LimiteRedefinicao(LimiteSolicitacao):
    scope = 'shopwise_reset_confirmar'
    rate = '20/hour'


class SolicitarRecuperacao(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [LimiteSolicitacao]

    def post(self, request):
        if not configurado():
            return Response({'erro': 'Recuperação temporariamente indisponível.'}, status=503)
        if not isinstance(request.data, Mapping):
            return Response({'erro': 'Formato inválido.'}, status=400)
        tipo = request.data.get('tipo')
        email = request.data.get('email')
        if not isinstance(tipo, str) or tipo not in CONTAS or not isinstance(email, str):
            return Response({'erro': 'Informe o tipo de conta e o e-mail.'}, status=400)
        email = email.strip().lower()
        try:
            if len(email) > 254: raise ValidationError('E-mail inválido')
            validate_email(email)
        except ValidationError:
            return Response({'erro': 'Informe um e-mail válido.'}, status=400)
        # Intervalo por conta, inclusive para endereços inexistentes.
        chave = 'sw-reset:' + salted_hmac(SALT, f'{tipo}:{email}', algorithm='sha256').hexdigest()
        if cache.add(chave, 1, timeout=120):
            modelo, campo = CONTAS[tipo]
            conta = modelo.objects.filter(**{campo+'__iexact': email}).first()
            if conta:
                try:
                    enviar_codigo(tipo, conta)
                except Exception:
                    # Não registrar endereço, código ou detalhes do provedor.
                    logger.warning('Falha no envio de recuperação ShopWise')
        return Response({'mensagem': MENSAGEM})


def redefinir(codigo, nova, confirmacao):
    if not all(isinstance(v, str) and v for v in (codigo, nova, confirmacao)):
        return 'Preencha todos os campos.'
    if len(codigo) > 2048 or len(nova) > 128 or len(confirmacao) > 128:
        return 'Código ou senha muito longos.'
    if nova != confirmacao:
        return 'As senhas não coincidem.'
    try:
        dados = signing.loads(codigo, salt=SALT, max_age=VALIDADE)
        tipo = dados['tipo']
        modelo, campo = CONTAS[tipo]
        conta_id = dados['id']
        hash_anterior = dados['hash']
        if not isinstance(conta_id, int) or not isinstance(hash_anterior, str):
            return INVALIDO
    except (signing.BadSignature, KeyError, TypeError, ValueError):
        return INVALIDO
    with transaction.atomic():
        conta = modelo.objects.select_for_update().filter(pk=conta_id).first()
        if not conta or not constant_time_compare(hash_anterior, assinatura(tipo, conta)):
            return INVALIDO
        if conta.verificar_senha(nova):
            return 'Escolha uma senha diferente da atual.'
        try:
            validate_password(nova, user=User(first_name=conta.nome, email=getattr(conta, campo)))
        except ValidationError as erro:
            return ' '.join(erro.messages)
        if len(nova) < 8:
            return 'A senha deve ter pelo menos 8 caracteres.'
        conta.set_senha(nova)
        conta.save(update_fields=['senha'])
        Token.objects.filter(user__username=f'{tipo}_{conta.pk}').delete()
    return ''


class RedefinirSenha(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [LimiteRedefinicao]

    def post(self, request):
        if not getattr(settings, 'SHOPWISE_RESET_ENABLED', False):
            return Response({'erro': 'Recuperação temporariamente indisponível.'}, status=503)
        if not isinstance(request.data, Mapping):
            return Response({'erro': 'Formato inválido.'}, status=400)
        erro = redefinir(request.data.get('codigo'), request.data.get('nova_senha'),
                         request.data.get('confirmacao_senha'))
        return Response({'erro': erro}, status=400) if erro else Response({'mensagem': 'Senha redefinida. Faça login novamente.'})


class RedefinirSenhaDemonstracao(APIView):
    """Troca simplificada para demonstrações locais; nunca habilitar fora de DEBUG."""
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        if not settings.DEBUG:
            return Response(status=404)
        if not isinstance(request.data, Mapping):
            return Response({'erro': 'Formato inválido.'}, status=400)

        tipo = request.data.get('tipo')
        email = request.data.get('email')
        nova = request.data.get('nova_senha')
        confirmacao = request.data.get('confirmacao_senha')
        if not isinstance(tipo, str) or tipo not in CONTAS or not isinstance(email, str) or not email.strip():
            return Response({'erro': 'Informe um e-mail válido.'}, status=400)
        if not isinstance(nova, str) or len(nova) < 8 or len(nova) > 128:
            return Response({'erro': 'A senha deve ter entre 8 e 128 caracteres.'}, status=400)
        if nova != confirmacao:
            return Response({'erro': 'As senhas não coincidem.'}, status=400)

        modelo, campo = CONTAS[tipo]
        with transaction.atomic():
            conta = modelo.objects.select_for_update().filter(
                **{campo + '__iexact': email.strip()}
            ).first()
            if not conta:
                return Response({'erro': 'Não encontramos uma conta com esse e-mail.'}, status=404)
            try:
                validate_password(nova, user=User(first_name=conta.nome, email=getattr(conta, campo)))
            except ValidationError as erro:
                return Response({'erro': ' '.join(erro.messages)}, status=400)

            conta.set_senha(nova)
            conta.save(update_fields=['senha'])
            Token.objects.filter(user__username=f'{tipo}_{conta.pk}').delete()

        if request.session.get(tipo + '_id') == conta.pk:
            request.session.flush()

        return Response({'mensagem': 'Senha alterada. Faça login novamente.'})


@never_cache
@csrf_protect
@require_http_methods(['GET', 'POST'])
def pagina_redefinir(request):
    erro = ''
    sucesso = False
    if request.method == 'POST':
        if not getattr(settings, 'SHOPWISE_RESET_ENABLED', False):
            erro = 'Recuperação temporariamente indisponível.'
        else:
            # Limite simples para o formulário web. O código assinado tem alta entropia.
            chave = 'sw-reset-web:' + salted_hmac(SALT, request.META.get('REMOTE_ADDR', ''), algorithm='sha256').hexdigest()
            cache.add(chave, 0, timeout=3600)
            try:
                tentativas = cache.incr(chave)
            except ValueError:
                tentativas = 1
            if tentativas > 30:
                erro = 'Muitas tentativas. Tente mais tarde.'
            else:
                erro = redefinir(request.POST.get('codigo'), request.POST.get('nova_senha'),
                                 request.POST.get('confirmacao_senha'))
                sucesso = not erro
    resposta = render(request, 'shopwise-redefinir-senha.html', {'erro': erro, 'sucesso': sucesso})
    resposta['Referrer-Policy'] = 'no-referrer'
    resposta['X-Robots-Tag'] = 'noindex, nofollow'
    return resposta
