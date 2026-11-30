from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('produtos', '0020_supermercado_email_unico'),
    ]

    operations = [
        migrations.AlterField(
            model_name='cliente',
            name='cpf',
            field=models.CharField(blank=True, max_length=14, null=True, unique=True),
        ),
    ]
