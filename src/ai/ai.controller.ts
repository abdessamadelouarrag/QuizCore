import { Controller, Post, Body, UseGuards, Req, Param } from '@nestjs/common';
import { AiService } from './ai.service.js';
import { GenerateQuizDto } from './dto/generate-quiz.dto.js';
import {
  JwtAuthGuard,
  type AuthenticatedRequest,
} from '../auth/guards/jwt-auth.guard.js';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('generate-quiz')
  generateQuiz(@Body() dto: GenerateQuizDto, @Req() req: AuthenticatedRequest) {
    return this.aiService.generateQuiz(req.user, dto);
  }

  @Post(
    'quizzes/:quizId/attempts/:attemptId/questions/:questionId/suggest-grade',
  )
  suggestGrade(
    @Req() req: AuthenticatedRequest,
    @Param('quizId') quizId: string,
    @Param('attemptId') attemptId: string,
    @Param('questionId') questionId: string,
  ) {
    return this.aiService.suggestGrade(req.user, quizId, attemptId, questionId);
  }
}
