#!/usr/bin/env bash
set -Eeuo pipefail
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
KEY_DIR="$ROOT_DIR/secrets"
if ! command -v openssl >/dev/null 2>&1; then
  echo "Ошибка: для генерации ключей необходим OpenSSL." >&2
  exit 1
fi
mkdir -p "$KEY_DIR"
chmod 700 "$KEY_DIR"
if [[ -e "$KEY_DIR/jwt-private.pem" || -e "$KEY_DIR/jwt-public.pem" ]]; then
  echo "Ключи уже существуют. Удали их вручную только если действительно хочешь выполнить ротацию." >&2
  exit 1
fi
umask 077
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out "$KEY_DIR/jwt-private.pem"
openssl pkey -in "$KEY_DIR/jwt-private.pem" -pubout -out "$KEY_DIR/jwt-public.pem"
chmod 600 "$KEY_DIR/jwt-private.pem"
chmod 644 "$KEY_DIR/jwt-public.pem"
echo "Созданы secrets/jwt-private.pem и secrets/jwt-public.pem."
echo "Приватный ключ не добавляй в Git."
