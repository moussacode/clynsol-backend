import {
  IsEmail,
  IsEmpty,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateUserDto {
  @IsString({ message: 'Name must be a string' })
  @IsEmpty({ message: 'Name should not be empty' })
  @MinLength(3, { message: 'Name is too short' })
  @MaxLength(20, { message: 'Name is too long' })
  name: string;

  @IsEmail({}, { message: 'Invalid email format' })
  @IsNotEmpty({ message: 'Email should not be empty' })
  email: string;

  @IsEmpty({ message: 'Password should not be empty' })
  @MinLength(8, { message: 'Password is too short' })
  @MaxLength(20, { message: 'Password is too long' })
  password: string;

  @IsOptional()
  @IsEnum(['user', 'admin', 'fournisseur'], {
    message: 'Role must be user, admin, or fournisseur',
  })
  role?: 'user' | 'admin' | 'fournisseur';
}
