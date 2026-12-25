import { BadRequestException } from '@nestjs/common';
import { QuestionType } from './schemas/question.schema.js';

export function validateQuestion(question: {
  statement: string;
  points: number;
  type: QuestionType;
  options?: ReadonlyArray<{ text: string; isCorrect: boolean }>;
}) {
  if (!question.statement.trim() || !(question.points > 0))
    throw new BadRequestException('Provide a statement and positive points');
  const options = question.options ?? [];
  if (question.type === QuestionType.EXPLAIN) {
    if (options.length > 0)
      throw new BadRequestException('Explain questions cannot have options');
    return;
  }
  if (options.length < 2)
    throw new BadRequestException('QCM requires at least two options');
  const labels = options.map((option) =>
    option.text.trim().toLocaleLowerCase(),
  );
  if (labels.includes('')) throw new BadRequestException('Empty option');
  if (new Set(labels).size !== labels.length)
    throw new BadRequestException('QCM options must be distinct');
  const correctCount = options.filter((option) => option.isCorrect).length;
  if (correctCount === 0)
    throw new BadRequestException('QCM requires at least one correct option');
  if (question.type === QuestionType.SINGLE && correctCount !== 1) {
    throw new BadRequestException(
      'Single-choice QCM must have exactly one correct option',
    );
  }
}
