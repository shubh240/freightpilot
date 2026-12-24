import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';

type ModelOptions = { temperature?: number; maxOutputTokens?: number };

@Injectable()
export class LlmService {
  private readonly logger = new Logger(LlmService.name);
  private readonly apiKey?: string;
  private readonly modelName?: string;
  private readonly fallbackModelName?: string;


  constructor(config: ConfigService) {
    // Read once at startup from .env (already checked by zod)
    this.apiKey = config.get<string>('GOOGLE_API_KEY');
    this.modelName = config.get<string>('GEMINI_MODEL');
    this.fallbackModelName = config.get<string>('GEMINI_FALLBACK_MODEL');


    if (!this.isEnabled) {
      this.logger.warn('AI is OFF – set GOOGLE_API_KEY and GEMINI_MODEL in .env');
    }
  }

  /** true only when both the key and the model name are set */
  get isEnabled(): boolean {
    return Boolean(this.apiKey && this.modelName);
  }

  /** The main model */
  getModel(options: ModelOptions = {}) {
    return this.build(this.modelName!, options);
  }

  /** The backup model – null if GEMINI_FALLBACK_MODEL is not set */
  getFallbackModel(options: ModelOptions = {}) {
    return this.fallbackModelName ? this.build(this.fallbackModelName, options) : null;
  }

  /** One place that creates a model, so both get the same settings */
  private build(modelName: string, options: ModelOptions) {
    if (!this.isEnabled) {
      throw new Error('AI is not configured');
    }
    return new ChatGoogleGenerativeAI({
      apiKey: this.apiKey,
      model: modelName,
      temperature: options.temperature ?? 0,
      maxOutputTokens: options.maxOutputTokens ?? 1024,
      maxRetries: 1, // was 2 – now we have a backup, so give up fast and switch
    });
  }
}