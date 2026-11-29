import { InvalidEmailError } from '../errors/invalid-email.error.js';
import { Email } from './email.js';

describe('Email', () => {
  it('trims and lowercases the address', () => {
    expect(Email.create('  Admin@Helisa.COM ').value).toBe('admin@helisa.com');
  });

  it('treats addresses that differ only in case as equal', () => {
    expect(
      Email.create('admin@helisa.com').equals(Email.create('ADMIN@helisa.com')),
    ).toBe(true);
  });

  it.each([
    '',
    'admin',
    'admin@',
    '@helisa.com',
    'admin@helisa',
    'ad min@helisa.com',
  ])('rejects "%s"', (rawEmail) => {
    expect(() => Email.create(rawEmail)).toThrow(InvalidEmailError);
  });

  it('rejects an address longer than 255 characters', () => {
    const tooLong = `${'a'.repeat(250)}@helisa.com`;

    expect(() => Email.create(tooLong)).toThrow(InvalidEmailError);
  });
});
