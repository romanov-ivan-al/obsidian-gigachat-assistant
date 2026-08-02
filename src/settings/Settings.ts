import { Modal, App, Setting, TextComponent, SliderComponent, TextAreaComponent } from 'obsidian'
import { GigaChatAPI } from '../api/Client'
import { DEFAULT_SETTINGS } from '../api/Types'

export interface PluginLike {
  settings: any
  saveSettings(): Promise<void>
  app: App
  api: GigaChatAPI | null
}

export class GigaChatSettingsPanel extends Modal {
  private plugin: PluginLike
  private credentialsInput: TextComponent | null = null
  private scopeInput: TextComponent | null = null
  private modelInput: TextComponent | null = null
  private tempSlider: SliderComponent | null = null
  private maxTokensInput: TextComponent | null = null
  private systemPromptInput: TextAreaComponent | null = null

  constructor(app: App, plugin: PluginLike) {
    super(app)
    this.plugin = plugin
    this.setTitle('GigaChat Settings')
  }

  onOpen() {
    const { contentEl } = this

    // Authorization key (Credentials)
    new Setting(contentEl)
      .setName('Authorization Key')
      .setDesc('Authorization key из портала developers.sber.ru (одно значение)')
      .addText(text => {
        this.credentialsInput = text
        text
          .setPlaceholder('Вставьте Authorization key...')
          .setValue(this.plugin.settings.credentials || '')
          .onChange(async (value) => {
            this.plugin.settings.credentials = value
            await this.plugin.saveSettings()
          })
        text.inputEl.type = 'password'
      })

    // Scope
    new Setting(contentEl)
      .setName('OAuth2 Scope')
      .setDesc('Скоуп (обычно GIGACHAT_API_PERS)')
      .addText(text => {
        this.scopeInput = text
        text
          .setPlaceholder('GIGACHAT_API_PERS')
          .setValue(this.plugin.settings.scope || DEFAULT_SETTINGS.scope)
          .onChange(async (value) => {
            this.plugin.settings.scope = value
            await this.plugin.saveSettings()
          })
      })

    // Model
    new Setting(contentEl)
      .setName('Model')
      .setDesc('Модель GigaChat')
      .addText(text => {
        this.modelInput = text
        text
          .setPlaceholder('GigaChat-3-Ultra')
          .setValue(this.plugin.settings.model || DEFAULT_SETTINGS.model)
          .onChange(async (value) => {
            this.plugin.settings.model = value
            await this.plugin.saveSettings()
          })
      })

    // Temperature
    new Setting(contentEl)
      .setName('Temperature')
      .setDesc('Случайность (0.0 — точный, 1.0 — креативный)')
      .addSlider(slider => {
        this.tempSlider = slider
        slider
          .setLimits(0, 1, 0.1)
          .setValue(this.plugin.settings.temperature || DEFAULT_SETTINGS.temperature)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.temperature = value
            await this.plugin.saveSettings()
          })
      })

    // Max Tokens
    new Setting(contentEl)
      .setName('Max Tokens')
      .setDesc('Максимальное количество токенов в ответе')
      .addText(text => {
        this.maxTokensInput = text
        text
          .setPlaceholder('2000')
          .setValue((this.plugin.settings.maxTokens || DEFAULT_SETTINGS.maxTokens).toString())
          .onChange(async (value) => {
            const num = parseInt(value)
            if (!isNaN(num) && num > 0) {
              this.plugin.settings.maxTokens = num
              await this.plugin.saveSettings()
            }
          })
      })

    // System Prompt
    new Setting(contentEl)
      .setName('System Prompt')
      .setDesc('Системная инструкция')
      .addTextArea(textArea => {
        this.systemPromptInput = textArea
        textArea
          .setPlaceholder('Ты — полезный ИИ-ассистент...')
          .setValue(this.plugin.settings.systemPrompt || '')
          .onChange(async (value) => {
            this.plugin.settings.systemPrompt = value
            await this.plugin.saveSettings()
          })
      })

    // Save button
    new Setting(contentEl)
      .addButton(btn => {
        btn
          .setButtonText('Save & Reload')
          .setCta()
          .onClick(async () => {
            await this.plugin.saveSettings()
            new Setting(contentEl).addToggle(t => {
              t.setValue(true)
              t.onChange(() => this.close())
            })
          })
      })
      .addButton(btn => {
        btn
          .setButtonText('Cancel')
          .onClick(() => this.close())
      })
  }

  onClose() {
    const { contentEl } = this
    contentEl.empty()
  }
}
