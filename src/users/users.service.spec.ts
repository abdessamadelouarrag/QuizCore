import { UsersService } from './users.service.js';
import type { Model } from 'mongoose';
import type { User } from './schemas/user.schema.js';
it('normalizes email before lookup', async () => {
  const findOne = vi.fn(() => ({ select: () => ({ exec: vi.fn() }) }));
  const users = new UsersService({ findOne } as unknown as Model<User>);
  await users.findByEmail(' Sara@Example.COM ');
  expect(findOne).toHaveBeenCalledWith({ email: 'sara@example.com' });
});
