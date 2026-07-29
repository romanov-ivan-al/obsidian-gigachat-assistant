#!/usr/bin/env bash
# install.sh — Установка всех зависимостей
#
# Запуск:
#   chmod +x install.sh
#   ./install.sh

set -euo pipefail

echo "============================================"
echo "  Obsidian GigaChat — Установка зависимостей"
echo "============================================"
echo ""

# 1. Проверка Node.js
if ! command -v node &> /dev/null; then
  echo "❌ Node.js не найден!"
  echo ""
  echo "Установите его в WSL:"
  echo "  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -"
  echo "  sudo apt install -y nodejs"
  exit 1
fi

NODE_VER=$(node -v)
NODE_MAJOR=$(node -v | cut -d. -f1 | tr -d 'v')

if [ "$NODE_MAJOR" -lt 16 ]; then
  echo "❌ Требуется Node.js >= 16 (найдена: $NODE_VER)"
  exit 1
fi

echo "✅ Node.js $NODE_VER"

# 2. Проверка npm
if ! command -v npm &> /dev/null; then
  echo "❌ npm не найден!"
  exit 1
fi

echo "✅ npm $(npm -v)"
echo ""

# 3. Установка зависимостей
echo "📦 Установка npm-пакетов..."
echo ""

if [ ! -f "package.json" ]; then
  echo "❌ package.json не найден в текущей директории!"
  exit 1
fi

if [ -d "node_modules" ]; then
  echo "⚠️  node_modules уже существует. Переустанавливаем..."
  rm -rf node_modules
fi

npm install

echo ""
echo "============================================"
echo "  ✅ Установка завершена успешно!"
echo "============================================"
echo ""
echo "Следующие шаги:"
echo "  1. ./build.sh        — собрать готовый плагин"
echo "  2. npm run dev        — режим разработки"
echo ""
