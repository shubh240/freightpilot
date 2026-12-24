import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ApprovalsModule } from '../approvals/approvals.module';
import { UsersModule } from '../users/users.module';
import { Counter, CounterSchema } from './schemas/counter.schema';
import { Shipment, ShipmentSchema } from './schemas/shipment.schema';
import { ShipmentsController } from './shipments.controller';
import { ShipmentsService } from './shipments.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Shipment.name, schema: ShipmentSchema },
      { name: Counter.name, schema: CounterSchema },
    ]),
    UsersModule, // to check that shipperId is a real shipper
    ApprovalsModule, // payment release needs a human approval
  ],
  controllers: [ShipmentsController],
  providers: [ShipmentsService],
  exports: [ShipmentsService], // documents, chat and AI tools will need it later
})
export class ShipmentsModule {}
