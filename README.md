# Obsidian GigaChat Plugin

Плагин для Obsidian с интеграцией ИИ GigaChat — редактирование, суммирование и генерация текста прямо в заметках.

## 🏗️ Архитектура проекта

```
obsidian-gigachat-assistant/
├── src/
│   ├── api/              # Работа с GigaChat API
│   │   ├── Types.ts      # Типы данных (настройки, запросы, ответы)
│   │   └── Client.ts     # Клиент для OAuth2 и запросов к API
│   ├── ui/               # Интерфейс
│   │   └── Modal.ts      # Модальное окно с чатом
│   ├── settings/         # Настройки
│   │   └── Settings.ts   # Панель конфигурации
│   └── types/            # TypeScript декларации
├── main.ts               # Главный файл плагина (точка входа)
├── styles.css            # Стили интерфейса
├── manifest.json         # Метаданные плагина (id, name, version)
├── package.json          # Зависимости и скрипты
├── tsconfig.json         # Настройки TypeScript
├── vite.config.ts        # Конфигурация сборщика
├── install.sh            # Скрипт установки зависимостей
├── build.sh              # Скрипт сборки плагина
├── .gitignore            # Исключает node_modules и data.json
└── README.md             # Этот файл
```

## 🔄 Как работает плагин

```
┌──────────────────────────────────────────────────────┐
│                   Obsidian Editor                     │
│  ┌──────────────┐         ┌──────────────────┐       │
│  │  Note Text   │ ←─────> │  Selection/Text  │       │
│  └──────────────┘         └──────────────────┘       │
│                                      │               │
│                                      ▼               │
│  ┌──────────────────────────────────────────────┐    │
│  │           GigaChat Plugin                     │    │
│  │  ┌──────────┐    ┌────────────────┐         │    │
│  │  │ Modal UI │ ←> │ Settings Panel │         │    │
│  │  └──────────┘    └────────────────┘         │    │
│  │       │                                       │    │
│  │       ▼                                       │    │
│  │   ┌──────────┐                                │    │
│  │   │ API Client│                                │    │
│  │   └──────────┘                                │    │
│  │       │                                       │    │
│  │       ▼ (OAuth2 — обмен ключа на токен)      │    │
│  │   ┌──────────┐                                │    │
│  │   │ GigaChat │                                │    │
│  │   │  API     │                                │    │
│  │   └──────────┘                                │    │
│  └──────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────┘
```

## 🚀 Быстрый старт

### 1. Установка зависимостей

```bash
./install.sh
```

**Что делает скрипт:**
1. Проверяет Node.js ≥ 16 и npm
2. Удаляет старый `node_modules/`
3. Выполняет `npm install`

**Результат:** Папка `node_modules/` с зависимостями.

---

### 2. Сборка плагина

```bash
./build.sh
```

**Что делает скрипт:**
1. Проверяет `node_modules/`
2. Запускает `tsc` (TypeScript) → `vite build` (Vite)
3. Формирует папку `build/` со структурой Obsidian-плагина

**Результат:**

```
build/
├── main.js        — скомпилированный код (~13 KB)
├── styles.css     — стили интерфейса (~2.4 KB)
└── manifest.json  — метаданные плагина
```

**Установка в Obsidian:**
```bash
mkdir -p ~/.obsidian/plugins/obsidian-gigachat
cp build/* ~/.obsidian/plugins/obsidian-gigachat/
```

---

### 3. Запуск в режиме разработки

```bash
npm run dev
```

Режим с hot-reload — изменения в коде применяются автоматически.

---

### Полный рабочий процесс

```bash
# Один раз при настройке
./install.sh

# Перед каждой установкой в Obsidian
./build.sh

# Установка (если build.sh не сделал автоматически)
cp -r build/* ~/.obsidian/plugins/obsidian-gigachat/
```

---

## 🔑 Получение и настройка API-ключа

### Шаг 1: Регистрация на портале Сбера

1. Перейдите на **https://developers.sber.ru/**
2. Нажмите **«Войти»** → зарегистрируйтесь через SberID
3. Перейдите в **«Мои приложения»** → **«Создать приложение»**
4. Выберите тип **«GigaChat API»**

### Шаг 2: Получение ключей

Портал выдаст:
- **Client ID** — идентификатор приложения
- **Client Secret** — секретный ключ

### Шаг 3: Вставка ключа в плагин

**Через Obsidian:**
1. Откройте командную палитру (`Ctrl+P`)
2. Выберите `GigaChat Assistant: Open GigaChat Settings`
3. Вставьте `Client ID` или `Client Secret` в поле **API Key**
4. Нажмите **Save & Reload**

**Вручную** (для CI/CD):
```bash
# Создайте файл данных плагина
mkdir -p ~/.obsidian/plugins/obsidian-gigachat
cat > ~/.obsidian/plugins/obsidian-gigachat/data.json << 'EOF'
{
  "apiKey": "ВАШ_CLIENT_ID",
  "model": "gpt-4o",
  "temperature": 0.7,
  "maxTokens": 2000,
  "systemPrompt": "You are a helpful AI assistant."
}
EOF
```

---

## 🎯 Как использовать

### Открытие плагина

| Способ | Действие |
|--------|----------|
| Панель | Нажмите ✨ на боковой панели |
| Команды | `Ctrl+P` → `Open GigaChat Assistant` |
| Выделение | Выделите текст → `Ctrl+P` → `Edit selected text` |
| Настройки | `Ctrl+P` → `Open GigaChat Settings` |

### Взаимодействие с ИИ

1. Введите промпт
2. Выберите модель (gpt-4o, gpt-4, gpt-3.5-turbo и др.)
3. Нажмите **Generate**

### Кнопки

| Кнопка | Действие |
|--------|----------|
| **Generate** | Отправить запрос к GigaChat |
| **Copy** | Скопировать результат в буфер |
| **Apply** | Вставить результат в текущую заметку |
| **Clear** | Очистить поле ввода и результат |

### Доступные функции

| Функция | Описание |
|---------|----------|
| Генерация текста | Написание заметок, идей, ответов |
| Редактирование | Улучшение стиля, исправление ошибок |
| Суммаризация | Краткое изложение длинных текстов |
| Улучшение текста | Профессинализация, сокращение |

---

## 📁 Ключевые файлы

### `src/api/Client.ts` — Клиент API
- `completePrompt()` — генерация текста
- `editText()` — редактирование по инструкции
- `summarizeText()` — суммирование
- `improveText()` — улучшение текста
- OAuth2 авторизация (автоматическое получение токена)

### `src/ui/Modal.ts` — Модальное окно
- Поле ввода промпта
- Выбор модели
- Кнопки: Generate, Copy, Apply, Clear
- Отображение результата

### `src/settings/Settings.ts` — Панель настроек
- API Key
- Model (выпадающий список)
- Temperature (0.0 — 1.0)
- Max Tokens
- System Prompt

---

## 🛡️ Безопасность

**`data.json` НЕ должен попадать в Git!**
Он содержит API-ключ в открытом виде.

`.gitignore` уже защищает:
- `node_modules/` — зависимости
- `dist/`, `build/` — сборки
- `**/data.json` — настройки с ключами

---

## 🛠️ Технические детали

### Типы данных

```typescript
interface GigaChatSettings {
  apiKey: string        // Client ID / Secret
  model: string         // gpt-4o, gpt-4, gpt-3.5-turbo
  temperature: number   // 0.0 — 1.0
  maxTokens: number     // макс. токенов в ответе
  systemPrompt: string  // системная инструкция
  endpoint: string      // URL API
  timeout: number       // таймаут (мс)
}
```

### Структура API-запроса

```typescript
{
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer <oauth_token>'
  },
  body: {
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: 'You are a helpful AI...' },
      { role: 'user', content: 'Hello!' }
    ],
    temperature: 0.7,
    max_tokens: 2000
  }
}
```

---

## ❓ Решение проблем

| Проблема | Решение |
|----------|---------|
| `E-RESOLVE could not resolve` | Запустите `rm -rf node_modules package-lock.json && npm install` |
| `Module not found` | Проверьте что `node_modules/` существует (`./install.sh`) |
| `Plugin not found in Obsidian` | Обновите список плагинов: Настройки → Сторонние плагины → Обновить |
| `API key is not set` | Откройте Settings и вставьте ключ |
| `Failed to connect` | Проверьте интернет и правильность ключа |

---

## 📚 Ресурсы

- [Obsidian Plugin SDK](https://docs.obsidian.md/)
- [GigaChat API](https://developers.sber.ru/gigachat)
- [Vite](https://vitejs.dev/)
- [TypeScript](https://www.typescriptlang.org/)
