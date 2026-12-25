import { AuthController } from './auth.controller.js';
import type { AuthService } from './auth.service.js';
import type { AuthenticatedRequest } from './guards/jwt-auth.guard.js';
it('uses the JWT subject for /me', async () => {
  const me = vi.fn();
  await new AuthController({ me } as unknown as AuthService).me({
    user: { sub: '123' },
  } as AuthenticatedRequest);
  expect(me).toHaveBeenCalledWith('123');
});
