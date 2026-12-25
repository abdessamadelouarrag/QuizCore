import { AuthService } from './auth.service.js';
import type { UsersService } from '../users/users.service.js';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
const users = {
  findById: async () => ({
    _id: '1',
    name: 'Sara',
    password: 'private',
    email: 'sara@example.com',
    role: 'Formateur',
  }),
  findByEmail: async () => null,
};
const auth = new AuthService(
  users as unknown as UsersService,
  new JwtService(),
);
it('never returns the password in the profile', async () => {
  expect(await auth.me('1')).toEqual({
    id: '1',
    email: 'sara@example.com',
    name: 'Sara',
    role: 'Formateur',
  });
});
it('denies unknown logins', async () => {
  await expect(auth.login('unknown@example.com', 'password')).rejects.toThrow(
    UnauthorizedException,
  );
});
