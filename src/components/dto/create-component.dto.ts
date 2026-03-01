import { IsString, IsEnum, IsOptional, IsObject, IsArray } from 'class-validator';

export enum ComponentType {
  PANEL = 'PANEL',
  BATTERY = 'BATTERY',
  INVERTER = 'INVERTER',
  REGULATOR = 'REGULATOR',
  CABLE = 'CABLE',
  MOUNTING = 'MOUNTING',
}

export class CreateComponentDto {
  @IsString()
  name: string;

  @IsEnum(ComponentType)
  type: ComponentType;

  @IsString()
  @IsOptional()
  brand?: string;

  @IsString()
  @IsOptional()
  model?: string;

  @IsObject()
  specs: Record<string, any>;

  @IsArray()
  @IsOptional()
  images?: string[];

  @IsString()
  @IsOptional()
  datasheet?: string;
}
