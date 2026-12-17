import { Router, type NextFunction, type Request, type Response } from 'express';
import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import { pool } from './db.ts';
import { AUTH_COOKIE_NAME, clearCookie, setCookie } from './setCookie.ts';

// The cookie holds a random token; the sessions table stores only its SHA-256 hash,
// so a leaked database can't be used to impersonate anyone.
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

const ONE_DAY_SECONDS = 24 * 60 * 60;
const REMEMBER_ME_SECONDS = 30 * ONE_DAY_SECONDS;

export const authRouter = Router();

authRouter.post('/register', async (req, res) => {
  const { username, password } = req.body ?? {};
  // change the password length requirement to whatever we decide
  if (typeof username !== 'string' || !username.trim() || typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'Username and a password of at least 8 characters are required' });
  }

  if(!/[!@#$%^&*]/.test(password)){
    return res.status(400).json({ error: 'Password must include at least one special character (!@#$%^&*)' });
  }

  const hash = await bcrypt.hash(password, 12);
  let userId: number;

  try {
    const { rows } = await pool.query(
      'INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING id', [username, hash],
    );
    userId = rows[0].id;
  } catch (e) {
    // 23505 = unique_violation: the UNIQUE constraint on users.username rejected a duplicate.
    if ((e as { code?: string }).code === '23505') {
      return res.status(409).json({ error: 'That username is taken' });
    }

    throw e;
  }

  await startSession(res, userId);
  res.status(201).json({ username });
});

// US-01: As a user, I want to log into the application so that I can access protected features.
authRouter.post('/login', async (req, res) => {
  const { username, password, rememberMe } = req.body ?? {};
  const { rows } = await pool.query(
    'SELECT id, password_hash FROM users WHERE username = $1',
    [typeof username === 'string' ? username : ''],
  );
  const user = rows[0];

  if (!user || typeof password !== 'string' || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }
  
  await startSession(res, user.id, rememberMe === true);
  res.json({ username });
});

// US-02: As a user, I want to log out of the application so that I can end my session and protect my account.
authRouter.post('/logout', async (req, res) => {
  const token = req.cookies[AUTH_COOKIE_NAME];
  if (typeof token === 'string') {
    // Deleting the row ends the session on the server, not just in this browser.
    await pool.query('DELETE FROM sessions WHERE id = $1', [hashToken(token)]);
  }
  clearCookie(res);
  res.sendStatus(204);
});

// javascript cant read HTTPonly cookies, so we use this method
authRouter.get('/me', requireAuth, (_req, res) => {
  res.json({ username: res.locals.username });
});

async function startSession(res: Response, userId: number, rememberMe: boolean = false) {
  const token = randomBytes(32).toString('base64url');
  let tokenHash = hashToken(token);

  const duration = rememberMe
    ? REMEMBER_ME_SECONDS
    : ONE_DAY_SECONDS;

  await pool.query(
    `INSERT INTO sessions (id, user_id, expires_at)
     VALUES ($1, $2, now() + $3 * interval '1 second')`,
    [tokenHash, userId, duration],
  );

  setCookie(res, token, {
    ageInSeconds: rememberMe ? duration : undefined,
  }); 
}

// use this before any route that needs a logged-in user.
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies[AUTH_COOKIE_NAME];
  if (typeof token === 'string') {
    const { rows } = await pool.query(
      `SELECT u.username FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.id = $1 AND s.expires_at > now()`,
      [hashToken(token)],
    );
    if (rows[0]) {
      res.locals.username = rows[0].username;
      return next();
    }
  }
  res.status(401).json({ error: 'Not logged in' });
}
