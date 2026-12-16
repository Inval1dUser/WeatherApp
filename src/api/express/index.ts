import express from 'express';
import cookieParser from 'cookie-parser';
import { authRouter } from './auth.ts';
import { pool } from './db.ts';

const app = express();
app.use(express.json());   // parses JSON request bodies into req.body
app.use(cookieParser());   // parses the Cookie header into req.cookies
app.use('/api', authRouter);

// removes the dead rows hourly.
setInterval(() => {
  pool.query('DELETE FROM sessions WHERE expires_at < now()').catch((e) => console.error('session cleanup failed', e));
}, 60 * 60 * 1000);

const PORT = 8000;
app.listen(PORT, () => console.log(`API listening on http://localhost:${PORT}`));
