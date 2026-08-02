import { GigaChatSettings, GigaChatRequest, GigaChatResponse, DEFAULT_SETTINGS } from './Types'
import https from 'https'
import { URL } from 'url'

// Отключаем проверку сертификатов глобально
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'

// Создаём agent с отключённой проверкой
const agent = new https.Agent({ rejectUnauthorized: false })

export class GigaChatAPI {
  private settings: GigaChatSettings
  private authToken: string | null = null
  private tokenExpiresAt: number = 0

  constructor(settings: GigaChatSettings) {
    this.settings = { ...DEFAULT_SETTINGS, ...settings }
  }

  /**
   * HTTP запрос через https модуль Node.js
   */
  private async httpFetch(url: string, options: {
    method: string
    headers: Record<string, string>
    body?: string
  }): Promise<{ ok: boolean; status: number; statusText: string; text: () => Promise<string>; json: () => Promise<any> }> {
    return new Promise((resolve, reject) => {
      const parsedUrl = new URL(url)
      const requestOptions: https.RequestOptions = {
        hostname: parsedUrl.hostname,
        port: parsedUrl.port || 443,
        path: parsedUrl.pathname + parsedUrl.search,
        method: options.method,
        headers: options.headers,
        agent
      }

      const req = https.request(requestOptions, (res: https.IncomingMessage) => {
        const chunks: Buffer[] = []
        res.on('data', (chunk: Buffer) => chunks.push(chunk))
        res.on('end', () => {
          const body = Buffer.concat(chunks).toString('utf-8')
          resolve({
            ok: res.statusCode && res.statusCode >= 200 && res.statusCode < 300,
            status: res.statusCode || 0,
            statusText: res.statusMessage || '',
            text: () => Promise.resolve(body),
            json: () => Promise.resolve(JSON.parse(body))
          })
        })
        res.on('error', reject)
      })

      req.on('error', reject)

      if (options.body) {
        req.write(options.body)
      }
      req.end()
    })
  }

  /**
   * Получаем или обновляем auth token через OAuth2
   */
  private async getAuthToken(): Promise<string> {
    const now = Date.now()
    if (this.authToken && this.tokenExpiresAt > now) {
      return this.authToken
    }

    if (!this.settings.credentials) {
      throw new Error('GigaChat Authorization key не установлен. Откройте Settings.')
    }

    try {
      const rqUid = crypto.randomUUID()

      console.log('[GigaChat] OAuth2 request to:', this.settings.authEndpoint)
      console.log('[GigaChat] OAuth2 RqUID:', rqUid)
      console.log('[GigaChat] OAuth2 credentials (first 30):', this.settings.credentials.substring(0, 30) + '...')

      const response = await this.httpFetch(this.settings.authEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${this.settings.credentials}`,
          'Accept': 'application/json',
          'RqUID': rqUid
        },
        body: `scope=${encodeURIComponent(this.settings.scope)}`
      })

      console.log('[GigaChat] OAuth2 response status:', response.status)

      if (!response.ok) {
        const errorBody = await response.text().catch(() => '')
        console.error('[GigaChat] OAuth2 error body:', errorBody)
        throw new Error(`Failed to get auth token: ${response.status} ${response.statusText}. ${errorBody}`)
      }

      const data = await response.json()
      this.authToken = data.access_token
      this.tokenExpiresAt = now + (data.expires_in * 1000) - 60000

      console.log('[GigaChat] Token obtained successfully')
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
    try {
      const authToken = await this.getAuthToken()

      const response = await this.httpFetch(`${this.settings.endpoint}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
          'Accept': 'application/json'
        },
        body: JSON.stringify(request)
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.message || `GigaChat API error: ${response.status}`)
      }

      return await response.json()
    } catch (error) {
      if (error instanceof Error) {
        throw error
      }
      throw new Error('An unknown error occurred')
    }
  }

  async completePrompt(prompt: string, systemPrompt?: string): Promise<string> {
    const messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }> = []

    const effectiveSystemPrompt = systemPrompt || this.settings.systemPrompt
    if (effectiveSystemPrompt) {
      messages.push({ role: 'system', content: effectiveSystemPrompt })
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

  async editText(text: string, instruction: string): Promise<string> {
    const systemPrompt = `You are a helpful assistant that edits text according to user instructions. 
Please maintain the original language and format of the text, and only return the edited text content.`

    const prompt = `Edit the following text according to this instruction: "${instruction}"

Text to edit:
${text}`

    return await this.completePrompt(prompt, systemPrompt)
  }

  async summarizeText(text: string, maxLength?: number): Promise<string> {
    const systemPrompt = `You are a helpful assistant that summarizes text.
Provide a clear and concise summary of the given text. Maintain the original language.`

    const prompt = `Please summarize the following text:
${text}

${maxLength ? `Limit the summary to approximately ${maxLength} words.` : 'Keep the summary concise but informative.'}`

    return await this.completePrompt(prompt, systemPrompt)
  }

  async improveText(text: string): Promise<string> {
    const prompt = `Please improve the following text, making it clearer, more professional, and more concise:

${text}

Provide only the improved text without any additional comments.`

    return await this.completePrompt(prompt)
  }

  setSettings(settings: GigaChatSettings) {
    this.settings = { ...this.settings, ...settings }
  }

  getSettings(): GigaChatSettings {
    return this.settings
  }

  async updateCredentials(clientId: string, clientSecret: string) {
    this.settings.clientId = clientId
    this.settings.clientSecret = clientSecret
    this.authToken = null
    this.tokenExpiresAt = 0
  }
}
