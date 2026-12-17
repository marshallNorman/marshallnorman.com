import { createPasswordGate } from './password-gate';

export { serverEnv } from './password-gate';

// /showcase and everything under it (SHOWCASE_PASSWORD)
export const { isConfigured, checkPassword, isAuthed, setAuthCookie } = createPasswordGate({
  envKey: 'SHOWCASE_PASSWORD',
  cookie: 'showcase_auth',
  path: '/showcase',
});
