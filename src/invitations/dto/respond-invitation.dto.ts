import { IsEnum } from 'class-validator';

export enum InvitationDecision {
  ACCEPT = 'accept',
  DECLINE = 'decline',
}

export class RespondInvitationDto {
  @IsEnum(InvitationDecision)
  decision: InvitationDecision;
}
