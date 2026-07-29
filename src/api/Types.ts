export interface GigaChatSettings {
	apiKey: string;
	model: string;
	temperature: number;
	maxTokens: number;
	endpoint: string;
	timeout: number;
}

export const DEFAULT_SETTINGS: GigaChatSettings = {
	apiKey: '',
	model: 'gpt-4o',
	temperature: 0.7,
	maxTokens: 2000,
	endpoint: 'https://gigachat.devices.sberbank.ru/api/v1',
	timeout: 30000,
};
