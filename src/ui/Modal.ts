import { Modal, App, Setting, TextAreaComponent, DropdownComponent, ButtonComponent } from 'obsidian'
import { GigaChatAPI } from '../api/Client'
import { DEFAULT_SETTINGS } from '../api/Types'
import type { GigaChatSettings } from '../api/Types'

export interface ModalOptions {
  selection?: string
  defaultPrompt?: string
}

export class GigaChatModal extends Modal {
  private settings: GigaChatSettings
  private options: ModalOptions
  private promptInput: TextAreaComponent | null = null
  private resultEl: HTMLDivElement | null = null
  private isProcessing = false
  private saveSettingsFn?: () => Promise<void>

  constructor(app: App, settings: GigaChatSettings, options: ModalOptions = {}, saveSettingsFn?: () => Promise<void>) {
    super(app)
    this.settings = settings
    this.options = options
    this.saveSettingsFn = saveSettingsFn
  }

  onOpen() {
    const { contentEl } = this

    this.setTitle('GigaChat Assistant')

    // Prompt section
    new Setting(contentEl)
      .setName('Prompt')
      .addTextArea(textArea => {
        this.promptInput = textArea
        textArea
          .setPlaceholder('Enter your prompt here...')
          .onChange(() => {})
        textArea.inputEl.rows = 5
        textArea.inputEl.style.width = '100%'
      })

    // Model dropdown
    new Setting(contentEl)
      .setName('Model')
      .addDropdown(dropdown => {
        const models = ['GigaChat-3-Ultra', 'GigaChat-2-Max', 'GigaChat-2-Pro', 'GigaChat-2-Lite']
        models.forEach(model => {
          dropdown.addOption(model, model)
        })
        dropdown.setValue(this.settings.model || DEFAULT_SETTINGS.model)
        dropdown.onChange(async (value) => {
          this.settings.model = value
          if (this.saveSettingsFn) {
            await this.saveSettingsFn()
          }
        })
      })

    // Result section
    this.resultEl = contentEl.createDiv({ cls: 'gigachat-result' })

    // Buttons
    new Setting(contentEl)
      .addButton(btn => btn.setButtonText('Generate').setCta().onClick(() => this.handleGenerate()))
      .addButton(btn => btn.setButtonText('Copy').onClick(() => this.handleCopy()))
      .addButton(btn => btn.setButtonText('Apply').onClick(() => this.handleApply()))
      .addButton(btn => btn.setButtonText('Clear').onClick(() => this.handleClear()))

    // Pre-fill prompt if there's a selection
    if (this.options.defaultPrompt) {
      this.promptInput?.setValue(this.options.defaultPrompt)
    } else if (this.options.selection) {
      this.promptInput?.setValue(`Please edit the following text:\n\n${this.options.selection}`)
    }
  }

  private async handleGenerate() {
    if (this.isProcessing) return

    if (!this.settings.credentials) {
      this.showResult('Error: Authorization key не установлен. Откройте Settings.', 'error')
      return
    }

    const prompt = this.promptInput?.getValue()
    if (!prompt?.trim()) {
      this.showResult('Please enter a prompt', 'error')
      return
    }

    this.isProcessing = true
    this.showResult('⏳ Sending request to GigaChat...', 'loading')

    try {
      const api = new GigaChatAPI(this.settings)
      console.log('[GigaChat] Sending request...')
      const result = await api.completePrompt(prompt)
      console.log('[GigaChat] Response received:', result)
      this.showResult(result, 'success')
    } catch (error) {
      console.error('[GigaChat] Error:', error)
      const message = error instanceof Error ? error.message : 'Unknown error'
      this.showResult(`❌ Error: ${message}`, 'error')
    } finally {
      this.isProcessing = false
    }
  }

  private handleCopy() {
    const text = this.resultEl?.textContent || ''
    if (text) {
      navigator.clipboard.writeText(text)
      this.showResult('✓ Copied to clipboard!', 'success')
    }
  }

  private async handleApply() {
    const text = this.resultEl?.textContent || ''
    if (!text) return

    const activeLeaf = this.app.workspace.activeLeaf
    if (!activeLeaf || !('editor' in activeLeaf.view)) {
      this.showResult('No active editor found', 'error')
      return
    }

    const editor = (activeLeaf.view as any).editor
    
    try {
      if (this.options.selection) {
        editor.replaceSelection(text)
      } else {
        editor.replaceRange(text, editor.getCursor())
      }
      this.close()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to apply'
      this.showResult(message, 'error')
    }
  }

  private handleClear() {
    this.promptInput?.setValue('')
    if (this.resultEl) {
      this.resultEl.textContent = ''
      this.resultEl.removeClass('success')
      this.resultEl.removeClass('error')
      this.resultEl.removeClass('loading')
    }
  }

  private showResult(text: string, type: 'success' | 'error' | 'loading') {
    if (!this.resultEl) return

    this.resultEl.textContent = ''
    this.resultEl.removeClass('success')
    this.resultEl.removeClass('error')
    this.resultEl.removeClass('loading')
    this.resultEl.addClass(type)

    const el = this.resultEl.createEl('div', { text })
    
    if (type === 'error') {
      el.style.color = 'var(--text-error)'
      el.style.border = '1px solid var(--text-error)'
      el.style.padding = '10px'
      el.style.borderRadius = '4px'
      el.style.marginTop = '10px'
    } else if (type === 'success') {
      el.style.color = 'var(--text-success)'
      el.style.marginTop = '10px'
    }
  }

  onClose() {
    const { contentEl } = this
    contentEl.empty()
  }
}
