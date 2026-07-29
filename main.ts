import { Plugin } from 'obsidian'

import { GigaChatModal } from './ui/Modal'
import { GigaChatSettings, PLUGIN_SETTINGS } from './settings/Settings'
import { GigaChatAPI } from './api/Client'

export default class GigaChatPlugin extends Plugin {
  settings: any = PLUGIN_SETTINGS

  async onload() {
    await this.loadSettings()

    this.addRibbonIcon('sparkles', 'GigaChat AI', () => {
      new GigaChatModal(this).open()
    })

    this.addCommand({
      id: 'open-gigachat-modal',
      name: 'Open GigaChat Assistant',
      callback: () => {
        new GigaChatModal(this).open()
      }
    })

    this.addCommand({
      id: 'edit-selection-with-gigachat',
      name: 'Edit selected text with GigaChat',
      editorCallback: (editor) => {
        const selection = editor.getSelection()
        if (selection) {
          new GigaChatModal(this, selection).open()
        }
      }
    })

    this.registerDomEvent(document, 'click', (evt: MouseEvent) => {
      if (evt.target && (evt.target as HTMLElement).classList.contains('gigachat-settings-btn')) {
        new GigaChatSettings(this).open()
      }
    })

    this.api = new GigaChatAPI(this)

    await this.saveSettings()
  }

  async loadSettings() {
    this.settings = {
      ...PLUGIN_SETTINGS,
      ...(await this.loadData())
    }
  }

  async saveSettings() {
    await this.saveData(this.settings)
  }
}
