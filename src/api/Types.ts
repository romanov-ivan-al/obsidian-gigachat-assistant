export interface GigaChatRequest {
  model: string
  messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>
  temperature?: number
  max_tokens?: number
  stream?: boolean
}

export interface GigaChatResponse {
  id: string
  choices: Array<{
    message: {
      role: string
      content: string
    }
    finish_reason: string
  }>
  created: number
  model: string
  usage: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

export interface GigaChatSettings {
  credentials: string       // Authorization key из developers.sber.ru (один ключ)
  model: string
  temperature: number
  maxTokens: number
  systemPrompt: string
  endpoint: string          // Базовый URL API (для чата)
  authEndpoint: string      // URL для получения токена
  scope: string             // OAuth2 scope для GigaChat
  timeout: number
}

export const DEFAULT_SETTINGS: GigaChatSettings = {
  credentials: '',
  model: 'GigaChat-3-Ultra',
  temperature: 0.7,
  maxTokens: 2000,
  systemPrompt: 'Ты — полезный ИИ-ассистент.',
  endpoint: 'https://api.giga.chat/v1',
  authEndpoint: 'https://ngw.devices.sberbank.ru:9443/api/v2/oauth',
  scope: 'GIGACHAT_API_PERS',
  timeout: 30000
}
