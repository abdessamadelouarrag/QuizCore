import { QuizzesService } from './quizzes.service.js';
import type { ClassesService } from '../classes/classes.service.js';
import type { Quiz } from './schemas/quiz.schema.js';
import { type Question, QuestionType } from './schemas/question.schema.js';
import type { Model } from 'mongoose';
import { validateQuestion } from './validate-question.js';
const question = { statement: 'Choisir', type: QuestionType.SINGLE, points: 2 };
it('rejects repeated options ignoring spaces and case', () => {
  expect(() =>
    validateQuestion({
      ...question,
      options: [
        { text: 'A', isCorrect: true },
        { text: ' a ', isCorrect: false },
      ],
    }),
  ).toThrow('distinct');
});
it('rejects two correct choices in a single question', () => {
  expect(() =>
    validateQuestion({
      ...question,
      options: [
        { text: 'A', isCorrect: true },
        { text: 'B', isCorrect: true },
      ],
    }),
  ).toThrow('exactly one');
});
it('removes incomplete AI content after a database failure', async () => {
  const quizzes = {
    create: async () => ({ _id: 'draft' }),
    deleteOne: vi.fn(),
  };
  const questions = {
    insertMany: vi.fn().mockRejectedValue(new Error('failed')),
    deleteMany: vi.fn(),
  };
  const service = new QuizzesService(
    quizzes as unknown as Model<Quiz>,
    questions as unknown as Model<Question>,
    { findOwned: vi.fn() } as unknown as ClassesService,
  );
  await expect(
    service.createDraftWithQuestions(
      'teacher',
      'Formateur',
      'class',
      { title: 'Demo' },
      [{ ...question, type: QuestionType.EXPLAIN }],
    ),
  ).rejects.toThrow('failed');
  expect(questions.deleteMany).toHaveBeenCalledWith({ quiz: 'draft' });
  expect(quizzes.deleteOne).toHaveBeenCalledWith({
    _id: 'draft',
    status: 'brouillon',
  });
});
