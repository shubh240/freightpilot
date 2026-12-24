import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { ApprovalStatus, ApprovalType } from '../approval.types';

export class ListApprovalsQuery {
  @IsOptional()
  @IsEnum(ApprovalStatus)
  status?: ApprovalStatus;

  @IsOptional()
  @IsEnum(ApprovalType)
  type?: ApprovalType;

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

export class ApproveDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

// Rejecting needs a reason – "no" without a reason helps nobody
export class RejectDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  note: string;
}
