import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { configureApp } from '../src/configure-app.js';
import { GroqService } from '../src/ai/groq.service.js';

const dbName = 'quizcore_test_' + randomUUID();
const ask = vi.fn();
let app: INestApplication;
let api: ReturnType<typeof request>;
beforeAll(async () => {
  process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/' + dbName;
  process.env.JWT_SECRET = randomUUID();
  const { AppModule } = await import('../src/app.module.js');
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(GroqService)
    .useValue({ ask })
    .compile();
  app = module.createNestApplication();
  configureApp(app);
  await app.init();
  api = request(app.getHttpServer());
}, 30000);
afterAll(async () => {
  if (!app) return;
  const db = app.get<Connection>(getConnectionToken());
  if (db.name === dbName) await db.dropDatabase();
  await app.close();
});

async function account(name: string, role: string) {
  const email = name + '@example.com';
  const password = 'test-12345';
  await api
    .post('/auth/register')
    .send({ name, email, password, role })
    .expect(201);
  const result = await api
    .post('/auth/login')
    .send({ email, password })
    .expect(201);
  return { Authorization: 'Bearer ' + result.body.token };
}

it('serves Swagger and protects the profile', async () => {
  const { body } = await api.get('/docs-json').expect(200);
  expect(body.paths['/ai/generate-quiz'].post.security).toBeDefined();
  expect(
    body.components.schemas.GenerateQuizDto.properties.theme,
  ).toBeDefined();
  await api.get('/docs/').expect(200);
  await api.get('/auth/me').expect(401);
});

it('checks invitations, draft, secrecy, submission and teacher confirmation', async () => {
  const teacher = await account('sara', 'Formateur');
  const other = await account('yassine', 'Formateur');
  const student = await account('omar', 'Apprenant');
  const outsider = await account('lina', 'Apprenant');
  const profile = await api.get('/auth/me').set(student).expect(200);
  expect(profile.body).not.toHaveProperty('password');
  await api.post('/classes').set(student).send({ name: 'Nest' }).expect(403);
  await api.post('/classes').set(teacher).send({ name: '  ' }).expect(400);
  const room = await api
    .post('/classes')
    .set(teacher)
    .send({ name: 'Nest' })
    .expect(201);
  const classId = room.body._id;
  const invitations = '/classes/' + classId + '/invitations';
  const email = ' OMAR@EXAMPLE.COM ';
  const invitation = await api
    .post(invitations)
    .set(teacher)
    .send({ email })
    .expect(201);
  await api.post(invitations).set(teacher).send({ email }).expect(409);
  const inbox = await api.get('/invitations/me').set(student).expect(200);
  expect(inbox.body[0]._id).toBe(invitation.body._id);
  const respond = '/invitations/' + invitation.body._id + '/respond';
  await api
    .patch(respond)
    .set(outsider)
    .send({ decision: 'accept' })
    .expect(404);
  await api
    .patch(respond)
    .set(student)
    .send({ decision: 'accept' })
    .expect(200);
  await api.post(invitations).set(teacher).send({ email }).expect(409);
  const input = { classId, theme: 'Nest', type: 'mixed', numberOfQuestions: 2 };
  const generate = '/ai/generate-quiz';
  await api.post(generate).set(other).send(input).expect(404);
  await api.post(generate).set(student).send(input).expect(403);
  await api
    .post(generate)
    .set(teacher)
    .send({ ...input, extra: true })
    .expect(400);
  expect(ask).not.toHaveBeenCalled();
  ask.mockResolvedValueOnce({
    title: 'Nest',
    questions: [
      {
        type: 'multiple',
        statement: 'Routes ?',
        points: 4,
        options: ['Get', 'Post', 'Module', 'Inject'].map((text, i) => ({
          text,
          isCorrect: i < 2,
        })),
      },
      {
        type: 'explain',
        statement: 'Pourquoi ?',
        points: 5,
        gradingInstructions: 'Justifier',
      },
    ],
  });
  const draft = await api.post(generate).set(teacher).send(input).expect(201);
  expect(draft.body.status).toBe('brouillon');
  const quiz = '/quizzes/' + draft.body._id;
  await api.get(quiz).set(student).expect(404);
  await api
    .post(quiz + '/publish')
    .set(teacher)
    .expect(201);
  await api.patch(quiz).set(teacher).send({ title: 'Edit' }).expect(400);
  await api.get(quiz).set(outsider).expect(404);
  const view = await api.get(quiz).set(student).expect(200);
  expect(view.text).not.toMatch(/isCorrect|gradingInstructions/);
  const [qcm, explain] = view.body.questions;
  const answers = [
    {
      questionId: qcm._id,
      selectedOptionIds: [qcm.options[1]._id, qcm.options[0]._id],
    },
    { questionId: explain._id, text: 'Ma réponse' },
  ];
  const attempts = quiz + '/attempts';
  await api
    .post(attempts)
    .set(student)
    .send({ answers: answers.slice(0, 1) })
    .expect(400);
  const copy = await api
    .post(attempts)
    .set(student)
    .send({ answers })
    .expect(201);
  expect(copy.body.status).toBe('pending_grading');
  expect(copy.body.answers[0].score).toBe(4);
  await api.post(attempts).set(student).send({ answers }).expect(409);
  const copies = await api.get(attempts).set(teacher).expect(200);
  expect(copies.body[0].student.name).toBe('omar');
  const path = attempts + '/' + copy.body._id + '/questions/' + explain._id;
  ask.mockResolvedValueOnce({ score: 2, comment: 'À préciser' });
  await api
    .post('/ai' + path + '/suggest-grade')
    .set(other)
    .expect(404);
  await api
    .post('/ai' + path + '/suggest-grade')
    .set(teacher)
    .expect(201, { score: 2, comment: 'À préciser' });
  const results = '/attempts/me/results';
  await api.get(results).set(student).expect(200, []);
  await api
    .patch(path + '/grade')
    .set(teacher)
    .send({ score: 6 })
    .expect(400);
  await api
    .patch(path + '/grade')
    .set(teacher)
    .send({ score: 3 })
    .expect(200);
  await api
    .patch(path + '/grade')
    .set(teacher)
    .send({ score: 1 })
    .expect(409);

  const final = await api.get(results).set(student).expect(200);
  expect(final.body[0]).toMatchObject({
    status: 'final',
    totalScore: 7,
    maximumScore: 9,
  });
  await api.get(results).set(outsider).expect(200, []);
  await api
    .post(quiz + '/close')
    .set(teacher)
    .expect(201);
  await api.post(attempts).set(student).send({ answers }).expect(404);
}, 30000);

it('scores incomplete choices as zero and waits for every manual grade', async () => {
  const teacher = await account('amine', 'Formateur');
  const student = await account('aya', 'Apprenant');
  const room = await api
    .post('/classes')
    .set(teacher)
    .send({ name: 'TypeScript' })
    .expect(201);
  const base = '/classes/' + room.body._id;
  const invite = await api
    .post(base + '/invitations')
    .set(teacher)
    .send({ email: 'aya@example.com' })
    .expect(201);
  await api
    .patch('/invitations/' + invite.body._id + '/respond')
    .set(student)
    .send({ decision: 'decline' })
    .expect(200);
  await api.get(base).set(student).expect(404);
  const again = await api
    .post(base + '/invitations')
    .set(teacher)
    .send({ email: 'aya@example.com' })
    .expect(201);
  await api
    .patch('/invitations/' + again.body._id + '/respond')
    .set(student)
    .send({ decision: 'accept' })
    .expect(200);
  const draft = await api
    .post(base + '/quizzes')
    .set(teacher)
    .send({ title: 'Quiz' })
    .expect(201);
  const quiz = '/quizzes/' + draft.body._id;
  await api
    .post(quiz + '/publish')
    .set(teacher)
    .expect(400);
  const questions = quiz + '/questions';
  const qcm = await api
    .post(questions)
    .set(teacher)
    .send({
      type: 'multiple',
      statement: 'Types ?',
      points: 4,
      options: [
        { text: 'number', isCorrect: true },
        { text: 'string', isCorrect: true },
        { text: 'abc', isCorrect: false },
      ],
    })
    .expect(201);
  const answers = [
    { questionId: qcm.body._id, selectedOptionIds: [qcm.body.options[0]._id] },
  ] as Array<{
    questionId: string;
    selectedOptionIds?: string[];
    text?: string;
  }>;
  for (const statement of ['Un type ?', 'Une interface ?']) {
    const response = await api
      .post(questions)
      .set(teacher)
      .send({ type: 'explain', statement, points: 3 })
      .expect(201);
    answers.push({ questionId: response.body._id, text: 'Explication' });
  }
  await api
    .post(quiz + '/publish')
    .set(teacher)
    .expect(201);
  const copy = await api
    .post(quiz + '/attempts')
    .set(student)
    .send({ answers })
    .expect(201);
  expect(copy.body.answers[0].score).toBe(0);
  const path = quiz + '/attempts/' + copy.body._id + '/questions/';
  const first = await api
    .patch(path + answers[1].questionId + '/grade')
    .set(teacher)
    .send({ score: 0 })
    .expect(200);
  expect(first.body.status).toBe('pending_grading');
  expect(first.body.totalScore).toBeUndefined();
  const last = await api
    .patch(path + answers[2].questionId + '/grade')
    .set(teacher)
    .send({ score: 3 })
    .expect(200);
  expect(last.body).toMatchObject({
    status: 'final',
    totalScore: 3,
    percentage: 30,
  });
}, 30000);
