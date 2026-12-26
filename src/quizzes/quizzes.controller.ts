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

@Controller()
@UseGuards(JwtAuthGuard)
export class QuizzesController {
  constructor(private readonly quizzesService: QuizzesService) {}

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

  @Get('classes/:classId/quizzes')
  list(@Req() req: AuthenticatedRequest, @Param('classId') classId: string) {
    return this.quizzesService.listForClass(
      req.user.sub,
      req.user.role,
      classId,
    );
  }

  @Get('quizzes/:id')
  getOne(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.quizzesService.getForUser(req.user.sub, req.user.role, id);
  }

  @Patch('quizzes/:id')
  update(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateQuizDto,
  ) {
    return this.quizzesService.update(req.user.sub, req.user.role, id, dto);
  }

  @Post('quizzes/:id/publish')
  publish(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.quizzesService.publish(req.user.sub, req.user.role, id);
  }

  @Post('quizzes/:id/close')
  close(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.quizzesService.close(req.user.sub, req.user.role, id);
  }
}
