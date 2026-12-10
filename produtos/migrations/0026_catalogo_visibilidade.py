import unicodedata

from django.db import migrations, models
from django.db.models import Q


def normalizar(texto):
    return ''.join(
        caractere for caractere in unicodedata.normalize('NFKD', texto.lower())
        if not unicodedata.combining(caractere)
    )


def limpar_catalogo(apps, schema_editor):
    Supermercado = apps.get_model('produtos', 'Supermercado')
    Produto = apps.get_model('produtos', 'Produto')
    banco = schema_editor.connection.alias

    for loja in Supermercado.objects.using(banco).all().iterator():
        if normalizar(loja.nome).strip() == 'mercearia esquina de casa':
            loja.visivel_catalogo = False
            loja.save(using=banco, update_fields=['visivel_catalogo'])
            Produto.objects.using(banco).filter(supermercado_id=loja.pk).update(ativo=False)

    sem_imagem = Q(imagem='') | Q(imagem__isnull=True)
    for produto in Produto.objects.using(banco).filter(ativo=True).filter(sem_imagem).iterator():
        nome = normalizar(produto.nome)
        if 'limao' in nome and 'verde' in nome:
            produto.ativo = False
            produto.save(using=banco, update_fields=['ativo'])


class Migration(migrations.Migration):
    dependencies = [
        ('produtos', '0025_catalogo_jorge_quaresma'),
    ]

    operations = [
        migrations.AddField(
            model_name='supermercado',
            name='visivel_catalogo',
            field=models.BooleanField(default=True),
        ),
        migrations.RunPython(limpar_catalogo, migrations.RunPython.noop),
    ]
