import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

export enum InvitationDecision {
  ACCEPT = 'accept',
  DECLINE = 'decline',
}

export class RespondInvitationDto {
  @IsEnum(InvitationDecision)
  @ApiProperty({ enum: InvitationDecision })
  decision: InvitationDecision;
}
