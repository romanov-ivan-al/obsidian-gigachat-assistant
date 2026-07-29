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
  private apiKeyInput: TextComponent | null = null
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

    // API Key
    new Setting(contentEl)
      .setName('API Key')
      .setDesc('Enter your GigaChat API key (Client ID or Token)')
      .addText(text => {
        this.apiKeyInput = text
        text
          .setPlaceholder('Enter API key...')
          .setValue(this.plugin.settings.apiKey || '')
          .onChange(async (value) => {
            this.plugin.settings.apiKey = value
            await this.plugin.saveSettings()
          })
      })

    // Model
    new Setting(contentEl)
      .setName('Model')
      .setDesc('AI model to use for requests')
      .addText(text => {
        this.modelInput = text
        text
          .setPlaceholder('gpt-4o')
          .setValue(this.plugin.settings.model || DEFAULT_SETTINGS.model)
          .onChange(async (value) => {
            this.plugin.settings.model = value
            await this.plugin.saveSettings()
          })
      })

    // Temperature
    new Setting(contentEl)
      .setName('Temperature')
      .setDesc('Controls randomness (0.0 = deterministic, 1.0 = creative)')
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
      .setDesc('Maximum number of tokens in response')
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
      .setDesc('Default system prompt for all requests')
      .addTextArea(textArea => {
        this.systemPromptInput = textArea
        textArea
          .setPlaceholder('You are a helpful AI assistant...')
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
