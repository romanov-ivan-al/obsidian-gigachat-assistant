import { GigaChatSettings, GigaChatRequest, GigaChatResponse, DEFAULT_SETTINGS } from './Types'

export class GigaChatAPI {
  private settings: GigaChatSettings
  private authToken: string | null = null
  private tokenExpiresAt: number = 0

  constructor(settings: GigaChatSettings) {
    this.settings = { ...DEFAULT_SETTINGS, ...settings }
  }

  /**
   * Получаем или обновляем auth token через OAuth2
   */
  private async getAuthToken(): Promise<string> {
    // Проверяем кэш токена
    const now = Date.now()
    if (this.authToken && this.tokenExpiresAt > now) {
      return this.authToken
    }

    if (!this.settings.apiKey) {
      throw new Error('GigaChat API key is not set')
    }

    try {
      const response = await fetch(`${this.settings.endpoint}/auth/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Bearer ${this.settings.apiKey}`
        },
        body: new URLSearchParams({
          scope: 'GIGACHAT_API_PASSENGER'
        })
      })

      if (!response.ok) {
        throw new Error(`Failed to get auth token: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()
      this.authToken = data.access_token
      this.tokenExpiresAt = now + (data.expires_in * 1000) - 60000 // забираем на 1 мин раньше

      return this.authToken!
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Auth error: ${error.message}`)
      }
      throw new Error('Unknown auth error')
    }
  }

  /**
   * Отправляем запрос к GigaChat API
   */
  private async makeRequest(request: GigaChatRequest): Promise<GigaChatResponse> {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), this.settings.timeout)

    try {
      const authToken = await this.getAuthToken()

      const response = await fetch(`${this.settings.endpoint}/models`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(request),
        signal: controller.signal
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.message || `GigaChat API error: ${response.status}`)
      }

      return await response.json()
    } catch (error) {
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new Error('Request timeout. Please try again.')
        }
        throw error
      }
      throw new Error('An unknown error occurred')
    }
  }

  /**
   * Генерация текста по промпту
   */
  async completePrompt(prompt: string, systemPrompt?: string): Promise<string> {
    const messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }> = []

    if (systemPrompt) {
      messages.push({ role: 'system', content: systemPrompt })
    }

    messages.push({ role: 'user', content: prompt })

    const request: GigaChatRequest = {
      model: this.settings.model,
      messages,
      temperature: this.settings.temperature,
      max_tokens: this.settings.maxTokens
    }

    const response = await this.makeRequest(request)
    return response.choices[0].message.content
  }

  /**
   * Редактирование текста по инструкции
   */
  async editText(text: string, instruction: string): Promise<string> {
    const systemPrompt = `You are a helpful assistant that edits text according to user instructions. 
Please maintain the original language and format of the text, and only return the edited text content.`

    const prompt = `Edit the following text according to this instruction: "${instruction}"

Text to edit:
${text}`

    return await this.completePrompt(prompt, systemPrompt)
  }

  /**
   * Суммаризация текста
   */
  async summarizeText(text: string, maxLength?: number): Promise<string> {
    const systemPrompt = `You are a helpful assistant that summarizes text.
Provide a clear and concise summary of the given text. Maintain the original language.`

    const prompt = `Please summarize the following text:
${text}

${maxLength ? `Limit the summary to approximately ${maxLength} words.` : 'Keep the summary concise but informative.'}`

    return await this.completePrompt(prompt, systemPrompt)
  }

  /**
   * Улучшение текста
   */
  async improveText(text: string): Promise<string> {
    const prompt = `Please improve the following text, making it clearer, more professional, and more concise:

${text}

Provide only the improved text without any additional comments.`

    return await this.completePrompt(prompt)
  }

  /**
   * Обновление настроек
   */
  setSettings(settings: GigaChatSettings) {
    this.settings = { ...this.settings, ...settings }
  }

  getSettings(): GigaChatSettings {
    return this.settings
  }

  /**
   * Обновление API ключа (сбрасывает кэш токена)
   */
  async updateApiKey(newKey: string) {
    this.settings.apiKey = newKey
    this.authToken = null
    this.tokenExpiresAt = 0
  }
}
