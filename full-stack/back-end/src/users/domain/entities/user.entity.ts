import type { Email } from '../value-objects/email.js';

export interface UserProps {
  id: string;
  email: Email;
  fullName: string;
  createdAt: Date;
}

/** Usuario del personal interno que opera el sistema. */
export class User {
  readonly id: string;
  readonly email: Email;
  readonly fullName: string;
  readonly createdAt: Date;

  constructor(props: UserProps) {
    this.id = props.id;
    this.email = props.email;
    this.fullName = props.fullName;
    this.createdAt = props.createdAt;
  }
}
