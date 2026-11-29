import { InvalidEmailError } from '../errors/invalid-email.error.js';

const MAX_EMAIL_LENGTH = 255;
const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Correo electrónico válido y normalizado (sin espacios alrededor y en
 * minúsculas). Dos correos que solo difieren en mayúsculas son el mismo.
 */
export class Email {
  private constructor(readonly value: string) {}

  /** @throws InvalidEmailError si el correo no tiene un formato válido. */
  static create(rawEmail: string): Email {
    const normalizedEmail = rawEmail.trim().toLowerCase();
    if (
      normalizedEmail.length > MAX_EMAIL_LENGTH ||
      !EMAIL_FORMAT.test(normalizedEmail)
    ) {
      throw new InvalidEmailError(rawEmail);
    }
    return new Email(normalizedEmail);
  }

  equals(other: Email): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
