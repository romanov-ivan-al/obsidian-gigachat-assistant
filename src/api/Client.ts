import { GigaChatSettings, DEFAULT_SETTINGS } from './Types';

interface GigaChatRequest {
	model: string;
	messages: Array<{ role: 'user' | 'assistant'; content: string }>;
	temperature?: number;
	max_tokens?: number;
	stream?: boolean;
}

interface GigaChatResponse {
	id: string;
	choices: Array<{
		message: {
			role: string;
			content: string;
		};
		finish_reason: string;
	}];
	created: number;
	model: string;
	usage: {
		prompt_tokens: number;
		completion_tokens: number;
		total_tokens: number;
	};
}

export class GigaChatClient {
	private settings: GigaChatSettings;
	private apiKey: string;

	constructor(settings: GigaChatSettings) {
		this.settings = { ...DEFAULT_SETTINGS, ...settings };
		this.apiKey = this.settings.apiKey;
	}

	private async makeRequest(request: GigaChatRequest): Promise<GigaChatResponse> {
		const controller = new AbortController();
		const timeoutId = setTimeout(() => controller.abort(), this.settings.timeout);

		try {
			const response = await fetch(`${this.settings.endpoint}/chat/completions`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${this.apiKey}`,
				},
				body: JSON.stringify(request),
				signal: controller.signal,
			});

			clearTimeout(timeoutId);

			if (!response.ok) {
				const errorData = await response.json().catch(() => ({}));
				throw new Error(errorData.error?.message || `GigaChat API error: ${response.status}`);
			}

			return await response.json();
		} catch (error) {
			if (error instanceof Error) {
				if (error.name === 'AbortError') {
					throw new Error('Request timeout. Please try again.');
				}
				throw error;
			}
			throw new Error('An unknown error occurred');
		}
	}

	async generateText(prompt: string, systemPrompt?: string): Promise<string> {
		const messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }> = [];

		if (systemPrompt) {
			messages.push({ role: 'system', content: systemPrompt });
		}

		messages.push({ role: 'user', content: prompt });

		const request: GigaChatRequest = {
			model: this.settings.model,
			messages,
			temperature: this.settings.temperature,
			max_tokens: this.settings.maxTokens,
		};

		const response = await this.makeRequest(request);
		return response.choices[0].message.content;
	}

	async editText(text: string, instruction: string): Promise<string> {
		const systemPrompt = `You are a helpful assistant that edits text according to user instructions. 
Please maintain the original language and format of the text, and only return the edited text content.`;

		const prompt = `Edit the following text according to this instruction: "${instruction}"

Text to edit:
${text}`;

		return await this.generateText(prompt, systemPrompt);
	}

	async summarizeText(text: string, maxLength?: number): Promise<string> {
		const systemPrompt = `You are a helpful assistant that summarizes text.
Provide a clear and concise summary of the given text. Maintain the original language.`;

		const prompt = `Please summarize the following text:
${text}

${maxLength ? `Limit the summary to approximately ${maxLength} words.` : 'Keep the summary concise but informative.'}`;

		return await this.generateText(prompt, systemPrompt);
	}

	async processPrompt(prompt: string, context?: string): Promise<string> {
		const systemPrompt = `You are a helpful AI assistant integrated with Obsidian.
Provide accurate, helpful responses. Use Markdown formatting when appropriate.`;

		const fullPrompt = context
			? `${prompt}

Context from Obsidian:
${context}`
			: prompt;

		return await this.generateText(fullPrompt, systemPrompt);
	}
}
