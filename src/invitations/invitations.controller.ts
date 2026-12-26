import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, type AuthenticatedRequest } from '../auth/guards/jwt-auth.guard.js';
import { InviteStudentDto } from './dto/invite-student.dto.js';
import { RespondInvitationDto } from './dto/respond-invitation.dto.js';
import { InvitationsService } from './invitations.service.js';

@Controller()
@UseGuards(JwtAuthGuard)
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Post('classes/:classId/invitations')
  invite(@Req() request: AuthenticatedRequest, @Param('classId') classId: string, @Body() dto: InviteStudentDto) {
    return this.invitationsService.invite(request.user.sub, request.user.role, classId, dto.email);
  }

  @Get('classes/:classId/invitations')
  listForClass(@Req() request: AuthenticatedRequest, @Param('classId') classId: string) {
    return this.invitationsService.listForClass(request.user.sub, request.user.role, classId);
  }

  @Get('invitations/me')
  listMine(@Req() request: AuthenticatedRequest) {
    return this.invitationsService.listMine(request.user.sub, request.user.role);
  }

  @Patch('invitations/:id/respond')
  respond(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() dto: RespondInvitationDto) {
    return this.invitationsService.respond(request.user.sub, request.user.role, id, dto.decision);
  }
}
