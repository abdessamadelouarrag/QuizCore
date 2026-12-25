import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

export function configureApp(app: INestApplication) {
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  const config = new DocumentBuilder()
    .setTitle('QuizCore')
    .setDescription(
      'Connectez-vous via POST /auth/login. Dans Authorize, collez le token seul. Les identifiants sont des ObjectId MongoDB.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .addGlobalResponse(
      { status: 400, description: 'Paramètres ou données invalides' },
      { status: 401, description: 'Identifiants ou jeton invalides' },
      { status: 403, description: 'Rôle insuffisant' },
      { status: 404, description: 'Ressource absente ou inaccessible' },
      { status: 409, description: 'Doublon ou conflit' },
    )
    .build();
  SwaggerModule.setup('docs', app, () =>
    SwaggerModule.createDocument(app, config),
  );
}
