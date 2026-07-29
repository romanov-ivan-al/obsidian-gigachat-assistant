import { GigaChatPlugin } from '../index';
import { GigaChatClient } from '../api/Client';
import { GigaChatSettings } from '../api/Types';

declare module 'obsidian' {
	interface App {
		plugins: {
			plugins: {
				getPlugin: (id: string) => GigaChatPlugin | undefined;
			};
		};
	}
}

export interface GigaChatPluginApi {
	client: GigaChatClient | null;
	settings: GigaChatSettings;
	generateText: (prompt: string, systemPrompt?: string) => Promise<string>;
	editText: (text: string, instruction: string) => Promise<string>;
	summarizeText: (text: string, maxLength?: number) => Promise<string>;
}
