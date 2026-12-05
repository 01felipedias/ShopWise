from collections.abc import Mapping
from datetime import timedelta
from django.conf import settings
from django.contrib.auth.models import User
from django.db import transaction
from django.utils import timezone
from django.utils.crypto import salted_hmac
from rest_framework.authentication import TokenAuthentication
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.throttling import SimpleRateThrottle


from rest_framework.authtoken.models import Token
from rest_framework.exceptions import (
    NotAuthenticated,
    PermissionDenied,
)

from .models import Cliente, Supermercado


def identificar_conta(request, tipo):
    modelos = {
        'cliente': Cliente,
        'supermercado': Supermercado,
    }

    modelo = modelos[tipo]

    # Autenticacao por token (aplicativo mobile)
    if isinstance(request.auth, Token):
        usuario = request.user.username
        prefixo = f'{tipo}_'

        if not usuario.startswith(prefixo):
            raise PermissionDenied(
                'Voce nao tem permissao para acessar este recurso.'
            )

        identificador = usuario[len(prefixo):]

        if not identificador.isascii() or not identificador.isdigit():
            raise PermissionDenied(
                'Identificacao da conta invalida.'
            )

        conta_id = int(identificador)

        if usuario != f'{tipo}_{conta_id}':
            raise PermissionDenied(
                'Identificacao da conta invalida.'
            )

    # Autenticacao pela sessao (site atual)
    else:
        conta_id = request.session.get(f'{tipo}_id')

    if not conta_id:
        raise NotAuthenticated(
            'Autenticacao obrigatoria.'
        )

    if not modelo.objects.filter(pk=conta_id).exists():
        raise NotAuthenticated(
            'Conta nao encontrada.'
        )

    return conta_id



def token_expirado(token):
    dias = getattr(settings, 'SHOPWISE_TOKEN_DIAS', 7)
    return token.created <= timezone.now() - timedelta(days=dias)


class TokenComValidade(TokenAuthentication):
    def authenticate_credentials(self, key):
        usuario, token = super().authenticate_credentials(key)
        if token_expirado(token):
            raise AuthenticationFailed('Sessao expirada. Faca login novamente.')
        return usuario, token


def emitir_token(tipo, conta):
    # Password reset and token issuance share the account lock.
    with transaction.atomic():
        atual = type(conta).objects.select_for_update().filter(pk=conta.pk).first()
        if atual is None or atual.senha != conta.senha:
            return None
        email = atual.email if tipo == 'cliente' else atual.email_comercial
        usuario, criado = User.objects.get_or_create(
            username=f'{tipo}_{atual.pk}', defaults={'email': email})
        if criado:
            usuario.set_unusable_password()
            usuario.save(update_fields=['password'])
        if not usuario.is_active:
            return None
        token = Token.objects.filter(user=usuario).first()
        if token is not None and token_expirado(token):
            token.delete()
            token = None
        if token is None:
            token, _ = Token.objects.get_or_create(user=usuario)
        return token


class LimiteLoginIP(SimpleRateThrottle):
    scope = 'shopwise_login_ip'
    rate = '120/min'

    def get_cache_key(self, request, view):
        return self.cache_format % {'scope': self.scope, 'ident': self.get_ident(request)}


class LimiteLoginConta(SimpleRateThrottle):
    scope = 'shopwise_login_conta'
    rate = '10/min'

    def get_cache_key(self, request, view):
        dados = request.data
        email = dados.get('email') if isinstance(dados, Mapping) else None
        if not isinstance(email, str) or not email.strip() or len(email) > 254:
            return None
        ident = salted_hmac('shopwise.login.v1',
            f'{view.__class__.__name__}:{email.strip().lower()}', algorithm='sha256').hexdigest()
        return self.cache_format % {'scope': self.scope, 'ident': ident}
