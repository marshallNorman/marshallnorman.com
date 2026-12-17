import { createPasswordGate } from './password-gate';

// /sumble and everything under it (SUMBLE_PASSWORD)
export const { isConfigured, checkPassword, isAuthed, setAuthCookie } = createPasswordGate({
  envKey: 'SUMBLE_PASSWORD',
  cookie: 'sumble_auth',
  path: '/sumble',
});
