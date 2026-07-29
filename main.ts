import { Plugin, App } from 'obsidian'
import { GigaChatAPI } from './src/api/Client'
import { DEFAULT_SETTINGS } from './src/api/Types'
import './styles.css'
import { GigaChatModal } from './src/ui/Modal'
import { GigaChatSettingsPanel } from './src/settings/Settings'
import type { GigaChatSettings } from './src/api/Types'

export default class GigaChatPlugin extends Plugin {
  declare settings: GigaChatSettings & { apiKey: string }

  async onload() {
    await this.loadSettings()

    // Создаем API клиент
    const api = new GigaChatAPI(this.settings)

    // Иконка на панели
    this.addRibbonIcon('sparkles', 'GigaChat AI', () => {
      new GigaChatModal(this.app, api).open()
    })

    // Команда: открыть модальное окно
    this.addCommand({
      id: 'open-gigachat-modal',
      name: 'Open GigaChat Assistant',
      callback: () => {
        new GigaChatModal(this.app, api).open()
      }
    })

    // Команда: редактировать выделенный текст
    this.addCommand({
      id: 'edit-selection-with-gigachat',
      name: 'Edit selected text with GigaChat',
      editorCallback: (editor) => {
        const selection = editor.getSelection()
        if (selection) {
          new GigaChatModal(this.app, api, { selection }).open()
        }
      }
    })

    // Команда: открыть настройки
    this.addCommand({
      id: 'open-gigachat-settings',
      name: 'Open GigaChat Settings',
      callback: () => {
        new GigaChatSettingsPanel(this.app, this as any).open()
      }
    })
  }

  async loadSettings() {
    const saved = await this.loadData()
    this.settings = {
      ...DEFAULT_SETTINGS,
      apiKey: '',
      ...(saved || {})
    }
  }

  async saveSettings() {
    await this.saveData(this.settings)
  }
}
