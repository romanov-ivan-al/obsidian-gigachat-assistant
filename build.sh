#!/usr/bin/env bash
# build.sh — Сборка готового расширения для Obsidian
#
# Запуск:
#   chmod +x build.sh
#   ./build.sh
#
# Результат:
#   Папка build/ — готовое расширение для Obsidian
#
# Установка:
#   Скопируйте содержимое build/ в:
#   ~/.obsidian/plugins/obsidian-gigachat/

set -euo pipefail

echo "============================================"
echo "  Obsidian GigaChat — Сборка плагина"
echo "============================================"
echo ""

# 1. Проверка: установлены ли зависимости
if [ ! -d "node_modules" ]; then
  echo "❌ Папка node_modules не найдена."
  echo "   Сначала установите зависимости:"
  echo "     ./install.sh"
  exit 1
fi

# 2. Очистка старой сборки
if [ -d "build" ]; then
  echo "🗑  Очистка старой сборки..."
  rm -rf build
fi

# 3. Сборка через Vite
echo "🔨 Запуск сборки (TypeScript + Vite)..."
npm run build

if [ ! -d "dist" ]; then
  echo "❌ Сборка Vite провалилась: папка dist/ не создана."
  exit 1
fi

echo "✅ Vite-сборка завершена"
echo ""

# 4. Формирование финальной структуры плагина
echo "📁 Формирование структуры плагина..."

mkdir -p build

# Main JS
cp dist/main.js          build/

# Styles CSS
cp dist/style.css        build/styles.css

# Manifest (из репозитория, не из dist)
cp manifest.json         build/

echo "✅ Готовая структура:"
echo ""
echo "   build/"
echo "   ├── main.js        — скомпилированный код плагина"
echo "   ├── styles.css     — стили интерфейса"
echo "   └── manifest.json  — метаданные (id, name, version)"
echo ""

# 5. Копирование в Obsidian (опционально)
echo "============================================"
echo "  📦 Установка в Obsidian"
echo "============================================"
echo ""
echo "Плагин готов к установке."
echo ""

# Определяем путь к Obsidian плагинам
OBSIDIAN_PLUGINS_DIR="$HOME/.obsidian/plugins"

if [ -d "$OBSIDIAN_PLUGINS_DIR" ]; then
  echo "📁 Найдена папка Obsidian плагинов: $OBSIDIAN_PLUGINS_DIR"
  echo ""
  echo "Для установки выполните:"
  echo ""
  echo "  # Создаём папку плагина (если нет)"
  echo "  mkdir -p $OBSIDIAN_PLUGINS_DIR/obsidian-gigachat"
  echo ""
  echo "  # Копируем файлы"
  echo "  cp build/* $OBSIDIAN_PLUGINS_DIR/obsidian-gigachat/"
  echo ""
  echo "  # Или одной командой:"
  echo "  cp -r build/* $OBSIDIAN_PLUGINS_DIR/obsidian-gigachat/"
  echo ""
else
  echo "⚠️  Папка Obsidian плагинов не найдена по пути:"
  echo "    $OBSIDIAN_PLUGINS_DIR"
  echo ""
  echo "Выполните вручную:"
  echo ""
  echo "  cp build/* ПУТЬ_К_OBSIDIAN/.obsidian/plugins/obsidian-gigachat/"
  echo ""
fi

# 6. Информация о дальнейших действиях
echo "============================================"
echo "  ✅ Сборка завершена!"
echo "============================================"
echo ""
echo "После копирования файлов в Obsidian:"
echo ""
echo "  1. Откройте Obsidian"
echo "  2. Настройки → Сторонние плагины"
echo "  3. Нажмите «Обновить»"
echo "  4. Найдите GigaChat Assistant"
echo "  5. Включите переключатель"
echo "  6. В настройках плагина вставьте API ключ"
echo ""
