import { Plugin } from 'obsidian';
import { GigaChatClient } from './api/Client';
import { GigaChatModal } from './ui/Modal';
import { GigaChatSettings, DEFAULT_SETTINGS } from './api/Types';
import { GigaChatSettingsTab } from './settings/Settings';

export class GigaChatPlugin extends Plugin {
	settings: GigaChatSettings = DEFAULT_SETTINGS;
	client: GigaChatClient | null = null;

	async onload() {
		await this.loadSettings();

		this.client = new GigaChatClient(this.settings);

		this.addSettingTab(new GigaChatSettingsTab(this.app, this));

		this.addCommand({
			id: 'open-gigachat-modal',
			name: 'Open GigaChat Assistant',
			callback: () => this.openModal(),
		});

		this.addCommand({
			id: 'summarize-selection',
			name: 'Summarize Selected Text',
			checkCallback: (checking: boolean) => {
				const editor = this.app.workspace.activeEditor?.editor;
				if (editor) {
					const selectedText = editor.getSelection();
					if (!checking && selectedText) {
						this.summarizeSelection(selectedText);
					}
					return !!selectedText;
				}
				return false;
			},
		});

		this.addCommand({
			id: 'edit-selection',
			name: 'Edit Selected Text with Prompt',
			checkCallback: (checking: boolean) => {
				const editor = this.app.workspace.activeEditor?.editor;
				if (editor) {
					const selectedText = editor.getSelection();
					if (!checking && selectedText) {
						this.editSelectionWithPrompt(selectedText);
					}
					return !!selectedText;
				}
				return false;
			},
		});

		this.registerEvent(
			this.app.workspace.on('active-leaf-change', () => {
				if (this.settings.apiKey) {
					this.client = new GigaChatClient(this.settings);
				}
			})
		);
	}

	onunload() {
		this.client = null;
	}

	async loadSettings() {
		this.settings = { ...DEFAULT_SETTINGS, ...(await this.loadData()) };
	}

	async saveSettings() {
		await this.saveData(this.settings);
		if (this.settings.apiKey) {
			this.client = new GigaChatClient(this.settings);
		}
	}

	private openModal() {
		new GigaChatModal(this.app, this.client, {
			title: 'GigaChat Assistant',
			placeholder: 'Describe what you want to generate...',
			defaultPrompt: '',
			showSystemPrompt: true,
			onSubmit: async (prompt) => {
				if (this.client) {
					const result = await this.client.processPrompt(prompt);
					new GigaChatModal(this.app, this.client, {
						title: 'GigaChat Result',
						placeholder: 'Result',
						defaultPrompt: result,
						onCancel: () => {},
					}).open();
				}
			},
		}).open();
	}

	private async summarizeSelection(text: string) {
		if (!this.client) {
			new GigaChatModal(this.app, null, {
				title: 'Configure API Key',
				placeholder: 'Please configure your API key in settings first',
				onCancel: () => {},
			}).open();
			return;
		}

		const summary = await this.client.summarizeText(text);
		new GigaChatModal(this.app, this.client, {
			title: 'Summary',
			placeholder: 'Summary result',
			defaultPrompt: summary,
			onCancel: () => {},
		}).open();
	}

	private async editSelectionWithPrompt(text: string) {
		if (!this.client) {
			new GigaChatModal(this.app, null, {
				title: 'Configure API Key',
				placeholder: 'Please configure your API key in settings first',
				onCancel: () => {},
			}).open();
			return;
		}

		new GigaChatModal(this.app, this.client, {
			title: 'Edit Text',
			placeholder: 'Enter editing instructions...',
			defaultPrompt: '',
			showSystemPrompt: false,
			onSubmit: async (prompt) => {
				const result = await this.client!.editText(text, prompt);
				new GigaChatModal(this.app, this.client, {
					title: 'Edited Result',
					placeholder: 'Edited text',
					defaultPrompt: result,
					onCancel: () => {},
				}).open();
			},
		}).open();
	}
}
