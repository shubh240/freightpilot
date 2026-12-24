import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { LlmService } from './llm.service';

@Roles(Role.Admin) // only admin – every call uses our free quota
@Controller('ai')
export class AiController {
  constructor(private readonly llm: LlmService) { }

  /** GET /api/v1/ai/ping – one tiny test call to check the AI connection */
  @Get('ping')
  async ping() {
    if (!this.llm.isEnabled) {
      throw new ServiceUnavailableException('AI is not configured'); // 503
    }

        const main = this.llm.getModel({ maxOutputTokens: 1024 });
    const backup = this.llm.getFallbackModel({ maxOutputTokens: 1024 });
    // withFallbacks = "try main; if it throws (503, timeout…), try backup"
    const model = backup ? main.withFallbacks([backup]) : main;
    
    const started = Date.now();

    // invoke = send the message, wait for the full answer
    const reply = await model.invoke('Reply with one short friendly sentence about trucks in India.', {
      timeout: 30_000, // 30 s max – never wait forever for the AI
    });

    return {
      text: reply.text,              // the answer
      ms: Date.now() - started,      // how long it took
      tokens: reply.usage_metadata,  // input / output / total tokens = cost
    };
  }
}