from pathlib import Path
from uuid import uuid4

import cloudinary
import cloudinary.uploader
import cloudinary.utils

from django.core.files.storage import Storage


class CloudinaryMediaStorage(Storage):
    """
    Storage simples para Django usando diretamente o SDK oficial
    do Cloudinary.

    O CLOUDINARY_URL é lido automaticamente pelo SDK.
    """

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        # Mantém as URLs de entrega usando HTTPS.
        cloudinary.config(secure=True)

    def _save(self, name, content):
        caminho = Path(name)

        pasta_original = caminho.parent.as_posix()

        if pasta_original == '.':
            pasta_original = 'media'

        nome_base = caminho.stem

        public_id = (
            f'shopwise/'
            f'{pasta_original}/'
            f'{nome_base}_{uuid4().hex[:10]}'
        )

        resultado = cloudinary.uploader.upload(
            content,
            public_id=public_id,
            resource_type='image',
            overwrite=False,
            unique_filename=False,
            use_filename=False,
        )

        return resultado['public_id']

    def exists(self, name):
        # Cada upload recebe um identificador único,
        # então não precisamos consultar existência antes de salvar.
        return False

    def url(self, name):
        if not name:
            return ''

        if (
            str(name).startswith('http://') or
            str(name).startswith('https://')
        ):
            return str(name)

        url, _ = cloudinary.utils.cloudinary_url(
            str(name),
            resource_type='image',
            secure=True,
        )

        return url

    def delete(self, name):
        if not name:
            return

        try:
            cloudinary.uploader.destroy(
                str(name),
                resource_type='image',
                invalidate=True,
            )
        except Exception:
            # Falha ao excluir no Cloudinary não deve derrubar
            # uma atualização/exclusão do banco.
            pass
