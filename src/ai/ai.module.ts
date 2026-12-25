import { GroqService } from './groq.service.js';
import { QuizzesModule } from '../quizzes/quizzes.module.js';
import { ClassesModule } from '../classes/classes.module.js';
import { Module } from '@nestjs/common';
import { AiService } from './ai.service.js';
import { AiController } from './ai.controller.js';
import { AuthModule } from '../auth/auth.module.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Module({
  imports: [AuthModule, ClassesModule, QuizzesModule],
  providers: [GroqService, AiService, JwtAuthGuard],
  controllers: [AiController],
})
export class AiModule {}
