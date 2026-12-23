import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

/**
 * DTO = Data Transfer Object = the exact shape of the request body.
 * ValidationPipe (main.ts) checks these rules before the controller runs.
 *
 * Note: there is NO "role" field. Public sign-up always creates a shipper.
 * If someone sends role: "admin", forbidNonWhitelisted returns 400.
 */
export class RegisterDto {
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72) // bcrypt only uses the first 72 bytes of a password
  password: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  companyName?: string;
}
