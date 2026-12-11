import { Router, type NextFunction, type Request, type Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AUTH_COOKIE_NAME, clearCookie, setCookie } from './setCookie.ts';

const JWT_SECRET = process.env.JWT_SECRET ?? '';
if (!JWT_SECRET) throw new Error('JWT_SECRET is not set. Add it to .env');

// username -> bcrypt hash. Kept in memory, so accounts vanish when the server restarts.
const users = new Map<string, string>();

export const authRouter = Router();

authRouter.post('/register', async (req, res) => {
  const { username, password } = req.body ?? {};
  // change the password length requirement to whatever we decide 
  if (typeof username !== 'string' || !username.trim() || typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'Username and a password of at least 8 characters are required' });
  }

  if (users.has(username)) {
    return res.status(409).json({ error: 'That username is taken' });
  }

  users.set(username, await bcrypt.hash(password, 12));
  startSession(res, username);
  res.status(201).json({ username });
});

authRouter.post('/login', async (req, res) => {
  const { username, password } = req.body ?? {};
  const hash = typeof username === 'string' ? users.get(username) : undefined;

  if (!hash || typeof password !== 'string' || !(await bcrypt.compare(password, hash))) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }
  startSession(res, username);
  res.json({ username });
});

authRouter.post('/logout', (_req, res) => {
  clearCookie(res);
  res.sendStatus(204);
});

// javascript cant read HTTPonly cookies, so we use this method 
authRouter.get('/me', requireAuth, (_req, res) => {
  res.json({ username: res.locals.username });
});

function startSession(res: Response, username: string) {
  const token = jwt.sign({ sub: username }, JWT_SECRET, { expiresIn: '1d' });
  setCookie(res, token); // 1 day, HttpOnly, SameSite=Strict
}

// use this before any route that needs a logged-in user.
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = jwt.verify(req.cookies[AUTH_COOKIE_NAME] ?? '', JWT_SECRET) as jwt.JwtPayload;
    res.locals.username = payload.sub;
    next();
  } catch {
    res.status(401).json({ error: 'Not logged in' });
  }
}
