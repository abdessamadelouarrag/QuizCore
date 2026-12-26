import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Quiz, QuizSchema } from './schemas/quiz.schema.js';
import { QuizzesService } from './quizzes.service.js';
import { ClassesModule } from '../classes/classes.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { QuizzesController } from './quizzes.controller.js';

@Module({
  imports: [
    AuthModule,
    ClassesModule,
    MongooseModule.forFeature([
      { name: Quiz.name, schema: QuizSchema },
    ]),
  ],
  controllers: [QuizzesController],
  providers: [QuizzesService, JwtAuthGuard],
  exports: [QuizzesService],
})
export class QuizzesModule {}
