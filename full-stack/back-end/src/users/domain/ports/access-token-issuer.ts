export interface AccessToken {
  accessToken: string;
  /** Segundos que faltan para que el token expire. */
  expiresIn: number;
}

export abstract class AccessTokenIssuer {
  abstract issueForUser(userId: string): Promise<AccessToken>;
}
