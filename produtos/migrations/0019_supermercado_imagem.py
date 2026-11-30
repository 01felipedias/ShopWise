from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('produtos', '0018_produto_imagem'),
    ]

    operations = [
        migrations.AddField(
            model_name='supermercado',
            name='imagem',
            field=models.ImageField(blank=True, null=True, upload_to='supermercados/'),
        ),
    ]
