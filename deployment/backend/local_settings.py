"""Environment-driven settings for the HVOJ local stack."""
import os


def env_list(name, default):
    return [item.strip() for item in os.environ.get(name, default).split(",") if item.strip()]


SECRET_KEY = os.environ["DJANGO_SECRET_KEY"]
DEBUG = os.environ.get("DJANGO_DEBUG", "0") == "1"
ALLOWED_HOSTS = env_list("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1,backend")
CSRF_TRUSTED_ORIGINS = env_list(
    "DJANGO_CSRF_TRUSTED_ORIGINS",
    "http://localhost:8080,http://127.0.0.1:8080",
)

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.mysql",
        "NAME": os.environ.get("MYSQL_DATABASE", "hvoj"),
        "USER": os.environ.get("MYSQL_USER", "hvoj"),
        "PASSWORD": os.environ["MYSQL_PASSWORD"],
        "HOST": os.environ.get("MYSQL_HOST", "db"),
        "PORT": os.environ.get("MYSQL_PORT", "3306"),
        "OPTIONS": {
            "charset": "utf8mb4",
            "sql_mode": "STRICT_TRANS_TABLES,NO_ENGINE_SUBSTITUTION",
        },
    },
}

CACHES = {
    "default": {
        "BACKEND": "django_redis.cache.RedisCache",
        "LOCATION": os.environ.get("REDIS_URL", "redis://redis:6379/1"),
        "OPTIONS": {"CLIENT_CLASS": "django_redis.client.DefaultClient"},
    },
}

CELERY_BROKER_URL = os.environ.get("CELERY_BROKER_URL", "redis://redis:6379/2")
CELERY_RESULT_BACKEND = os.environ.get("CELERY_RESULT_BACKEND", "redis://redis:6379/3")

SITE_NAME = "HVOJ"
SITE_LONG_NAME = "HVOJ — Local Online Judge"
SITE_ADMIN_EMAIL = os.environ.get("SITE_ADMIN_EMAIL", "")
DMOJ_CANONICAL = os.environ.get("DMOJ_CANONICAL", "localhost:8080")

DMOJ_PROBLEM_DATA_ROOT = "/data/problems"
STATIC_ROOT = "/app/static"
MEDIA_ROOT = "/data/media"

BRIDGED_JUDGE_ADDRESS = [("bridged", 9999)]
EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"
