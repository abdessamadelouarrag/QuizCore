import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module.js';
import { ClassesModule } from '../classes/classes.module.js';
import { Classroom, ClassroomSchema } from '../classes/schemas/class.schema.js';
import { UsersModule } from '../users/users.module.js';
import { Invitation, InvitationSchema } from './schemas/invitation.schema.js';
import { InvitationsController } from './invitations.controller.js';
import { InvitationsService } from './invitations.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Module({
  imports: [
    AuthModule,
    ClassesModule,
    UsersModule,
    MongooseModule.forFeature([
      { name: Invitation.name, schema: InvitationSchema },
      { name: Classroom.name, schema: ClassroomSchema },
    ]),
  ],
  controllers: [InvitationsController],
  providers: [InvitationsService, JwtAuthGuard],
})
export class InvitationsModule {}
