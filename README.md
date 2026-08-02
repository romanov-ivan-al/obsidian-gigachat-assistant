# Obsidian GigaChat Plugin

Плагин для Obsidian с интеграцией ИИ GigaChat — генерация, редактирование, суммаризация и улучшение текста прямо в заметках.

## 🏗️ Архитектура проекта

```
obsidian-gigachat-assistant/
├── src/
│   ├── api/              # Работа с GigaChat API
│   │   ├── Types.ts      # Типы данных (настройки, запросы, ответы)
│   │   ├── Client.ts     # Клиент для OAuth2 и HTTP-запросов к API
│   │   └── index.ts      # Barrel export
│   ├── ui/               # Интерфейс пользователя
│   │   ├── Modal.ts      # Модальное окно с чатом
│   │   └── index.ts      # Barrel export
│   ├── settings/         # Панель настроек
│   │   ├── Settings.ts   # GigaChatSettingsPanel
│   │   └── index.ts      # Barrel export
│   └── types/            # TypeScript декларации
│       ├── obsidian.d.ts # Расширение интерфейсов Obsidian
│       └── index.ts      # Barrel export
├── main.ts               # Главный файл плагина (точка входа)
├── styles.css            # Стили интерфейса
├── manifest.json         # Метаданные плагина (id, name, version, author)
├── package.json          # Зависимости и скрипты
├── tsconfig.json         # Настройки TypeScript
├── vite.config.ts        # Конфигурация сборщика Vite
├── install.sh            # Скрипт установки зависимостей
├── build.sh              # Скрипт сборки плагина
├── .gitignore            # Исключает node_modules, dist, build, data.json
└── README.md             # Этот файл
```

## 🔄 Как работает плагин

```
┌──────────────────────────────────────────────────────────────┐
│                    Obsidian Editor                             │
│  ┌──────────────┐         ┌──────────────────┐                │
│  │  Note Text   │ ←─────> │  Selection/Text  │                │
│  └──────────────┘         └──────────────────┘                │
│                                 │                              │
│                                 ▼                              │
│  ┌────────────────────────────────────────────────────┐       │
│  │           GigaChat Plugin                           │       │
│  │  ┌──────────┐    ┌────────────────┐                │       │
│  │  │ Modal UI │ ←> │ Settings Panel │                │       │
│  │  └──────────┘    └────────────────┘                │       │
│  │       │                                             │       │
│  │       ▼                                             │       │
│  │   ┌──────────────┐                                  │       │
│  │   │  API Client   │                                  │       │
│  │   └──────────────┘                                  │       │
│  │       │                                             │       │
│  │       ├─ OAuth2 → ngw.devices.sberbank.ru           │       │
│  │       │   (обмен ClientID:Secret на Bearer токен)   │       │
│  │       │                                             │       │
│  │       ▼                                             │       │
│  │   ┌──────────────┐                                  │       │
│  │   │  GigaChat API │                                  │       │
│  │   │  api.giga.chat │                                  │       │
│  │   └──────────────┘                                  │       │
│  └────────────────────────────────────────────────────┘       │
└──────────────────────────────────────────────────────────────┘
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
3. Копирует `dist/main.js`, `dist/style.css`, `manifest.json` в `build/`
4. Формирует папку `build/` со структурой Obsidian-плагина

**Результат:**

```
build/
├── main.js        — скомпилированный код
├── styles.css     — стили интерфейса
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

**Скомбинируйте их:**
```bash
echo -n "CLIENT_ID:CLIENT_SECRET" | base64
```

Полученная строка — значение для поля **Authorization Key** в настройках плагина.

### Шаг 3: Вставка ключа в плагин

**Через Obsidian:**
1. Откройте командную палитру (`Ctrl+P`)
2. Выберите `GigaChat Assistant: Open GigaChat Settings`
3. Вставьте Base64-encoded `ClientID:ClientSecret` в поле **Authorization Key**
4. Настройте модель, temperature, max tokens, system prompt
5. Настройки сохраняются автоматически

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
2. Выберите модель (см. ниже)
3. Нажмите **Generate**

### Доступные модели

| Модель | Описание |
|--------|----------|
| `GigaChat-3-Ultra` | Флагманская модель (по умолчанию) |
| `GigaChat-2-Max` | Мощная модель для сложных задач |
| `GigaChat-2-Pro` | Сбалансированная производительность |
| `GigaChat-2-Lite` | Быстрая и лёгкая модель |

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
| Улучшение текста | Профессионализация, сокращение |

---

## 📁 Ключевые файлы

### `main.ts` — Точка входа плагина
- Расширяет Obsidian `Plugin`
- Отключает проверку TLS (для работы с Sber CA)
- Регистрирует 3 команды и иконку на панели
- Управляет загрузкой/сохранением настроек
- Мигрирует устаревшие `endpoint` при загрузке

### `src/api/Client.ts` — Клиент API
- `completePrompt()` — генерация текста
- `editText()` — редактирование по инструкции
- `summarizeText()` — суммирование
- `improveText()` — улучшение текста
- `getAuthToken()` — OAuth2 авторизация (POST к `ngw.devices.sberbank.ru:9443/api/v2/oauth`)
- Кэширование токена с автоматическим обновлением

### `src/api/Types.ts` — Типы данных
- `GigaChatSettings` — настройки плагина
- `GigaChatRequest` — структура запроса к API
- `GigaChatResponse` — структура ответа API
- `DEFAULT_SETTINGS` — настройки по умолчанию

### `src/ui/Modal.ts` — Модальное окно
- Поле ввода промпта
- Выбор модели (dropdown)
- Кнопки: Generate, Copy, Apply, Clear
- Предзаполнение при вызове из выделения текста
- Состояния загрузки, ошибки, успеха

### `src/settings/Settings.ts` — Панель настроек
- Authorization Key (защищённое поле ввода)
- OAuth2 Scope
- Model (выпадающий список)
- Temperature (слайдер 0.0–1.0)
- Max Tokens
- System Prompt
- Автосохранение при каждом изменении

### `src/types/obsidian.d.ts` — Декларации
- Расширение `App` интерфейса Obsidian
- Определение `GigaChatPluginApi`

### `styles.css` — Стили
- CSS-переменные темы Obsidian
- Стили модального окна, полей ввода, кнопок
- Анимация спиннера загрузки

---

## 🛡️ Безопасность

**`data.json` НЕ должен попадать в Git!**
Он содержит API-ключи в открытом виде.

`.gitignore` уже защищает:
- `node_modules/` — зависимости
- `dist/`, `build/` — сборки
- `.obsidian/plugins/obsidian-gigachat/data.json` — настройки с ключами
- `*.log`, `.DS_Store`, `Thumbs.db`

---

## 🛠️ Технические детали

### Типы данных

```typescript
interface GigaChatSettings {
  apiKey: string         // Base64(ClientID:ClientSecret)
  authEndpoint: string   // URL OAuth2 (ngw.devices.sberbank.ru)
  endpoint: string       // URL GigaChat API
  scope: string          // OAuth2 scope (GIGACHAT_API_PERS)
  model: string          // GigaChat-3-Ultra, GigaChat-2-Max, ...
  temperature: number    // 0.0 — 1.0
  maxTokens: number      // макс. токенов в ответе
  systemPrompt: string   // системная инструкция
  timeout: number        // таймаут запроса (мс)
}

interface GigaChatRequest {
  model: string
  messages: Array<{ role: string; content: string }>
  temperature?: number
  max_tokens?: number
  stream?: boolean
}

interface GigaChatResponse {
  id: string
  choices: Array<{
    message: { role: string; content: string }
    finish_reason: string
  }>
  usage: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}
```

### OAuth2 поток аутентификации

```
┌──────────┐     POST /api/v2/oauth      ┌──────────────────────────┐
│ Plugin   │ ──────────────────────────> │ ngw.devices.sberbank.ru │
│          │   RqUID, Auth: Basic,       │                         │
│          │   scope=GIGACHAT_API_PERS   │                         │
│          │ <────────────────────────── │ access_token + expires_in│
└──────────┘                             └──────────────────────────┘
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
    model: 'GigaChat-3-Ultra',
    messages: [
      { role: 'system', content: 'Вы полезный ИИ-ассистент.' },
      { role: 'user', content: 'Привет!' }
    ],
    temperature: 0.7,
    max_tokens: 2000
  }
}
```

### Зависимости

| Категория | Пакет | Версия |
|-----------|-------|--------|
| Runtime | `node-fetch` | ^2.7.0 |
| Peer | `obsidian` | ^1.4.0 |
| Dev | `typescript` | ^5.0.0 |
| Dev | `vite` | ^5.0.0 |
| Dev | `@types/node` | ^18.0.0 |
| Dev | `@types/node-fetch` | ^2.6.13 |
| Dev | `eslint` + `@typescript-eslint/*` | ^6.0.0 |
| Dev | `tslib` | ^2.6.0 |

### NPM скрипты

| Команда | Описание |
|---------|----------|
| `npm run dev` | В режиме разработки (Vite watch) |
| `npm run build` | Сборка: `tsc && vite build` |
| `npm run lint` | Линтинг: `eslint . --ext .ts,.tsx` |
| `npm run typecheck` | Проверка типов: `tsc --noEmit` |

---

## ❓ Решение проблем

| Проблема | Решение |
|----------|---------|
| `E-RESOLVE could not resolve` | `rm -rf node_modules package-lock.json && npm install` |
| `Module not found` | Запустите `./install.sh` для восстановления зависимостей |
| `Plugin not found in Obsidian` | Обновите список плагинов: Настройки → Сторонние плагины → Обновить |
| `API key is not set` | Откройте Settings и вставьте Base64-encoded ключ |
| `Failed to connect` | Проверьте интернет и правильность ключа |
| Ошибки TLS/SSL | Плагин автоматически отключает проверку сертификатов |

---

## 📚 Ресурсы

- [Obsidian Plugin SDK](https://docs.obsidian.md/)
- [GigaChat API](https://developers.sber.ru/gigachat)
- [Vite](https://vitejs.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [Sber Developers](https://developers.sber.ru/)
