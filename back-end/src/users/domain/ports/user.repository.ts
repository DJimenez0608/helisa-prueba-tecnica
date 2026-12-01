import type { User } from '../entities/user.entity.js';
import type { StaffRole } from '../enums/staff-role.enum.js';
import type { Email } from '../value-objects/email.js';

export interface NewUserData {
  email: Email;
  fullName: string;
  passwordHash: string;
  role: StaffRole;
}

/** El hash de la contraseña solo sale del repositorio para verificar credenciales. */
export interface UserCredentials {
  user: User;
  passwordHash: string;
}

export abstract class UserRepository {
  /** @throws EmailAlreadyRegisteredError si el correo ya está registrado. */
  abstract create(data: NewUserData): Promise<User>;

  abstract findById(id: string): Promise<User | null>;

  abstract findCredentialsByEmail(
    email: Email,
  ): Promise<UserCredentials | null>;
}
