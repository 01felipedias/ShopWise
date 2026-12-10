from django.db import transaction
from django.utils import timezone
from .authentication import TokenComValidade as TokenAuthentication
from rest_framework.authentication import SessionAuthentication
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Cliente, Produto, SacolaCliente
from .permissions import ClienteAutenticado


class SacolaInvalida(ValueError):
    pass


def validar_itens(itens):
    if not isinstance(itens, list) or len(itens) > 200:
        raise SacolaInvalida('Envie uma lista com ate 200 produtos.')
    resultado = {}
    for item in itens:
        if not isinstance(item, dict):
            raise SacolaInvalida('Item invalido.')
        pk, qtd = item.get('produto_id'), item.get('quantidade')
        if type(pk) is not int or not 0 < pk <= 2147483647:
            raise SacolaInvalida('Produto invalido.')
        if type(qtd) is not int or not 1 <= qtd <= 2147483647:
            raise SacolaInvalida('Quantidade invalida.')
        if str(pk) in resultado:
            raise SacolaInvalida('Produto duplicado.')
        resultado[str(pk)] = qtd
    return resultado


def catalogo(itens, request):
    produtos = Produto.objects.filter(pk__in=[int(pk) for pk in itens],
        ativo=True, supermercado__isnull=False, estoque__gt=0).select_related('supermercado')
    dados = []
    for produto in produtos.order_by('pk'):
        dados.append({
            'id': produto.pk, 'nome': produto.nome, 'preco': str(produto.preco),
            'imagem': request.build_absolute_uri(produto.imagem.url) if produto.imagem else None,
            'estoque': produto.estoque, 'tamanho_embalagem': produto.tamanho_embalagem,
            'quantidade': min(itens[str(produto.pk)], produto.estoque),
            'supermercado': {'id': produto.supermercado_id, 'nome': produto.supermercado.nome},
        })
    return dados


def resposta_sacola(sacola, request):
    itens = catalogo(sacola.itens, request)
    efetivos = {str(i['id']): i['quantidade'] for i in itens}
    return {'cliente_id': sacola.cliente_id, 'versao': sacola.versao,
            'itens': itens, 'ajustada': efetivos != sacola.itens}


def obter_sacola(cliente_id):
    return SacolaCliente.objects.get_or_create(cliente_id=cliente_id)[0]


class SacolaAPI(APIView):
    authentication_classes = [TokenAuthentication, SessionAuthentication]
    permission_classes = [ClienteAutenticado]

    def get(self, request):
        return Response(resposta_sacola(obter_sacola(request.cliente_id), request))

    def put(self, request):
        if not isinstance(request.data, dict):
            return Response({'erro': 'Dados invalidos.'}, status=400)
        versao = request.data.get('versao')
        if type(versao) is not int or not 0 <= versao < 2**53-1:
            return Response({'erro': 'Versao invalida.'}, status=400)
        try:
            itens = validar_itens(request.data.get('itens'))
        except SacolaInvalida as erro:
            return Response({'erro': str(erro)}, status=400)
        with transaction.atomic():
            Cliente.objects.select_for_update().get(pk=request.cliente_id)
            sacola = obter_sacola(request.cliente_id)
            if sacola.versao != versao:
                return Response(resposta_sacola(sacola, request), status=409)
            dados = catalogo(itens, request)
            efetivos = {str(i['id']): i['quantidade'] for i in dados}
            atualizados = SacolaCliente.objects.filter(pk=sacola.pk, versao=versao).update(
                itens=efetivos, versao=versao+1, atualizado_em=timezone.now())
            if not atualizados:
                sacola.refresh_from_db()
                return Response(resposta_sacola(sacola, request), status=409)
            return Response({'cliente_id': request.cliente_id, 'versao': versao+1,
                             'itens': dados, 'ajustada': efetivos != itens})
