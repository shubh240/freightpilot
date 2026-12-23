import { Type } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class LocationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  city: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  state: string;
}

export class CreateShipmentDto {
  // Ops/admin must say which customer this is for.
  // A shipper booking for themselves leaves it out (we use their own id).
  @IsOptional()
  @IsMongoId()
  shipperId?: string;

  // @ValidateNested + @Type → validate the inner object too, not just "is it an object"
  @ValidateNested()
  @Type(() => LocationDto)
  origin: LocationDto;

  @ValidateNested()
  @Type(() => LocationDto)
  destination: LocationDto;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  material: string;

  @IsInt()
  @Min(1)
  weightKg: number;

  @IsInt()
  @Min(0)
  freightAmount: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  advancePaid?: number;

  @IsDateString()
  pickupDate: string;

  @IsOptional()
  @IsDateString()
  expectedDeliveryDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  ewayBillNumber?: string;
}
