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
import { ClassesService } from './classes.service.js';
import { CreateClassDto, UpdateClassDto } from './dto/class.dto.js';
import {
  JwtAuthGuard,
  type AuthenticatedRequest,
} from '../auth/guards/jwt-auth.guard.js';

@ApiBearerAuth()
@ApiTags('classes')
@Controller('classes')
@UseGuards(JwtAuthGuard)
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @ApiOperation({ summary: 'Créer ma classe' })
  @ApiResponse({ status: 201, description: 'Classe et code unique' })
  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreateClassDto) {
    return this.classesService.create(request.user.sub, request.user.role, dto);
  }

  @ApiOperation({ summary: 'Lister mes classes' })
  @ApiResponse({ status: 200, description: 'Classes enseignées ou rejointes' })
  @Get()
  findMine(@Req() request: AuthenticatedRequest) {
    return this.classesService.findMine(request.user.sub, request.user.role);
  }

  @ApiOperation({ summary: 'Consulter ma classe' })
  @ApiResponse({
    status: 200,
    description: 'Membres visibles par le propriétaire',
  })
  @Get(':id')
  findOne(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.classesService.findOne(request.user.sub, request.user.role, id);
  }

  @ApiOperation({ summary: 'Modifier ma classe' })
  @ApiResponse({ status: 200, description: 'Classe mise à jour' })
  @Patch(':id')
  update(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateClassDto,
  ) {
    return this.classesService.update(
      request.user.sub,
      request.user.role,
      id,
      dto,
    );
  }
}
