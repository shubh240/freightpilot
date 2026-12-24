import { Global, Module } from '@nestjs/common';
import { LlmService } from './llm.service';
import { AiController } from './ai.controller';

@Global() // any module can use LlmService without importing AiModule again
@Module({
  controllers: [AiController],   // ← yeh line add karo
  providers: [LlmService],
  exports: [LlmService],
})
export class AiModule {}