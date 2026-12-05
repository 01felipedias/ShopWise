"""
Django settings for projeto project.
"""

from pathlib import Path
import os
import dj_database_url


# =========================
# CAMINHOS
# =========================

BASE_DIR = Path(__file__).resolve().parent.parent


# =========================
# ARQUIVO .ENV LOCAL
# =========================

ENV_FILE = BASE_DIR / '.env.development'

if ENV_FILE.exists():

    with open(
        ENV_FILE,
        encoding='utf-8'
    ) as env_file:

        for line in env_file:

            line = line.strip()

            if (
                line
                and not line.startswith('#')
                and '=' in line
            ):

                chave, valor = line.split(
                    '=',
                    1
                )

                os.environ.setdefault(
                    chave.strip(),
                    valor.strip()
                )


# =========================
# MERCADO PAGO
# =========================

MERCADO_PAGO_ACCESS_TOKEN = os.getenv(
    'MERCADO_PAGO_ACCESS_TOKEN',
    ''
)

MERCADO_PAGO_PUBLIC_KEY = os.getenv(
    'MERCADO_PAGO_PUBLIC_KEY',
    ''
)


# =========================
# SEGURANÇA
# =========================

SECRET_KEY = os.getenv(
    'SECRET_KEY',
    'django-insecure-local-development-key'
)


# No computador local:
# DEBUG = True
#
# No Render:
# DEBUG = False

DEBUG = 'RENDER' not in os.environ

MERCADO_PAGO_PIX_SIMULADO = os.getenv(
    'MERCADO_PAGO_PIX_SIMULADO',
    'true' if DEBUG else 'false'
).strip().lower() in {'1', 'true', 'yes', 'on'}

MERCADO_PAGO_MODO_TESTE = os.getenv(
    'MERCADO_PAGO_MODO_TESTE',
    'false' if not DEBUG else 'true'
).strip().lower() in {'1', 'true', 'yes', 'on'}


# =========================
# HOSTS PERMITIDOS
# =========================

ALLOWED_HOSTS = [
    'localhost',
    '127.0.0.1',
]


RENDER_EXTERNAL_HOSTNAME = os.getenv(
    'RENDER_EXTERNAL_HOSTNAME'
)


if RENDER_EXTERNAL_HOSTNAME:

    ALLOWED_HOSTS.append(
        RENDER_EXTERNAL_HOSTNAME
    )


ALLOWED_HOSTS += [

    host.strip()

    for host in os.getenv(
        'SHOPWISE_ALLOWED_HOSTS',
        ''
    ).split(',')

    if host.strip()
]


# =========================
# APLICAÇÕES
# =========================

INSTALLED_APPS = [

    'corsheaders',

    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',

    'cloudinary',

    'produtos',

    'rest_framework',
    'rest_framework.authtoken',
]


# =========================
# MIDDLEWARE
# =========================

MIDDLEWARE = [

    'corsheaders.middleware.CorsMiddleware',

    'django.middleware.security.SecurityMiddleware',

    'whitenoise.middleware.WhiteNoiseMiddleware',

    'django.contrib.sessions.middleware.SessionMiddleware',

    'django.middleware.common.CommonMiddleware',

    'produtos.csrf.ShopWiseCSRFMiddleware',

    'django.contrib.auth.middleware.AuthenticationMiddleware',

    'django.contrib.messages.middleware.MessageMiddleware',

    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]


# =========================
# URLS
# =========================

ROOT_URLCONF = 'projeto.urls'


# =========================
# TEMPLATES
# =========================

TEMPLATES = [

    {

        'BACKEND':
            'django.template.backends.django.DjangoTemplates',

        'DIRS': [

            BASE_DIR,

            BASE_DIR / 'src' / 'pages',

        ],

        'APP_DIRS': True,

        'OPTIONS': {

            'context_processors': [

                'django.template.context_processors.request',

                'django.contrib.auth.context_processors.auth',

                'django.contrib.messages.context_processors.messages',

            ],

        },

    },

]


# =========================
# WSGI
# =========================

WSGI_APPLICATION = 'projeto.wsgi.application'


# =========================
# BANCO DE DADOS
# =========================

# No Render será usado PostgreSQL
# através da variável DATABASE_URL.
#
# Localmente continua usando SQLite.

if os.getenv('DATABASE_URL'):

    DATABASES = {

        'default':

            dj_database_url.config(
                default=os.getenv(
                    'DATABASE_URL'
                ),
                conn_max_age=600,
                conn_health_checks=True,
            )

    }

else:

    DATABASES = {

        'default': {

            'ENGINE':
                'django.db.backends.sqlite3',

            'NAME':
                BASE_DIR / 'db.sqlite3',

        }

    }


# =========================
# VALIDAÇÃO DE SENHAS
# =========================

AUTH_PASSWORD_VALIDATORS = [

    {
        'NAME':
            'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },

    {
        'NAME':
            'django.contrib.auth.password_validation.MinimumLengthValidator',
    },

    {
        'NAME':
            'django.contrib.auth.password_validation.CommonPasswordValidator',
    },

    {
        'NAME':
            'django.contrib.auth.password_validation.NumericPasswordValidator',
    },

]


# =========================
# INTERNACIONALIZAÇÃO
# =========================

LANGUAGE_CODE = 'pt-br'

TIME_ZONE = 'America/Fortaleza'

USE_I18N = True

USE_TZ = True


# =========================
# ARQUIVOS ESTÁTICOS
# =========================

STATIC_URL = '/static/'

STATIC_ROOT = BASE_DIR / 'staticfiles'


STATICFILES_DIRS = [

    BASE_DIR / 'src',

]


# =========================
# ARMAZENAMENTO
# =========================

# No Render, se CLOUDINARY_URL estiver definido,
# usa o Cloudinary para arquivos enviados pelos usuários.
#
# No computador local, sem CLOUDINARY_URL,
# continua usando a pasta local media/.

if os.getenv('CLOUDINARY_URL'):

    STORAGES = {

        'default': {
            'BACKEND':
                'produtos.cloudinary_storage.CloudinaryMediaStorage',
        },

        'staticfiles': {
            'BACKEND':
                'whitenoise.storage.CompressedManifestStaticFilesStorage',
        },

    }

else:

    STORAGES = {

        'default': {
            'BACKEND':
                'django.core.files.storage.FileSystemStorage',
        },

        'staticfiles': {
            'BACKEND':
                'whitenoise.storage.CompressedManifestStaticFilesStorage',
        },

    }


# =========================
# ARQUIVOS DE MÍDIA
# =========================

MEDIA_URL = '/media/'

MEDIA_ROOT = BASE_DIR / 'media'


# =========================
# E-MAIL
# =========================

MAILERS = {

    'default': {

        'BACKEND':
            'django.core.mail.backends.console.EmailBackend',

    },

}


# =========================
# CORS
# =========================

CORS_ALLOW_ALL_ORIGINS = False


CORS_ALLOWED_ORIGINS = [

    # Ionic no computador

    'http://localhost:8100',

    'http://127.0.0.1:8100',

    'http://localhost:4200',

    'http://127.0.0.1:4200',


    # Aplicativo Android / Capacitor

    'https://localhost',

    'http://localhost',

    'capacitor://localhost',

]


# Permite adicionar origens extras
# através de variável de ambiente.

CORS_ALLOWED_ORIGINS += [

    origem.strip()

    for origem in os.getenv(
        'SHOPWISE_CORS_ORIGINS',
        ''
    ).split(',')

    if origem.strip()
]


CORS_ALLOW_CREDENTIALS = False


CORS_URLS_REGEX = r'^/api/.*$'


# =========================
# CSRF
# =========================

CSRF_TRUSTED_ORIGINS = [

    origem.strip()

    for origem in os.getenv(
        'SHOPWISE_CSRF_TRUSTED_ORIGINS',
        ''
    ).split(',')

    if origem.strip()
]


# =========================
# HTTPS / PROXY
# =========================

SECURE_PROXY_SSL_HEADER = (
    'HTTP_X_FORWARDED_PROTO',
    'https'
)


# =========================
# CONFIGURAÇÃO PADRÃO
# =========================

DEFAULT_AUTO_FIELD = (
    'django.db.models.BigAutoField'
)


# SHOPWISE_RECUPERACAO_V1
import os as _reset_os
SHOPWISE_RESET_ENABLED = _reset_os.getenv('SHOPWISE_RESET_ENABLED', '0') == '1'
SHOPWISE_RESET_BASE_URL = _reset_os.getenv('SHOPWISE_RESET_BASE_URL', '')
SHOPWISE_SENDGRID_API_KEY = _reset_os.getenv('SHOPWISE_SENDGRID_API_KEY', '')
SHOPWISE_RESET_FROM_EMAIL = _reset_os.getenv('SHOPWISE_RESET_FROM_EMAIL', '')
SHOPWISE_RESET_EMAIL_BACKEND = _reset_os.getenv('SHOPWISE_RESET_EMAIL_BACKEND', 'django.core.mail.backends.smtp.EmailBackend')
if SHOPWISE_RESET_ENABLED:
    if SHOPWISE_RESET_EMAIL_BACKEND != 'sendgrid':
        _reset_mailer = {
            'BACKEND': SHOPWISE_RESET_EMAIL_BACKEND
        }

        if SHOPWISE_RESET_EMAIL_BACKEND == 'django.core.mail.backends.smtp.EmailBackend':
            _reset_mailer['OPTIONS'] = {
                'host': _reset_os.getenv('SHOPWISE_SMTP_HOST', 'localhost'),
                'port': int(_reset_os.getenv('SHOPWISE_SMTP_PORT', '587')),
                'username': _reset_os.getenv('SHOPWISE_SMTP_USER', ''),
                'password': _reset_os.getenv('SHOPWISE_SMTP_PASSWORD', ''),
                'use_tls': _reset_os.getenv('SHOPWISE_SMTP_TLS', '1') == '1',
                'use_ssl': _reset_os.getenv('SHOPWISE_SMTP_SSL', '0') == '1',
                'timeout': 15,
            }

        MAILERS = {
            **MAILERS,
            'shopwise_recuperacao': _reset_mailer
        }

    DEFAULT_FROM_EMAIL = _reset_os.getenv(
        'SHOPWISE_RESET_FROM_EMAIL',
        'ShopWise <no-reply@example.com>'
    )
