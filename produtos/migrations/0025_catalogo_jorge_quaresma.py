import unicodedata

from django.db import migrations


LOJAS = [
    {
        'nome': 'São Jorge Super',
        'cep': '64800000',
        'estado': 'pi',
        'cidade': 'flo',
        'bairro': 'ali',
        'endereco': 'embaixo',
        'numero': '00',
        'produtos': [
            ('Café 3 Corações', '250g', 'mercearia', '3.50', 100, 'Café torrado e moído'),
            ('Feijão preto', '1kg', 'mercearia', '3.50', 100, 'Feijão preto tipo 1, pacote de 1kg'),
            ('Feijão Rajado', '1kg', 'mercearia', '3.50', 141, 'Feijão carioca tipo 1'),
            ('Queijo', '200g', 'laticinios', '6.49', 50, 'Queijo Itambé'),
        ],
    },
    {
        'nome': 'Quaresma',
        'cep': '64800000',
        'estado': 'pi',
        'cidade': 'floriano',
        'bairro': 'avenida',
        'endereco': 'avenida',
        'numero': '1000',
        'produtos': [
            ('Arroz', '1 kg', 'mercearia', '3.99', 200, 'arroz 1kg'),
            ('Feijão preto', '1kg', 'mercearia', '3.99', 200, 'Feijão preto tipo 1, pacote de 1kg'),
            ('Feijão Rajado', '1kg', 'mercearia', '3.99', 200, 'Feijão carioca tipo 1, pacote de 1kg'),
        ],
    },
]


def normalizar(valor):
    valor = unicodedata.normalize('NFKD', valor or '')
    valor = ''.join(caractere for caractere in valor if not unicodedata.combining(caractere))
    return ''.join(caractere for caractere in valor.casefold() if caractere.isalnum())


def importar_catalogo(apps, schema_editor):
    Supermercado = apps.get_model('produtos', 'Supermercado')
    Produto = apps.get_model('produtos', 'Produto')
    banco = schema_editor.connection.alias

    for dados_loja in LOJAS:
        nome_loja = dados_loja['nome']
        loja = next(
            (item for item in Supermercado.objects.using(banco).all()
             if normalizar(item.nome) == normalizar(nome_loja)),
            None,
        )
        if loja is None:
            loja = Supermercado.objects.using(banco).create(
                nome=nome_loja,
                endereco=dados_loja['endereco'],
                cep=dados_loja['cep'],
                estado=dados_loja['estado'],
                cidade=dados_loja['cidade'],
                bairro=dados_loja['bairro'],
                numero=dados_loja['numero'],
            )

        for nome, tamanho, categoria, preco, estoque, descricao in dados_loja['produtos']:
            produto = next(
                (item for item in Produto.objects.using(banco).filter(supermercado_id=loja.pk)
                 if normalizar(item.nome) == normalizar(nome)
                 and normalizar(item.tamanho_embalagem) == normalizar(tamanho)
                 and normalizar(item.categoria) == normalizar(categoria)),
                None,
            )
            valores = {
                'nome': nome,
                'tamanho_embalagem': tamanho,
                'categoria': categoria,
                'preco': preco,
                'estoque': estoque,
                'descricao': descricao,
                'ativo': True,
            }
            if produto is None:
                Produto.objects.using(banco).create(supermercado_id=loja.pk, **valores)
            else:
                # Mantém um único produto por loja e sincroniza com o catálogo web ativo.
                for campo, valor in valores.items():
                    setattr(produto, campo, valor)
                produto.save(using=banco, update_fields=list(valores))


class Migration(migrations.Migration):

    dependencies = [
        ('produtos', '0024_sacolacliente'),
    ]

    operations = [
        migrations.RunPython(importar_catalogo, migrations.RunPython.noop),
    ]
