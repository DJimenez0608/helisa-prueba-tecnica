import { ApiProperty } from '@nestjs/swagger';
import type { User } from '../../domain/entities/user.entity.js';

export class UserResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'admin@helisa.com' })
  email: string;

  @ApiProperty({ example: 'Administrador' })
  fullName: string;

  @ApiProperty()
  createdAt: Date;

  static fromUser(user: User): UserResponseDto {
    const response = new UserResponseDto();
    response.id = user.id;
    response.email = user.email.value;
    response.fullName = user.fullName;
    response.createdAt = user.createdAt;
    return response;
  }
}
