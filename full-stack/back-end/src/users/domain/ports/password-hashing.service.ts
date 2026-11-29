export abstract class PasswordHashingService {
  abstract hash(plainPassword: string): Promise<string>;

  /**
   * Compara en tiempo constante. Con `passwordHash` nulo (usuario inexistente)
   * tarda lo mismo que con uno real, para no revelar qué correos existen.
   */
  abstract matches(
    plainPassword: string,
    passwordHash: string | null | undefined,
  ): Promise<boolean>;
}
