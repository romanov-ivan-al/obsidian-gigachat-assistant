import { Modal, App, Setting, TextAreaComponent, DropdownComponent, ButtonComponent } from 'obsidian'
import { GigaChatAPI } from '../api/Client'
import { DEFAULT_SETTINGS } from '../api/Types'
import type { GigaChatSettings } from '../api/Types'

export interface ModalOptions {
  selection?: string
  fullText?: string
  fileName?: string
  defaultPrompt?: string
}

export class GigaChatModal extends Modal {
  private settings: GigaChatSettings
  private options: ModalOptions
  private promptInput: TextAreaComponent | null = null
  private resultEl: HTMLDivElement | null = null
  private isProcessing = false
  private saveSettingsFn?: () => Promise<void>
  
  // Для работы с полной заметкой
  private fullText: string = ''
  private fileName: string = ''
  private noteContainerEl: HTMLDivElement | null = null
  private noteExpanded = false
  private needsReplacement = false
  private confirmReplaceEl: HTMLDivElement | null = null

  constructor(app: App, settings: GigaChatSettings, options: ModalOptions = {}, saveSettingsFn?: () => Promise<void>) {
    super(app)
    this.settings = settings
    this.options = options
    this.saveSettingsFn = saveSettingsFn
    this.fullText = options.fullText || ''
    this.fileName = options.fileName || ''
    this.needsReplacement = !!options.fullText
  }

  onOpen() {
    const { contentEl } = this

    this.setTitle(this.needsReplacement && this.fileName ? `GigaChat — ${this.fileName}` : 'GigaChat Assistant')

    // Предупреждение о замене заметки
    if (this.needsReplacement) {
      const warningEl = contentEl.createDiv({ 
        cls: 'gigachat-warning', 
        text: '⚠️ Весь текст активной заметки будет заменён результатом.' 
      })
      warningEl.style.color = 'var(--text-warning)'
      warningEl.style.border = '1px solid var(--text-warning)'
      warningEl.style.padding = '8px 12px'
      warningEl.style.borderRadius = '4px'
      warningEl.style.marginBottom = '12px'
      warningEl.style.fontSize = '0.9em'
    }

    // Блок с текстом заметки
    if (this.fullText) {
      this.noteContainerEl = contentEl.createDiv({ cls: 'gigachat-note-preview' })
      
      const toggleEl = this.noteContainerEl.createEl('button', { 
        text: `📄 Показать текст заметки (${this.fullText.length} символов)` 
      })
      toggleEl.style.width = '100%'
      toggleEl.style.padding = '8px'
      toggleEl.style.cursor = 'pointer'
      toggleEl.style.marginBottom = '8px'
      toggleEl.style.borderRadius = '4px'
      toggleEl.style.border = '1px solid var(--border-normal)'
      toggleEl.style.background = 'var(--background-secondary)'
      toggleEl.addEventListener('click', () => this.toggleNotePreview())

      this.noteExpanded = false
    }

    // Prompt section
    new Setting(contentEl)
      .setName('Prompt')
      .addTextArea(textArea => {
        this.promptInput = textArea
        textArea
          .setPlaceholder(this.needsReplacement ? 'Введите инструкцию, как изменить заметку...' : 'Enter your prompt here...')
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
    
    // Подсказка для Apply
    if (this.needsReplacement) {
      const hintEl = contentEl.createEl('div', { 
        text: 'Apply заменит весь текст заметки на результат',
        cls: 'gigachat-hint'
      })
      hintEl.style.fontSize = '0.85em'
      hintEl.style.color = 'var(--text-muted)'
      hintEl.style.marginBottom = '8px'
    }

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
    } else if (this.needsReplacement) {
      this.promptInput?.setValue('Улучши текст, сделай его более структурированным и профессиональным')
    }
  }

  private toggleNotePreview() {
    if (!this.noteContainerEl) return

      if (this.noteExpanded) {
      // Скрыть
      const previewEl = this.noteContainerEl.querySelector('.gigachat-note-text')
      if (previewEl?.parentElement) {
        previewEl.parentElement.removeChild(previewEl)
      }
      const toggleEl = this.noteContainerEl.querySelector('button')
      toggleEl!.textContent = '📄 Показать текст заметки'
      this.noteExpanded = false
    } else {
      // Показать
      const previewEl = this.noteContainerEl.createEl('div', { 
        cls: 'gigachat-note-text', 
        text: this.fullText 
      })
      previewEl.style.maxHeight = '400px'
      previewEl.style.overflow = 'auto'
      previewEl.style.padding = '10px'
      previewEl.style.border = '1px solid var(--border-normal)'
      previewEl.style.borderRadius = '4px'
      previewEl.style.background = 'var(--background-primary)'
      previewEl.style.whiteSpace = 'pre-wrap'
      previewEl.style.wordBreak = 'break-word'
      previewEl.style.fontFamily = 'var(--font-monospace)'
      previewEl.style.fontSize = '0.85em'
      previewEl.style.marginBottom = '8px'

      const toggleEl = this.noteContainerEl.querySelector('button')
      toggleEl!.textContent = '📄 Скрыть текст заметки'
      this.noteExpanded = true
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
      
      let finalPrompt = prompt
      if (this.fullText) {
        // Добавляем контекст полной заметки к запросу
        finalPrompt = `${prompt}\n\nТекст заметки для изменения:\n${this.fullText}`
      }
      
      const result = await api.completePrompt(finalPrompt)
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

    if (this.needsReplacement && this.fullText) {
      // Полная замена заметки — показываем подтверждение
      this.showConfirmReplace(text)
      return
    }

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

  private showConfirmReplace(newText: string) {
    // Закрываем текущее модальное окно и показываем диалог подтверждения
    const confirmEl = this.contentEl.createDiv({ cls: 'gigachat-confirm' })
    
    const titleEl = confirmEl.createEl('h3', { text: '⚠️ Заменить текст заметки?' })
    titleEl.style.marginTop = '0'
    titleEl.style.color = 'var(--text-warning)'

    const descEl = confirmEl.createEl('p', { 
      text: `Весь текст текущей заметки "${this.fileName}" будет заменён результатом GigaChat.` 
    })
    descEl.style.marginBottom = '10px'
    descEl.style.fontSize = '0.95em'

    // Разница в объёме
    const diffEl = confirmEl.createEl('div')
    diffEl.style.fontSize = '0.85em'
    diffEl.style.color = 'var(--text-muted)'
    diffEl.style.marginBottom = '12px'
    diffEl.innerHTML = `
      <div>Текущий объём: <strong>${this.fullText.length}</strong> символов, <strong>${this.fullText.split('\n').length}</strong> строк</div>
      <div>Новый объём: <strong>${newText.length}</strong> символов, <strong>${newText.split('\n').length}</strong> строк</div>
    `

    // Превью нового текста
    const previewEl = confirmEl.createEl('div', { text: newText })
    previewEl.style.maxHeight = '200px'
    previewEl.style.overflow = 'auto'
    previewEl.style.padding = '10px'
    previewEl.style.border = '1px solid var(--border-normal)'
    previewEl.style.borderRadius = '4px'
    previewEl.style.background = 'var(--background-primary)'
    previewEl.style.whiteSpace = 'pre-wrap'
    previewEl.style.wordBreak = 'break-word'
    previewEl.style.fontFamily = 'var(--font-monospace)'
    previewEl.style.fontSize = '0.85em'
    previewEl.style.marginBottom = '15px'

    // Кнопки
    const btnContainer = confirmEl.createEl('div')
    btnContainer.style.display = 'flex'
    btnContainer.style.gap = '10px'

    const cancelBtn = btnContainer.createEl('button', { text: 'Отмена' })
    cancelBtn.style.flex = '1'
    cancelBtn.style.padding = '10px'
    cancelBtn.style.borderRadius = '4px'
    cancelBtn.style.border = '1px solid var(--border-normal)'
    cancelBtn.style.background = 'var(--background-secondary)'
    cancelBtn.style.cursor = 'pointer'
    cancelBtn.addEventListener('click', () => this.close())

    const confirmBtn = btnContainer.createEl('button', { text: '✓ Заменить заметку' })
    confirmBtn.style.flex = '1'
    confirmBtn.style.padding = '10px'
    confirmBtn.style.borderRadius = '4px'
    confirmBtn.style.border = '1px solid var(--text-success)'
    confirmBtn.style.background = 'var(--interactive-success)'
    confirmBtn.style.color = '#fff'
    confirmBtn.style.cursor = 'pointer'
    confirmBtn.addEventListener('click', async () => {
      this.executeReplace(newText)
    })
  }

  private async executeReplace(newText: string) {
    try {
      // Получаем active leaf и editor
      const activeLeaf = this.app.workspace.activeLeaf
      if (!activeLeaf) {
        this.showResult('No active editor found', 'error')
        return
      }

      // Пытаемся получить editor через view
      const view = (activeLeaf as any).view
      const editor = view?.editor
      
      // Получаем текущий файл через workspace
      const file = this.app.workspace.getActiveFile()
      
      if (file && file.path && file.name) {
        // For Markdown/TFile — используем Vault для сохранения
        // Заменяем весь текст
        await this.app.vault.modify(file as any, newText)
        const fileName = file.basename
        console.log(`[GigaChat] Note "${fileName}" replaced successfully`)
        this.showResult(`✓ Заметка "${fileName}" обновлена (${newText.length} символов)`, 'success')
        this.close()
      } else {
        // Fallback: редактирование через editor (если доступен)
        if (editor) {
          editor.setValue(newText)
          this.showResult('✓ Текст заменён', 'success')
          this.close()
        } else {
          this.showResult('❌ Cannot access editor or file', 'error')
        }
      }
    } catch (error) {
      console.error('[GigaChat] Error replacing note:', error)
      const message = error instanceof Error ? error.message : 'Failed to replace note'
      this.showResult(`❌ ${message}`, 'error')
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
