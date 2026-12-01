import { User } from '../../domain/entities/user.entity.js';
import { StaffRole } from '../../domain/enums/staff-role.enum.js';
import { InvalidCredentialsError } from '../../domain/errors/invalid-credentials.error.js';
import type { AccessTokenIssuer } from '../../domain/ports/access-token-issuer.js';
import type { PasswordHashingService } from '../../domain/ports/password-hashing.service.js';
import type { UserRepository } from '../../domain/ports/user.repository.js';
import { Email } from '../../domain/value-objects/email.js';
import { SignInUseCase } from './sign-in.use-case.js';

describe('SignInUseCase', () => {
  const user = new User({
    id: 'user-1',
    email: Email.create('admin@helisa.com'),
    fullName: 'Administrador',
    role: StaffRole.ADMIN,
    createdAt: new Date(),
  });

  let userRepository: { findCredentialsByEmail: ReturnType<typeof vi.fn> };
  let passwordHashingService: { matches: ReturnType<typeof vi.fn> };
  let accessTokenIssuer: { issueForUser: ReturnType<typeof vi.fn> };
  let signInUseCase: SignInUseCase;

  beforeEach(() => {
    userRepository = { findCredentialsByEmail: vi.fn() };
    passwordHashingService = { matches: vi.fn() };
    accessTokenIssuer = {
      issueForUser: vi
        .fn()
        .mockResolvedValue({ accessToken: 'token', expiresIn: 60 }),
    };
    signInUseCase = new SignInUseCase(
      userRepository as unknown as UserRepository,
      passwordHashingService as unknown as PasswordHashingService,
      accessTokenIssuer as unknown as AccessTokenIssuer,
    );
  });

  it('issues an access token when the password matches', async () => {
    userRepository.findCredentialsByEmail.mockResolvedValue({
      user,
      passwordHash: 'hash',
    });
    passwordHashingService.matches.mockResolvedValue(true);

    const token = await signInUseCase.execute({
      email: ' Admin@Helisa.com ',
      password: 'Prueba123*',
    });

    expect(userRepository.findCredentialsByEmail).toHaveBeenCalledWith(
      Email.create('admin@helisa.com'),
    );
    expect(accessTokenIssuer.issueForUser).toHaveBeenCalledWith('user-1');
    expect(token).toEqual({ accessToken: 'token', expiresIn: 60 });
  });

  it('rejects a wrong password', async () => {
    userRepository.findCredentialsByEmail.mockResolvedValue({
      user,
      passwordHash: 'hash',
    });
    passwordHashingService.matches.mockResolvedValue(false);

    await expect(
      signInUseCase.execute({ email: 'admin@helisa.com', password: 'wrong' }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
    expect(accessTokenIssuer.issueForUser).not.toHaveBeenCalled();
  });

  it('still checks a password for an unknown email, then rejects it the same way', async () => {
    userRepository.findCredentialsByEmail.mockResolvedValue(null);
    passwordHashingService.matches.mockResolvedValue(false);

    await expect(
      signInUseCase.execute({ email: 'nobody@helisa.com', password: 'wrong' }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
    expect(passwordHashingService.matches).toHaveBeenCalledWith(
      'wrong',
      undefined,
    );
  });
});
