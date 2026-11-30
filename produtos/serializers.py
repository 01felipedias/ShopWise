import re

from rest_framework import serializers

from .models import Supermercado, Produto, Cliente


def normalizar_cep(value):
    cep = str(value or '').strip()
    if not re.fullmatch(r'\d{5}-?\d{3}', cep):
        raise serializers.ValidationError('Informe um CEP com 8 números.')
    return cep.replace('-', '')


class SupermercadoSerializer(serializers.ModelSerializer):
    senha = serializers.CharField(write_only=True, required=False)

    class Meta:
        model = Supermercado
        fields = '__all__'

    def validate_email_comercial(self, value):
        if not value:
            return value

        existentes = Supermercado.objects.filter(
            email_comercial__iexact=value
        )
        if self.instance is not None:
            existentes = existentes.exclude(pk=self.instance.pk)

        if existentes.exists():
            raise serializers.ValidationError(
                'Este e-mail já está cadastrado para outro supermercado.'
            )
        return value.lower()

    def validate_cep(self, value):
        return normalizar_cep(value)

    def validate_cnpj(self, value):
        cnpj = str(value or '').strip()
        if cnpj and not re.fullmatch(
            r'\d{2}\.\d{3}\.\d{3}/\d{4}-\d{2}',
            cnpj
        ):
            raise serializers.ValidationError(
                'Informe o CNPJ no formato 00.000.000/0000-00.'
            )
        return cnpj

    def validate_imagem(self, imagem):
        if imagem and imagem.size > 5 * 1024 * 1024:
            raise serializers.ValidationError('A imagem deve ter no máximo 5 MB.')
        formato = getattr(getattr(imagem, 'image', None), 'format', None)
        if imagem and formato not in {'JPEG', 'PNG', 'WEBP'}:
            raise serializers.ValidationError('Use uma imagem JPG, PNG ou WebP.')
        return imagem

    def validate_senha(self, value):
        if self.instance is not None:
            raise serializers.ValidationError(
                'Utilize a API especifica de alteracao de senha.'
            )
        if len(value) < 8:
            raise serializers.ValidationError(
                'A senha deve ter pelo menos 8 caracteres.'
            )
        return value

    def validate(self, attrs):
        if self.instance is None:
            obrigatorios = (
                'nome',
                'email_comercial',
                'senha',
                'cep',
                'estado',
                'cidade',
                'bairro',
                'endereco',
                'numero',
            )
            erros = {
                campo: 'Este campo é obrigatório.'
                for campo in obrigatorios
                if not str(attrs.get(campo, '') or '').strip()
            }
            if erros:
                raise serializers.ValidationError(erros)
        return attrs

    def create(self, validated_data):
        senha = validated_data.pop('senha', None)

        supermercado = Supermercado(**validated_data)

        if senha:
            supermercado.set_senha(senha)

        supermercado.save()
        return supermercado


class ProdutoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Produto
        fields = '__all__'
        read_only_fields = ['ativo']

    def validate_imagem(self, imagem):
        if imagem and imagem.size > 5 * 1024 * 1024:
            raise serializers.ValidationError(
                'A imagem deve ter no máximo 5 MB.'
            )
        formato = getattr(getattr(imagem, 'image', None), 'format', None)
        if imagem and formato not in {'JPEG', 'PNG', 'WEBP'}:
            raise serializers.ValidationError(
                'Use uma imagem JPG, PNG ou WebP.'
            )
        return imagem


class ClienteSerializer(serializers.ModelSerializer):
    cpf = serializers.CharField(required=False, allow_blank=True, allow_null=True, max_length=14)
    email = serializers.EmailField(required=True, allow_blank=False)
    cep = serializers.CharField(required=True, allow_blank=False, max_length=10)
    senha = serializers.CharField(write_only=True, required=True, min_length=8, trim_whitespace=False)

    class Meta:
        model = Cliente
        fields = '__all__'

    def validate_email(self, value):
        email = value.strip().lower()
        existentes = Cliente.objects.filter(email__iexact=email)
        if self.instance is not None:
            existentes = existentes.exclude(pk=self.instance.pk)
        if existentes.exists():
            raise serializers.ValidationError('Este e-mail já está cadastrado.')
        return email

    def validate_cep(self, value):
        return normalizar_cep(value)

    def validate(self, attrs):
        cpf = attrs.get('cpf')
        if cpf is None:
            return attrs

        cpf = cpf.strip()
        if not cpf:
            attrs['cpf'] = None
            return attrs

        if not re.fullmatch(r'\d{3}\.\d{3}\.\d{3}-\d{2}', cpf):
            raise serializers.ValidationError(
                {'cpf': 'Informe o CPF no formato 000.000.000-00.'}
            )

        existentes = Cliente.objects.filter(cpf=cpf)
        if self.instance is not None:
            existentes = existentes.exclude(pk=self.instance.pk)
        if existentes.exists():
            raise serializers.ValidationError(
                {'cpf': 'Este CPF já está cadastrado.'}
            )
        attrs['cpf'] = cpf
        return attrs

    def create(self, validated_data):
        senha = validated_data.pop('senha')

        cliente = Cliente(**validated_data)
        cliente.set_senha(senha)
        cliente.save()

        return cliente
