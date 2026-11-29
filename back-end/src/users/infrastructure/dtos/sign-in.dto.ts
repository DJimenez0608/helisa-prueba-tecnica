import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class SignInDto {
  @ApiProperty({ example: 'admin@helisa.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Prueba123*' })
  @IsString()
  @IsNotEmpty()
  password: string;
}
