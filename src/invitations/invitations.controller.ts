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
import { InviteStudentDto } from './dto/invite-student.dto.js';
import { RespondInvitationDto } from './dto/respond-invitation.dto.js';
import { InvitationsService } from './invitations.service.js';

@ApiBearerAuth()
@ApiTags('invitations')
@Controller()
@UseGuards(JwtAuthGuard)
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @ApiOperation({ summary: 'Inviter un apprenant' })
  @ApiResponse({ status: 201, description: 'Invitation pending' })
  @Post('classes/:classId/invitations')
  invite(
    @Req() request: AuthenticatedRequest,
    @Param('classId') classId: string,
    @Body() dto: InviteStudentDto,
  ) {
    return this.invitationsService.invite(
      request.user.sub,
      request.user.role,
      classId,
      dto.email,
    );
  }

  @ApiOperation({ summary: 'Suivre les invitations de ma classe' })
  @ApiResponse({ status: 200, description: 'Invitations et statuts' })
  @Get('classes/:classId/invitations')
  listForClass(
    @Req() request: AuthenticatedRequest,
    @Param('classId') classId: string,
  ) {
    return this.invitationsService.listForClass(
      request.user.sub,
      request.user.role,
      classId,
    );
  }

  @ApiOperation({ summary: 'Lire mes invitations' })
  @ApiResponse({ status: 200, description: 'Invitations reçues' })
  @Get('invitations/me')
  listMine(@Req() request: AuthenticatedRequest) {
    return this.invitationsService.listMine(
      request.user.sub,
      request.user.role,
    );
  }

  @ApiOperation({ summary: 'Accepter ou refuser' })
  @ApiResponse({ status: 200, description: 'Invitation accepted ou declined' })
  @Patch('invitations/:id/respond')
  respond(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: RespondInvitationDto,
  ) {
    return this.invitationsService.respond(
      request.user.sub,
      request.user.role,
      id,
      dto.decision,
    );
  }
}
