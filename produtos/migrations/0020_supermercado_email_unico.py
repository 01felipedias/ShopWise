from django.db import migrations, models
from django.db.models.functions import Lower


class Migration(migrations.Migration):

    dependencies = [
        ('produtos', '0019_supermercado_imagem'),
    ]

    operations = [
        migrations.AddConstraint(
            model_name='supermercado',
            constraint=models.UniqueConstraint(
                Lower('email_comercial'),
                condition=~models.Q(email_comercial=''),
                name='uniq_supermercado_email_ci',
            ),
        ),
    ]
