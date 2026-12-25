import { QuestionType } from './schemas/question.schema.js';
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
