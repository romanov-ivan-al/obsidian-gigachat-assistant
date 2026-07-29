import { Modal, Setting, TextAreaInput, SettingTab } from 'obsidian';
import { GigaChatClient } from '../api/Client';
import { GigaChatSettings } from '../api/Types';

export interface GigaChatModalOptions {
	onSubmit: (prompt: string) => Promise<void>;
	onCancel?: () => void;
	defaultPrompt?: string;
	placeholder?: string;
	title?: string;
	showSystemPrompt?: boolean;
}

export class GigaChatModal extends Modal {
	private client: GigaChatClient | null = null;
	private options: GigaChatModalOptions;
	private promptInput: TextAreaInput;
	private systemPromptInput: TextAreaInput | null = null;
	private resultOutput: TextAreaInput | null = null;
	private isProcessing: boolean = false;
	private modelSelect: HTMLSelectElement | null = null;
	private temperatureInput: HTMLInputElement | null = null;

	constructor(
		app: App,
		client: GigaChatClient | null,
		options: GigaChatModalOptions
	) {
		super(app);
		this.client = client;
		this.options = options;
	}

	onOpen() {
		const { contentEl, titleEl } = this;

		contentEl.empty();

		titleEl.setText(this.options.title || 'GigaChat Assistant');

		const mainContainer = contentEl.createDiv({
			classes: ['gigachat-modal-content', 'modal-content-padded'],
		});

		if (this.client) {
			const settingsContainer = mainContainer.createDiv({
				classes: ['gigachat-settings-row'],
			});

			new Setting(settingsContainer)
				.setName('Model')
				.setDesc('Select the AI model to use')
				.addDropdown((dropdown) => {
					dropdown
						.addOption('gpt-4o', 'GPT-4 Omni')
						.addOption('gpt-4o-mini', 'GPT-4 Omni Mini')
						.addOption('gpt-4', 'GPT-4')
						.addOption('gpt-3.5-turbo', 'GPT-3.5 Turbo')
						.setValue(this.client['settings'].model || 'gpt-4o')
						.onChange((value) => {
							this.modelSelect = dropdown.getValue() as string;
						});
				});

			new Setting(settingsContainer)
				.setName('Temperature')
				.setDesc('Controls randomness (0.0 - 2.0)')
				.addSlider((slider) => {
					slider
						.setLimits(0, 2, 0.1)
						.setValue(this.client['settings'].temperature || 0.7)
						.onChange((value) => {
							this.temperatureInput = String(value);
						});
				});
		}

		new Setting(mainContainer)
			.setName('Prompt')
			.setDesc(this.options.placeholder || 'Enter your prompt here...')
			.addTextArea((text) => {
				this.promptInput = text;
				text
					.setPlaceholder(this.options.placeholder || 'Describe what you want to generate...')
					.setValue(this.options.defaultPrompt || '')
					.onChange((value) => {
						this.promptInput.setValue(value);
					});
				text.inputEl.setAttr('rows', 6);
				text.inputEl.setAttr('placeholder', this.options.placeholder || 'Describe what you want to generate...');
			});

		if (this.options.showSystemPrompt) {
			new Setting(mainContainer)
				.setName('System Prompt')
				.setDesc('Optional system prompt to guide the AI behavior')
				.addTextArea((text) => {
					this.systemPromptInput = text;
					text
						.setPlaceholder('Enter system prompt (optional)...')
						.onChange((value) => {
							this.systemPromptInput = text;
						});
					text.inputEl.setAttr('rows', 3);
				});
		}

		if (this.client) {
			const resultContainer = mainContainer.createDiv({
				classes: ['gigachat-result-container'],
			});

			new Setting(resultContainer).setName('Result');

			this.resultOutput = new TextAreaInput(resultContainer);
			this.resultOutput
				.setPlaceholder('Result will appear here...')
				.setDisabled(true);
			this.resultOutput.inputEl.setAttr('rows', 8);
			this.resultOutput.inputEl.setAttr('readonly', 'readonly');
			this.resultOutput.inputEl.addClass('gigachat-result-output');
		}

		const buttonContainer = mainContainer.createDiv({
			classes: ['gigachat-button-row'],
		});

		const submitBtn = buttonContainer.createButton({
			text: this.client ? 'Generate' : 'Submit',
			variant: 'primary',
		});

		submitBtn.addEventListener('click', () => this.submitPrompt());

		const cancelBtn = buttonContainer.createButton({
			text: 'Cancel',
		});

		cancelBtn.addEventListener('click', () => {
			if (this.options.onCancel) {
				this.options.onCancel();
			}
			this.close();
		});

		submitBtn.focus();
	}

	onClose() {
		const { contentEl } = this;
		contentEl.empty();
	}

	private async submitPrompt() {
		if (this.isProcessing) return;

		const prompt = this.promptInput.getValue();
		if (!prompt.trim()) {
			new Setting(this.contentEl)
				.setName('Error')
				.setDesc('Please enter a prompt');
			return;
		}

		if (!this.client) {
			if (this.options.onSubmit) {
				await this.options.onSubmit(prompt);
			}
			this.close();
			return;
		}

		this.isProcessing = true;
		submitBtn.disabled = true;
		submitBtn.setText('Processing...');

		try {
			let result: string;

			if (this.options.showSystemPrompt && this.systemPromptInput) {
				result = await this.client.processPrompt(prompt, this.systemPromptInput.getValue());
			} else {
				result = await this.client.processPrompt(prompt);
			}

			if (this.resultOutput) {
				this.resultOutput.setValue(result);
				this.resultOutput.setDisabled(false);
			}
		} catch (error) {
			const errorMessage = error instanceof Error ? error.message : 'An error occurred';
			if (this.resultOutput) {
				this.resultOutput.setValue(`Error: ${errorMessage}`);
			}
			new Setting(this.contentEl)
				.setName('Error')
				.setDesc(errorMessage);
		} finally {
			this.isProcessing = false;
			submitBtn.disabled = false;
			submitBtn.setText('Generate');
		}
	}
}
