import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { ShipmentStatus } from '../shipment-status';

export class UpdateStatusDto {
  @IsEnum(ShipmentStatus)
  status: ShipmentStatus;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string; // e.g. "Reached Vapi checkpost"
}
