import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Controller, Post, Body, UseGuards, Req, Param } from '@nestjs/common';
import { AiService } from './ai.service.js';
import { GenerateQuizDto } from './dto/generate-quiz.dto.js';
import {
  JwtAuthGuard,
  type AuthenticatedRequest,
} from '../auth/guards/jwt-auth.guard.js';

@ApiBearerAuth()
@ApiTags('ai')
@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @ApiResponse({
    status: 502,
    description: 'Réponse IA invalide ou appel échoué',
  })
  @ApiResponse({ status: 503, description: 'Clé Groq absente' })
  @ApiOperation({ summary: 'Formateur · Générer un quiz' })
  @ApiResponse({
    status: 201,
    description: 'Aperçu ou brouillon enregistré avec classId',
  })
  @Post('generate-quiz')
  generateQuiz(@Body() dto: GenerateQuizDto, @Req() req: AuthenticatedRequest) {
    return this.aiService.generateQuiz(req.user, dto);
  }

  @ApiResponse({
    status: 502,
    description: 'Réponse IA invalide ou appel échoué',
  })
  @ApiResponse({ status: 503, description: 'Clé Groq absente' })
  @ApiOperation({ summary: 'Proposer une note Explain' })
  @ApiResponse({
    status: 201,
    description: 'Score et commentaire à valider via PATCH grade',
  })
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
