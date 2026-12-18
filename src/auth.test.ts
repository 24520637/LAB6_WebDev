import { expect, it } from 'vitest';
import { credentialsSchema, registrationSchema } from './auth';

it('rejects short passwords before calling Firebase', () => {
  expect(credentialsSchema.safeParse({ email: 'test@example.com', password: 'abc' }).success).toBe(false);
});

it('rejects display names longer than the 80-character feed contract', () => {
  expect(registrationSchema.safeParse({
    email: 'test@example.com', password: 'fixture-password', displayName: 'x'.repeat(81),
  }).success).toBe(false);
});
