import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  JwtAuthGuard,
  type AuthenticatedRequest,
} from '../auth/guards/jwt-auth.guard.js';
import { GradeAnswerDto } from './dto/grade-answer.dto.js';
import { SubmitAttemptDto } from './dto/submit-attempt.dto.js';
import { AttemptsService } from './attempts.service.js';

@Controller()
@UseGuards(JwtAuthGuard)
export class AttemptsController {
  constructor(private readonly attemptsService: AttemptsService) {}

  @Post('quizzes/:quizId/attempts')
  submit(
    @Req() req: AuthenticatedRequest,
    @Param('quizId') quizId: string,
    @Body() dto: SubmitAttemptDto,
  ) {
    return this.attemptsService.submit(
      req.user.sub,
      req.user.role,
      quizId,
      dto,
    );
  }

  @Get('quizzes/:quizId/attempts')
  list(@Req() req: AuthenticatedRequest, @Param('quizId') quizId: string) {
    return this.attemptsService.listForQuiz(
      req.user.sub,
      req.user.role,
      quizId,
    );
  }

  @Patch('quizzes/:quizId/attempts/:attemptId/questions/:questionId/grade')
  grade(
    @Req() req: AuthenticatedRequest,
    @Param('quizId') quizId: string,
    @Param('attemptId') attemptId: string,
    @Param('questionId') questionId: string,
    @Body() dto: GradeAnswerDto,
  ) {
    return this.attemptsService.grade(
      req.user.sub,
      req.user.role,
      quizId,
      attemptId,
      questionId,
      dto,
    );
  }

  @Get('attempts/me/results')
  results(@Req() req: AuthenticatedRequest) {
    return this.attemptsService.myResults(req.user.sub, req.user.role);
  }
}
