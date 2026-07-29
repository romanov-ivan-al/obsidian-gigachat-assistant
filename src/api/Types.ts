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
  apiKey: string
  model: string
  temperature: number
  maxTokens: number
  systemPrompt: string
  endpoint: string
  timeout: number
}

export const DEFAULT_SETTINGS: GigaChatSettings = {
  apiKey: '',
  model: 'gpt-4o',
  temperature: 0.7,
  maxTokens: 2000,
  systemPrompt: 'You are a helpful AI assistant.',
  endpoint: 'https://gigachat.devices.sberbank.ru/api/v1',
  timeout: 30000
}
