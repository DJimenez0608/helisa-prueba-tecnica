import { User } from '../../domain/entities/user.entity.js';
import { StaffRole } from '../../domain/enums/staff-role.enum.js';
import { InvalidEmailError } from '../../domain/errors/invalid-email.error.js';
import type { PasswordHashingService } from '../../domain/ports/password-hashing.service.js';
import type { UserRepository } from '../../domain/ports/user.repository.js';
import { Email } from '../../domain/value-objects/email.js';
import { RegisterUserUseCase } from './register-user.use-case.js';

describe('RegisterUserUseCase', () => {
  it('stores the normalized email and the password hash as a VIEWER, never the plain password', async () => {
    const createdUser = new User({
      id: 'user-1',
      email: Email.create('nuevo@helisa.com'),
      fullName: 'Nuevo Usuario',
      role: StaffRole.VIEWER,
      createdAt: new Date(),
    });
    const userRepository = { create: vi.fn().mockResolvedValue(createdUser) };
    const passwordHashingService = {
      hash: vi.fn().mockResolvedValue('hashed-password'),
    };
    const registerUserUseCase = new RegisterUserUseCase(
      userRepository as unknown as UserRepository,
      passwordHashingService as unknown as PasswordHashingService,
    );

    const user = await registerUserUseCase.execute({
      email: '  Nuevo@Helisa.com ',
      fullName: ' Nuevo Usuario ',
      password: 'Prueba123*',
    });

    expect(passwordHashingService.hash).toHaveBeenCalledWith('Prueba123*');
    expect(userRepository.create).toHaveBeenCalledWith({
      email: Email.create('nuevo@helisa.com'),
      fullName: 'Nuevo Usuario',
      passwordHash: 'hashed-password',
      role: StaffRole.VIEWER,
    });
    expect(user).toBe(createdUser);
  });

  it('rejects an invalid email before hashing the password', async () => {
    const userRepository = { create: vi.fn() };
    const passwordHashingService = { hash: vi.fn() };
    const registerUserUseCase = new RegisterUserUseCase(
      userRepository as unknown as UserRepository,
      passwordHashingService as unknown as PasswordHashingService,
    );

    await expect(
      registerUserUseCase.execute({
        email: 'not-an-email',
        fullName: 'Nuevo Usuario',
        password: 'Prueba123*',
      }),
    ).rejects.toBeInstanceOf(InvalidEmailError);
    expect(passwordHashingService.hash).not.toHaveBeenCalled();
    expect(userRepository.create).not.toHaveBeenCalled();
  });
});
