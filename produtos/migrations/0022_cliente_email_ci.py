from django.db import migrations, models
from django.db.models.functions import Lower


class Migration(migrations.Migration):

    dependencies = [
        ('produtos', '0021_cliente_cpf_opcional'),
    ]

    operations = [
        migrations.AddConstraint(
            model_name='cliente',
            constraint=models.UniqueConstraint(
                Lower('email'),
                name='uniq_cliente_email_ci',
            ),
        ),
    ]
