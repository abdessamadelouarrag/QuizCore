import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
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

@ApiBearerAuth()
@ApiTags('attempts')
@Controller()
@UseGuards(JwtAuthGuard)
export class AttemptsController {
  constructor(private readonly attemptsService: AttemptsService) {}

  @ApiOperation({ summary: 'Soumettre ma copie' })
  @ApiResponse({
    status: 201,
    description: 'Tentative pending_grading ou final',
  })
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

  @ApiOperation({ summary: 'Consulter les copies' })
  @ApiResponse({ status: 200, description: 'Tentatives de mon quiz' })
  @Get('quizzes/:quizId/attempts')
  list(@Req() req: AuthenticatedRequest, @Param('quizId') quizId: string) {
    return this.attemptsService.listForQuiz(
      req.user.sub,
      req.user.role,
      quizId,
    );
  }

  @ApiOperation({ summary: 'Noter une réponse libre' })
  @ApiResponse({
    status: 200,
    description: 'Tentative avec note et éventuel total',
  })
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

  @ApiOperation({ summary: 'Lire mes résultats' })
  @ApiResponse({ status: 200, description: 'Mes tentatives finalisées' })
  @Get('attempts/me/results')
  results(@Req() req: AuthenticatedRequest) {
    return this.attemptsService.myResults(req.user.sub, req.user.role);
  }
}
