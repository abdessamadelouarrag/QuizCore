import { AiService } from './ai.service.js';
import { GenerationType } from './enum/generation-type.enum.js';
import { BadGatewayException, ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { GroqService } from './groq.service.js';
import { ClassesService } from '../classes/classes.service.js';
import { QuizzesService } from '../quizzes/quizzes.service.js';
import { AttemptsService } from '../quizzes/attempts.service.js';

const ask = vi.fn();
const save = vi.fn();
const owned = vi.fn();
const user = { sub: 'teacher', email: 'sara@example.com', role: 'Formateur' };
const input = {
  theme: 'NestJS',
  type: GenerationType.EXPLAIN,
  numberOfQuestions: 1,
};
const question = {
  statement: 'Pourquoi Nest ?',
  type: 'explain',
  points: 3,
  gradingInstructions: 'Justifier',
};
const quiz = { title: 'NestJS', questions: [question] };
let service: AiService;
beforeEach(async () => {
  vi.resetAllMocks();
  const module = await Test.createTestingModule({
    providers: [
      AiService,
      { provide: GroqService, useValue: { ask } },
      { provide: ClassesService, useValue: { findOwned: owned } },
      { provide: QuizzesService, useValue: { createDraftWithQuestions: save } },
      {
        provide: AttemptsService,
        useValue: {
          getAnswerToGrade: async () => ({
            question,
            answer: { text: 'Test' },
          }),
        },
      },
    ],
  }).compile();
  service = module.get(AiService);
});
it('returns a preview without saving', async () => {
  ask.mockResolvedValue(quiz);
  expect(await service.generateQuiz(user, input)).toMatchObject(quiz);
  expect(save).not.toHaveBeenCalled();
});
it('checks ownership before using Groq', async () => {
  owned.mockRejectedValue(new ForbiddenException());
  await expect(
    service.generateQuiz(user, { ...input, classId: 'another' }),
  ).rejects.toThrow(ForbiddenException);
  expect(ask).not.toHaveBeenCalled();
});
it.each([
  {},
  { ...quiz, extra: true },
  { ...quiz, questions: [] },
  { ...quiz, questions: [question, question] },
  { ...quiz, questions: [{ ...question, points: '2' }] },
  { ...quiz, questions: [{ ...question, options: [[]] }] },
  { ...quiz, questions: [{ ...question, type: 'single' }] },
])('rejects invalid data before saving %j', async (data) => {
  ask.mockResolvedValue(data);
  await expect(
    service.generateQuiz(user, { ...input, classId: 'class' }),
  ).rejects.toThrow(BadGatewayException);
  expect(save).not.toHaveBeenCalled();
});
it('checks the maximum grade', async () => {
  ask.mockResolvedValue({ score: 4, comment: 'Test' });
  await expect(service.suggestGrade(user, 'q', 'a', 'id')).rejects.toThrow(
    BadGatewayException,
  );
});
