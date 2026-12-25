import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  Body,
  Controller,
  Delete,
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
import { CreateQuestionDto } from './dto/create-question.dto.js';
import { UpdateQuestionDto } from './dto/update-question.dto.js';
import { QuestionsService } from './questions.service.js';

@ApiBearerAuth()
@ApiTags('questions')
@Controller('quizzes/:quizId/questions')
@UseGuards(JwtAuthGuard)
export class QuestionsController {
  constructor(private readonly questionsService: QuestionsService) {}

  @ApiOperation({ summary: 'Ajouter une question' })
  @ApiResponse({ status: 201, description: 'Question et ses options' })
  @Post()
  create(
    @Req() req: AuthenticatedRequest,
    @Param('quizId') quizId: string,
    @Body() dto: CreateQuestionDto,
  ) {
    return this.questionsService.create(
      req.user.sub,
      req.user.role,
      quizId,
      dto,
    );
  }

  @ApiOperation({ summary: 'Lister mes questions' })
  @ApiResponse({ status: 200, description: 'Questions avec corrigé' })
  @Get()
  list(@Req() req: AuthenticatedRequest, @Param('quizId') quizId: string) {
    return this.questionsService.list(req.user.sub, req.user.role, quizId);
  }

  @ApiOperation({ summary: 'Modifier une question' })
  @ApiResponse({ status: 200, description: 'Question modifiée' })
  @Patch(':questionId')
  update(
    @Req() req: AuthenticatedRequest,
    @Param('quizId') quizId: string,
    @Param('questionId') questionId: string,
    @Body() dto: UpdateQuestionDto,
  ) {
    return this.questionsService.update(
      req.user.sub,
      req.user.role,
      quizId,
      questionId,
      dto,
    );
  }

  @ApiOperation({ summary: 'Retirer une question' })
  @ApiResponse({ status: 200, description: 'Confirmation de suppression' })
  @Delete(':questionId')
  remove(
    @Req() req: AuthenticatedRequest,
    @Param('quizId') quizId: string,
    @Param('questionId') questionId: string,
  ) {
    return this.questionsService.remove(
      req.user.sub,
      req.user.role,
      quizId,
      questionId,
    );
  }
}
