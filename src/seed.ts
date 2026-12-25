import { NestFactory } from '@nestjs/core';
import { getConnectionToken } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';
import { AppModule } from './app.module.js';
import { AuthService } from './auth/auth.service.js';
import { UsersService } from './users/users.service.js';
import { Role } from './users/enums/role.enum.js';
import { ClassesService } from './classes/classes.service.js';
import { InvitationsService } from './invitations/invitations.service.js';
import { InvitationDecision } from './invitations/dto/respond-invitation.dto.js';
import { QuizzesService } from './quizzes/quizzes.service.js';
import { QuestionsService } from './quizzes/questions.service.js';
import { QuestionType } from './quizzes/schemas/question.schema.js';

const app = await NestFactory.createApplicationContext(AppModule, {
  logger: ['error'],
});
async function seed() {
  const connection = app.get<Connection>(getConnectionToken());
  if (!['127.0.0.1', 'localhost', '::1'].includes(connection.host))
    throw new Error('Use a local database for the demo');
  const users = app.get(UsersService);
  const auth = app.get(AuthService);
  const invitations = app.get(InvitationsService);
  const quizzes = app.get(QuizzesService);
  const questions = app.get(QuestionsService);
  for (const name of ['sara', 'omar', 'lina']) {
    if (await users.findByEmail(name + '@quizcore.test')) {
      console.log(
        'Compte de démonstration déjà présent. Aucune donnée modifiée.',
      );
      return;
    }
  }
  const password = 'Demo-Quiz-2026';
  const teacher = await auth.register(
    'Sara',
    'sara@quizcore.test',
    password,
    Role.FORMATEUR,
  );
  const student = await auth.register(
    'Omar',
    'omar@quizcore.test',
    password,
    Role.APPRENANT,
  );
  await auth.register('Lina', 'lina@quizcore.test', password, Role.APPRENANT);
  const teacherId = teacher.user.id.toString();
  const role = Role.FORMATEUR;
  const classroom = await app
    .get(ClassesService)
    .create(teacherId, role, { name: 'Découverte de NestJS' });
  const classId = classroom._id.toString();
  const invite = await invitations.invite(
    teacherId,
    role,
    classId,
    student.user.email,
  );
  await invitations.respond(
    student.user.id.toString(),
    Role.APPRENANT,
    invite._id.toString(),
    InvitationDecision.ACCEPT,
  );
  const pending = await invitations.invite(
    teacherId,
    role,
    classId,
    'lina@quizcore.test',
  );
  const quiz = await quizzes.create(teacherId, role, classId, {
    title: 'Les bases de NestJS',
  });
  const quizId = quiz._id.toString();
  await questions.create(teacherId, role, quizId, {
    statement: 'Quels décorateurs déclarent des routes HTTP ?',
    type: QuestionType.MULTIPLE,
    points: 4,
    options: [
      { text: '@Get()', isCorrect: true },
      { text: '@Injectable()', isCorrect: false },
      { text: '@Post()', isCorrect: true },
    ],
  });
  await questions.create(teacherId, role, quizId, {
    statement: 'Explique le rôle du contrôleur et du service.',
    type: QuestionType.EXPLAIN,
    points: 6,
    gradingInstructions:
      '3 points pour le rôle HTTP, 3 pour la logique métier.',
  });
  await quizzes.publish(teacherId, role, quizId);
  console.log({ classId, quizId, invitationLina: pending._id.toString() });
}
try {
  await seed();
} finally {
  await app.close();
}
