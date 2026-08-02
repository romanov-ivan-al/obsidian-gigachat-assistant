import { Plugin, App } from 'obsidian'
import { GigaChatAPI, DEFAULT_SETTINGS } from './src/api'
import { GigaChatModal } from './src/ui/Modal'
import { GigaChatSettingsPanel } from './src/settings/Settings'
import type { GigaChatSettings } from './src/api/Types'

// Отключаем проверку TLS-сертификатов для работы с GigaChat API
// (Сертификат Sber требует установки корневого CA в систему)
// Пробуем несколько методов для разных версий Electron
function disableTLSVerification() {
  // Метод 1: через electron net module
  try {
    const { net } = require('electron') as any
    net?.setDefaultCertificateVerifyProc?.((req: any, cb: any) => cb(0))
  } catch { /* net module not available */ }

  // Метод 2: через HTTPS Agent
  try {
    const https = require('https') as typeof import('https')
    const { Agent } = https
    Object.defineProperty(https, 'globalAgent', {
      get() { return new Agent({ rejectUnauthorized: false }) }
    })
  } catch { /* https module not available */ }

  // Метод 3: через process.env (для Node.js в Electron)
  try {
    // eslint-disable-next-line no-undef
    if (typeof process !== 'undefined' && process.env) {
      process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
    }
  } catch { /* process not available */ }
}

disableTLSVerification()

export default class GigaChatPlugin extends Plugin {
  declare settings: GigaChatSettings

  async onload() {
    await this.loadSettings()

    // Иконка на панели
    this.addRibbonIcon('sparkles', 'GigaChat AI', () => {
      new GigaChatModal(this.app, this.settings, {}, () => this.saveSettings()).open()
    })

    // Команда: открыть модальное окно
    this.addCommand({
      id: 'open-gigachat-modal',
      name: 'Open GigaChat Assistant',
      callback: () => {
        new GigaChatModal(this.app, this.settings, {}, () => this.saveSettings()).open()
      }
    })

    // Команда: редактировать выделенный текст
    this.addCommand({
      id: 'edit-selection-with-gigachat',
      name: 'Edit selected text with GigaChat',
      editorCallback: (editor) => {
        const selection = editor.getSelection()
        if (selection) {
          new GigaChatModal(this.app, this.settings, { selection }, () => this.saveSettings()).open()
        }
      }
    })

    // Команда: редактировать всю активную заметку
    this.addCommand({
      id: 'edit-active-note-with-gigachat',
      name: 'Edit active note with GigaChat',
      editorCallback: async (editor, view) => {
        const file = view.file
        const fullText = editor.getValue()
        
        if (file && 'basename' in file) {
          new GigaChatModal(
            this.app,
            this.settings,
            { 
              fullText,
              fileName: (file as any).basename || (file as any).name || 'Note'
            },
            () => this.saveSettings()
          ).open()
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
      ...(saved || {})
    }
    // Принудительно заменяем endpoint'ы если они содержат старые домены
    let changed = false
    if (!this.settings.credentials) {
      console.log('[GigaChat] No credentials found in settings')
    }
    if (this.settings.endpoint.includes('gigachat.devices.sberbank.ru')) {
      console.log('[GigaChat] Old endpoint detected, resetting:', this.settings.endpoint)
      this.settings.endpoint = DEFAULT_SETTINGS.endpoint
      changed = true
    }
    if (this.settings.authEndpoint.includes('gigachat.devices.sberbank.ru')) {
      console.log('[GigaChat] Old authEndpoint detected, resetting:', this.settings.authEndpoint)
      this.settings.authEndpoint = DEFAULT_SETTINGS.authEndpoint
      changed = true
    }
    if (changed) {
      await this.saveSettings()
      console.log('[GigaChat] Settings updated with new endpoints')
    }
  }

  async saveSettings() {
    await this.saveData(this.settings)
  }
}
