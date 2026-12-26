import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Quiz, QuizSchema } from './schemas/quiz.schema.js';
import { QuizzesService } from './quizzes.service.js';
import { ClassesModule } from '../classes/classes.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { Question, QuestionSchema } from './schemas/question.schema.js';
import { QuizzesController } from './quizzes.controller.js';
import { QuestionsController } from './questions.controller.js';
import { QuestionsService } from './questions.service.js';

@Module({
  imports: [
    AuthModule,
    ClassesModule,
    MongooseModule.forFeature([
      { name: Quiz.name, schema: QuizSchema },
      { name: Question.name, schema: QuestionSchema },
    ]),
  ],
  controllers: [QuizzesController, QuestionsController],
  providers: [QuizzesService, QuestionsService, JwtAuthGuard],
  exports: [QuizzesService],
})
export class QuizzesModule {}
