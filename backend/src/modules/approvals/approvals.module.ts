import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ApprovalsController } from './approvals.controller';
import { ApprovalsService } from './approvals.service';
import { Approval, ApprovalSchema } from './schemas/approval.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: Approval.name, schema: ApprovalSchema }])],
  controllers: [ApprovalsController],
  providers: [ApprovalsService],
  exports: [ApprovalsService], // shipments, documents and (later) the AI agent create requests
})
export class ApprovalsModule {}
