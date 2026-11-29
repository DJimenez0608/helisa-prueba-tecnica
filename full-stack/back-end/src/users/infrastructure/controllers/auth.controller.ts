import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../../../shared/infrastructure/http/error-response.dto.js';
import { RegisterUserUseCase } from '../../application/use-cases/register-user.use-case.js';
import { SignInUseCase } from '../../application/use-cases/sign-in.use-case.js';
import type { User } from '../../domain/entities/user.entity.js';
import { AccessTokenResponseDto } from '../dtos/access-token-response.dto.js';
import { RegisterUserDto } from '../dtos/register-user.dto.js';
import { SignInDto } from '../dtos/sign-in.dto.js';
import { UserResponseDto } from '../dtos/user-response.dto.js';

@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerUserUseCase: RegisterUserUseCase,
    private readonly signInUseCase: SignInUseCase,
  ) {}

  @Public()
  @Post('register')
  @ApiCreatedResponse({ type: UserResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Datos inválidos.',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'El correo ya está registrado.',
  })
  async register(@Body() body: RegisterUserDto): Promise<UserResponseDto> {
    const user = await this.registerUserUseCase.execute(body);
    return UserResponseDto.fromUser(user);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: AccessTokenResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Datos inválidos.',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Correo o contraseña incorrectos.',
  })
  async login(@Body() body: SignInDto): Promise<AccessTokenResponseDto> {
    const token = await this.signInUseCase.execute(body);
    return AccessTokenResponseDto.fromAccessToken(token);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOkResponse({ type: UserResponseDto, description: 'Usuario autenticado.' })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Token ausente, inválido o expirado.',
  })
  getAuthenticatedUser(@CurrentUser() user: User): UserResponseDto {
    return UserResponseDto.fromUser(user);
  }
}
