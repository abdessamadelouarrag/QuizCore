import {
  BadGatewayException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GroqService } from './groq.service.js';
const create = vi.hoisted(() => vi.fn());
vi.mock('groq-sdk', () => ({
  default: class {
    chat = { completions: { create } };
  },
}));
const groq = new GroqService(new ConfigService({ GROQ_API_KEY: 'mock' }));
it.each([null, '', 'invalid', 'null', '[]', '42'])(
  'refuses %j',
  async (content) => {
    create.mockResolvedValue({ choices: [{ message: { content } }] });
    await expect(groq.ask('test')).rejects.toThrow(BadGatewayException);
  },
);
it('parses only message content', async () => {
  create.mockResolvedValue({
    choices: [{ message: { content: '{"title":"quiz"}' } }],
  });
  expect(await groq.ask('test')).toEqual({ title: 'quiz' });
});
it('maps provider errors to 502', async () => {
  create.mockRejectedValue(new Error('private'));
  await expect(groq.ask('test')).rejects.toThrow('Groq request failed');
});
it('requires a key only for AI calls', async () => {
  const disabled = new GroqService(new ConfigService({ GROQ_API_KEY: ' ' }));
  await expect(disabled.ask('test')).rejects.toThrow(
    ServiceUnavailableException,
  );
});
