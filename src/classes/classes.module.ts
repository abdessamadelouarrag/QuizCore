import { Module } from '@nestjs/common';
import { ClassesService } from './classes.service.js';
import { ClassesController } from './classes.controller.js';
import { MongooseModule } from '@nestjs/mongoose';
import { Classroom, ClassroomSchema } from './schemas/class.schema.js';
import { AuthModule } from '../auth/auth.module.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([
      {
        name : Classroom.name,
        schema: ClassroomSchema,
      },
    ]),
  ],
  providers: [ClassesService, JwtAuthGuard],
  controllers: [ClassesController],
  exports: [ClassesService],
})
export class ClassesModule {}
