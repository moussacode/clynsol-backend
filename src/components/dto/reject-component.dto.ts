// components/dto/reject-component.dto.ts
import { IsString, IsNotEmpty, MinLength } from 'class-validator';

export class RejectComponentDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(10, { message: 'La raison doit contenir au moins 10 caractères' })
  reason: string;
}
