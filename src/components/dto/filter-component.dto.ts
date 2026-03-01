import { IsOptional, IsEnum, IsString } from 'class-validator';
import { ComponentType } from './create-component.dto';

export enum ComponentStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export class FilterComponentDto {
  @IsOptional()
  @IsEnum(ComponentStatus)
  status?: ComponentStatus | string;

  @IsOptional()
  @IsEnum(ComponentType)
  type?: ComponentType;

  @IsOptional()
  @IsString()
  supplierId?: string;
}
