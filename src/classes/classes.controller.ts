import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ClassesService } from './classes.service.js';
import { CreateClassDto, UpdateClassDto } from './dto/class.dto.js';
import { JwtAuthGuard, type AuthenticatedRequest } from '../auth/guards/jwt-auth.guard.js';

@Controller('classes')
@UseGuards(JwtAuthGuard)
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreateClassDto) {
    return this.classesService.create(request.user.sub, request.user.role, dto);
  }

  @Get()
  findMine(@Req() request: AuthenticatedRequest) {
    return this.classesService.findMine(request.user.sub, request.user.role);
  }

  @Get(':id')
  findOne(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.classesService.findOne(request.user.sub, request.user.role, id);
  }

  @Patch(':id')
  update(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() dto: UpdateClassDto) {
    return this.classesService.update(request.user.sub, request.user.role, id, dto);
  }
}
