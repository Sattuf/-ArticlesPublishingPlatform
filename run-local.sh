#!/usr/bin/env bash
# Runs the app locally on macOS/Linux: API on http://localhost:5001, site on http://localhost:5173.
# Needs only the .NET 10 SDK and Node.js. Without DB_CONNECTION the API uses a local SQLite file.
# The Gemini API key is asked for once and kept in gemini.env (ignored by git, never committed).
set -e
root="$(cd "$(dirname "$0")" && pwd)"
key_file="$root/gemini.env"

if [ ! -f "$key_file" ]; then
  echo
  echo "Gemini API key (from https://aistudio.google.com/apikey)."
  echo "Press Enter without a key to use the built-in local summarizer instead."
  read -r -p "GEMINI_API_KEY: " key
  key="$(echo "$key" | tr -d '[:space:]')"
  if [ -n "$key" ]; then
    echo "GEMINI_API_KEY=$key" > "$key_file"
    echo "Saved to gemini.env. Delete that file to change the key."
  fi
fi

if [ -f "$key_file" ]; then
  GEMINI_API_KEY="$(grep -E '^\s*GEMINI_API_KEY\s*=' "$key_file" | head -1 | cut -d= -f2- | tr -d '[:space:]"')"
  export GEMINI_API_KEY
fi
[ -n "$GEMINI_API_KEY" ] && echo "AI summaries: Gemini" || echo "AI summaries: local (no Gemini key)"

[ -d "$root/frontend/node_modules" ] || npm --prefix "$root/frontend" ci

(cd "$root/backend/ArticlesApp.API" && dotnet run --launch-profile http) &
api_pid=$!
trap 'kill $api_pid 2>/dev/null' EXIT
npm --prefix "$root/frontend" run dev
