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
import { CreateQuizDto } from './dto/create-quiz.dto.js';
import { UpdateQuizDto } from './dto/update-quiz.dto.js';
import { QuizzesService } from './quizzes.service.js';

@ApiBearerAuth()
@ApiTags('quizzes')
@Controller()
@UseGuards(JwtAuthGuard)
export class QuizzesController {
  constructor(private readonly quizzesService: QuizzesService) {}

  @ApiOperation({ summary: 'Créer un quiz' })
  @ApiResponse({ status: 201, description: 'Brouillon' })
  @Post('classes/:classId/quizzes')
  create(
    @Req() req: AuthenticatedRequest,
    @Param('classId') classId: string,
    @Body() dto: CreateQuizDto,
  ) {
    return this.quizzesService.create(
      req.user.sub,
      req.user.role,
      classId,
      dto,
    );
  }

  @ApiOperation({ summary: 'Lister les quiz de la classe' })
  @ApiResponse({ status: 200, description: 'Quiz visibles selon le rôle' })
  @Get('classes/:classId/quizzes')
  list(@Req() req: AuthenticatedRequest, @Param('classId') classId: string) {
    return this.quizzesService.listForClass(
      req.user.sub,
      req.user.role,
      classId,
    );
  }

  @ApiOperation({ summary: 'Lire un quiz' })
  @ApiResponse({
    status: 200,
    description: 'Questions sans corrigé pour les apprenants',
  })
  @Get('quizzes/:id')
  getOne(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.quizzesService.getForUser(req.user.sub, req.user.role, id);
  }

  @ApiOperation({ summary: 'Modifier le brouillon' })
  @ApiResponse({ status: 200, description: 'Quiz modifié' })
  @Patch('quizzes/:id')
  update(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateQuizDto,
  ) {
    return this.quizzesService.update(req.user.sub, req.user.role, id, dto);
  }

  @ApiOperation({ summary: 'Publier le quiz' })
  @ApiResponse({ status: 201, description: 'Quiz publié et figé' })
  @Post('quizzes/:id/publish')
  publish(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.quizzesService.publish(req.user.sub, req.user.role, id);
  }

  @ApiOperation({ summary: 'Clôturer le quiz' })
  @ApiResponse({ status: 201, description: 'Quiz clôturé' })
  @Post('quizzes/:id/close')
  close(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.quizzesService.close(req.user.sub, req.user.role, id);
  }
}
