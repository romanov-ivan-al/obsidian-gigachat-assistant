import { Setting, PluginSettingTab } from 'obsidian';
import { GigaChatPlugin } from '../index';
import { GigaChatSettings, DEFAULT_SETTINGS } from '../api/Types';

export class GigaChatSettingsTab extends PluginSettingTab {
	private plugin: GigaChatPlugin;
	private settings: GigaChatSettings;

	constructor(app: App, plugin: GigaChatPlugin) {
		super(app, plugin);
		this.plugin = plugin;
		this.settings = plugin.settings;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl)
			.setName('API Key')
			.setDesc('Enter your GigaChat API key')
			.addText((text) =>
				text
					.setPlaceholder('Enter your API key')
					.setValue(this.settings.apiKey)
					.onChange(async (value) => {
						this.settings.apiKey = value;
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName('Model')
			.setDesc('Select the AI model to use')
			.addDropdown((dropdown) => {
				dropdown
					.addOption('gpt-4o', 'GPT-4 Omni')
					.addOption('gpt-4o-mini', 'GPT-4 Omni Mini')
					.addOption('gpt-4', 'GPT-4')
					.addOption('gpt-3.5-turbo', 'GPT-3.5 Turbo')
					.setValue(this.settings.model || DEFAULT_SETTINGS.model)
					.onChange(async (value) => {
						this.settings.model = value;
						await this.plugin.saveSettings();
					});
			});

		new Setting(containerEl)
			.setName('Temperature')
			.setDesc('Controls randomness (0.0 - 2.0). Higher values make output more random.')
			.addSlider((slider) => {
				slider
					.setLimits(0, 2, 0.1)
					.setValue(this.settings.temperature)
					.onChange(async (value) => {
						this.settings.temperature = value;
						await this.plugin.saveSettings();
					});
			});

		new Setting(containerEl)
			.setName('Max Tokens')
			.setDesc('Maximum number of tokens in the response')
			.addText((text) =>
				text
					.setPlaceholder('2000')
					.setValue(String(this.settings.maxTokens))
					.onChange(async (value) => {
						const parsedValue = parseInt(value, 10);
						if (!isNaN(parsedValue) && parsedValue > 0) {
							this.settings.maxTokens = parsedValue;
							await this.plugin.saveSettings();
						}
					})
			);

		new Setting(containerEl)
			.setName('Endpoint')
			.setDesc('GigaChat API endpoint URL')
			.addText((text) =>
				text
					.setPlaceholder(DEFAULT_SETTINGS.endpoint)
					.setValue(this.settings.endpoint)
					.onChange(async (value) => {
						this.settings.endpoint = value;
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName('Timeout')
			.setDesc('Request timeout in milliseconds')
			.addText((text) =>
				text
					.setPlaceholder('30000')
					.setValue(String(this.settings.timeout))
					.onChange(async (value) => {
						const parsedValue = parseInt(value, 10);
						if (!isNaN(parsedValue) && parsedValue > 0) {
							this.settings.timeout = parsedValue;
							await this.plugin.saveSettings();
						}
					})
			);

		new Setting(containerEl)
			.setName('About')
			.setDesc('GigaChat Assistant Plugin v1.0.0');
	}
}
