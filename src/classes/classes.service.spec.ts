import { ClassesService } from './classes.service.js';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import type { Model } from 'mongoose';
import type { Classroom } from './schemas/class.schema.js';
const classes = new ClassesService({} as Model<Classroom>);
it('denies class creation to students', async () => {
  await expect(
    classes.create('1', 'Apprenant', { name: 'Demo' }),
  ).rejects.toThrow(ForbiddenException);
});
it('rejects invalid class IDs before querying MongoDB', async () => {
  await expect(classes.findOwned('teacher', 'invalid')).rejects.toThrow(
    NotFoundException,
  );
});
