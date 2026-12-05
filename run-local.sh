#!/usr/bin/env bash
# Uygulamayı macOS/Linux'ta yerel olarak çalıştırır: API http://localhost:5001, site http://localhost:5173.
# Yalnızca .NET 10 SDK ve Node.js gerekir. DB_CONNECTION yoksa API yerel bir SQLite dosyası kullanır.
# Gemini API anahtarı bir kez sorulur ve gemini.env dosyasında saklanır (git'e asla eklenmez).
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

[ -d "$root/frontend/node_modules" ] || npm --prefix "$root/frontend" ci

(cd "$root/backend/ArticlesApp.API" && dotnet run --launch-profile http) &
api_pid=$!
trap 'kill $api_pid 2>/dev/null' EXIT
npm --prefix "$root/frontend" run dev
