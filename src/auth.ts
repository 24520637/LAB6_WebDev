import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { z } from 'zod';

const { VITE_FIREBASE_API_KEY: apiKey, VITE_FIREBASE_AUTH_DOMAIN: authDomain,
  VITE_FIREBASE_PROJECT_ID: projectId } = import.meta.env;

export const auth = apiKey && authDomain && projectId
  ? getAuth(initializeApp({ apiKey, authDomain, projectId }))
  : null;

export const credentialsSchema = z.object({
  email: z.string().trim().pipe(z.email('Enter a valid email address.')),
  password: z.string().min(6, 'Use at least six characters.'),
});

export const registrationSchema = credentialsSchema.extend({
  displayName: z.string().trim().min(2, 'Enter at least two characters for your name.')
    .max(80, 'Use at most 80 characters for your name.'),
});
