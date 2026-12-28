#!/usr/bin/env bash
# Uygulamayı macOS/Linux'ta yerel olarak çalıştırır: API http://localhost:5001, site http://localhost:5173.
# Yalnızca .NET 10 SDK ve Node.js gerekir. DB_CONNECTION yoksa API yerel bir SQLite dosyası kullanır.
# Gemini API anahtarı ve isteğe bağlı Google istemci kimliği bir kez sorulur; gemini.env ve google.env
# dosyalarında saklanır (git'e asla eklenmez).
set -e
root="$(cd "$(dirname "$0")" && pwd)"
key_file="$root/gemini.env"

if [ ! -f "$key_file" ]; then
  echo
  echo "Gemini API anahtarı (https://aistudio.google.com/apikey adresinden alınır)."
  echo "Anahtar girmeden Enter tuşuna basarsanız yerleşik yerel özetleyici kullanılır."
  read -r -p "GEMINI_API_KEY: " key
  key="$(echo "$key" | tr -d '[:space:]')"
  if [ -n "$key" ]; then
    echo "GEMINI_API_KEY=$key" > "$key_file"
    echo "gemini.env dosyasına kaydedildi. Anahtarı değiştirmek için bu dosyayı silin."
  fi
fi

if [ -f "$key_file" ]; then
  GEMINI_API_KEY="$(grep -E '^\s*GEMINI_API_KEY\s*=' "$key_file" | head -1 | cut -d= -f2- | tr -d '[:space:]"')"
  export GEMINI_API_KEY
fi
[ -n "$GEMINI_API_KEY" ] && echo "Yapay zekâ özetleri: Gemini" || echo "Yapay zekâ özetleri: yerel (Gemini anahtarı yok)"

# İsteğe bağlı: Google ile tek tıkla giriş için OAuth istemci kimliği (bkz. GOOGLE_OAUTH_SETUP.md).
# Bir kez sorulur ve google.env dosyasında saklanır; hem API'ye hem arayüze aynı değer verilir.
google_file="$root/google.env"
if [ ! -f "$google_file" ]; then
  echo
  echo "Google ile giriş için OAuth Client ID (…apps.googleusercontent.com). Boş bırakmak için Enter."
  read -r -p "GOOGLE_CLIENT_ID: " gid
  gid="$(echo "$gid" | tr -d '[:space:]')"
  echo "GOOGLE_CLIENT_ID=$gid" > "$google_file"
fi
GOOGLE_CLIENT_ID="$(grep -E '^\s*GOOGLE_CLIENT_ID\s*=' "$google_file" | head -1 | cut -d= -f2- | tr -d '[:space:]"')"
if [ -n "$GOOGLE_CLIENT_ID" ]; then
  export GOOGLE_CLIENT_ID VITE_GOOGLE_CLIENT_ID="$GOOGLE_CLIENT_ID"
  echo "Google ile giriş: açık"
else
  echo "Google ile giriş: kapalı (google.env dosyasına GOOGLE_CLIENT_ID yazarak açabilirsiniz)"
fi

# İsteğe bağlı: local.env içindeki ADMIN_EMAIL ve SMTP_* değerleri (yönetici hesabı ve şifre sıfırlama e-postaları).
if [ -f "$root/local.env" ]; then
  while IFS='=' read -r name value; do
    value="${value%$'\r'}"; value="${value#\"}"; value="${value%\"}"
    if [[ "$name" =~ ^[A-Z_]+$ && -n "$value" ]]; then export "$name=$value"; fi
  done < "$root/local.env"
fi
if [ -n "$SMTP_HOST" ] && [ -n "$SMTP_PASSWORD" ]; then
  echo "Şifre sıfırlama e-postaları: açık"
else
  echo "Şifre sıfırlama e-postaları: kapalı (local.env dosyasına SMTP_* değerlerini yazın)"
fi

[ -d "$root/frontend/node_modules" ] || npm --prefix "$root/frontend" ci

(cd "$root/backend/ArticlesApp.API" && dotnet run --launch-profile http) &
api_pid=$!
trap 'kill $api_pid 2>/dev/null' EXIT
npm --prefix "$root/frontend" run dev
