import { Modal, App, Setting, TextAreaComponent, DropdownComponent, ButtonComponent } from 'obsidian'
import { GigaChatAPI } from '../api/Client'
import { DEFAULT_SETTINGS } from '../api/Types'

export interface ModalOptions {
  selection?: string
  defaultPrompt?: string
}

export class GigaChatModal extends Modal {
  private api: GigaChatAPI | null
  private options: ModalOptions
  private promptInput: TextAreaComponent | null = null
  private resultEl: HTMLDivElement | null = null
  private isProcessing = false

  constructor(app: App, api: GigaChatAPI | null, options: ModalOptions = {}) {
    super(app)
    this.api = api
    this.options = options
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
        const models = ['gpt-4o', 'gpt-4', 'gpt-3.5-turbo', 'claude-3-opus', 'claude-3-sonnet']
        models.forEach(model => {
          dropdown.addOption(model, model)
        })
        dropdown.setValue(DEFAULT_SETTINGS.model)
        dropdown.onChange(() => {})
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
    if (this.isProcessing || !this.api) return

    const prompt = this.promptInput?.getValue()
    if (!prompt?.trim()) {
      this.showResult('Please enter a prompt', 'error')
      return
    }

    this.isProcessing = true
    this.showResult('Processing...', 'loading')

    try {
      const result = await this.api.completePrompt(prompt)
      this.showResult(result, 'success')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error'
      this.showResult(`Error: ${message}`, 'error')
    } finally {
      this.isProcessing = false
    }
  }

  private handleCopy() {
    const text = this.resultEl?.textContent || ''
    if (text) {
      navigator.clipboard.writeText(text)
      this.showResult('Copied to clipboard!', 'success')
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
      this.resultEl.removeClass('success error loading')
    }
  }

  private showResult(text: string, type: 'success' | 'error' | 'loading') {
    if (!this.resultEl) return

    this.resultEl.textContent = ''
    this.resultEl.removeClass('success error loading')
    this.resultEl.addClass(type)

    if (type === 'loading') {
      this.resultEl.createEl('span', { text })
    } else {
      this.resultEl.createEl('div', { text })
    }
  }

  onClose() {
    const { contentEl } = this
    contentEl.empty()
  }
}
