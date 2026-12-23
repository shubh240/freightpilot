import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

export class AssignVehicleDto {
  // Indian number plate, e.g. GJ01AB1234 or MH12X1234 (spaces/hyphens not allowed)
  @Matches(/^[A-Za-z]{2}\d{1,2}[A-Za-z]{0,3}\d{4}$/, {
    message: 'vehicleNumber must look like GJ01AB1234',
  })
  vehicleNumber: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  driverName: string;

  // 10-digit Indian mobile, starts with 6-9
  @Matches(/^[6-9]\d{9}$/, { message: 'driverPhone must be a 10-digit mobile number' })
  driverPhone: string;
}
