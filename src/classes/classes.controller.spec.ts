import { ClassesController } from './classes.controller.js';
import type { ClassesService } from './classes.service.js';
import type { AuthenticatedRequest } from '../auth/guards/jwt-auth.guard.js';
it('lists classrooms using the signed identity', async () => {
  const findMine = vi.fn();
  await new ClassesController({
    findMine,
  } as unknown as ClassesService).findMine({
    user: { sub: '123', role: 'Apprenant' },
  } as AuthenticatedRequest);
  expect(findMine).toHaveBeenCalledWith('123', 'Apprenant');
});
