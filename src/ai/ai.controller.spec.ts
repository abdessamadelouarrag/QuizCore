import { AiController } from './ai.controller.js';
import type { AuthenticatedRequest } from '../auth/guards/jwt-auth.guard.js';
import type { AiService } from './ai.service.js';
it('forwards the authenticated user and the three resource IDs', async () => {
  const suggestGrade = vi.fn();
  const controller = new AiController({ suggestGrade } as unknown as AiService);
  const req = { user: { sub: 'teacher' } } as AuthenticatedRequest;
  await controller.suggestGrade(req, 'quiz', 'attempt', 'question');
  expect(suggestGrade).toHaveBeenCalledWith(
    req.user,
    'quiz',
    'attempt',
    'question',
  );
});
