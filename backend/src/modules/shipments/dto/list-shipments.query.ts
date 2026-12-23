import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { ShipmentStatus } from '../shipment-status';

/**
 * GET /shipments?status=in_transit&search=surat&page=2&limit=20
 *
 * Query strings are always text ("2"), so @Type(() => Number) turns them into numbers.
 * @Max(100) on limit → nobody can ask for 1 million rows at once.
 */
export class ListShipmentsQuery {
  @IsOptional()
  @IsEnum(ShipmentStatus)
  status?: ShipmentStatus;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  search?: string; // shipment number, vehicle number or city

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;
}
